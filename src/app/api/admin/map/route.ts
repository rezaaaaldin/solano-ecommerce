import type { SQLInputValue } from "node:sqlite";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { findCityById } from "@/lib/indonesia-cities";
import type {
  CityClusterDTO,
  GeoMapResponseDTO,
  GeoOrderPointDTO,
} from "@/lib/types";
import {
  getTodayThresholdIso,
  jsonError,
  VALID_ORDER_STATUSES,
} from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const sp = request.nextUrl.searchParams;
  const range = sp.get("range")?.trim() || "all";
  const month = sp.get("month")?.trim() || "";
  const status = sp.get("status")?.trim() || "all";
  const gender = sp.get("gender")?.trim() || "all";
  const category = sp.get("category")?.trim() || "all";

  const db = getDb();
  const sinceTodayIso = getTodayThresholdIso();

  const monthRows = db
    .prepare("SELECT DISTINCT substr(created_at, 1, 7) AS ym FROM orders ORDER BY ym DESC")
    .all() as Array<{ ym: string }>;
  const availableMonths = monthRows.map((r) => r.ym).filter(Boolean);

  const where: string[] = [];
  const params: SQLInputValue[] = [];

  if (month) {
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return jsonError("Invalid month format (expected YYYY-MM)", 400);
    }
    where.push("substr(o.created_at, 1, 7) = ?");
    params.push(month);
  } else if (range === "today") {
    where.push("o.created_at >= ?");
    params.push(sinceTodayIso);
  } else if (range === "7d") {
    where.push("o.created_at >= ?");
    params.push(new Date(Date.now() - 7 * 86400_000).toISOString());
  } else if (range === "30d") {
    where.push("o.created_at >= ?");
    params.push(new Date(Date.now() - 30 * 86400_000).toISOString());
  }

  if (status && status !== "all") {
    if (!(VALID_ORDER_STATUSES as readonly string[]).includes(status)) {
      return jsonError("Invalid status filter", 400);
    }
    where.push("o.status = ?");
    params.push(status);
  }

  if (gender && gender !== "all") {
    if (!["men", "women", "unisex"].includes(gender)) {
      return jsonError("Invalid gender filter", 400);
    }
    where.push(
      "EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.gender = ?)",
    );
    params.push(gender);
  }

  if (category && category !== "all") {
    if (!["tops", "bottoms", "footwear"].includes(category)) {
      return jsonError("Invalid category filter", 400);
    }
    where.push(
      "EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.category = ?)",
    );
    params.push(category);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const orderRows = db
    .prepare(
      `SELECT o.id, o.customer_name, o.city_id, o.city_name, o.province, o.region,
              o.lat, o.lng, o.total_idr, o.status, o.courier, o.created_at
       FROM orders o
       ${whereSql}
       ORDER BY o.created_at DESC`,
    )
    .all(...params) as Array<Record<string, unknown>>;

  const itemMetaByOrder = new Map<
    string,
    { genders: Set<string>; itemCount: number }
  >();

  if (orderRows.length > 0) {
    const orderIds = orderRows.map((r) => String(r.id));
    const placeholders = orderIds.map(() => "?").join(", ");
    const itemRows = db
      .prepare(
        `SELECT order_id, gender, qty FROM order_items WHERE order_id IN (${placeholders})`,
      )
      .all(...orderIds) as Array<{
      order_id: string;
      gender: string;
      qty: number;
    }>;

    for (const ir of itemRows) {
      let entry = itemMetaByOrder.get(ir.order_id);
      if (!entry) {
        entry = { genders: new Set<string>(), itemCount: 0 };
        itemMetaByOrder.set(ir.order_id, entry);
      }
      entry.genders.add(ir.gender);
      entry.itemCount += Number(ir.qty || 1);
    }
  }

  const clusterMap = new Map<string, CityClusterDTO>();
  const points: GeoOrderPointDTO[] = [];
  let totalRevenueIdr = 0;
  let todayOrders = 0;

  for (const row of orderRows) {
    const id = String(row.id);
    const cityId = String(row.city_id);
    const createdAt = String(row.created_at);
    const totalIdr = Number(row.total_idr);
    const isToday = createdAt >= sinceTodayIso;
    const meta = itemMetaByOrder.get(id);

    const point: GeoOrderPointDTO = {
      id,
      customerName: String(row.customer_name),
      cityId,
      cityName: String(row.city_name),
      province: String(row.province),
      region: String(row.region),
      lat: Number(row.lat),
      lng: Number(row.lng),
      totalIdr,
      status: String(row.status),
      courier: String(row.courier),
      genders: meta ? Array.from(meta.genders) : [],
      itemCount: meta ? meta.itemCount : 0,
      createdAt,
      isToday,
    };
    points.push(point);

    totalRevenueIdr += totalIdr;
    if (isToday) todayOrders += 1;

    let cluster = clusterMap.get(cityId);
    if (!cluster) {
      const cityInfo = findCityById(cityId);
      cluster = {
        cityId,
        cityName: cityInfo.city,
        province: cityInfo.province,
        region: cityInfo.region,
        lat: cityInfo.lat,
        lng: cityInfo.lng,
        orderCount: 0,
        revenueIdr: 0,
        todayCount: 0,
      };
      clusterMap.set(cityId, cluster);
    }
    cluster.orderCount += 1;
    cluster.revenueIdr += totalIdr;
    if (isToday) cluster.todayCount += 1;
  }

  const clusters = Array.from(clusterMap.values());
  const topCities = [...clusters]
    .sort((a, b) => b.orderCount - a.orderCount || b.revenueIdr - a.revenueIdr)
    .slice(0, 10);

  const response: GeoMapResponseDTO = {
    points,
    clusters,
    topCities,
    availableMonths,
    summary: {
      totalOrders: points.length,
      totalRevenueIdr,
      activeCities: clusters.length,
      todayOrders,
    },
  };

  return NextResponse.json(response);
}
