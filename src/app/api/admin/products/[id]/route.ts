import type { SQLInputValue } from "node:sqlite";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { publishEvent } from "@/lib/events";
import { serializeProduct } from "@/lib/serializers";
import { jsonError, readJson } from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM products WHERE id = ? OR slug = ? LIMIT 1")
    .get(id, id) as Record<string, unknown> | undefined;

  if (!existing) return jsonError("Product not found", 404);

  const updates: string[] = [];
  const params: SQLInputValue[] = [];

  if (body.priceIdr !== undefined) {
    const price = Math.round(Number(body.priceIdr));
    if (!Number.isFinite(price) || price <= 0) {
      return jsonError("Harga produk harus lebih dari 0", 400);
    }
    updates.push("price_idr = ?");
    params.push(price);
  }

  if (body.sizes !== undefined) {
    if (
      !body.sizes ||
      typeof body.sizes !== "object" ||
      Array.isArray(body.sizes) ||
      Object.keys(body.sizes).length === 0
    ) {
      return jsonError("Format ukuran stok tidak valid", 400);
    }
    const cleanSizes: Record<string, number> = {};
    for (const [k, v] of Object.entries(body.sizes as Record<string, unknown>)) {
      const qty = Number(v);
      if (!k.trim() || !Number.isInteger(qty) || qty < 0) {
        return jsonError(`Stok ukuran ${k} harus bilangan bulat >= 0`, 400);
      }
      cleanSizes[k.trim()] = qty;
    }
    updates.push("sizes_json = ?");
    params.push(JSON.stringify(cleanSizes));
  }

  if (body.active !== undefined) {
    if (typeof body.active !== "boolean") {
      return jsonError("active harus boolean", 400);
    }
    updates.push("active = ?");
    params.push(body.active ? 1 : 0);
  }

  if (body.featured !== undefined) {
    if (typeof body.featured !== "boolean") {
      return jsonError("featured harus boolean", 400);
    }
    updates.push("featured = ?");
    params.push(body.featured ? 1 : 0);
  }

  const textFields: Array<[string, string]> = [
    ["name", "name"],
    ["subtitle", "subtitle"],
    ["description", "description"],
    ["colorName", "color_name"],
    ["colorHex", "color_hex"],
    ["fabricSpec", "fabric_spec"],
    ["fitNote", "fit_note"],
  ];

  for (const [prop, col] of textFields) {
    if (body[prop] !== undefined) {
      const val = typeof body[prop] === "string" ? body[prop].trim() : "";
      if (!val) {
        return jsonError(`${prop} tidak boleh kosong`, 400);
      }
      updates.push(`${col} = ?`);
      params.push(val);
    }
  }

  if (updates.length === 0) {
    return jsonError("Tidak ada perubahan yang dikirim", 400);
  }

  const prodId = String(existing.id);
  params.push(prodId);
  db.prepare(`UPDATE products SET ${updates.join(", ")} WHERE id = ?`).run(
    ...params,
  );

  const row = db
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(prodId) as Record<string, unknown>;
  const product = serializeProduct(row);

  publishEvent({
    type: "product.updated",
    scope: "both",
    payload: { product },
  });

  return NextResponse.json({ product });
}
