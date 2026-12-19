import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { publishEvent } from "@/lib/events";
import { formatIdr, ORDER_STATUS_META } from "@/lib/format";
import { COURIERS, INDONESIA_CITIES } from "@/lib/indonesia-cities";
import { serializeMessage } from "@/lib/serializers";
import {
  fetchOrdersWithItems,
  fetchThreadById,
  fetchThreadsWithMessages,
  jsonError,
  readJson,
} from "@/app/api/_lib/helpers";
import type { SupportMessageDTO } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const VALID_QUICK_ACTIONS = [
  "track_order",
  "size_guide",
  "request_exchange",
  "shipping_faq",
  "live_chat",
] as const;

type QuickAction = (typeof VALID_QUICK_ACTIONS)[number];

function buildSizeGuideReply(): string {
  return [
    "Panduan Ukuran SOLANO (Boxy Streetwear Fit):",
    "• Tops / Hoodie / Jacket (Pria & Unisex): S (160–168cm / 50–60kg, LD 112cm), M (168–175cm / 60–72kg, LD 118cm), L (175–182cm / 72–84kg, LD 124cm), XL (180cm+ / 84kg+, LD 130cm).",
    "• Wanita (Cropped / Skirt): XS (152–160cm / 42–50kg, Pinggang 62–66cm), S (158–166cm / 48–56kg, Pinggang 66–70cm), M (164–172cm / 56–64kg, Pinggang 70–75cm), L (168cm+ / 64kg+, Pinggang 75–80cm).",
    "• Footwear: True to size EU 38–44. Jika ragu antara dua ukuran pada atasan boxy, pilih ukuran normal untuk siluet relaxed.",
  ].join("\n");
}

function buildShippingFaqReply(
  schedules: Array<{ title: string; time_label: string }>,
): string {
  const jktRate = INDONESIA_CITIES.find((c) => c.id === "jaksel")?.baseShippingIdr ?? 15000;
  const bdgRate = INDONESIA_CITIES.find((c) => c.id === "bandung")?.baseShippingIdr ?? 18000;
  const sbyRate = INDONESIA_CITIES.find((c) => c.id === "surabaya")?.baseShippingIdr ?? 24000;
  const courierLines = COURIERS.map((c) => {
    const note = c.instantOnly ? "Khusus Jabodetabek & Bandung" : "Seluruh Indonesia";
    return `• ${c.name} (${c.etaBoost || "2–5 hari"}) — ${note}`;
  });
  const pickupLines =
    schedules.length > 0
      ? schedules.map((s) => `${s.time_label}: ${s.title}`).join(" | ")
      : "Batch pickup reguler 14:30 WIB & Same Day 15:00 WIB";

  return [
    "Informasi Pengiriman & Kurir SOLANO:",
    ...courierLines,
    `Tarif dasar mulai ${formatIdr(jktRate)} (Jakarta), ${formatIdr(bdgRate)} (Bandung), ${formatIdr(sbyRate)} (Surabaya).`,
    `Jadwal pickup hari ini: ${pickupLines}.`,
  ].join("\n");
}

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("sessionId")?.trim() ?? "";
  const db = getDb();

  if (sessionId) {
    return NextResponse.json({
      threads: fetchThreadsWithMessages(
        db,
        "WHERE customer_session_id = ?",
        [sessionId],
      ),
    });
  }

  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ threads: [] });
  }

  return NextResponse.json({
    threads: fetchThreadsWithMessages(
      db,
      "WHERE LOWER(customer_email) = ?",
      [session.email.toLowerCase()],
    ),
  });
}

export async function POST(request: NextRequest) {
  const body = await readJson<{
    sessionId?: unknown;
    customerName?: unknown;
    customerEmail?: unknown;
    orderId?: unknown;
    topic?: unknown;
    quickAction?: unknown;
    message?: unknown;
  }>(request);

  if (!body) return jsonError("Invalid JSON body", 400);

  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  if (!sessionId) {
    return jsonError("sessionId is required", 400);
  }

  const rawAction = typeof body.quickAction === "string" ? body.quickAction.trim() : "";
  let quickAction: QuickAction | null = null;
  if (rawAction) {
    if (!(VALID_QUICK_ACTIONS as readonly string[]).includes(rawAction)) {
      return jsonError("quickAction tidak valid", 400);
    }
    quickAction = rawAction as QuickAction;
  }

  const messageText = typeof body.message === "string" ? body.message.trim() : "";
  if (!quickAction && !messageText) {
    return jsonError("quickAction atau message wajib diisi", 400);
  }

  const customerSession = await getCustomerSession();
  const customerName =
    (typeof body.customerName === "string" && body.customerName.trim()) ||
    customerSession?.name ||
    "Pelanggan SOLANO";
  const customerEmail =
    (typeof body.customerEmail === "string" && body.customerEmail.trim().toLowerCase()) ||
    customerSession?.email ||
    null;
  const orderIdInput =
    typeof body.orderId === "string" && body.orderId.trim()
      ? body.orderId.trim().toUpperCase()
      : null;

  const topicMap: Record<QuickAction, string> = {
    track_order: orderIdInput ? `Lacak Order ${orderIdInput}` : "Lacak Pesanan",
    size_guide: "Panduan Ukuran",
    request_exchange: "Tukar Size",
    shipping_faq: "Info Pengiriman",
    live_chat: "Live Support",
  };

  const topic =
    (typeof body.topic === "string" && body.topic.trim()) ||
    (quickAction ? topicMap[quickAction] : "Live Support");

  const db = getDb();
  const nowIso = new Date().toISOString();

  let assistantReply: string | null = null;
  let resolvedOrderId = orderIdInput;

  if (quickAction === "track_order") {
    let matchedOrders = orderIdInput
      ? fetchOrdersWithItems(db, "WHERE UPPER(id) = ?", [orderIdInput], "LIMIT 1")
      : [];
    if (matchedOrders.length === 0 && customerEmail) {
      matchedOrders = fetchOrdersWithItems(
        db,
        "WHERE LOWER(customer_email) = ?",
        [customerEmail],
        "ORDER BY created_at DESC LIMIT 1",
      );
    }
    const order = matchedOrders[0];
    if (order) {
      resolvedOrderId = order.id;
      const statusLabel = ORDER_STATUS_META[order.status]?.label ?? order.status;
      const itemSummary = order.items
        .map((it) => `${it.productName} (${it.size} ×${it.qty})`)
        .join(", ");
      assistantReply = `Pesanan ${order.id} saat ini berstatus "${statusLabel}" via ${order.courier} tujuan ${order.cityName}, ${order.province}. Total: ${formatIdr(order.totalIdr)}. Item: ${itemSummary}.`;
    } else {
      assistantReply =
        "Kami belum menemukan pesanan dengan nomor atau email tersebut. Balas dengan nomor order (contoh: SLN-2026-1001) atau email checkout Anda agar dapat kami bantu cek.";
    }
  } else if (quickAction === "size_guide") {
    assistantReply = buildSizeGuideReply();
  } else if (quickAction === "shipping_faq") {
    const todayStr = nowIso.slice(0, 10);
    const schedules = db
      .prepare(
        "SELECT title, time_label FROM courier_schedules WHERE schedule_date = ? ORDER BY slot_hour ASC",
      )
      .all(todayStr) as Array<{ title: string; time_label: string }>;
    assistantReply = buildShippingFaqReply(schedules);
  } else if (quickAction === "request_exchange") {
    assistantReply = resolvedOrderId
      ? `Halo ${customerName}! Permintaan Tukar Size untuk pesanan ${resolvedOrderId} telah dibuka. Tulis produk dan ukuran pengganti yang Anda inginkan agar tim admin kami segera memprosesnya.`
      : `Halo ${customerName}! Silakan tuliskan nomor pesanan (SLN-2026-XXXX) serta detail produk dan ukuran pengganti yang Anda inginkan. Tim ops kami akan segera merespons.`;
  }

  const needsAdminAttention =
    quickAction === "request_exchange" ||
    quickAction === "live_chat" ||
    Boolean(messageText);

  let threadId = "";
  let isNew = false;
  const insertedMessages: SupportMessageDTO[] = [];

  try {
    db.exec("BEGIN IMMEDIATE");

    const existing = db
      .prepare(
        `SELECT id, status, order_id FROM support_threads
         WHERE customer_session_id = ?
         ORDER BY updated_at DESC LIMIT 1`,
      )
      .get(sessionId) as
      | { id: string; status: string; order_id: string | null }
      | undefined;

    if (existing) {
      threadId = existing.id;
      const nextStatus = needsAdminAttention
        ? existing.status === "in_progress"
          ? "in_progress"
          : "waiting"
        : existing.status;

      db.prepare(
        `UPDATE support_threads
         SET status = ?,
             unread_admin = unread_admin + ?,
             order_id = COALESCE(order_id, ?),
             customer_name = COALESCE(NULLIF(?, 'Pelanggan SOLANO'), customer_name),
             customer_email = COALESCE(?, customer_email),
             updated_at = ?
         WHERE id = ?`,
      ).run(
        nextStatus,
        needsAdminAttention ? 1 : 0,
        resolvedOrderId,
        customerName,
        customerEmail,
        nowIso,
        threadId,
      );
    } else {
      isNew = true;
      threadId = `thr-${crypto.randomUUID().slice(0, 8)}`;
      const initialStatus = needsAdminAttention ? "waiting" : "resolved";
      db.prepare(
        `INSERT INTO support_threads (
          id, customer_session_id, customer_name, customer_email, order_id,
          topic, status, unread_admin, unread_customer, first_response_sec, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?)`,
      ).run(
        threadId,
        sessionId,
        customerName,
        customerEmail,
        resolvedOrderId,
        topic,
        initialStatus,
        needsAdminAttention ? 1 : 0,
        nowIso,
        nowIso,
      );
    }

    const insertMsgStmt = db.prepare(
      "INSERT INTO support_messages (thread_id, sender, body, created_at) VALUES (?, ?, ?, ?)",
    );

    if (assistantReply) {
      const res = insertMsgStmt.run(threadId, "assistant", assistantReply, nowIso);
      const row = db
        .prepare("SELECT * FROM support_messages WHERE id = ?")
        .get(res.lastInsertRowid) as Record<string, unknown>;
      insertedMessages.push(serializeMessage(row));
    }

    if (messageText) {
      const msgIso = new Date(Date.now() + 5).toISOString();
      const res = insertMsgStmt.run(threadId, "customer", messageText, msgIso);
      const row = db
        .prepare("SELECT * FROM support_messages WHERE id = ?")
        .get(res.lastInsertRowid) as Record<string, unknown>;
      insertedMessages.push(serializeMessage(row));
    } else if (quickAction === "live_chat") {
      const promptMsg =
        "Terhubung dengan Live Support SOLANO. Silakan ketik pertanyaan Anda — tim kami membalas dalam ±1 menit.";
      const res = insertMsgStmt.run(threadId, "assistant", promptMsg, nowIso);
      const row = db
        .prepare("SELECT * FROM support_messages WHERE id = ?")
        .get(res.lastInsertRowid) as Record<string, unknown>;
      insertedMessages.push(serializeMessage(row));
    }

    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore
    }
    const msg = err instanceof Error ? err.message : "Gagal memproses pesan support";
    return jsonError(msg, 500);
  }

  const thread = fetchThreadById(db, threadId)!;
  const lastInserted = insertedMessages[insertedMessages.length - 1];

  if (lastInserted) {
    publishEvent({
      type: "support.message",
      scope: needsAdminAttention ? "both" : "customer",
      threadId,
      orderId: thread.orderId ?? undefined,
      payload: { threadId, message: lastInserted, thread },
    });
  }

  return NextResponse.json({ thread }, { status: isNew ? 201 : 200 });
}
