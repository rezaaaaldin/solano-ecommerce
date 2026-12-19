import { NextResponse, type NextRequest } from "next/server";
import { CUSTOMER_COOKIE, signSession, verifyPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { jsonError, readJson, setSessionCookie } from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await readJson<{ email?: unknown; password?: unknown }>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return jsonError("Email dan kata sandi wajib diisi", 400);
  }

  const db = getDb();
  const row = db
    .prepare(
      "SELECT id, email, password_hash, name, city_id, phone FROM users WHERE LOWER(email) = ? AND role = 'customer'",
    )
    .get(email) as Record<string, unknown> | undefined;

  if (!row || !verifyPassword(password, String(row.password_hash))) {
    return jsonError("Email atau kata sandi salah", 401);
  }

  const user = {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    cityId: row.city_id ? String(row.city_id) : null,
    phone: row.phone ? String(row.phone) : null,
  };

  const token = signSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: "customer",
  });

  const res = NextResponse.json({ user });
  setSessionCookie(res, CUSTOMER_COOKIE, token, request);
  return res;
}
