import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { publishEvent } from "@/lib/events";
import {
  fetchOrderById,
  jsonError,
  readJson,
  VALID_ORDER_STATUSES,
} from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const db = getDb();
  const order = fetchOrderById(db, id);
  if (!order) return jsonError("Order not found", 404);

  return NextResponse.json({ order });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const body = await readJson<{ status?: unknown }>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const status = typeof body.status === "string" ? body.status.trim() : "";
  if (!(VALID_ORDER_STATUSES as readonly string[]).includes(status)) {
    return jsonError("Status pesanan tidak valid", 400);
  }

  const db = getDb();
  const existing = fetchOrderById(db, id);
  if (!existing) return jsonError("Order not found", 404);

  const nowIso = new Date().toISOString();
  db.prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?").run(
    status,
    nowIso,
    id,
  );

  const order = fetchOrderById(db, id)!;
  publishEvent({
    type: "order.updated",
    scope: "both",
    orderId: order.id,
    payload: { order },
  });

  return NextResponse.json({ order });
}
