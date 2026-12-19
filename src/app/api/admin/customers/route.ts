import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { aggregateCustomers, jsonError } from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const db = getDb();
  const customers = aggregateCustomers(db);
  return NextResponse.json({ customers });
}
