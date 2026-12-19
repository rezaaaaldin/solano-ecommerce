"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageSquare, PackageSearch, RefreshCw, Ruler, Send, Truck, X } from "lucide-react";
import { formatDateTimeId } from "@/lib/format";
import type { SupportMessageDTO, SupportThreadDTO } from "@/lib/types";
import { useCart } from "./CartProvider";

const QUICK_ACTIONS = [
  { id: "track_order", label: "Lacak Pesanan", icon: PackageSearch },
  { id: "size_guide", label: "Panduan Ukuran", icon: Ruler },
  { id: "request_exchange", label: "Ajukan Tukar Size", icon: RefreshCw },
  { id: "shipping_faq", label: "Ongkir & Kurir", icon: Truck },
] as const;

type QuickActionId = (typeof QUICK_ACTIONS)[number]["id"];

export function SupportWidget() {
  const { sessionId, customer } = useCart();
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState<SupportThreadDTO | null>(null);
  const [messages, setMessages] = useState<SupportMessageDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [inputText, setInputText] = useState("");
  const [orderLookupInput, setOrderLookupInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const syncThread = useCallback((nextThread: SupportThreadDTO) => {
    setThread(nextThread);
    if (Array.isArray(nextThread.messages)) {
      setMessages(nextThread.messages);
    }
  }, []);

  // Load existing customer thread on mount
  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    const loadThreads = async () => {
      try {
        const res = await fetch(
          `/api/support/threads?sessionId=${encodeURIComponent(sessionId)}`,
          { cache: "no-store" },
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { threads: SupportThreadDTO[] };
        const latest = data.threads?.[0];
        if (latest && !cancelled) {
          syncThread(latest);
          setUnreadCount(latest.unreadCustomer || 0);
        }
      } catch {
        // ignore background fetch errors
      }
    };
    void loadThreads();
    return () => {
      cancelled = true;
    };
  }, [sessionId, syncThread]);

  // Pre-fill recent order id if user placed an order in this browser
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("solano_recent_orders");
      if (raw) {
        const list = JSON.parse(raw) as unknown;
        if (Array.isArray(list) && typeof list[0] === "string") {
          setOrderLookupInput((prev) => prev || list[0]);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Mark customer messages read when opening widget
  useEffect(() => {
    if (!open || !thread?.id || unreadCount === 0) return;
    setUnreadCount(0);
    void fetch(`/api/support/threads/${encodeURIComponent(thread.id)}/messages`).catch(() => {});
  }, [open, thread?.id, unreadCount]);

  // Subscribe to SSE for instant replies from SOLANO Ops team
  useEffect(() => {
    if (!sessionId) return;
    const es = new EventSource(
      `/api/events?scope=customer&sessionId=${encodeURIComponent(sessionId)}`,
    );

    es.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data) as {
          type?: string;
          threadId?: string;
          payload?: {
            thread?: SupportThreadDTO;
            message?: SupportMessageDTO;
          };
        };
        if (parsed.type === "support.message" || parsed.type === "support.updated") {
          const incomingThread = parsed.payload?.thread;
          const incomingMsg = parsed.payload?.message;
          if (incomingThread && incomingThread.customerSessionId === sessionId) {
            setThread(incomingThread);
            if (Array.isArray(incomingThread.messages)) {
              setMessages(incomingThread.messages);
            } else if (incomingMsg) {
              setMessages((prev) =>
                prev.some((m) => m.id === incomingMsg.id) ? prev : [...prev, incomingMsg],
              );
            }
            if (!open && incomingMsg?.sender === "admin") {
              setUnreadCount((c) => c + 1);
            }
          }
        }
      } catch {
        // ignore heartbeat or malformed events
      }
    };

    return () => {
      es.close();
    };
  }, [sessionId, open]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, open]);

  const handleQuickAction = async (action: QuickActionId) => {
    if (!sessionId || sending) return;
    setSending(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/support/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          customerName: customer?.name,
          customerEmail: customer?.email,
          orderId: orderLookupInput.trim() || undefined,
          quickAction: action,
        }),
      });
      const data = (await res.json()) as { thread?: SupportThreadDTO; error?: string };
      if (!res.ok || !data.thread) {
        setErrorMsg(data.error || "Gagal memproses bantuan");
        return;
      }
      syncThread(data.thread);
    } catch {
      setErrorMsg("Koneksi terputus, coba lagi.");
    } finally {
      setSending(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || !sessionId || sending) return;
    setSending(true);
    setErrorMsg(null);
    try {
      if (thread?.id) {
        const res = await fetch(
          `/api/support/threads/${encodeURIComponent(thread.id)}/messages`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ body: text, sessionId }),
          },
        );
        const data = (await res.json()) as { thread?: SupportThreadDTO; error?: string };
        if (!res.ok || !data.thread) {
          setErrorMsg(data.error || "Gagal mengirim pesan");
          return;
        }
        syncThread(data.thread);
      } else {
        const res = await fetch("/api/support/threads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            customerName: customer?.name,
            customerEmail: customer?.email,
            orderId: orderLookupInput.trim() || undefined,
            message: text,
          }),
        });
        const data = (await res.json()) as { thread?: SupportThreadDTO; error?: string };
        if (!res.ok || !data.thread) {
          setErrorMsg(data.error || "Gagal mengirim pesan");
          return;
        }
        syncThread(data.thread);
      }
      setInputText("");
    } catch {
      setErrorMsg("Gagal mengirim pesan, periksa koneksi Anda.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-4 sm:right-6 z-40 flex flex-col items-end gap-3">
      {open ? (
        <section
          aria-label="SOLANO Concierge Support"
          className="flex h-[min(76dvh,560px)] w-[calc(100vw-2rem)] sm:w-[390px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0D0D11] text-[#F4F2EE] shadow-[0_30px_80px_rgba(0,0,0,0.85)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#070709] px-4 py-3.5 text-white">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-semibold tracking-tight text-[#F4F2EE]">
                  SOLANO Concierge
                </h2>
                <span className="rounded-full border border-[#EA580C]/40 bg-[#EA580C]/15 px-2 py-0.5 font-dot text-[10px] text-orange-300">
                  LIVE
                </span>
              </div>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                Online • Tim Jakarta
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup panel bantuan"
              className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Quick Actions + optional Order reference */}
          <div className="border-b border-white/[0.08] bg-[#101015] px-3.5 py-3 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_ACTIONS.map((qa) => {
                const Icon = qa.icon;
                return (
                  <button
                    key={qa.id}
                    type="button"
                    disabled={sending}
                    onClick={() => handleQuickAction(qa.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:border-[#EA580C] hover:text-orange-300 disabled:opacity-50 cursor-pointer"
                  >
                    <Icon className="h-3 w-3 text-[#EA580C]" aria-hidden="true" />
                    {qa.label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="support-order-ref" className="sr-only">
                Nomor Order opsional untuk pelacakan cepat
              </label>
              <input
                id="support-order-ref"
                type="text"
                value={orderLookupInput}
                onChange={(e) => setOrderLookupInput(e.target.value)}
                placeholder="No. Order opsional (mis. SLN-2026-1001)"
                className="w-full rounded-lg border border-white/10 bg-[#070709] px-2.5 py-1.5 text-[11px] text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
              />
            </div>
          </div>

          {/* Chat Feed */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3 bg-[#09090D]">
            {messages.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#121217] p-3.5 text-xs leading-relaxed text-zinc-300">
                <p className="font-semibold text-[#F4F2EE]">
                  Halo{customer?.name ? `, ${customer.name.split(" ")[0]}` : ""}!
                </p>
                <p className="mt-1 text-zinc-400">
                  Pilih salah satu menu cepat di atas untuk cek status pesanan, panduan ukuran
                  Acubi, ongkir kurir Indonesia, atau langsung ketik pesan ke tim SOLANO Jakarta.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isCustomer = msg.sender === "customer";
                const isAdmin = msg.sender === "admin";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isCustomer ? "items-end" : "items-start"}`}
                  >
                    <span className="mb-1 px-1 text-[10px] font-medium text-zinc-500">
                      {isCustomer
                        ? "Anda"
                        : isAdmin
                          ? "Tim SOLANO Jakarta"
                          : "SOLANO Quick Guide"}{" "}
                      • {formatDateTimeId(msg.createdAt)}
                    </span>
                    <div
                      className={`max-w-[86%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        isCustomer
                          ? "rounded-br-sm bg-[#F4F2EE] text-[#070709] font-medium"
                          : isAdmin
                            ? "rounded-bl-sm border border-[#EA580C]/35 bg-[#EA580C]/15 text-orange-100"
                            : "rounded-bl-sm border border-white/10 bg-[#14141A] text-zinc-200"
                      }`}
                    >
                      {msg.body}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {errorMsg ? (
            <p className="border-t border-rose-500/30 bg-rose-950/50 px-3.5 py-1.5 text-[11px] font-medium text-rose-300">
              {errorMsg}
            </p>
          ) : null}

          {/* Input Bar */}
          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-2 border-t border-white/[0.08] bg-[#0D0D11] p-3"
          >
            <label htmlFor="support-message-input" className="sr-only">
              Tulis pesan untuk tim SOLANO
            </label>
            <input
              id="support-message-input"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Tulis pesan ke tim Jakarta..."
              className="flex-1 rounded-full border border-white/12 bg-[#070709] px-3.5 py-2 text-xs text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !inputText.trim()}
              aria-label="Kirim pesan"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EA580C] text-white transition-colors hover:bg-[#c2410c] disabled:opacity-45 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </section>
      ) : null}

      {/* Floating Toggle Pill */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="group inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#121216]/90 px-4 py-2.5 text-xs font-medium text-[#F4F2EE] shadow-[0_18px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-[#EA580C]/60 cursor-pointer"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EA580C] opacity-70" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#EA580C]" />
        </span>
        <MessageSquare className="h-4 w-4 text-zinc-200" aria-hidden="true" />
        <span>Concierge</span>
        {unreadCount > 0 ? (
          <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#EA580C] px-1.5 py-0.5 font-dot text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        ) : null}
      </button>
    </div>
  );
}
