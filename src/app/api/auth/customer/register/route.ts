import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { CUSTOMER_COOKIE, hashPassword, signSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { INDONESIA_CITIES } from "@/lib/indonesia-cities";
import {
  jsonError,
  pickAvatarColor,
  readJson,
  setSessionCookie,
} from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await readJson<{
    name?: unknown;
    email?: unknown;
    password?: unknown;
    cityId?: unknown;
    phone?: unknown;
  }>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const rawCityId = typeof body.cityId === "string" ? body.cityId.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() || null : null;

  if (!name || !email || !email.includes("@")) {
    return jsonError("Nama dan email yang valid wajib diisi", 400);
  }
  if (password.length < 6) {
    return jsonError("Kata sandi minimal 6 karakter", 400);
  }

  let cityId: string | null = null;
  if (rawCityId) {
    if (!INDONESIA_CITIES.some((c) => c.id === rawCityId)) {
      return jsonError("Kota tidak ditemukan", 400);
    }
    cityId = rawCityId;
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM users WHERE LOWER(email) = ?")
    .get(email) as { id: string } | undefined;

  if (existing) {
    return jsonError("Email sudah terdaftar", 409);
  }

  const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
  const passwordHash = hashPassword(password);
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO users (id, email, password_hash, name, role, city_id, phone, avatar_color, created_at)
     VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, ?)`,
  ).run(
    id,
    email,
    passwordHash,
    name,
    cityId,
    phone,
    pickAvatarColor(email),
    createdAt,
  );

  const user = { id, email, name, cityId, phone };
  const token = signSession({
    userId: id,
    email,
    name,
    role: "customer",
  });

  const res = NextResponse.json({ user }, { status: 201 });
  setSessionCookie(res, CUSTOMER_COOKIE, token, request);
  return res;
}
