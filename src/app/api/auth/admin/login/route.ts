import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, signSession, verifyPassword } from "@/lib/auth";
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
      "SELECT id, email, password_hash, name FROM users WHERE LOWER(email) = ? AND role = 'admin'",
    )
    .get(email) as Record<string, unknown> | undefined;

  if (!row || !verifyPassword(password, String(row.password_hash))) {
    return jsonError("Kredensial admin tidak valid", 401);
  }

  const admin = {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
  };

  const token = signSession({
    userId: admin.id,
    email: admin.email,
    name: admin.name,
    role: "admin",
  });

  const res = NextResponse.json({ admin });
  setSessionCookie(res, ADMIN_COOKIE, token, request);
  return res;
}
