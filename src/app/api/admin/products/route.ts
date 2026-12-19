import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { publishEvent } from "@/lib/events";
import { serializeProduct } from "@/lib/serializers";
import { jsonError, readJson } from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function defaultSizesForCategory(category: string): Record<string, number> {
  if (category === "footwear") return { "36": 5, "37": 8, "38": 9, "39": 8, "40": 6, "41": 4 };
  return { XS: 6, S: 12, M: 12, L: 6 };
}

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM products ORDER BY featured DESC, rowid ASC")
    .all() as Record<string, unknown>[];

  return NextResponse.json({
    products: rows.map(serializeProduct),
  });
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const priceIdr = Math.round(Number(body.priceIdr));
  const gender = typeof body.gender === "string" && body.gender.trim() ? body.gender.trim() : "women";
  const category = typeof body.category === "string" ? body.category.trim() : "";

  if (!name) return jsonError("Nama produk wajib diisi", 400);
  if (!Number.isFinite(priceIdr) || priceIdr <= 0) {
    return jsonError("Harga produk harus lebih dari 0", 400);
  }
  if (!["men", "women", "unisex"].includes(gender)) {
    return jsonError("Gender produk tidak valid", 400);
  }
  if (!["tops", "bottoms", "footwear"].includes(category)) {
    return jsonError("Kategori produk harus tops, bottoms, atau footwear", 400);
  }

  let sizes: Record<string, number> = defaultSizesForCategory(category);
  if (body.sizes !== undefined) {
    if (
      !body.sizes ||
      typeof body.sizes !== "object" ||
      Array.isArray(body.sizes) ||
      Object.keys(body.sizes).length === 0
    ) {
      return jsonError("Format ukuran stok tidak valid", 400);
    }
    const parsedSizes: Record<string, number> = {};
    for (const [k, v] of Object.entries(body.sizes as Record<string, unknown>)) {
      const qty = Number(v);
      if (!k.trim() || !Number.isInteger(qty) || qty < 0) {
        return jsonError(`Stok untuk ukuran ${k} harus bilangan bulat >= 0`, 400);
      }
      parsedSizes[k.trim()] = qty;
    }
    sizes = parsedSizes;
  }

  const db = getDb();
  const baseSlug =
    typeof body.slug === "string" && body.slug.trim()
      ? slugify(body.slug.trim())
      : slugify(name) || `sol-${crypto.randomBytes(3).toString("hex")}`;

  const dup = db
    .prepare("SELECT id FROM products WHERE slug = ?")
    .get(baseSlug) as { id: string } | undefined;
  const slug = dup
    ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`
    : baseSlug;

  const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const subtitle =
    typeof body.subtitle === "string" && body.subtitle.trim()
      ? body.subtitle.trim()
      : "Drop 01 Streetwear";
  const description =
    typeof body.description === "string" && body.description.trim()
      ? body.description.trim()
      : `${name} — ${subtitle}`;
  const colorName =
    typeof body.colorName === "string" && body.colorName.trim()
      ? body.colorName.trim()
      : "Obsidian Black";
  const colorHex =
    typeof body.colorHex === "string" && body.colorHex.trim()
      ? body.colorHex.trim()
      : "#1E1F22";
  const fabricSpec =
    typeof body.fabricSpec === "string" && body.fabricSpec.trim()
      ? body.fabricSpec.trim()
      : "100% Heavy Combed Cotton";
  const fitNote =
    typeof body.fitNote === "string" && body.fitNote.trim()
      ? body.fitNote.trim()
      : "Boxy streetwear silhouette";
  const imageUrl =
    typeof body.imageUrl === "string" && body.imageUrl.trim()
      ? body.imageUrl.trim()
      : "/images/products/sol-top-01.jpg";
  const tryonLayerUrl =
    typeof body.tryonLayerUrl === "string" && body.tryonLayerUrl.trim()
      ? body.tryonLayerUrl.trim()
      : "/images/tryon/layers/female/sol-top-01.png";
  const defaultZ = category === "footwear" ? 10 : category === "bottoms" ? 20 : 30;
  const tryonFit =
    body.tryonFit && typeof body.tryonFit === "object" && !Array.isArray(body.tryonFit)
      ? body.tryonFit
      : { female: { layerUrl: tryonLayerUrl, zIndex: defaultZ, fitStyle: "Boxy" } };
  const featured = body.featured === true ? 1 : 0;
  const active = body.active === false ? 0 : 1;
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO products (
      id, slug, name, subtitle, description, gender, category, price_idr,
      color_name, color_hex, fabric_spec, fit_note, image_url, tryon_layer_url,
      tryon_fit_json, sizes_json, featured, active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    slug,
    name,
    subtitle,
    description,
    gender,
    category,
    priceIdr,
    colorName,
    colorHex,
    fabricSpec,
    fitNote,
    imageUrl,
    tryonLayerUrl,
    JSON.stringify(tryonFit),
    JSON.stringify(sizes),
    featured,
    active,
    createdAt,
  );

  const row = db
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(id) as Record<string, unknown>;
  const product = serializeProduct(row);

  publishEvent({
    type: "product.updated",
    scope: "both",
    payload: { product },
  });

  return NextResponse.json({ product }, { status: 201 });
}
