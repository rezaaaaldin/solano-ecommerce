import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }

  const db = getDb();
  const row = db
    .prepare(
      "SELECT id, email, name, city_id, phone FROM users WHERE id = ? AND role = 'customer'",
    )
    .get(session.userId) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ user: null });
  }

  return NextResponse.json({
    user: {
      id: String(row.id),
      email: String(row.email),
      name: String(row.name),
      cityId: row.city_id ? String(row.city_id) : null,
      phone: row.phone ? String(row.phone) : null,
    },
  });
}
