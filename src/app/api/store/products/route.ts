import type { SQLInputValue } from "node:sqlite";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { serializeProduct } from "@/lib/serializers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const gender = sp.get("gender")?.trim().toLowerCase() ?? "";
  const forModel = sp.get("forModel")?.trim().toLowerCase() ?? "";
  const forTryOn = sp.get("forTryOn") === "1" || sp.get("forTryOn") === "true";
  const category = sp.get("category")?.trim().toLowerCase() ?? "";
  const featured = sp.get("featured");
  const q = sp.get("q")?.trim().toLowerCase() ?? "";
  const includeInactive =
    sp.get("includeInactive") === "1" || sp.get("includeInactive") === "true";

  const where: string[] = [];
  const params: SQLInputValue[] = [];

  if (!includeInactive) {
    where.push("active = 1");
  }

  if (forModel === "male") {
    where.push("gender IN ('men', 'unisex')");
  } else if (forModel === "female") {
    where.push("gender IN ('women', 'unisex')");
  } else if (gender === "men" || gender === "women" || gender === "unisex") {
    if (forTryOn && (gender === "men" || gender === "women")) {
      where.push("gender IN (?, 'unisex')");
      params.push(gender);
    } else {
      where.push("gender = ?");
      params.push(gender);
    }
  }

  if (
    category === "tops" ||
    category === "bottoms" ||
    category === "footwear"
  ) {
    where.push("category = ?");
    params.push(category);
  }

  if (featured === "1" || featured === "true") {
    where.push("featured = 1");
  }

  if (q) {
    const like = `%${q}%`;
    where.push(
      "(LOWER(name) LIKE ? OR LOWER(subtitle) LIKE ? OR LOWER(color_name) LIKE ? OR LOWER(description) LIKE ?)",
    );
    params.push(like, like, like, like);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM products ${whereSql} ORDER BY featured DESC, rowid ASC`)
    .all(...params) as Record<string, unknown>[];

  return NextResponse.json({
    products: rows.map(serializeProduct),
  });
}
