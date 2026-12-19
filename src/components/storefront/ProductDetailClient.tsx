"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  Check,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { formatIdr } from "@/lib/format";
import type { ProductDTO } from "@/lib/types";
import { useCart } from "./CartProvider";
import { CATEGORY_LABELS, GENDER_LABELS, ProductCard } from "./ProductCard";

export function ProductDetailClient({
  product,
  related,
}: {
  product: ProductDTO;
  related: ProductDTO[];
}) {
  const { addItem, setCartOpen } = useCart();
  const sizeEntries = Object.entries(product.sizes);
  const firstInStock =
    sizeEntries.find(([, qty]) => qty > 0)?.[0] ?? sizeEntries[0]?.[0] ?? "M";

  const [selectedSize, setSelectedSize] = useState(firstInStock);
  const [justAdded, setJustAdded] = useState(false);

  const selectedStock = Number(product.sizes[selectedSize] ?? 0);
  const soldOut = product.totalStock <= 0;
  const formattedPrice = formatIdr(product.priceIdr).replace(/^Rp\s?/, "");

  const handleAdd = () => {
    if (selectedStock <= 0) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.imageUrl,
      gender: product.gender,
      category: product.category,
      size: selectedSize,
      priceIdr: product.priceIdr,
      qty: 1,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <div className="bg-[#070709] text-[#F4F2EE]">
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
        {/* Top Archive Breadcrumb */}
        <div className="mb-8 flex items-center justify-between border-b border-white/[0.08] pb-4">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Katalog</span>
          </Link>
          <span className="font-dot text-[11px] uppercase tracking-[0.2em] text-zinc-500">
            ARCHIVE // {product.slug.toUpperCase()}
          </span>
        </div>

        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* LEFT: Studio Photography Plate */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-white/[0.1] bg-[#16161B] shadow-[0_30px_80px_rgba(0,0,0,0.65)]">
              <img
                src={product.imageUrl}
                alt={product.name}
                fetchPriority="high"
                className="h-full w-full object-cover object-top"
              />
              <div className="absolute left-4 top-4 flex items-center gap-2">
                <span className="rounded-full border border-white/15 bg-[#070709]/80 px-3 py-1 font-dot text-[10px] font-semibold tracking-widest text-[#F4F2EE] backdrop-blur-md">
                  {GENDER_LABELS[product.gender]}
                </span>
                <span className="rounded-full border border-white/15 bg-[#070709]/80 px-3 py-1 text-[11px] font-medium text-zinc-200 backdrop-blur-md">
                  {CATEGORY_LABELS[product.category]}
                </span>
              </div>
              {product.tryonFit.female?.fitStyle ? (
                <span className="absolute bottom-4 left-4 rounded-full border border-[#EA580C]/40 bg-[#070709]/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-orange-300 backdrop-blur-md">
                  {product.tryonFit.female.fitStyle} Fit
                </span>
              ) : null}
            </div>
          </div>

          {/* RIGHT: Obsidian Spec Sheet */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div className="space-y-6">
              <div className="border-b border-white/[0.08] pb-6">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <span
                    className="h-3 w-3 rounded-full border border-white/25"
                    style={{ backgroundColor: product.colorHex }}
                    aria-hidden="true"
                  />
                  <span>{product.colorName}</span>
                  <span className="text-zinc-600">/</span>
                  <span className="font-dot text-[11px] text-zinc-400">
                    {product.slug.toUpperCase()}
                  </span>
                </div>
                <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-[#F4F2EE] sm:text-4xl">
                  {product.name.replace(/^SOLANO\s+/i, "")}
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">{product.subtitle}</p>
                <p className="mt-5 font-dot text-3xl font-semibold text-[#F4F2EE]">
                  <span className="mr-1.5 text-lg font-normal text-zinc-500">Rp</span>
                  {formattedPrice}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-zinc-300">{product.description}</p>

              {/* Fabric & Fit Specs */}
              <div className="grid gap-3 rounded-2xl border border-white/[0.08] bg-[#0D0D11] p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
                    Material
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#F4F2EE]">
                    {product.fabricSpec}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
                    Karakter Fit
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#F4F2EE]">{product.fitNote}</p>
                </div>
              </div>

              {/* Live Per-Size Inventory Selector */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-[0.14em] text-zinc-200">
                    Pilih Ukuran
                  </span>
                  <span className="text-zinc-400">
                    {soldOut
                      ? "Stok sedang habis"
                      : `Stok ukuran ${selectedSize}: ${selectedStock} pcs`}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {sizeEntries.map(([size, qty]) => {
                    const disabled = qty <= 0;
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSelectedSize(size)}
                        className={`flex flex-col items-center justify-center rounded-xl border py-2.5 text-xs font-semibold transition-all cursor-pointer disabled:cursor-not-allowed disabled:border-white/[0.05] disabled:bg-white/[0.02] disabled:text-zinc-600 ${
                          active
                            ? "border-[#F4F2EE] bg-[#F4F2EE] text-[#070709]"
                            : "border-white/[0.1] bg-[#0D0D11] text-zinc-200 hover:border-white/35"
                        }`}
                      >
                        <span>{size}</span>
                        <span
                          className={`mt-0.5 text-[10px] font-normal ${
                            active ? "text-zinc-600" : "text-zinc-500"
                          }`}
                        >
                          {disabled ? "Habis" : `${qty} ada`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CTAs */}
              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <button
                  type="button"
                  disabled={soldOut || selectedStock <= 0}
                  onClick={handleAdd}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#F4F2EE] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 cursor-pointer"
                >
                  {justAdded ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Ditambahkan ke Bag
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      {soldOut ? "Stok Habis" : "Tambah ke Keranjang"}
                    </>
                  )}
                </button>

                <Link
                  href={`/try-on?equip=${encodeURIComponent(product.slug)}`}
                  className="flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#F4F2EE] transition-colors hover:border-[#EA580C] hover:text-orange-300"
                >
                  <Sparkles className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                  Coba di Try-On
                </Link>
              </div>

              {justAdded ? (
                <div className="flex items-center justify-between rounded-2xl border border-[#EA580C]/35 bg-[#EA580C]/10 px-4 py-3 text-xs text-orange-200">
                  <span>Item sudah masuk ke keranjang belanjamu.</span>
                  <button
                    type="button"
                    onClick={() => setCartOpen(true)}
                    className="font-semibold text-white underline-offset-4 hover:underline cursor-pointer"
                  >
                    Buka Bag →
                  </button>
                </div>
              ) : null}

              {/* Guarantees */}
              <div className="grid grid-cols-1 gap-2.5 text-xs text-zinc-300 sm:grid-cols-3">
                <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#0D0D11] px-3 py-2.5">
                  <Truck className="h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
                  <span>Gratis ongkir &gt; Rp 1,5jt</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#0D0D11] px-3 py-2.5">
                  <RefreshCw className="h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
                  <span>Tukar size 7 hari</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#0D0D11] px-3 py-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
                  <span>Garansi bahan &amp; jahitan</span>
                </div>
              </div>
            </div>

            {/* Size Chart Table */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#0D0D11] p-5">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-400">
                Panduan Ukuran SOLANO
              </h2>
              <div className="mt-3 overflow-x-auto">
                {product.category === "footwear" ? (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.08] text-zinc-400">
                      <tr>
                        <th className="py-2 pr-3 font-semibold">EU</th>
                        <th className="py-2 pr-3 font-semibold">36</th>
                        <th className="py-2 pr-3 font-semibold">37</th>
                        <th className="py-2 pr-3 font-semibold">38</th>
                        <th className="py-2 pr-3 font-semibold">39</th>
                        <th className="py-2 pr-3 font-semibold">40</th>
                        <th className="py-2 font-semibold">41</th>
                      </tr>
                    </thead>
                    <tbody className="text-zinc-300">
                      <tr>
                        <td className="py-2.5 pr-3 font-medium text-zinc-400">Insole (cm)</td>
                        <td className="py-2.5 pr-3">23.0</td>
                        <td className="py-2.5 pr-3">23.5</td>
                        <td className="py-2.5 pr-3">24.0</td>
                        <td className="py-2.5 pr-3">24.5</td>
                        <td className="py-2.5 pr-3">25.5</td>
                        <td className="py-2.5">26.0</td>
                      </tr>
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.08] text-zinc-400">
                      <tr>
                        <th className="py-2 pr-3 font-semibold">Ukuran</th>
                        <th className="py-2 pr-3 font-semibold">Tinggi Badan</th>
                        <th className="py-2 pr-3 font-semibold">Berat Badan</th>
                        <th className="py-2 font-semibold">
                          {product.gender === "women" ? "Lingkar Pinggang" : "Lingkar Dada"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-zinc-300">
                      <tr>
                        <td className="py-2 pr-3 font-semibold text-white">XS</td>
                        <td className="py-2 pr-3">152–160 cm</td>
                        <td className="py-2 pr-3">42–50 kg</td>
                        <td className="py-2">62–66 cm</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-semibold text-white">S</td>
                        <td className="py-2 pr-3">158–166 cm</td>
                        <td className="py-2 pr-3">48–56 kg</td>
                        <td className="py-2">66–70 cm</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-semibold text-white">M</td>
                        <td className="py-2 pr-3">164–172 cm</td>
                        <td className="py-2 pr-3">56–64 kg</td>
                        <td className="py-2">70–75 cm</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-semibold text-white">L</td>
                        <td className="py-2 pr-3">168+ cm</td>
                        <td className="py-2 pr-3">64+ kg</td>
                        <td className="py-2">75–80 cm</td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 ? (
          <section className="mt-20 border-t border-white/[0.08] pt-14">
            <div className="mb-8 flex items-end justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#EA580C]">
                  PADU-PADAN DROP 01
                </p>
                <h2 className="mt-2 font-display text-2xl font-medium text-[#F4F2EE] sm:text-3xl">
                  Lengkapi{" "}
                  <span className="font-editorial italic font-normal text-zinc-300">
                    Gaya Ini
                  </span>
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-xs font-medium text-zinc-400 hover:text-white transition-colors"
              >
                Lihat Semua →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {related.map((item, idx) => (
                <ProductCard key={item.id} product={item} lazy index={idx} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
