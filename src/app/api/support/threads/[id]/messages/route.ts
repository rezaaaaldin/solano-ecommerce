import { NextResponse, type NextRequest } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { publishEvent } from "@/lib/events";
import { serializeMessage } from "@/lib/serializers";
import {
  fetchThreadById,
  jsonError,
  readJson,
} from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const db = getDb();

  const existing = fetchThreadById(db, id);
  if (!existing) {
    return jsonError("Thread tidak ditemukan", 404);
  }

  db.prepare("UPDATE support_threads SET unread_customer = 0 WHERE id = ?").run(id);
  const thread = fetchThreadById(db, id)!;

  return NextResponse.json({ thread });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await readJson<{ body?: unknown; sessionId?: unknown }>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const msgBody = typeof body.body === "string" ? body.body.trim() : "";
  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";

  if (!msgBody) {
    return jsonError("Pesan tidak boleh kosong", 400);
  }
  if (!sessionId) {
    return jsonError("sessionId wajib disertakan", 400);
  }

  const db = getDb();
  const existing = fetchThreadById(db, id);
  if (!existing) {
    return jsonError("Thread tidak ditemukan", 404);
  }

  const customerSession = await getCustomerSession();
  const ownsThread =
    existing.customerSessionId === sessionId ||
    (customerSession &&
      existing.customerEmail &&
      existing.customerEmail.toLowerCase() === customerSession.email.toLowerCase());

  if (!ownsThread) {
    return jsonError("Forbidden", 403);
  }

  const nowIso = new Date().toISOString();
  const nextStatus = existing.status === "resolved" ? "waiting" : existing.status;

  const msgRes = db
    .prepare(
      "INSERT INTO support_messages (thread_id, sender, body, created_at) VALUES (?, 'customer', ?, ?)",
    )
    .run(id, msgBody, nowIso);

  db.prepare(
    `UPDATE support_threads
     SET status = ?, unread_admin = unread_admin + 1, updated_at = ?
     WHERE id = ?`,
  ).run(nextStatus, nowIso, id);

  const msgRow = db
    .prepare("SELECT * FROM support_messages WHERE id = ?")
    .get(msgRes.lastInsertRowid) as Record<string, unknown>;
  const message = serializeMessage(msgRow);
  const thread = fetchThreadById(db, id)!;

  publishEvent({
    type: "support.message",
    scope: "both",
    threadId: id,
    orderId: thread.orderId ?? undefined,
    payload: { threadId: id, message, thread },
  });

  return NextResponse.json({ thread, message }, { status: 201 });
}
