"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  MapPin,
  Package,
  RefreshCw,
  Search,
  Sparkles,
  Truck,
} from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import { formatDateTimeId, formatIdr, ORDER_STATUS_META } from "@/lib/format";
import type { OrderDTO } from "@/lib/types";
import { useCart } from "./CartProvider";

const PROGRESS_STEPS = [
  { key: "pending", label: "Menunggu Konfirmasi" },
  { key: "packed", label: "Dikemas" },
  { key: "shipped", label: "Dalam Pengiriman" },
  { key: "delivered", label: "Selesai" },
] as const;

const RECENT_ORDERS_KEY = "solano_recent_orders";

function mergeOrders(existing: OrderDTO[], incoming: OrderDTO[]): OrderDTO[] {
  const map = new Map<string, OrderDTO>();
  for (const o of existing) map.set(o.id, o);
  for (const o of incoming) map.set(o.id, o);
  return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function OrdersClient({ highlightOrderId }: { highlightOrderId?: string }) {
  const { sessionId, customer, customerLoading } = useCart();

  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [trackInput, setTrackInput] = useState(highlightOrderId ?? "");
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);

  const [exchangeOrder, setExchangeOrder] = useState<OrderDTO | null>(null);
  const [exchangeNote, setExchangeNote] = useState("");
  const [exchangeSubmitting, setExchangeSubmitting] = useState(false);
  const [exchangeError, setExchangeError] = useState<string | null>(null);
  const [exchangeSuccessMsg, setExchangeSuccessMsg] = useState<string | null>(null);

  const fetchInitialOrders = useCallback(async () => {
    setLoading(true);
    try {
      const collected: OrderDTO[] = [];

      // 1. Logged-in customer's orders
      if (customer) {
        const res = await fetch("/api/store/orders", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { orders: OrderDTO[] };
          collected.push(...(data.orders ?? []));
        }
      }

      // 2. Recent orders placed in this browser + highlighted orderId
      let recentIds: string[] = [];
      try {
        const raw = window.localStorage.getItem(RECENT_ORDERS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          if (Array.isArray(parsed)) {
            recentIds = parsed.filter((x): x is string => typeof x === "string");
          }
        }
      } catch {
        // ignore
      }

      if (highlightOrderId && !recentIds.includes(highlightOrderId)) {
        recentIds = [highlightOrderId, ...recentIds];
      }

      const missingIds = recentIds.filter((id) => !collected.some((o) => o.id === id));
      if (missingIds.length > 0) {
        const results = await Promise.all(
          missingIds.slice(0, 6).map(async (id) => {
            try {
              const res = await fetch(
                `/api/store/orders?orderId=${encodeURIComponent(id)}`,
                { cache: "no-store" },
              );
              if (!res.ok) return [];
              const data = (await res.json()) as { orders: OrderDTO[] };
              return data.orders ?? [];
            } catch {
              return [];
            }
          }),
        );
        for (const list of results) collected.push(...list);
      }

      setOrders((prev) => mergeOrders(prev, collected));
    } finally {
      setLoading(false);
    }
  }, [customer, highlightOrderId]);

  useEffect(() => {
    if (!customerLoading) {
      void fetchInitialOrders();
    }
  }, [customerLoading, fetchInitialOrders]);

  // Live SSE tracking updates for order status changes
  useEffect(() => {
    if (!sessionId) return;
    const es = new EventSource(
      `/api/events?scope=customer&sessionId=${encodeURIComponent(sessionId)}`,
    );

    es.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data) as {
          type?: string;
          payload?: { order?: OrderDTO };
        };
        if (
          (parsed.type === "order.updated" || parsed.type === "order.created") &&
          parsed.payload?.order
        ) {
          const incoming = parsed.payload.order;
          setOrders((prev) => {
            const exists = prev.some((o) => o.id === incoming.id);
            const belongsToUser =
              Boolean(customer?.email) &&
              incoming.customerEmail.toLowerCase() === customer!.email.toLowerCase();
            if (!exists && !belongsToUser && incoming.id !== highlightOrderId) {
              return prev;
            }
            return mergeOrders(prev, [incoming]);
          });
        }
      } catch {
        // ignore heartbeat
      }
    };

    return () => {
      es.close();
    };
  }, [sessionId, customer, highlightOrderId]);

  const handleTrackSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = trackInput.trim();
    if (!q) return;
    setTrackLoading(true);
    setTrackError(null);

    try {
      const param = q.includes("@")
        ? `email=${encodeURIComponent(q)}`
        : `orderId=${encodeURIComponent(q.toUpperCase())}`;
      const res = await fetch(`/api/store/orders?${param}`, { cache: "no-store" });
      const data = (await res.json()) as { orders?: OrderDTO[]; error?: string };
      if (!res.ok) {
        setTrackError(data.error || "Gagal mencari pesanan.");
        return;
      }
      const found = data.orders ?? [];
      if (found.length === 0) {
        setTrackError(`Pesanan "${q}" tidak ditemukan. Periksa kembali nomor order atau email.`);
        return;
      }
      setOrders((prev) => mergeOrders(prev, found));
      try {
        const raw = window.localStorage.getItem(RECENT_ORDERS_KEY);
        const existing = raw ? (JSON.parse(raw) as unknown) : [];
        const list = Array.isArray(existing)
          ? existing.filter((x): x is string => typeof x === "string")
          : [];
        const nextIds = [
          ...found.map((o) => o.id),
          ...list.filter((id) => !found.some((o) => o.id === id)),
        ].slice(0, 10);
        window.localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(nextIds));
      } catch {
        // ignore
      }
    } catch {
      setTrackError("Gagal terhubung ke server.");
    } finally {
      setTrackLoading(false);
    }
  };

  const handleSubmitExchange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exchangeOrder || !exchangeNote.trim() || exchangeSubmitting) return;
    setExchangeSubmitting(true);
    setExchangeError(null);

    try {
      const res = await fetch(
        `/api/store/orders/${encodeURIComponent(exchangeOrder.id)}/exchange`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            note: exchangeNote.trim(),
            sessionId,
          }),
        },
      );
      const data = (await res.json()) as { order?: OrderDTO; error?: string };
      if (!res.ok || !data.order) {
        setExchangeError(data.error || "Gagal mengajukan tukar size.");
        return;
      }

      setOrders((prev) => mergeOrders(prev, [data.order!]));
      setExchangeOrder(null);
      setExchangeNote("");
      setExchangeSuccessMsg(
        `Pengajuan tukar size untuk ${data.order.id} telah diteruskan ke Tim Jakarta!`,
      );
      setTimeout(() => setExchangeSuccessMsg(null), 5000);
    } catch {
      setExchangeError("Koneksi terputus. Coba kirim ulang.");
    } finally {
      setExchangeSubmitting(false);
    }
  };

  const highlightedOrder = highlightOrderId
    ? orders.find((o) => o.id.toUpperCase() === highlightOrderId.toUpperCase())
    : undefined;

  const DARK_STATUS_BADGE: Record<string, string> = {
    pending: "border-amber-400/35 bg-amber-500/15 text-amber-200",
    packed: "border-sky-400/35 bg-sky-500/15 text-sky-200",
    shipped: "border-[#EA580C]/45 bg-[#EA580C]/15 text-orange-200",
    delivered: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
    exchange_requested: "border-rose-400/40 bg-rose-500/15 text-rose-200",
    cancelled: "border-white/15 bg-white/[0.06] text-zinc-400",
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6 text-[#F4F2EE]">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#EA580C]">
            LIVE ORDER TRACKER
          </p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#F4F2EE] sm:text-4xl">
            Pesanan{" "}
            <span className="font-editorial italic font-normal text-zinc-300">Saya</span>
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Pantau status pengemasan dan kurir secara real-time tanpa perlu refresh.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="font-dot text-[11px]">LIVE TRACKING AKTIF</span>
        </div>
      </div>

      {/* Celebratory Confirmation Banner */}
      {highlightedOrder ? (
        <div className="rounded-2xl border border-[#EA580C]/40 bg-gradient-to-r from-[#161210] via-[#121216] to-[#0D0D11] p-6 text-white shadow-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-orange-300">
                <CheckCircle2 className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                <span>Pesanan Berhasil Dibuat!</span>
              </div>
              <h2 className="font-display text-xl font-medium">
                Order <span className="font-dot text-orange-300">{highlightedOrder.id}</span>{" "}
                telah masuk antrean gudang
              </h2>
              <p className="text-xs text-zinc-400">
                Dikirim via {highlightedOrder.courier} ke {highlightedOrder.cityName},{" "}
                {highlightedOrder.province}. Halaman ini akan memperbarui progres secara otomatis.
              </p>
            </div>
            <span className="self-start rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 font-dot text-xs font-semibold text-white sm:self-center">
              {formatIdr(highlightedOrder.totalIdr)}
            </span>
          </div>
        </div>
      ) : null}

      {exchangeSuccessMsg ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300"
        >
          {exchangeSuccessMsg}
        </div>
      ) : null}

      {/* Manual Track Input */}
      <form
        onSubmit={handleTrackSearch}
        className="rounded-2xl border border-white/[0.08] bg-[#0D0D11] p-5"
      >
        <label
          htmlFor="order-track-input"
          className="block text-xs font-semibold uppercase tracking-[0.14em] text-zinc-200"
        >
          Lacak dengan Nomor Order atau Email Checkout
        </label>
        <span className="mt-1 block text-[11px] text-zinc-400">
          Masukkan nomor order (contoh: SLN-2026-1001) atau email yang dipakai saat checkout.
        </span>
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              id="order-track-input"
              type="text"
              value={trackInput}
              onChange={(e) => setTrackInput(e.target.value)}
              placeholder="SLN-2026-1001 atau email@domain.id"
              className="w-full rounded-full border border-white/12 bg-[#070709] py-2.5 pl-10 pr-4 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={trackLoading}
            className="rounded-full bg-[#F4F2EE] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white disabled:opacity-60 cursor-pointer"
          >
            {trackLoading ? "Mencari..." : "Lacak Pesanan"}
          </button>
        </div>
        {trackError ? (
          <p className="mt-2.5 text-xs font-medium text-rose-400">{trackError}</p>
        ) : null}
      </form>

      {/* Orders List */}
      {loading ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0D0D11] p-10 text-center text-sm text-zinc-400">
          Memuat riwayat pesanan...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#0D0D11] px-6 py-14 text-center">
          <Package className="mx-auto h-10 w-10 text-zinc-500" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-medium text-[#F4F2EE]">
            Belum ada pesanan di sesi ini
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Masuk ke akun pelanggan atau masukkan nomor order di kolom pelacakan di atas.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/account"
              className="rounded-full bg-[#F4F2EE] px-5 py-2.5 text-xs font-semibold text-[#070709] hover:bg-[#EA580C] hover:text-white transition-colors"
            >
              Masuk Akun Pelanggan
            </Link>
            <Link
              href="/shop"
              className="rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-medium text-zinc-200 hover:border-white/35 transition-colors"
            >
              Lihat Katalog
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const meta = ORDER_STATUS_META[order.status] ?? {
              label: order.status,
              badgeClass: "",
              stepIndex: 0,
            };
            const darkBadge =
              DARK_STATUS_BADGE[order.status] ??
              "border-white/15 bg-white/[0.06] text-zinc-200";
            const isHighlighted =
              highlightOrderId &&
              order.id.toUpperCase() === highlightOrderId.toUpperCase();
            const canExchange =
              order.status !== "cancelled" && order.status !== "exchange_requested";

            return (
              <article
                key={order.id}
                className={`overflow-hidden rounded-2xl border bg-[#0D0D11] transition-all ${
                  isHighlighted
                    ? "border-[#EA580C] ring-1 ring-[#EA580C]/40"
                    : "border-white/[0.08]"
                }`}
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#111116] px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-dot text-sm font-semibold text-[#F4F2EE]">
                      {order.id}
                    </span>
                    <span className="text-xs text-zinc-600">•</span>
                    <span className="text-xs text-zinc-400">
                      {formatDateTimeId(order.createdAt)}
                    </span>
                    {order.fromTryon ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#EA580C]/35 bg-[#EA580C]/15 px-2.5 py-0.5 text-[11px] font-medium text-orange-300">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Try-On Outfit
                      </span>
                    ) : null}
                  </div>

                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${darkBadge}`}
                  >
                    {meta.label}
                  </span>
                </div>

                <div className="p-5 space-y-5">
                  {/* 4-Step Live Progress Stepper */}
                  {order.status === "cancelled" ? (
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-zinc-400">
                      Pesanan ini telah dibatalkan.
                    </div>
                  ) : (
                    <div>
                      <div className="grid grid-cols-4 gap-2">
                        {PROGRESS_STEPS.map((step, idx) => {
                          const completed = meta.stepIndex >= idx;
                          return (
                            <div key={step.key} className="space-y-1.5">
                              <div
                                className={`h-1.5 rounded-full transition-colors duration-300 ${
                                  completed ? "bg-[#EA580C]" : "bg-white/10"
                                }`}
                              />
                              <p
                                className={`text-[11px] font-medium leading-tight ${
                                  completed ? "text-[#F4F2EE]" : "text-zinc-500"
                                }`}
                              >
                                {step.label}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      {order.status === "exchange_requested" ? (
                        <div className="mt-3 rounded-xl border border-rose-500/35 bg-rose-950/35 px-4 py-2.5 text-xs text-rose-200">
                          <strong>Permintaan Tukar Size Aktif:</strong>{" "}
                          {order.exchangeNote || "Sedang ditinjau oleh tim Jakarta."}
                        </div>
                      ) : null}
                    </div>
                  )}

                  {/* Items */}
                  <ul className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.07] bg-[#121217] px-4">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex items-center gap-3.5 py-3">
                        <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#1B1B20]">
                          <img
                            src={item.productImage}
                            alt={item.productName}
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-[#F4F2EE]">
                            {item.productName}
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-400">
                            Size {item.size} × {item.qty}
                          </p>
                        </div>
                        <span className="font-dot text-xs font-semibold text-[#F4F2EE] tabular-nums">
                          {formatIdr(item.unitPriceIdr * item.qty)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* Destination + Total + Exchange Action */}
                  <div className="flex flex-col gap-4 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="space-y-1 text-xs text-zinc-400">
                      <p className="inline-flex items-center gap-1.5 font-medium text-[#F4F2EE]">
                        <MapPin className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                        {order.cityName}, {order.province} ({order.region})
                      </p>
                      <p className="text-zinc-500">{order.addressLine}</p>
                      <p className="inline-flex items-center gap-1.5 text-zinc-400">
                        <Truck className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                        {order.courier} • {order.paymentMethod}
                      </p>
                    </div>

                    <div className="flex flex-col items-start gap-3 sm:items-end">
                      <div className="text-left sm:text-right">
                        <p className="text-[11px] text-zinc-400">
                          Subtotal {formatIdr(order.subtotalIdr)} • Ongkir{" "}
                          {order.shippingIdr === 0 ? "Gratis" : formatIdr(order.shippingIdr)}
                        </p>
                        <p className="font-dot text-xl font-semibold text-[#F4F2EE]">
                          {formatIdr(order.totalIdr)}
                        </p>
                      </div>

                      {canExchange ? (
                        <button
                          type="button"
                          onClick={() => {
                            setExchangeOrder(order);
                            setExchangeNote("");
                            setExchangeError(null);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#EA580C] hover:text-orange-300 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          Ajukan Tukar Size
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Native <dialog> Exchange Request Modal */}
      <ModalDialog
        open={Boolean(exchangeOrder)}
        onClose={() => setExchangeOrder(null)}
        variant="center"
        dark
        title="Ajukan Tukar Size"
        subtitle={exchangeOrder ? `Pesanan ${exchangeOrder.id}` : undefined}
      >
        <form onSubmit={handleSubmitExchange} className="p-6 space-y-4">
          <p className="text-xs leading-relaxed text-zinc-400">
            Sebutkan nama produk, ukuran saat ini, dan ukuran pengganti yang diinginkan. Tim
            SOLANO Jakarta akan segera memproses permintaanmu melalui live support.
          </p>

          <div>
            <label
              htmlFor="exchange-note-input"
              className="block text-xs font-semibold text-zinc-200"
            >
              Detail Penukaran Ukuran <span aria-hidden="true">*</span>
            </label>
            <span className="mt-0.5 block text-[11px] text-zinc-500">
              Contoh: Tukar Off-Shoulder Acubi Top dari S ke M.
            </span>
            <textarea
              id="exchange-note-input"
              rows={3}
              required
              autoFocus
              value={exchangeNote}
              onChange={(e) => setExchangeNote(e.target.value)}
              placeholder="Tulis produk dan ukuran yang diinginkan..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
            />
          </div>

          {exchangeError ? (
            <p className="rounded-lg border border-rose-500/35 bg-rose-950/50 px-3 py-2 text-xs font-medium text-rose-300">
              {exchangeError}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setExchangeOrder(null)}
              className="rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={exchangeSubmitting || !exchangeNote.trim()}
              className="rounded-full bg-[#F4F2EE] px-5 py-2 text-xs font-semibold text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white disabled:opacity-50 cursor-pointer"
            >
              {exchangeSubmitting ? "Mengirim..." : "Kirim Pengajuan"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
