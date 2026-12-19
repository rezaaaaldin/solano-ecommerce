import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { publishEvent } from "@/lib/events";
import { jsonError, readJson } from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("sessionId")?.trim() ?? "";
  if (!sessionId) {
    return NextResponse.json({ savedLooks: [] });
  }

  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM saved_looks WHERE customer_session_id = ? ORDER BY created_at DESC",
    )
    .all(sessionId) as Record<string, unknown>[];

  const savedLooks = rows.map((row) => ({
    id: String(row.id),
    customerSessionId: String(row.customer_session_id),
    name: String(row.name),
    modelGender: String(row.model_gender),
    items: JSON.parse(String(row.items_json || "[]")),
    createdAt: String(row.created_at),
  }));

  return NextResponse.json({ savedLooks });
}

export async function POST(request: NextRequest) {
  const body = await readJson<{
    action?: unknown;
    modelGender?: unknown;
    items?: unknown;
    addedToCart?: unknown;
    sessionId?: unknown;
    name?: unknown;
  }>(request);

  if (!body) return jsonError("Invalid JSON body", 400);

  const action = body.action;
  const modelGender =
    body.modelGender === "male" || body.modelGender === "female"
      ? body.modelGender
      : null;

  if (action !== "event" && action !== "save") {
    return jsonError("Action must be 'event' or 'save'", 400);
  }
  if (!modelGender) {
    return jsonError("modelGender must be 'male' or 'female'", 400);
  }
  if (
    !body.items ||
    (Array.isArray(body.items) && body.items.length === 0) ||
    (!Array.isArray(body.items) && typeof body.items !== "object")
  ) {
    return jsonError("items is required", 400);
  }

  const db = getDb();
  const nowIso = new Date().toISOString();
  const itemsJson = JSON.stringify(body.items);

  if (action === "event") {
    const addedToCart = Boolean(body.addedToCart);
    const res = db
      .prepare(
        "INSERT INTO tryon_events (model_gender, items_json, added_to_cart, created_at) VALUES (?, ?, ?, ?)",
      )
      .run(modelGender, itemsJson, addedToCart ? 1 : 0, nowIso);

    publishEvent({
      type: "tryon.created",
      scope: "admin",
      payload: {
        id: Number(res.lastInsertRowid),
        modelGender,
        items: body.items,
        addedToCart,
      },
    });

    return NextResponse.json(
      { ok: true, id: Number(res.lastInsertRowid) },
      { status: 201 },
    );
  }

  const sessionId =
    typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  if (!sessionId) {
    return jsonError("sessionId is required to save a look", 400);
  }

  const name =
    typeof body.name === "string" && body.name.trim()
      ? body.name.trim()
      : "SOLANO Look";
  const id = `look-${crypto.randomUUID().slice(0, 8)}`;

  db.prepare(
    "INSERT INTO saved_looks (id, customer_session_id, name, model_gender, items_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(id, sessionId, name, modelGender, itemsJson, nowIso);

  return NextResponse.json(
    {
      look: {
        id,
        customerSessionId: sessionId,
        name,
        modelGender,
        items: body.items,
        createdAt: nowIso,
      },
    },
    { status: 201 },
  );
}

export async function DELETE(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const id = sp.get("id")?.trim() ?? "";
  const sessionId = sp.get("sessionId")?.trim() ?? "";

  if (!id || !sessionId) {
    return jsonError("id and sessionId are required", 400);
  }

  const db = getDb();
  const res = db
    .prepare("DELETE FROM saved_looks WHERE id = ? AND customer_session_id = ?")
    .run(id, sessionId);

  if (Number(res.changes) === 0) {
    return jsonError("Saved look not found", 404);
  }

  return NextResponse.json({ ok: true });
}
