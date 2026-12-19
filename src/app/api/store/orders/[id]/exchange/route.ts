import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { publishEvent } from "@/lib/events";
import {
  fetchOrderById,
  fetchThreadById,
  jsonError,
  readJson,
} from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await readJson<{ note?: unknown; sessionId?: unknown }>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const note = typeof body.note === "string" ? body.note.trim() : "";
  const sessionId =
    typeof body.sessionId === "string" && body.sessionId.trim()
      ? body.sessionId.trim()
      : "";

  if (!note) {
    return jsonError("Catatan penukaran size wajib diisi", 400);
  }

  const db = getDb();
  const existingOrder = fetchOrderById(db, id);
  if (!existingOrder) {
    return jsonError("Pesanan tidak ditemukan", 404);
  }
  if (existingOrder.status === "cancelled") {
    return jsonError("Pesanan yang dibatalkan tidak dapat diajukan tukar size", 400);
  }

  const nowIso = new Date().toISOString();
  let threadId = "";

  try {
    db.exec("BEGIN IMMEDIATE");

    db.prepare(
      "UPDATE orders SET status = 'exchange_requested', exchange_note = ?, updated_at = ? WHERE id = ?",
    ).run(note, nowIso, id);

    const existingThread = db
      .prepare(
        "SELECT id FROM support_threads WHERE order_id = ? ORDER BY updated_at DESC LIMIT 1",
      )
      .get(id) as { id: string } | undefined;

    if (existingThread) {
      threadId = existingThread.id;
      db.prepare(
        "UPDATE support_threads SET status = 'waiting', unread_admin = unread_admin + 1, updated_at = ? WHERE id = ?",
      ).run(nowIso, threadId);
    } else {
      threadId = `thr-${crypto.randomUUID().slice(0, 8)}`;
      db.prepare(
        `INSERT INTO support_threads (
          id, customer_session_id, customer_name, customer_email, order_id,
          topic, status, unread_admin, unread_customer, first_response_sec, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'Tukar Size', 'waiting', 1, 0, NULL, ?, ?)`,
      ).run(
        threadId,
        sessionId || `sess-${id}`,
        existingOrder.customerName,
        existingOrder.customerEmail,
        id,
        nowIso,
        nowIso,
      );
    }

    db.prepare(
      "INSERT INTO support_messages (thread_id, sender, body, created_at) VALUES (?, 'customer', ?, ?)",
    ).run(threadId, note, nowIso);

    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore
    }
    const msg = err instanceof Error ? err.message : "Gagal mengajukan tukar size";
    return jsonError(msg, 500);
  }

  const order = fetchOrderById(db, id)!;
  const thread = fetchThreadById(db, threadId)!;
  const message = thread.messages?.[thread.messages.length - 1];

  publishEvent({
    type: "order.updated",
    scope: "both",
    orderId: id,
    payload: { order },
  });
  publishEvent({
    type: "support.message",
    scope: "both",
    threadId,
    orderId: id,
    payload: { threadId, message, thread },
  });

  return NextResponse.json({ order, threadId });
}
