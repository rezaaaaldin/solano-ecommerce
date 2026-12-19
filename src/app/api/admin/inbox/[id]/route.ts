import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { publishEvent } from "@/lib/events";
import { serializeMessage } from "@/lib/serializers";
import type { SupportMessageDTO } from "@/lib/types";
import {
  fetchOrderById,
  fetchThreadById,
  jsonError,
  readJson,
  VALID_THREAD_STATUSES,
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
  const existing = fetchThreadById(db, id);
  if (!existing) return jsonError("Thread not found", 404);

  db.prepare("UPDATE support_threads SET unread_admin = 0 WHERE id = ?").run(id);
  const thread = fetchThreadById(db, id)!;
  return NextResponse.json({ thread });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const body = await readJson<{ body?: unknown; action?: unknown }>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const rawAction =
    typeof body.action === "string" && body.action.trim()
      ? body.action.trim()
      : "reply";

  if (
    rawAction !== "reply" &&
    rawAction !== "approve_exchange" &&
    rawAction !== "resolve"
  ) {
    return jsonError("Invalid action", 400);
  }

  const rawText = typeof body.body === "string" ? body.body.trim() : "";
  if (rawAction === "reply" && !rawText) {
    return jsonError("Isi balasan tidak boleh kosong", 400);
  }

  const messageText =
    rawText ||
    (rawAction === "approve_exchange"
      ? "Permintaan tukar size Anda telah disetujui! Tim gudang SOLANO sedang menyiapkan paket pengganti dan akan segera dikirim."
      : "");

  const db = getDb();
  const existing = fetchThreadById(db, id);
  if (!existing) return jsonError("Thread not found", 404);

  const now = new Date();
  const nowIso = now.toISOString();
  const statusMap = {
    reply: "in_progress",
    approve_exchange: "approved",
    resolve: "resolved",
  } as const;
  const nextStatus = statusMap[rawAction];

  const responseSec = Math.max(
    5,
    Math.round((now.getTime() - new Date(existing.createdAt).getTime()) / 1000),
  );

  let insertedMessage: SupportMessageDTO | null = null;
  let updatedOrderId: string | null = null;

  try {
    db.exec("BEGIN IMMEDIATE");

    if (messageText) {
      const res = db
        .prepare(
          "INSERT INTO support_messages (thread_id, sender, body, created_at) VALUES (?, 'admin', ?, ?)",
        )
        .run(id, messageText, nowIso);
      const msgRow = db
        .prepare("SELECT * FROM support_messages WHERE id = ?")
        .get(res.lastInsertRowid) as Record<string, unknown>;
      insertedMessage = serializeMessage(msgRow);
    }

    db.prepare(
      `UPDATE support_threads
       SET status = ?,
           unread_admin = 0,
           unread_customer = unread_customer + ?,
           first_response_sec = COALESCE(first_response_sec, ?),
           updated_at = ?
       WHERE id = ?`,
    ).run(nextStatus, insertedMessage ? 1 : 0, responseSec, nowIso, id);

    if (rawAction === "approve_exchange" && existing.orderId) {
      const orderRes = db
        .prepare(
          "UPDATE orders SET status = 'packed', updated_at = ? WHERE id = ?",
        )
        .run(nowIso, existing.orderId);
      if (Number(orderRes.changes) > 0) {
        updatedOrderId = existing.orderId;
      }
    }

    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore
    }
    const msg = err instanceof Error ? err.message : "Failed to update thread";
    return jsonError(msg, 500);
  }

  const thread = fetchThreadById(db, id)!;

  if (updatedOrderId) {
    const order = fetchOrderById(db, updatedOrderId);
    if (order) {
      publishEvent({
        type: "order.updated",
        scope: "both",
        orderId: order.id,
        payload: { order },
      });
    }
  }

  if (insertedMessage) {
    publishEvent({
      type: "support.message",
      scope: "both",
      threadId: id,
      orderId: thread.orderId ?? undefined,
      payload: { threadId: id, message: insertedMessage, thread },
    });
  }

  publishEvent({
    type: "support.updated",
    scope: "both",
    threadId: id,
    orderId: thread.orderId ?? undefined,
    payload: { thread },
  });

  return NextResponse.json({ thread });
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
  if (!(VALID_THREAD_STATUSES as readonly string[]).includes(status)) {
    return jsonError("Status thread tidak valid", 400);
  }

  const db = getDb();
  const existing = fetchThreadById(db, id);
  if (!existing) return jsonError("Thread not found", 404);

  const nowIso = new Date().toISOString();
  db.prepare(
    "UPDATE support_threads SET status = ?, updated_at = ? WHERE id = ?",
  ).run(status, nowIso, id);

  const thread = fetchThreadById(db, id)!;
  publishEvent({
    type: "support.updated",
    scope: "both",
    threadId: id,
    orderId: thread.orderId ?? undefined,
    payload: { thread },
  });

  return NextResponse.json({ thread });
}
