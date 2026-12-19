import type { NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { subscribeEvents, type SolanoEvent } from "@/lib/events";
import type { SupportThreadDTO } from "@/lib/types";
import { jsonError } from "@/app/api/_lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const rawScope = sp.get("scope")?.trim() || "customer";

  if (rawScope !== "admin" && rawScope !== "customer") {
    return jsonError("Invalid scope (expected 'admin' or 'customer')", 400);
  }

  if (rawScope === "admin") {
    const admin = await getAdminSession();
    if (!admin) return jsonError("Unauthorized", 401);
  }

  const sessionId = sp.get("sessionId")?.trim() || "";
  const encoder = new TextEncoder();

  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const safeEnqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };

      const onEvent = (event: SolanoEvent) => {
        if (event.scope !== rawScope && event.scope !== "both") {
          return;
        }
        if (
          rawScope === "customer" &&
          sessionId &&
          event.type.startsWith("support.")
        ) {
          const thread = event.payload?.thread as SupportThreadDTO | undefined;
          if (thread?.customerSessionId && thread.customerSessionId !== sessionId) {
            return;
          }
        }
        safeEnqueue(`data: ${JSON.stringify(event)}\n\n`);
      };

      const unsubscribe = subscribeEvents(onEvent);
      const timer = setInterval(() => {
        safeEnqueue(": ping\n\n");
      }, 25_000);

      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(timer);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      request.signal.addEventListener("abort", cleanup, { once: true });
      safeEnqueue(": connected\n\n");
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
