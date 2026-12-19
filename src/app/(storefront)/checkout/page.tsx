"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, CreditCard, Lock, MapPin, ShoppingBag, Truck } from "lucide-react";
import { FREE_SHIPPING_THRESHOLD_IDR, useCart } from "@/components/storefront/CartProvider";
import { useFormAriaSync } from "@/components/storefront/formAria";
import { formatIdr } from "@/lib/format";
import { COURIERS, INDONESIA_CITIES, type IndonesiaCity } from "@/lib/indonesia-cities";

const PAYMENT_METHODS = [
  { id: "QRIS", label: "QRIS Instant", note: "Scan via BCA, GoPay, OVO, Dana, ShopeePay" },
  { id: "Virtual Account BCA", label: "Virtual Account BCA", note: "Verifikasi otomatis 24 jam" },
  { id: "Virtual Account Mandiri", label: "Virtual Account Mandiri", note: "Verifikasi otomatis 24 jam" },
  { id: "GoPay", label: "GoPay", note: "Bayar langsung dari aplikasi Gojek" },
  { id: "Kartu Kredit", label: "Kartu Kredit / Debit", note: "Visa, Mastercard & JCB" },
] as const;

const REGION_ORDER: IndonesiaCity["region"][] = [
  "Jawa",
  "Sumatera",
  "Bali & Nusa Tenggara",
  "Kalimantan",
  "Sulawesi",
  "Papua & Maluku",
];

const RECENT_ORDERS_KEY = "solano_recent_orders";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotalIdr, clearCart, customer } = useCart();
  const formRef = useRef<HTMLFormElement>(null);
  useFormAriaSync(formRef);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [cityId, setCityId] = useState("jaksel");
  const [addressLine, setAddressLine] = useState("");
  const [courierId, setCourierId] = useState<string>("sicepat");
  const [paymentMethod, setPaymentMethod] = useState<string>("QRIS");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const prefilledRef = useRef(false);

  // Auto-fill from logged-in customer profile once
  useEffect(() => {
    if (!customer || prefilledRef.current) return;
    prefilledRef.current = true;
    setCustomerName((v) => v || customer.name);
    setCustomerEmail((v) => v || customer.email);
    if (customer.phone) setCustomerPhone((v) => v || customer.phone!);
    if (customer.cityId && INDONESIA_CITIES.some((c) => c.id === customer.cityId)) {
      setCityId(customer.cityId);
    }
  }, [customer]);

  const selectedCity = useMemo(
    () => INDONESIA_CITIES.find((c) => c.id === cityId) ?? INDONESIA_CITIES[0],
    [cityId],
  );

  // If city doesn't support instant courier, safely switch to JNE Reguler
  useEffect(() => {
    const activeCourier = COURIERS.find((c) => c.id === courierId);
    if (activeCourier?.instantOnly && !selectedCity.supportsInstant) {
      setCourierId("jne");
    }
  }, [selectedCity, courierId]);

  const selectedCourier = useMemo(
    () => COURIERS.find((c) => c.id === courierId) ?? COURIERS[0],
    [courierId],
  );

  const citiesByRegion = useMemo(() => {
    return REGION_ORDER.map((region) => ({
      region,
      cities: INDONESIA_CITIES.filter((c) => c.region === region),
    }));
  }, []);

  const qualifiesFreeShipping = subtotalIdr >= FREE_SHIPPING_THRESHOLD_IDR;
  const rawShippingFee = Math.round(selectedCity.baseShippingIdr * selectedCourier.multiplier);
  const shippingFee = qualifiesFreeShipping ? 0 : rawShippingFee;
  const grandTotal = subtotalIdr + shippingFee;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    if (items.length === 0) return;

    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      const firstInvalid = form.querySelector<HTMLElement>(":invalid");
      firstInvalid?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/store/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          cityId: selectedCity.id,
          addressLine: addressLine.trim(),
          courierId: selectedCourier.id,
          paymentMethod,
          fromTryon: items.some((it) => it.fromTryon),
          items: items.map((it) => ({
            productId: it.productId,
            size: it.size,
            qty: it.qty,
          })),
        }),
      });

      const data = (await res.json()) as { order?: { id: string }; error?: string };
      if (!res.ok || !data.order) {
        setSubmitError(data.error || "Gagal membuat pesanan, periksa data Anda.");
        setSubmitting(false);
        return;
      }

      try {
        const raw = window.localStorage.getItem(RECENT_ORDERS_KEY);
        const existing = raw ? (JSON.parse(raw) as unknown) : [];
        const list = Array.isArray(existing)
          ? existing.filter((x): x is string => typeof x === "string")
          : [];
        const updated = [data.order.id, ...list.filter((id) => id !== data.order!.id)].slice(
          0,
          10,
        );
        window.localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }

      clearCart();
      router.push(`/orders?highlight=${encodeURIComponent(data.order.id)}`);
    } catch {
      setSubmitError("Koneksi terputus saat memproses pesanan. Silakan coba lagi.");
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-white/[0.09] bg-[#0D0D11] p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-medium text-[#F4F2EE]">
            Bag Belanja Kosong
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Pilih artikel favoritmu dari katalog atau padukan outfit di Try-On Studio terlebih
            dahulu sebelum checkout.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/shop"
              className="rounded-full bg-[#F4F2EE] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#070709] hover:bg-[#EA580C] hover:text-white transition-colors"
            >
              Jelajahi Katalog
            </Link>
            <Link
              href="/try-on"
              className="rounded-full border border-white/15 bg-white/[0.04] px-6 py-2.5 text-xs font-medium text-zinc-200 hover:border-[#EA580C] hover:text-orange-300 transition-colors"
            >
              Buka Try-On Studio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 text-[#F4F2EE]">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-6">
        <div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Lanjut Belanja
          </Link>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#F4F2EE] sm:text-4xl">
            Checkout{" "}
            <span className="font-editorial italic font-normal text-zinc-300">Pesanan</span>
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Kolom bertanda <span aria-hidden="true">*</span> wajib diisi. Pengiriman ke 27+ kota
            Indonesia.
          </p>
        </div>
      </div>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className="grid gap-8 lg:grid-cols-12 lg:items-start"
      >
        {/* LEFT COLUMN: Shipping & Payment Form */}
        <div className="space-y-6 lg:col-span-7">
          {/* Contact Info */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#0D0D11] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h2 className="font-display text-base font-medium text-[#F4F2EE]">
                1. Informasi Penerima
              </h2>
              {!customer ? (
                <Link href="/account" className="text-xs font-medium text-orange-300 hover:underline">
                  Masuk untuk isi otomatis →
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Masuk sebagai {customer.name}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="co-name" className="block text-xs font-semibold text-zinc-200">
                Nama Lengkap <span aria-hidden="true">*</span>
              </label>
              <span id="co-name-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                Sesuai nama penerima paket di lokasi tujuan.
              </span>
              <input
                id="co-name"
                name="customerName"
                type="text"
                required
                autoComplete="name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                aria-describedby="co-name-hint"
                data-error="co-name-error"
                placeholder="Contoh: Nabila Putri"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
              />
              <div id="co-name-error" className="field-error">
                <span role="img" aria-label="Error">
                  !
                </span>{" "}
                Nama lengkap penerima wajib diisi.
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-email" className="block text-xs font-semibold text-zinc-200">
                  Alamat Email <span aria-hidden="true">*</span>
                </label>
                <span id="co-email-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                  Format: nama@domain.id (untuk resi &amp; pelacakan)
                </span>
                <input
                  id="co-email"
                  name="customerEmail"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  aria-describedby="co-email-hint"
                  data-error="co-email-error"
                  placeholder="nabila@contoh.id"
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
                />
                <div id="co-email-error" className="field-error">
                  <span role="img" aria-label="Error">
                    !
                  </span>{" "}
                  Masukkan alamat email yang valid (contoh: nama@domain.id).
                </div>
              </div>

              <div>
                <label htmlFor="co-phone" className="block text-xs font-semibold text-zinc-200">
                  No. WhatsApp / Telepon <span aria-hidden="true">*</span>
                </label>
                <span id="co-phone-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                  Format: 08xx-xxxx-xxxx (aktif untuk kurir)
                </span>
                <input
                  id="co-phone"
                  name="customerPhone"
                  type="tel"
                  required
                  minLength={8}
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  aria-describedby="co-phone-hint"
                  data-error="co-phone-error"
                  placeholder="0812-8841-2201"
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
                />
                <div id="co-phone-error" className="field-error">
                  <span role="img" aria-label="Error">
                    !
                  </span>{" "}
                  Nomor telepon minimal 8 digit wajib diisi.
                </div>
              </div>
            </div>
          </section>

          {/* Shipping Destination */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#0D0D11] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h2 className="inline-flex items-center gap-2 font-display text-base font-medium text-[#F4F2EE]">
                <MapPin className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                2. Alamat Pengiriman Indonesia
              </h2>
              <span className="font-dot text-[11px] font-semibold text-zinc-400">
                {selectedCity.region.toUpperCase()}
              </span>
            </div>

            <div>
              <label htmlFor="co-city" className="block text-xs font-semibold text-zinc-200">
                Kota / Kabupaten &amp; Provinsi <span aria-hidden="true">*</span>
              </label>
              <span id="co-city-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                Menentukan tarif kurir &amp; ketersediaan Same Day / Instant.
              </span>
              <select
                id="co-city"
                name="cityId"
                required
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                aria-describedby="co-city-hint"
                data-error="co-city-error"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F4F2EE] focus:border-[#EA580C] focus:outline-none cursor-pointer"
              >
                {citiesByRegion.map((group) => (
                  <optgroup key={group.region} label={group.region}>
                    {group.cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.city} — {c.province} (Est. {c.estimatedDays})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <div id="co-city-error" className="field-error">
                <span role="img" aria-label="Error">
                  !
                </span>{" "}
                Pilih kota tujuan pengiriman.
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2.5 py-1">
                  Provinsi: <strong className="text-[#F4F2EE]">{selectedCity.province}</strong>
                </span>
                <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2.5 py-1">
                  Estimasi Reguler:{" "}
                  <strong className="text-[#F4F2EE]">{selectedCity.estimatedDays}</strong>
                </span>
                {selectedCity.supportsInstant ? (
                  <span className="rounded-md border border-[#EA580C]/35 bg-[#EA580C]/15 px-2.5 py-1 font-semibold text-orange-300">
                    Mendukung Same Day &amp; Instant
                  </span>
                ) : null}
              </div>
            </div>

            <div>
              <label htmlFor="co-address" className="block text-xs font-semibold text-zinc-200">
                Alamat Lengkap <span aria-hidden="true">*</span>
              </label>
              <span id="co-address-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                Sertakan nama jalan, nomor rumah/gedung, patokan, dan kode pos.
              </span>
              <textarea
                id="co-address"
                name="addressLine"
                required
                minLength={10}
                rows={3}
                autoComplete="street-address"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                aria-describedby="co-address-hint"
                data-error="co-address-error"
                placeholder="Jl. Senopati No. 42, Kebayoran Baru, Jakarta Selatan 12190"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
              />
              <div id="co-address-error" className="field-error">
                <span role="img" aria-label="Error">
                  !
                </span>{" "}
                Alamat lengkap minimal 10 karakter wajib diisi.
              </div>
            </div>
          </section>

          {/* Courier Selector */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#0D0D11] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h2 className="inline-flex items-center gap-2 font-display text-base font-medium text-[#F4F2EE]">
                <Truck className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                3. Pilih Kurir Pengiriman
              </h2>
              {qualifiesFreeShipping ? (
                <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  Gratis Ongkir Aktif
                </span>
              ) : null}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {COURIERS.map((courier) => {
                const disabled = courier.instantOnly && !selectedCity.supportsInstant;
                const active = courierId === courier.id;
                const fee = Math.round(selectedCity.baseShippingIdr * courier.multiplier);
                return (
                  <label
                    key={courier.id}
                    className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 transition-all ${
                      disabled
                        ? "cursor-not-allowed border-white/[0.05] bg-white/[0.02] opacity-45"
                        : active
                          ? "cursor-pointer border-[#EA580C] bg-[#EA580C]/10 ring-1 ring-[#EA580C]/60"
                          : "cursor-pointer border-white/[0.08] bg-[#131318] hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="courierId"
                        value={courier.id}
                        checked={active}
                        disabled={disabled}
                        onChange={() => setCourierId(courier.id)}
                        className="mt-0.5 accent-[#EA580C]"
                      />
                      <div>
                        <p className="text-xs font-semibold text-[#F4F2EE]">{courier.name}</p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          {disabled
                            ? "Khusus Jabodetabek & Bandung"
                            : courier.etaBoost || selectedCity.estimatedDays}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      {qualifiesFreeShipping && !disabled ? (
                        <div>
                          <span className="block text-[10px] text-zinc-500 line-through">
                            {formatIdr(fee)}
                          </span>
                          <span className="font-dot text-xs font-semibold text-emerald-400">
                            GRATIS
                          </span>
                        </div>
                      ) : (
                        <span className="font-dot text-xs font-semibold text-[#F4F2EE]">
                          {formatIdr(fee)}
                        </span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Payment Method */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#0D0D11] p-6 space-y-4">
            <div className="border-b border-white/[0.07] pb-3">
              <h2 className="inline-flex items-center gap-2 font-display text-base font-medium text-[#F4F2EE]">
                <CreditCard className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                4. Metode Pembayaran
              </h2>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {PAYMENT_METHODS.map((pm) => {
                const active = paymentMethod === pm.id;
                return (
                  <label
                    key={pm.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 transition-all ${
                      active
                        ? "border-[#F4F2EE] bg-white/[0.08]"
                        : "border-white/[0.08] bg-[#131318] hover:border-white/25"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={pm.id}
                      checked={active}
                      onChange={() => setPaymentMethod(pm.id)}
                      className="mt-0.5 accent-[#EA580C]"
                    />
                    <div>
                      <p className="text-xs font-semibold text-[#F4F2EE]">{pm.label}</p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">{pm.note}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Sticky Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-white/[0.09] bg-[#0D0D11] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h2 className="font-display text-base font-medium text-[#F4F2EE]">
                Ringkasan Pesanan
              </h2>
              <span className="font-dot text-xs font-semibold text-zinc-400">
                {items.reduce((acc, i) => acc + i.qty, 0)} ITEM
              </span>
            </div>

            <ul className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto pr-1">
              {items.map((it) => (
                <li key={`${it.productId}-${it.size}`} className="flex items-center gap-3 py-3">
                  <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#1B1B20]">
                    <img
                      src={it.imageUrl}
                      alt={it.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-[#F4F2EE]">{it.name}</p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      Size {it.size} × {it.qty}
                      {it.fromTryon ? " • Try-On" : ""}
                    </p>
                  </div>
                  <span className="font-dot text-xs font-semibold text-[#F4F2EE] tabular-nums">
                    {formatIdr(it.priceIdr * it.qty)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-2.5 border-t border-white/[0.07] pt-4 text-sm">
              <div className="flex items-center justify-between text-zinc-400">
                <span>Subtotal Produk</span>
                <span className="font-medium text-[#F4F2EE]">{formatIdr(subtotalIdr)}</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>
                  Ongkir ({selectedCourier.name} → {selectedCity.city})
                </span>
                {qualifiesFreeShipping ? (
                  <span className="font-semibold text-emerald-400">Gratis</span>
                ) : (
                  <span className="font-medium text-[#F4F2EE]">{formatIdr(shippingFee)}</span>
                )}
              </div>
              <div className="flex items-baseline justify-between border-t border-white/[0.08] pt-3">
                <span className="font-display text-sm font-medium text-[#F4F2EE]">Total Bayar</span>
                <span className="font-dot text-2xl font-semibold text-[#F4F2EE]">
                  {formatIdr(grandTotal)}
                </span>
              </div>
            </div>

            {submitError ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/35 bg-rose-950/50 px-3.5 py-2.5 text-xs font-medium text-rose-200"
              >
                {submitError}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F4F2EE] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white disabled:opacity-60 cursor-pointer"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {submitting ? "Memproses Pesanan..." : "Bayar & Buat Pesanan"}
            </button>

            <p className="text-center text-[11px] text-zinc-500">
              Stok diverifikasi real-time. Garansi tukar size 7 hari setelah paket diterima.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
