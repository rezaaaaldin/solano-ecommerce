"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Mail, MapPin, Phone, RefreshCw, Search, Users } from "lucide-react";
import {
  formatDateId,
  formatIdr,
  formatIdrCompact,
  formatPad,
} from "@/lib/format";
import type { CustomerSummaryDTO } from "@/lib/types";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function CustomersWorkspace() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";

  const [customers, setCustomers] = useState<CustomerSummaryDTO[]>([]);
  const [query, setQuery] = useState(initialQ);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialQ) setQuery(initialQ);
  }, [initialQ]);

  const loadCustomers = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/customers", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { customers: CustomerSummaryDTO[] };
      setCustomers(data.customers);
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    const onEvent = () => {
      loadCustomers();
    };
    window.addEventListener("solano:admin-event", onEvent);
    return () => window.removeEventListener("solano:admin-event", onEvent);
  }, [loadCustomers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.cityName.toLowerCase().includes(q) ||
        c.province.toLowerCase().includes(q),
    );
  }, [customers, query]);

  const summary = useMemo(() => {
    const totalSpent = customers.reduce((s, c) => s + c.totalSpentIdr, 0);
    const totalOrders = customers.reduce((s, c) => s + c.orderCount, 0);
    return { totalSpent, totalOrders };
  }, [customers]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#141416]">
            Direktori Pelanggan Indonesia
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
            Data pembeli terdaftar dan tamu checkout SOLANO lintas Nusantara beserta total nilai belanja.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-xl bg-white border border-zinc-200 px-3.5 py-2 flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-[#EA580C]" />
            <span className="text-xs text-zinc-500">Pelanggan</span>
            <span className="font-dot text-base font-semibold text-[#141416]">
              {formatPad(customers.length, 2)}
            </span>
          </div>
          <div className="rounded-xl bg-white border border-zinc-200 px-3.5 py-2 flex items-center gap-2">
            <span className="text-xs text-zinc-500">Total Order</span>
            <span className="font-dot text-base font-semibold text-[#141416]">
              {formatPad(summary.totalOrders, 3)}
            </span>
          </div>
          <div className="rounded-xl bg-white border border-zinc-200 px-3.5 py-2 flex items-center gap-2">
            <span className="text-xs text-zinc-500">Akumulasi Belanja</span>
            <span
              title={formatIdr(summary.totalSpent)}
              className="font-dot text-base font-semibold text-[#141416]"
            >
              {formatIdrCompact(summary.totalSpent)}
            </span>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 mb-5 flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, email, kota, provinsi, atau nomor HP..."
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-8 pr-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={loadCustomers}
          aria-label="Muat ulang daftar pelanggan"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-600 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm overflow-hidden">
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="customers-table-caption"
          className="overflow-x-auto"
        >
          <table className="w-full text-left border-collapse min-w-[820px]">
            <caption id="customers-table-caption" className="visually-hidden">
              Daftar pelanggan SOLANO Indonesia
            </caption>
            <thead className="bg-zinc-50 border-b border-zinc-200 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <tr>
                <th scope="col" className="py-3.5 px-4">Pelanggan</th>
                <th scope="col" className="py-3.5 px-4">Kontak</th>
                <th scope="col" className="py-3.5 px-4">Kota / Provinsi</th>
                <th scope="col" className="py-3.5 px-4">Jumlah Pesanan</th>
                <th scope="col" className="py-3.5 px-4">Total Belanja</th>
                <th scope="col" className="py-3.5 px-4">Order Terakhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-zinc-400">
                    Memuat data pelanggan...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-zinc-400">
                    Tidak ada pelanggan yang sesuai pencarian.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-zinc-50/80 transition-colors">
                    <th scope="row" className="py-3.5 px-4 font-normal">
                      <div className="flex items-center gap-3">
                        <span
                          style={{ backgroundColor: c.avatarColor }}
                          className="w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                        >
                          {getInitials(c.name)}
                        </span>
                        <div>
                          <p className="font-semibold text-[#141416]">{c.name}</p>
                          <p className="text-[11px] text-zinc-400">
                            {c.id.startsWith("guest-") ? "Tamu Checkout" : "Akun Terdaftar"}
                          </p>
                        </div>
                      </div>
                    </th>

                    <td className="py-3.5 px-4 text-xs text-zinc-600 space-y-0.5">
                      <p className="flex items-center gap-1.5">
                        <Mail className="w-3 h-3 text-zinc-400" />
                        {c.email}
                      </p>
                      <p className="flex items-center gap-1.5 text-zinc-500">
                        <Phone className="w-3 h-3 text-zinc-400" />
                        {c.phone}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="text-xs font-semibold text-zinc-800 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#EA580C]" />
                        {c.cityName}
                      </p>
                      <p className="text-[11px] text-zinc-400 pl-4">
                        {c.province}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-dot text-base font-semibold text-[#141416] rounded-lg bg-zinc-100 px-2.5 py-1">
                        {formatPad(c.orderCount, 2)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-[#141416] tabular-nums whitespace-nowrap">
                      {formatIdr(c.totalSpentIdr)}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-zinc-500 whitespace-nowrap">
                      {c.lastOrderAt ? formatDateId(c.lastOrderAt) : "Belum ada order"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function AdminCustomersPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 text-sm text-zinc-500">
          Memuat Direktori Pelanggan...
        </div>
      }
    >
      <CustomersWorkspace />
    </Suspense>
  );
}
