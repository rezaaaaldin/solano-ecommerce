import { NextResponse, type NextRequest } from "next/server";
import { CUSTOMER_COOKIE } from "@/lib/auth";
import { clearSessionCookie } from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res, CUSTOMER_COOKIE, request);
  return res;
}
