import type { SQLInputValue } from "node:sqlite";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  fetchThreadsWithMessages,
  jsonError,
  VALID_THREAD_STATUSES,
} from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const status = request.nextUrl.searchParams.get("status")?.trim() ?? "";
  const where: string[] = [];
  const params: SQLInputValue[] = [];

  if (status && status !== "all") {
    if (!(VALID_THREAD_STATUSES as readonly string[]).includes(status)) {
      return jsonError("Invalid thread status filter", 400);
    }
    where.push("status = ?");
    params.push(status);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const orderSql = `ORDER BY CASE status
    WHEN 'waiting' THEN 1
    WHEN 'in_progress' THEN 2
    WHEN 'approved' THEN 3
    ELSE 4
  END ASC, updated_at DESC`;

  const db = getDb();
  const threads = fetchThreadsWithMessages(db, whereSql, params, orderSql);
  return NextResponse.json({ threads });
}
