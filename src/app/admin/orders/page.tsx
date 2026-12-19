"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  MapPin,
  PackageCheck,
  RefreshCw,
  Search,
  Sparkles,
  Truck,
} from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import {
  formatDateTimeId,
  formatIdr,
  formatPad,
  ORDER_STATUS_META,
} from "@/lib/format";
import type { OrderDTO } from "@/lib/types";

const ORDER_FILTERS: Array<{ id: string; label: string }> = [
  { id: "all", label: "Semua" },
  { id: "pending", label: "Menunggu" },
  { id: "packed", label: "Dikemas" },
  { id: "shipped", label: "Dikirim" },
  { id: "delivered", label: "Selesai" },
  { id: "exchange_requested", label: "Tukar Size" },
  { id: "cancelled", label: "Dibatalkan" },
];

const NEXT_STATUS_ACTION: Record<
  string,
  { next: OrderDTO["status"]; label: string } | undefined
> = {
  pending: { next: "packed", label: "Kemas" },
  packed: { next: "shipped", label: "Kirim" },
  shipped: { next: "delivered", label: "Selesai" },
  exchange_requested: { next: "packed", label: "Setujui Tukar" },
};

function OrdersWorkspace() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || searchParams.get("order") || "";

  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderDTO | null>(null);

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  const loadOrders = useCallback(async () => {
    try {
      const sp = new URLSearchParams();
      if (statusFilter !== "all") sp.set("status", statusFilter);
      if (query.trim()) sp.set("q", query.trim());
      sp.set("limit", "150");
      const res = await fetch(`/api/admin/orders?${sp.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as { orders: OrderDTO[] };
      setOrders(data.orders);
      setSelectedOrder((prev) =>
        prev ? data.orders.find((o) => o.id === prev.id) ?? prev : null,
      );
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [statusFilter, query]);

  useEffect(() => {
    const timer = setTimeout(loadOrders, 120);
    return () => clearTimeout(timer);
  }, [loadOrders]);

  useEffect(() => {
    const onEvent = () => {
      loadOrders();
    };
    window.addEventListener("solano:admin-event", onEvent);
    return () => window.removeEventListener("solano:admin-event", onEvent);
  }, [loadOrders]);

  const updateOrderStatus = async (
    orderId: string,
    nextStatus: OrderDTO["status"],
  ) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        const data = (await res.json()) as { order: OrderDTO };
        setOrders((prev) =>
          prev.map((o) => (o.id === data.order.id ? data.order : o)),
        );
        if (selectedOrder?.id === data.order.id) {
          setSelectedOrder(data.order);
        }
      }
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#141416]">
            Manajemen Pesanan Nusantara
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
            Pantau fulfillment order dari 27 kota Indonesia dan proses pergantian status secara instan.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="rounded-xl bg-white border border-zinc-200 px-3.5 py-2 flex items-center gap-2">
            <span className="text-xs text-zinc-500">Order ditampilkan</span>
            <span className="font-dot text-lg font-semibold text-[#141416]">
              {formatPad(orders.length, 3)}
            </span>
          </div>
          <Link
            href="/admin/map"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#141416] hover:bg-zinc-800 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
            Lihat Peta Sebaran
          </Link>
        </div>
      </div>

      {/* Filter Pills + Search Bar */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {ORDER_FILTERS.map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? "bg-[#EA580C] text-white font-semibold"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari Order ID, pelanggan, kota, kurir..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-8 pr-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={loadOrders}
            aria-label="Muat ulang daftar pesanan"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-600 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Semantic Accessible Table */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm overflow-hidden">
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="orders-table-caption"
          className="overflow-x-auto max-h-[68vh]"
        >
          <table className="w-full text-left border-collapse min-w-[920px]">
            <caption id="orders-table-caption" className="visually-hidden">
              Daftar pesanan SOLANO Indonesia
            </caption>
            <thead className="sticky top-0 z-10 bg-zinc-50/95 backdrop-blur-xs border-b border-zinc-200 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <tr>
                <th scope="col" className="py-3.5 px-4">Order ID</th>
                <th scope="col" className="py-3.5 px-4">Pelanggan</th>
                <th scope="col" className="py-3.5 px-4">Kota / Provinsi</th>
                <th scope="col" className="py-3.5 px-4">Kurir</th>
                <th scope="col" className="py-3.5 px-4">Item</th>
                <th scope="col" className="py-3.5 px-4">Total IDR</th>
                <th scope="col" className="py-3.5 px-4">Status</th>
                <th scope="col" className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-zinc-400">
                    Memuat data pesanan...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-zinc-400">
                    Tidak ada pesanan yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const meta =
                    ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending;
                  const nextAction = NEXT_STATUS_ACTION[order.status];
                  const itemQty = order.items.reduce((s, it) => s + it.qty, 0);
                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className="hover:bg-zinc-50/90 transition-colors cursor-pointer"
                    >
                      <th
                        scope="row"
                        className="py-3.5 px-4 font-medium whitespace-nowrap"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-dot text-sm text-[#141416]">
                            {order.id}
                          </span>
                          {order.fromTryon ? (
                            <span
                              title="Checkout dari Virtual Try-On"
                              className="inline-flex items-center gap-0.5 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-medium text-amber-800"
                            >
                              <Sparkles className="w-2.5 h-2.5" />
                              Try-On
                            </span>
                          ) : null}
                        </div>
                        <span className="block text-[11px] font-normal text-zinc-400 mt-0.5">
                          {formatDateTimeId(order.createdAt)}
                        </span>
                      </th>

                      <td className="py-3.5 px-4">
                        <p className="font-medium text-zinc-900">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {order.customerPhone}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="text-zinc-900 font-medium">
                          {order.cityName}
                        </p>
                        <p className="text-xs text-zinc-400">{order.province}</p>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-zinc-700 font-medium whitespace-nowrap">
                        {order.courier}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-dot text-xs rounded-lg bg-zinc-100 px-2 py-1 text-zinc-800">
                          {itemQty} pcs
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-[#141416] tabular-nums whitespace-nowrap">
                        {formatIdr(order.totalIdr)}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-medium ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>

                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          {nextAction ? (
                            <button
                              type="button"
                              disabled={updatingId === order.id}
                              onClick={() =>
                                updateOrderStatus(order.id, nextAction.next)
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#141416] hover:bg-[#EA580C] disabled:opacity-50 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors"
                            >
                              {updatingId === order.id ? "..." : nextAction.label}
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="rounded-lg border border-zinc-200 hover:bg-zinc-100 px-2.5 py-1.5 text-xs font-medium text-zinc-700 cursor-pointer"
                          >
                            Detail
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Drawer ModalDialog */}
      <ModalDialog
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        variant="drawer"
        title={selectedOrder ? `Order ${selectedOrder.id}` : "Detail Pesanan"}
        subtitle={
          selectedOrder
            ? `${selectedOrder.customerName} • ${formatDateTimeId(selectedOrder.createdAt)}`
            : undefined
        }
      >
        {selectedOrder ? (
          <div className="p-6 space-y-5">
            {/* Status & Quick Progression */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-700">
                  Status Pengiriman
                </span>
                <span
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                    ORDER_STATUS_META[selectedOrder.status]?.badgeClass ?? ""
                  }`}
                >
                  {ORDER_STATUS_META[selectedOrder.status]?.label ??
                    selectedOrder.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ["pending", "Menunggu"],
                    ["packed", "Dikemas"],
                    ["shipped", "Dikirim"],
                    ["delivered", "Selesai"],
                    ["exchange_requested", "Tukar Size"],
                    ["cancelled", "Batalkan"],
                  ] as const
                ).map(([st, label]) => {
                  const isCurrent = selectedOrder.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={isCurrent || updatingId === selectedOrder.id}
                      onClick={() => updateOrderStatus(selectedOrder.id, st)}
                      className={`rounded-xl px-2.5 py-2 text-[11px] font-semibold cursor-pointer transition-colors ${
                        isCurrent
                          ? "bg-[#EA580C] text-white cursor-default"
                          : "bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100 disabled:opacity-60"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedOrder.exchangeNote ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
                <p className="font-semibold mb-1">Catatan Permintaan Tukar Size</p>
                <p>{selectedOrder.exchangeNote}</p>
              </div>
            ) : null}

            {/* Shipping Address & Geo Coordinates */}
            <div className="rounded-2xl border border-zinc-200 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-zinc-900 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#EA580C]" />
                  Alamat &amp; Koordinat Geo
                </span>
                <span className="font-dot text-[11px] text-zinc-500">
                  {selectedOrder.lat.toFixed(4)}, {selectedOrder.lng.toFixed(4)}
                </span>
              </div>
              <p className="text-zinc-700 leading-relaxed">
                {selectedOrder.addressLine}
                <br />
                {selectedOrder.cityName}, {selectedOrder.province} (
                {selectedOrder.region})
              </p>
              <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-zinc-500">
                <span>Kurir: {selectedOrder.courier}</span>
                <span>Bayar: {selectedOrder.paymentMethod}</span>
              </div>
              <div className="pt-1 text-zinc-500">
                <span>{selectedOrder.customerEmail}</span> •{" "}
                <span>{selectedOrder.customerPhone}</span>
              </div>
            </div>

            {/* Items */}
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Item Pesanan ({selectedOrder.items.length})
              </h2>
              <div className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 overflow-hidden">
                {selectedOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 flex items-center gap-3 bg-white"
                  >
                    <img
                      src={item.productImage}
                      alt={item.productName}
                      className="w-12 h-14 rounded-xl object-cover bg-zinc-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-zinc-900 truncate">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        Size {item.size} • Qty {item.qty}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-zinc-900 tabular-nums">
                      {formatIdr(item.unitPriceIdr * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal Produk</span>
                <span>{formatIdr(selectedOrder.subtotalIdr)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Ongkos Kirim ({selectedOrder.courier})</span>
                <span>{formatIdr(selectedOrder.shippingIdr)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-zinc-200 text-sm font-semibold text-[#141416]">
                <span>Total</span>
                <span className="font-dot text-base">
                  {formatIdr(selectedOrder.totalIdr)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Link
                href="/admin/map"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 hover:bg-zinc-50 px-3.5 py-2.5 text-xs font-semibold text-zinc-800"
              >
                <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                Buka di Peta Nusantara
              </Link>
              <Link
                href="/admin/inbox"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#141416] hover:bg-zinc-800 px-3.5 py-2.5 text-xs font-semibold text-white"
              >
                <PackageCheck className="w-3.5 h-3.5" />
                Cek Inbox Support
              </Link>
            </div>
          </div>
        ) : null}
      </ModalDialog>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 text-sm text-zinc-500">
          Memuat Daftar Pesanan...
        </div>
      }
    >
      <OrdersWorkspace />
    </Suspense>
  );
}
