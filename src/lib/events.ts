import { EventEmitter } from "node:events";

export type SolanoEventType =
  | "order.created"
  | "order.updated"
  | "support.message"
  | "support.updated"
  | "product.updated"
  | "tryon.created";

export interface SolanoEvent {
  type: SolanoEventType;
  scope: "admin" | "customer" | "both";
  threadId?: string;
  orderId?: string;
  payload: Record<string, unknown>;
  ts: string;
}

const globalForEvents = globalThis as unknown as { __solanoBus?: EventEmitter };

function getBus(): EventEmitter {
  if (!globalForEvents.__solanoBus) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(100);
    globalForEvents.__solanoBus = emitter;
  }
  return globalForEvents.__solanoBus;
}

export function publishEvent(event: Omit<SolanoEvent, "ts">): void {
  const full: SolanoEvent = { ...event, ts: new Date().toISOString() };
  getBus().emit("solano:event", full);
}

export function subscribeEvents(handler: (event: SolanoEvent) => void): () => void {
  const bus = getBus();
  bus.on("solano:event", handler);
  return () => {
    bus.off("solano:event", handler);
  };
}
