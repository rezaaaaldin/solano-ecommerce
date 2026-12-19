import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { serializeProduct } from "@/lib/serializers";
import { jsonError } from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const key = slug.trim();
  if (!key) return jsonError("Product slug is required", 400);

  const db = getDb();
  const row = db
    .prepare("SELECT * FROM products WHERE (slug = ? OR id = ?) AND active = 1 LIMIT 1")
    .get(key, key) as Record<string, unknown> | undefined;

  if (!row) {
    return jsonError("Product not found", 404);
  }

  return NextResponse.json({ product: serializeProduct(row) });
}
