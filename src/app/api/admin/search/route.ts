import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { serializeProduct } from "@/lib/serializers";
import {
  aggregateCustomers,
  fetchOrdersWithItems,
  fetchThreadsWithMessages,
  jsonError,
} from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const q = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";
  if (!q) {
    return NextResponse.json({
      orders: [],
      products: [],
      customers: [],
      threads: [],
    });
  }

  const db = getDb();
  const like = `%${q}%`;

  const orders = fetchOrdersWithItems(
    db,
    "WHERE LOWER(id) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_email) LIKE ? OR LOWER(city_name) LIKE ? OR LOWER(courier) LIKE ?",
    [like, like, like, like, like],
    "ORDER BY created_at DESC LIMIT 5",
  );

  const productRows = db
    .prepare(
      "SELECT * FROM products WHERE LOWER(name) LIKE ? OR LOWER(subtitle) LIKE ? OR LOWER(slug) LIKE ? OR LOWER(color_name) LIKE ? OR LOWER(category) LIKE ? ORDER BY featured DESC, rowid ASC LIMIT 5",
    )
    .all(like, like, like, like, like) as Record<string, unknown>[];
  const products = productRows.map(serializeProduct);

  const customers = aggregateCustomers(db)
    .filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.cityName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q),
    )
    .slice(0, 5);

  const threads = fetchThreadsWithMessages(
    db,
    "WHERE LOWER(customer_name) LIKE ? OR LOWER(COALESCE(customer_email, '')) LIKE ? OR LOWER(topic) LIKE ? OR LOWER(COALESCE(order_id, '')) LIKE ?",
    [like, like, like, like],
    "ORDER BY updated_at DESC LIMIT 5",
  );

  return NextResponse.json({
    orders,
    products,
    customers,
    threads,
  });
}
