import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatHeroDateId } from "@/lib/format";
import type { OverviewMetricsDTO, ScheduleItemDTO } from "@/lib/types";
import {
  getTodayThresholdIso,
  jsonError,
  pickAvatarColor,
} from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const db = getDb();
  const now = new Date();
  const sinceTodayIso = getTodayThresholdIso();
  const todayStr = now.toISOString().slice(0, 10);

  const todayOrders = db
    .prepare(
      "SELECT id, total_idr, status, created_at FROM orders WHERE created_at >= ? ORDER BY created_at ASC",
    )
    .all(sinceTodayIso) as Array<{
    id: string;
    total_idr: number;
    status: string;
    created_at: string;
  }>;

  const ordersToday = todayOrders.length;
  const salesTodayIdr = todayOrders.reduce(
    (sum, o) => sum + (o.status !== "cancelled" ? Number(o.total_idr) : 0),
    0,
  );
  const fulfilledToday = todayOrders.filter((o) =>
    ["packed", "shipped", "delivered"].includes(o.status),
  ).length;
  const fulfillmentRatePct =
    ordersToday > 0 ? Math.round((fulfilledToday / ordersToday) * 100) : 100;

  const tryonRows = db
    .prepare("SELECT created_at FROM tryon_events WHERE created_at >= ?")
    .all(sinceTodayIso) as Array<{ created_at: string }>;
  const tryonLooksToday = tryonRows.length;

  const activeSupportRow = db
    .prepare(
      "SELECT COUNT(*) as c FROM support_threads WHERE status != 'resolved' OR updated_at >= ?",
    )
    .get(sinceTodayIso) as { c: number };
  const activeSupportToday = Number(activeSupportRow.c || 0);
  const supportAndLooksToday = tryonLooksToday + activeSupportToday;

  // 28-slot activity ticks across the last 10 hours
  const windowHours = 10;
  const windowStartMs = now.getTime() - windowHours * 3600_000;
  const slotSpanMs = (windowHours * 3600_000) / 28;
  const hourlyTicks = new Array<number>(28).fill(0);

  for (const t of tryonRows) {
    const ms = new Date(t.created_at).getTime();
    const idx = Math.max(0, Math.min(27, Math.floor((ms - windowStartMs) / slotSpanMs)));
    hourlyTicks[idx] += 1;
  }
  for (const o of todayOrders) {
    const ms = new Date(o.created_at).getTime();
    const idx = Math.max(0, Math.min(27, Math.floor((ms - windowStartMs) / slotSpanMs)));
    hourlyTicks[idx] += 2;
  }

  // 18-bar order value spectrum for the hero strip
  const recent18 = todayOrders.slice(-18);
  const maxOrderVal = recent18.reduce(
    (max, o) => Math.max(max, Number(o.total_idr)),
    1,
  );
  const orderSpectrum = recent18.map((o) =>
    Math.min(100, Math.max(18, Math.round((Number(o.total_idr) / maxOrderVal) * 100))),
  );
  while (orderSpectrum.length < 18) {
    orderSpectrum.unshift(16);
  }

  const supportAnsweredRow = db
    .prepare(
      `SELECT COUNT(DISTINCT t.id) as c
       FROM support_threads t
       WHERE t.first_response_sec IS NOT NULL
          OR EXISTS (
            SELECT 1 FROM support_messages m
            WHERE m.thread_id = t.id AND m.sender = 'admin'
          )`,
    )
    .get() as { c: number };
  const supportAnswered = Number(supportAnsweredRow.c || 0);

  // Top 4 threads needing attention
  const attentionRows = db
    .prepare(
      `SELECT t.id, t.customer_name, t.customer_email, t.order_id, t.topic, t.status, u.avatar_color
       FROM support_threads t
       LEFT JOIN users u ON LOWER(u.email) = LOWER(t.customer_email)
       ORDER BY CASE t.status
         WHEN 'waiting' THEN 1
         WHEN 'in_progress' THEN 2
         WHEN 'approved' THEN 3
         ELSE 4
       END ASC, t.updated_at DESC
       LIMIT 4`,
    )
    .all() as Array<{
    id: string;
    customer_name: string;
    customer_email: string | null;
    order_id: string | null;
    topic: string;
    status: "waiting" | "in_progress" | "approved" | "resolved";
    avatar_color: string | null;
  }>;

  const needsAttention: OverviewMetricsDTO["needsAttention"] = attentionRows.map(
    (r) => ({
      id: r.id,
      name: r.customer_name,
      subtitle: r.topic,
      status: r.status,
      kind: "thread",
      refId: r.id,
      avatarColor:
        r.avatar_color || pickAvatarColor(r.customer_email || r.customer_name),
      channel: r.order_id ? `Order ${r.order_id}` : "Live Chat",
    }),
  );

  // Response gauge
  const avgRespRow = db
    .prepare(
      "SELECT AVG(first_response_sec) as avg_sec FROM support_threads WHERE first_response_sec IS NOT NULL",
    )
    .get() as { avg_sec: number | null };
  const avgSeconds = Math.round(Number(avgRespRow.avg_sec ?? 52));

  const activeThreadsRow = db
    .prepare(
      "SELECT COUNT(*) as c FROM support_threads WHERE status IN ('waiting', 'in_progress')",
    )
    .get() as { c: number };
  const activeCount = Number(activeThreadsRow.c || 0);

  const participantRows = db
    .prepare(
      `SELECT DISTINCT t.customer_name, t.customer_email, u.avatar_color
       FROM support_threads t
       LEFT JOIN users u ON LOWER(u.email) = LOWER(t.customer_email)
       ORDER BY t.updated_at DESC
       LIMIT 4`,
    )
    .all() as Array<{
    customer_name: string;
    customer_email: string | null;
    avatar_color: string | null;
  }>;

  const participants = participantRows.map((p) => ({
    name: p.customer_name,
    color: p.avatar_color || pickAvatarColor(p.customer_email || p.customer_name),
  }));

  // Today's courier & restock schedule
  let scheduleRows = db
    .prepare(
      "SELECT * FROM courier_schedules WHERE schedule_date = ? ORDER BY slot_hour ASC",
    )
    .all(todayStr) as Record<string, unknown>[];

  if (scheduleRows.length === 0) {
    scheduleRows = db
      .prepare(
        `SELECT * FROM courier_schedules
         WHERE schedule_date = (SELECT MAX(schedule_date) FROM courier_schedules)
         ORDER BY slot_hour ASC`,
      )
      .all() as Record<string, unknown>[];
  }

  const todaySchedule: ScheduleItemDTO[] = scheduleRows.map((s) => ({
    id: String(s.id),
    title: String(s.title),
    timeLabel: String(s.time_label),
    slotHour: String(s.slot_hour),
    parcelCount: Number(s.parcel_count),
    kind: s.kind as ScheduleItemDTO["kind"],
    tone: s.tone as ScheduleItemDTO["tone"],
    scheduleDate: String(s.schedule_date),
  }));

  const totalParcelsToday = todaySchedule.reduce(
    (sum, s) => sum + s.parcelCount,
    0,
  );

  // Badges
  const unreadRow = db
    .prepare("SELECT COUNT(*) as c FROM support_threads WHERE unread_admin > 0")
    .get() as { c: number };
  const pendingRow = db
    .prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'pending'")
    .get() as { c: number };
  const productSizesRows = db
    .prepare("SELECT sizes_json FROM products WHERE active = 1")
    .all() as Array<{ sizes_json: string }>;

  let lowStockCount = 0;
  for (const pr of productSizesRows) {
    const sizes = JSON.parse(pr.sizes_json || "{}") as Record<string, number>;
    const total = Object.values(sizes).reduce((acc, n) => acc + Number(n || 0), 0);
    if (total <= 12) lowStockCount += 1;
  }

  const payload: OverviewMetricsDTO = {
    hero: {
      supportAndLooksToday,
      ordersToday,
      tryonLooksToday,
      activeSupportToday,
      hourlyTicks,
      orderSpectrum,
      dateLabel: formatHeroDateId(now),
      subtitle: `Memantau ${ordersToday} pesanan & ${tryonLooksToday} virtual try-on hari ini`,
    },
    kpis: {
      salesTodayIdr,
      ordersToday,
      supportAnswered,
      fulfillmentRatePct,
    },
    needsAttention,
    responseGauge: {
      avgSeconds,
      activeCount,
      participants,
    },
    todaySchedule,
    totalParcelsToday,
    badges: {
      unreadInbox: Number(unreadRow.c || 0),
      pendingOrders: Number(pendingRow.c || 0),
      lowStockCount,
    },
  };

  return NextResponse.json(payload);
}
