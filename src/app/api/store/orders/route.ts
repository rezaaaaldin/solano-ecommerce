import type { SQLInputValue } from "node:sqlite";
import { NextResponse, type NextRequest } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { publishEvent } from "@/lib/events";
import { COURIERS, INDONESIA_CITIES } from "@/lib/indonesia-cities";
import {
  fetchOrderById,
  fetchOrdersWithItems,
  jsonError,
  readJson,
} from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const orderId = sp.get("orderId")?.trim() ?? "";
  const email = sp.get("email")?.trim().toLowerCase() ?? "";

  const db = getDb();

  if (orderId) {
    const where = email
      ? "WHERE UPPER(id) = UPPER(?) AND LOWER(customer_email) = ?"
      : "WHERE UPPER(id) = UPPER(?)";
    const params: SQLInputValue[] = email ? [orderId, email] : [orderId];
    return NextResponse.json({
      orders: fetchOrdersWithItems(db, where, params),
    });
  }

  if (email) {
    return NextResponse.json({
      orders: fetchOrdersWithItems(db, "WHERE LOWER(customer_email) = ?", [email]),
    });
  }

  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ orders: [] });
  }

  return NextResponse.json({
    orders: fetchOrdersWithItems(
      db,
      "WHERE customer_id = ? OR LOWER(customer_email) = ?",
      [session.userId, session.email.toLowerCase()],
    ),
  });
}

interface CheckoutItemInput {
  productId?: unknown;
  size?: unknown;
  qty?: unknown;
}

export async function POST(request: NextRequest) {
  const body = await readJson<{
    customerName?: unknown;
    customerEmail?: unknown;
    customerPhone?: unknown;
    cityId?: unknown;
    addressLine?: unknown;
    courierId?: unknown;
    paymentMethod?: unknown;
    fromTryon?: unknown;
    items?: unknown;
  }>(request);

  if (!body) return jsonError("Invalid JSON body", 400);

  const customerName =
    typeof body.customerName === "string" ? body.customerName.trim() : "";
  const customerEmail =
    typeof body.customerEmail === "string"
      ? body.customerEmail.trim().toLowerCase()
      : "";
  const customerPhone =
    typeof body.customerPhone === "string" ? body.customerPhone.trim() : "";
  const cityId = typeof body.cityId === "string" ? body.cityId.trim() : "";
  const addressLine =
    typeof body.addressLine === "string" ? body.addressLine.trim() : "";
  const courierId = typeof body.courierId === "string" ? body.courierId.trim() : "";
  const paymentMethod =
    typeof body.paymentMethod === "string" ? body.paymentMethod.trim() : "";
  const fromTryon = Boolean(body.fromTryon);

  if (
    !customerName ||
    !customerEmail ||
    !customerEmail.includes("@") ||
    !customerPhone ||
    !cityId ||
    !addressLine ||
    !courierId ||
    !paymentMethod
  ) {
    return jsonError("Lengkapi seluruh data pengiriman dan pembayaran", 400);
  }

  const city = INDONESIA_CITIES.find((c) => c.id === cityId);
  if (!city) {
    return jsonError("Kota tujuan tidak valid", 400);
  }

  const courier = COURIERS.find(
    (c) =>
      c.id === courierId.toLowerCase() ||
      c.name.toLowerCase() === courierId.toLowerCase(),
  );
  if (!courier) {
    return jsonError("Kurir tidak valid", 400);
  }
  if (courier.instantOnly && !city.supportsInstant) {
    return jsonError(
      `${courier.name} hanya tersedia untuk area Jabodetabek & Bandung`,
      400,
    );
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return jsonError("Keranjang belanja kosong", 400);
  }

  const parsedItems: Array<{ productId: string; size: string; qty: number }> = [];
  for (const raw of body.items as CheckoutItemInput[]) {
    if (!raw || typeof raw !== "object") {
      return jsonError("Format item pesanan tidak valid", 400);
    }
    const productId =
      typeof raw.productId === "string" ? raw.productId.trim() : "";
    const size = typeof raw.size === "string" ? raw.size.trim() : "";
    const qty = Number(raw.qty);
    if (!productId || !size || !Number.isInteger(qty) || qty < 1 || qty > 20) {
      return jsonError("Produk, ukuran, atau jumlah item tidak valid", 400);
    }
    parsedItems.push({ productId, size, qty });
  }

  const session = await getCustomerSession();
  const db = getDb();
  const now = new Date();
  const nowIso = now.toISOString();
  const todayStr = nowIso.slice(0, 10);

  let createdOrderId = "";

  try {
    db.exec("BEGIN IMMEDIATE");

    const loadedProducts = new Map<
      string,
      { row: Record<string, unknown>; sizes: Record<string, number> }
    >();

    let subtotalIdr = 0;
    const preparedLines: Array<{
      productId: string;
      productName: string;
      productImage: string;
      gender: string;
      category: string;
      size: string;
      qty: number;
      unitPriceIdr: number;
    }> = [];

    for (const item of parsedItems) {
      let cached = loadedProducts.get(item.productId);
      if (!cached) {
        const prodRow = db
          .prepare(
            "SELECT * FROM products WHERE (id = ? OR slug = ?) AND active = 1 LIMIT 1",
          )
          .get(item.productId, item.productId) as
          | Record<string, unknown>
          | undefined;
        if (!prodRow) {
          throw new Error(`Produk tidak ditemukan: ${item.productId}`);
        }
        const sizes = JSON.parse(String(prodRow.sizes_json || "{}")) as Record<
          string,
          number
        >;
        cached = { row: prodRow, sizes };
        loadedProducts.set(String(prodRow.id), cached);
        loadedProducts.set(String(prodRow.slug), cached);
      }

      const available = Number(cached.sizes[item.size] ?? -1);
      if (available < item.qty) {
        throw new Error(
          `Stok ${String(cached.row.name)} ukuran ${item.size} tidak mencukupi`,
        );
      }

      cached.sizes[item.size] = available - item.qty;
      const unitPriceIdr = Number(cached.row.price_idr);
      subtotalIdr += unitPriceIdr * item.qty;

      preparedLines.push({
        productId: String(cached.row.id),
        productName: String(cached.row.name),
        productImage: String(cached.row.image_url),
        gender: String(cached.row.gender),
        category: String(cached.row.category),
        size: item.size,
        qty: item.qty,
        unitPriceIdr,
      });
    }

    const updatedProductIds = new Set<string>();
    const updateStockStmt = db.prepare(
      "UPDATE products SET sizes_json = ? WHERE id = ?",
    );
    for (const entry of loadedProducts.values()) {
      const pid = String(entry.row.id);
      if (updatedProductIds.has(pid)) continue;
      updatedProductIds.add(pid);
      updateStockStmt.run(JSON.stringify(entry.sizes), pid);
    }

    const existingIds = db
      .prepare("SELECT id FROM orders WHERE id LIKE 'SLN-2026-%'")
      .all() as Array<{ id: string }>;
    let maxNum = 1000;
    for (const row of existingIds) {
      const n = Number(row.id.replace("SLN-2026-", ""));
      if (Number.isInteger(n) && n > maxNum) maxNum = n;
    }
    createdOrderId = `SLN-2026-${maxNum + 1}`;

    const shippingIdr =
      subtotalIdr >= 1_500_000 ? 0 : Math.round(city.baseShippingIdr * courier.multiplier);
    const totalIdr = subtotalIdr + shippingIdr;
    const lat = Number((city.lat + (Math.random() - 0.5) * 0.06).toFixed(5));
    const lng = Number((city.lng + (Math.random() - 0.5) * 0.06).toFixed(5));

    db.prepare(
      `INSERT INTO orders (
        id, customer_id, customer_name, customer_email, customer_phone,
        city_id, city_name, province, region, address_line, lat, lng,
        courier, shipping_idr, subtotal_idr, total_idr, payment_method,
        status, from_tryon, exchange_note, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, NULL, ?, ?)`,
    ).run(
      createdOrderId,
      session?.userId ?? null,
      customerName,
      customerEmail,
      customerPhone,
      city.id,
      city.city,
      city.province,
      city.region,
      addressLine,
      lat,
      lng,
      courier.name,
      shippingIdr,
      subtotalIdr,
      totalIdr,
      paymentMethod,
      fromTryon ? 1 : 0,
      nowIso,
      nowIso,
    );

    const insertItemStmt = db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, product_name, product_image, gender, category, size, qty, unit_price_idr
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const line of preparedLines) {
      insertItemStmt.run(
        createdOrderId,
        line.productId,
        line.productName,
        line.productImage,
        line.gender,
        line.category,
        line.size,
        line.qty,
        line.unitPriceIdr,
      );
    }

    const schedules = db
      .prepare(
        "SELECT id, title, parcel_count FROM courier_schedules WHERE schedule_date = ? AND kind = 'pickup' ORDER BY slot_hour ASC",
      )
      .all(todayStr) as Array<{ id: string; title: string; parcel_count: number }>;

    if (schedules.length > 0) {
      const isInstant = courier.id === "paxel" || courier.id === "gosend";
      const target =
        schedules.find((s) =>
          isInstant
            ? /paxel|gosend|same day/i.test(s.title)
            : /jne|sicepat/i.test(s.title),
        ) ?? schedules[0];
      const nextCount = Number(target.parcel_count) + 1;
      const nextTitle = target.title.replace(
        /•\s*\d+\s*paket/i,
        `• ${nextCount} paket`,
      );
      db.prepare(
        "UPDATE courier_schedules SET parcel_count = ?, title = ? WHERE id = ?",
      ).run(nextCount, nextTitle, target.id);
    }

    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore rollback errors
    }
    const msg = err instanceof Error ? err.message : "Gagal membuat pesanan";
    return jsonError(msg, 400);
  }

  const order = fetchOrderById(db, createdOrderId);
  if (!order) {
    return jsonError("Order creation failed", 500);
  }

  publishEvent({
    type: "order.created",
    scope: "both",
    orderId: order.id,
    payload: { order },
  });

  return NextResponse.json({ order }, { status: 201 });
}
