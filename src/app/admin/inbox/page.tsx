"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Package,
  RefreshCw,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import {
  formatDateTimeId,
  formatIdr,
  ORDER_STATUS_META,
  THREAD_STATUS_META,
} from "@/lib/format";
import type { OrderDTO, SupportThreadDTO } from "@/lib/types";

const STATUS_TABS = [
  { id: "all", label: "Semua" },
  { id: "waiting", label: "Waiting" },
  { id: "in_progress", label: "In progress" },
  { id: "approved", label: "Approved" },
  { id: "resolved", label: "Resolved" },
] as const;

const AVATAR_COLORS = [
  "#EA580C",
  "#2563EB",
  "#059669",
  "#D97706",
  "#E11D48",
  "#0284C7",
  "#0F766E",
  "#7C2D12",
];

function pickColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function InboxWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedThreadId = searchParams.get("thread") || "";

  const [threads, setThreads] = useState<SupportThreadDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(requestedThreadId);
  const [linkedOrder, setLinkedOrder] = useState<OrderDTO | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(async () => {
    try {
      const qs = statusFilter !== "all" ? `?status=${encodeURIComponent(statusFilter)}` : "";
      const res = await fetch(`/api/admin/inbox${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { threads: SupportThreadDTO[] };
      setThreads(data.threads);
      setSelectedId((prev) => {
        if (requestedThreadId && data.threads.some((t) => t.id === requestedThreadId)) {
          return requestedThreadId;
        }
        if (prev && data.threads.some((t) => t.id === prev)) return prev;
        return data.threads[0]?.id ?? "";
      });
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [statusFilter, requestedThreadId]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (requestedThreadId) {
      setSelectedId(requestedThreadId);
    }
  }, [requestedThreadId]);

  useEffect(() => {
    const onEvent = () => {
      loadThreads();
    };
    window.addEventListener("solano:admin-event", onEvent);
    return () => window.removeEventListener("solano:admin-event", onEvent);
  }, [loadThreads]);

  const selectedThread = useMemo(
    () => threads.find((t) => t.id === selectedId) ?? null,
    [threads, selectedId],
  );

  // Mark thread read on admin open if it has unreadAdmin > 0
  useEffect(() => {
    if (!selectedThread || selectedThread.unreadAdmin === 0) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/admin/inbox/${encodeURIComponent(selectedThread.id)}`, {
          cache: "no-store",
        });
        if (res.ok && !cancelled) {
          const data = (await res.json()) as { thread: SupportThreadDTO };
          setThreads((prev) =>
            prev.map((t) => (t.id === data.thread.id ? data.thread : t)),
          );
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedThread]);

  // Fetch linked order banner info when selected thread has orderId
  useEffect(() => {
    if (!selectedThread?.orderId) {
      setLinkedOrder(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/admin/orders/${encodeURIComponent(selectedThread.orderId!)}`,
          { cache: "no-store" },
        );
        if (res.ok && !cancelled) {
          const data = (await res.json()) as { order: OrderDTO };
          setLinkedOrder(data.order);
        } else if (!cancelled) {
          setLinkedOrder(null);
        }
      } catch {
        if (!cancelled) setLinkedOrder(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedThread?.orderId, selectedThread?.updatedAt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [selectedThread?.id, selectedThread?.messages?.length]);

  const filteredThreads = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.customerName.toLowerCase().includes(q) ||
        t.topic.toLowerCase().includes(q) ||
        (t.orderId || "").toLowerCase().includes(q) ||
        (t.lastMessage || "").toLowerCase().includes(q),
    );
  }, [threads, query]);

  const handleSelectThread = (id: string) => {
    setSelectedId(id);
    router.replace(`/admin/inbox?thread=${encodeURIComponent(id)}`, { scroll: false });
  };

  const handleAction = async (
    action: "reply" | "approve_exchange" | "resolve",
    bodyText?: string,
  ) => {
    if (!selectedThread) return;
    if (action === "reply" && !bodyText?.trim()) return;

    setBusyAction(action);
    setFeedback("");
    try {
      const res = await fetch(
        `/api/admin/inbox/${encodeURIComponent(selectedThread.id)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            body: bodyText?.trim() || undefined,
          }),
        },
      );
      if (res.ok) {
        const data = (await res.json()) as { thread: SupportThreadDTO };
        setThreads((prev) =>
          prev.map((t) => (t.id === data.thread.id ? data.thread : t)),
        );
        if (action === "reply") setReplyBody("");
        if (action === "approve_exchange") {
          setFeedback("Tukar size disetujui & order terkait diperbarui ke Dikemas.");
        } else if (action === "resolve") {
          setFeedback("Percakapan ditandai selesai.");
        }
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleStatusChange = async (newStatus: SupportThreadDTO["status"]) => {
    if (!selectedThread) return;
    setBusyAction("status");
    try {
      const res = await fetch(
        `/api/admin/inbox/${encodeURIComponent(selectedThread.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        },
      );
      if (res.ok) {
        const data = (await res.json()) as { thread: SupportThreadDTO };
        setThreads((prev) =>
          prev.map((t) => (t.id === data.thread.id ? data.thread : t)),
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  const isExchangeRelated = Boolean(
    selectedThread &&
      (selectedThread.orderId ||
        /tukar|size|exchange/i.test(selectedThread.topic)),
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#141416]">
            Support &amp; Exchange Inbox
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
            Kelola chat pelanggan real-time, panduan ukuran, dan persetujuan tukar size dalam 1 klik.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? "bg-[#141416] text-white"
                    : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={loadThreads}
            aria-label="Muat ulang inbox"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Split Pane Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Thread List */}
        <section className="lg:col-span-4 bg-white rounded-2xl border border-zinc-200/80 shadow-sm flex flex-col overflow-hidden h-[620px]">
          <div className="p-3.5 border-b border-zinc-100">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari pelanggan, topik, SLN-2026..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-8 pr-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-100">
            {loading ? (
              <div className="p-6 text-center text-xs text-zinc-400">
                Memuat antrean percakapan...
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-400">
                Tidak ada thread yang sesuai filter.
              </div>
            ) : (
              filteredThreads.map((t) => {
                const active = t.id === selectedId;
                const meta = THREAD_STATUS_META[t.status] ?? THREAD_STATUS_META.waiting;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectThread(t.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer flex items-start gap-3 ${
                      active ? "bg-orange-50/70" : "hover:bg-zinc-50"
                    }`}
                  >
                    <div className="relative shrink-0 mt-0.5">
                      <span
                        style={{ backgroundColor: pickColor(t.customerEmail || t.customerName) }}
                        className="w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center"
                      >
                        {getInitials(t.customerName)}
                      </span>
                      {t.unreadAdmin > 0 ? (
                        <span
                          title={`${t.unreadAdmin} pesan belum dibaca`}
                          className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#EA580C] ring-2 ring-white"
                        />
                      ) : null}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#141416] truncate">
                          {t.customerName}
                        </p>
                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium ${meta.pillClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="text-xs font-medium text-zinc-700 truncate">
                          {t.topic}
                        </span>
                        {t.orderId ? (
                          <span className="font-dot text-[10px] rounded bg-zinc-100 border border-zinc-200 px-1.5 py-0.5 text-zinc-700">
                            {t.orderId}
                          </span>
                        ) : null}
                      </div>

                      <p className="text-xs text-zinc-500 mt-1 line-clamp-1">
                        {t.lastMessage || "Belum ada pesan"}
                      </p>
                      <p className="text-[10px] text-zinc-400 mt-1">
                        {formatDateTimeId(t.updatedAt)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right Conversation Workspace */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-zinc-200/80 shadow-sm flex flex-col overflow-hidden h-[620px]">
          {!selectedThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-400">
              <MessageSquare className="w-8 h-8 mb-2 opacity-40" />
              <p className="text-sm font-medium text-zinc-600">
                Pilih percakapan di sebelah kiri
              </p>
              <p className="text-xs mt-1">
                Balas pesan pelanggan atau setujui tukar size secara langsung.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-5 py-4 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    style={{
                      backgroundColor: pickColor(
                        selectedThread.customerEmail || selectedThread.customerName,
                      ),
                    }}
                    className="w-10 h-10 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                  >
                    {getInitials(selectedThread.customerName)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-semibold text-[#141416] truncate">
                        {selectedThread.customerName}
                      </h2>
                      <span className="text-xs text-zinc-400 truncate">
                        {selectedThread.customerEmail || "Guest Session"}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Topik: <span className="font-medium text-zinc-800">{selectedThread.topic}</span>
                      {selectedThread.firstResponseSec != null ? (
                        <span className="ml-2 text-zinc-400">
                          • Respon pertama {selectedThread.firstResponseSec} dtk
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isExchangeRelated &&
                  selectedThread.status !== "approved" &&
                  selectedThread.status !== "resolved" ? (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => handleAction("approve_exchange")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] disabled:opacity-60 px-3.5 py-2 text-xs font-semibold text-white shadow-sm cursor-pointer transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {busyAction === "approve_exchange"
                        ? "Memproses..."
                        : "Setujui Tukar Size"}
                    </button>
                  ) : null}

                  <label className="sr-only" htmlFor="thread-status-select">
                    Status thread
                  </label>
                  <select
                    id="thread-status-select"
                    value={selectedThread.status}
                    disabled={busyAction !== null}
                    onChange={(e) =>
                      handleStatusChange(e.target.value as SupportThreadDTO["status"])
                    }
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-800 focus:border-[#EA580C] focus:outline-none cursor-pointer"
                  >
                    <option value="waiting">Waiting</option>
                    <option value="in_progress">In progress</option>
                    <option value="approved">Approved</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              </div>

              {/* Linked Order Info Banner */}
              {selectedThread.orderId ? (
                <div className="px-5 py-2.5 bg-zinc-50 border-b border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900">
                      <Package className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span className="font-dot">{selectedThread.orderId}</span>
                    </span>
                    {linkedOrder ? (
                      <>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                            ORDER_STATUS_META[linkedOrder.status]?.badgeClass ??
                            "bg-zinc-100 text-zinc-700"
                          }`}
                        >
                          {ORDER_STATUS_META[linkedOrder.status]?.label ??
                            linkedOrder.status}
                        </span>
                        <span className="text-zinc-600">
                          {linkedOrder.cityName} • {linkedOrder.courier} •{" "}
                          <strong className="text-zinc-900">
                            {formatIdr(linkedOrder.totalIdr)}
                          </strong>
                        </span>
                      </>
                    ) : null}
                  </div>
                  <Link
                    href={`/admin/orders?q=${encodeURIComponent(selectedThread.orderId)}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#EA580C] hover:underline"
                  >
                    Buka Order
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              ) : null}

              {feedback ? (
                <div className="px-5 py-2 bg-emerald-50 border-b border-emerald-200/70 text-xs font-medium text-emerald-800 shrink-0">
                  {feedback}
                </div>
              ) : null}

              {/* Messages Stream */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-[#FAFAFB]">
                {(selectedThread.messages ?? []).map((msg) => {
                  const isAdmin = msg.sender === "admin";
                  const isAssistant = msg.sender === "assistant";
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isAdmin ? "items-end" : "items-start"
                      }`}
                    >
                      <span className="text-[10px] font-medium text-zinc-400 mb-1 px-1 flex items-center gap-1">
                        {isAssistant ? (
                          <>
                            <Sparkles className="w-2.5 h-2.5 text-amber-600" />
                            Quick-Assistant • Otomatis
                          </>
                        ) : isAdmin ? (
                          "Raka Mahendra • Ops"
                        ) : (
                          selectedThread.customerName
                        )}
                        <span>• {formatDateTimeId(msg.createdAt)}</span>
                      </span>

                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line ${
                          isAdmin
                            ? "bg-[#141416] text-white rounded-tr-sm shadow-sm"
                            : isAssistant
                              ? "bg-amber-50 border border-amber-200/80 text-amber-950 rounded-tl-sm"
                              : "bg-white border border-zinc-200/80 text-zinc-800 rounded-tl-sm shadow-xs"
                        }`}
                      >
                        {msg.body}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Live Reply Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAction("reply", replyBody);
                }}
                className="p-3.5 border-t border-zinc-100 bg-white flex items-end gap-2.5 shrink-0"
              >
                <label htmlFor="admin-inbox-reply" className="sr-only">
                  Tulis balasan ke pelanggan
                </label>
                <textarea
                  id="admin-inbox-reply"
                  rows={2}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleAction("reply", replyBody);
                    }
                  }}
                  placeholder="Tulis balasan cepat untuk pelanggan (Enter untuk kirim)..."
                  className="flex-1 resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                />
                <div className="flex flex-col gap-1.5 shrink-0">
                  <button
                    type="submit"
                    disabled={busyAction !== null || !replyBody.trim()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#141416] hover:bg-zinc-800 disabled:opacity-45 px-4 py-2.5 text-xs font-semibold text-white cursor-pointer transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Kirim
                  </button>
                  {selectedThread.status !== "resolved" ? (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => handleAction("resolve")}
                      className="inline-flex items-center justify-center rounded-xl border border-zinc-200 hover:bg-zinc-50 px-3 py-1 text-[11px] font-medium text-zinc-600 cursor-pointer"
                    >
                      Selesaikan
                    </button>
                  ) : null}
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function AdminInboxPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 text-sm text-zinc-500">
          Memuat Support &amp; Exchange Inbox...
        </div>
      }
    >
      <InboxWorkspace />
    </Suspense>
  );
}
