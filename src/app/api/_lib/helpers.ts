import crypto from "node:crypto";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { NextResponse, type NextRequest } from "next/server";
import { findCityById } from "@/lib/indonesia-cities";
import {
  serializeMessage,
  serializeOrder,
  serializeOrderItem,
  serializeThread,
} from "@/lib/serializers";
import type {
  CustomerSummaryDTO,
  OrderDTO,
  OrderItemDTO,
  SupportMessageDTO,
  SupportThreadDTO,
} from "@/lib/types";

export const VALID_ORDER_STATUSES = [
  "pending",
  "packed",
  "shipped",
  "delivered",
  "exchange_requested",
  "cancelled",
] as const;

export const VALID_THREAD_STATUSES = [
  "waiting",
  "in_progress",
  "approved",
  "resolved",
] as const;

export const AVATAR_PALETTE = [
  "#EA580C",
  "#2563EB",
  "#059669",
  "#D97706",
  "#E11D48",
  "#0284C7",
  "#0F766E",
  "#7C2D12",
] as const;

export function jsonError(error: string, status = 400): NextResponse {
  return NextResponse.json({ error }, { status });
}

export async function readJson<T = Record<string, unknown>>(
  request: Request,
): Promise<T | null> {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;
    return body as T;
  } catch {
    return null;
  }
}

export function setSessionCookie(
  res: NextResponse,
  cookieName: string,
  token: string,
  request: NextRequest,
): void {
  res.cookies.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: request.nextUrl.protocol === "https:",
  });
}

export function clearSessionCookie(
  res: NextResponse,
  cookieName: string,
  request: NextRequest,
): void {
  res.cookies.set(cookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: request.nextUrl.protocol === "https:",
  });
}

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

// Rolling 24h minus 1s boundary cleanly captures seeded today metrics & live orders regardless of TZ
export function getTodayThresholdIso(): string {
  return new Date(Date.now() - 24 * 3600_000 + 1000).toISOString();
}

export function fetchOrdersWithItems(
  db: DatabaseSync,
  whereClause = "",
  params: SQLInputValue[] = [],
  orderAndLimit = "ORDER BY created_at DESC",
): OrderDTO[] {
  const rows = db
    .prepare(`SELECT * FROM orders ${whereClause} ${orderAndLimit}`)
    .all(...params) as Record<string, unknown>[];

  if (rows.length === 0) return [];

  const orderIds = rows.map((r) => String(r.id));
  const placeholders = orderIds.map(() => "?").join(", ");
  const itemRows = db
    .prepare(
      `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
    )
    .all(...orderIds) as Record<string, unknown>[];

  const itemsByOrder = new Map<string, OrderItemDTO[]>();
  for (const ir of itemRows) {
    const oid = String(ir.order_id);
    const list = itemsByOrder.get(oid) ?? [];
    list.push(serializeOrderItem(ir));
    itemsByOrder.set(oid, list);
  }

  return rows.map((row) =>
    serializeOrder(row, itemsByOrder.get(String(row.id)) ?? []),
  );
}

export function fetchOrderById(db: DatabaseSync, orderId: string): OrderDTO | null {
  const orders = fetchOrdersWithItems(db, "WHERE id = ?", [orderId], "LIMIT 1");
  return orders[0] ?? null;
}

export function fetchThreadsWithMessages(
  db: DatabaseSync,
  whereClause = "",
  params: SQLInputValue[] = [],
  orderClause = "ORDER BY updated_at DESC",
): SupportThreadDTO[] {
  const rows = db
    .prepare(`SELECT * FROM support_threads ${whereClause} ${orderClause}`)
    .all(...params) as Record<string, unknown>[];

  if (rows.length === 0) return [];

  const threadIds = rows.map((r) => String(r.id));
  const placeholders = threadIds.map(() => "?").join(", ");
  const msgRows = db
    .prepare(
      `SELECT * FROM support_messages WHERE thread_id IN (${placeholders}) ORDER BY created_at ASC, id ASC`,
    )
    .all(...threadIds) as Record<string, unknown>[];

  const msgsByThread = new Map<string, SupportMessageDTO[]>();
  for (const mr of msgRows) {
    const tid = String(mr.thread_id);
    const list = msgsByThread.get(tid) ?? [];
    list.push(serializeMessage(mr));
    msgsByThread.set(tid, list);
  }

  return rows.map((row) => {
    const msgs = msgsByThread.get(String(row.id)) ?? [];
    const lastMessage = msgs.length > 0 ? msgs[msgs.length - 1].body : undefined;
    return serializeThread(row, msgs, lastMessage);
  });
}

export function fetchThreadById(
  db: DatabaseSync,
  threadId: string,
): SupportThreadDTO | null {
  const threads = fetchThreadsWithMessages(db, "WHERE id = ?", [threadId], "LIMIT 1");
  return threads[0] ?? null;
}

export function aggregateCustomers(db: DatabaseSync): CustomerSummaryDTO[] {
  const users = db
    .prepare(
      "SELECT id, email, name, city_id, phone, avatar_color, created_at FROM users WHERE role = 'customer'",
    )
    .all() as Record<string, unknown>[];

  const orders = db
    .prepare(
      "SELECT customer_name, customer_email, customer_phone, city_id, city_name, province, total_idr, status, created_at FROM orders ORDER BY created_at DESC",
    )
    .all() as Record<string, unknown>[];

  const map = new Map<string, CustomerSummaryDTO>();

  for (const u of users) {
    const email = String(u.email);
    const key = email.toLowerCase();
    const cityId = u.city_id ? String(u.city_id) : "jaksel";
    const city = findCityById(cityId);
    map.set(key, {
      id: String(u.id),
      name: String(u.name),
      email,
      phone: u.phone ? String(u.phone) : "-",
      cityId: city.id,
      cityName: city.city,
      province: city.province,
      avatarColor: String(u.avatar_color || pickAvatarColor(key)),
      orderCount: 0,
      totalSpentIdr: 0,
      lastOrderAt: null,
      createdAt: String(u.created_at),
    });
  }

  for (const o of orders) {
    const email = String(o.customer_email);
    const key = email.toLowerCase();
    const createdAt = String(o.created_at);
    let entry = map.get(key);
    if (!entry) {
      const cityId = String(o.city_id);
      const guestHash = crypto
        .createHash("md5")
        .update(key)
        .digest("hex")
        .slice(0, 8);
      entry = {
        id: `guest-${guestHash}`,
        name: String(o.customer_name),
        email,
        phone: String(o.customer_phone || "-"),
        cityId,
        cityName: String(o.city_name),
        province: String(o.province),
        avatarColor: pickAvatarColor(key),
        orderCount: 0,
        totalSpentIdr: 0,
        lastOrderAt: null,
        createdAt,
      };
      map.set(key, entry);
    }

    entry.orderCount += 1;
    if (String(o.status) !== "cancelled") {
      entry.totalSpentIdr += Number(o.total_idr || 0);
    }
    if (!entry.lastOrderAt || createdAt > entry.lastOrderAt) {
      entry.lastOrderAt = createdAt;
    }
    if (createdAt < entry.createdAt) {
      entry.createdAt = createdAt;
    }
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      b.totalSpentIdr - a.totalSpentIdr ||
      b.orderCount - a.orderCount ||
      b.createdAt.localeCompare(a.createdAt),
  );
}
