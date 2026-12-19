import type { SQLInputValue } from "node:sqlite";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  fetchOrdersWithItems,
  jsonError,
  VALID_ORDER_STATUSES,
} from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const sp = request.nextUrl.searchParams;
  const status = sp.get("status")?.trim() ?? "";
  const q = sp.get("q")?.trim().toLowerCase() ?? "";
  const rawLimit = Number(sp.get("limit") ?? 100);
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(500, Math.round(rawLimit)))
    : 100;

  const where: string[] = [];
  const params: SQLInputValue[] = [];

  if (status && status !== "all") {
    if (!(VALID_ORDER_STATUSES as readonly string[]).includes(status)) {
      return jsonError("Invalid order status filter", 400);
    }
    where.push("status = ?");
    params.push(status);
  }

  if (q) {
    const like = `%${q}%`;
    where.push(
      "(LOWER(id) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_email) LIKE ? OR LOWER(city_name) LIKE ? OR LOWER(courier) LIKE ?)",
    );
    params.push(like, like, like, like, like);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const db = getDb();
  const orders = fetchOrdersWithItems(
    db,
    whereSql,
    params,
    `ORDER BY created_at DESC LIMIT ${limit}`,
  );

  return NextResponse.json({ orders });
}
