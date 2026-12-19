"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Layers,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { formatIdr } from "@/lib/format";
import type { ProductDTO } from "@/lib/types";
import { CATEGORY_LABELS, ProductCard } from "./ProductCard";

const FIT_OPTIONS = [
  { id: "all", label: "Semua Siluet" },
  { id: "Press-Body", label: "Press-Body" },
  { id: "Boxy", label: "Boxy & Cropped" },
  { id: "Baggy", label: "Baggy & Cargo" },
  { id: "Chunky", label: "Chunky & Platform" },
] as const;

const CATEGORY_OPTIONS = [
  { id: "all", label: "Semua" },
  { id: "tops", label: "Atasan" },
  { id: "bottoms", label: "Bawahan" },
  { id: "footwear", label: "Sepatu" },
] as const;

type SortMode = "newest" | "price_asc" | "price_desc";
type ViewMode = "grid" | "archive";

export function ShopCatalogClient({
  products,
  initialGender = "all",
  initialCategory = "all",
  initialQuery = "",
}: {
  products: ProductDTO[];
  initialGender?: string;
  initialCategory?: string;
  initialQuery?: string;
}) {
  const validFit = FIT_OPTIONS.some((g) => g.id === initialGender)
    ? initialGender
    : "all";
  const validCat = CATEGORY_OPTIONS.some((c) => c.id === initialCategory)
    ? initialCategory
    : "all";

  const [fitFilter, setFitFilter] = useState(validFit);
  const [category, setCategory] = useState(validCat);
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortMode>("newest");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [archiveIdx, setArchiveIdx] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (fitFilter !== "all") {
        const fit = p.tryonFit.female?.fitStyle ?? "";
        if (fitFilter === "Chunky") {
          if (!["Chunky", "Structured", "Relaxed"].includes(fit)) return false;
        } else if (fit !== fitFilter) {
          return false;
        }
      }
      if (category !== "all" && p.category !== category) return false;
      if (q) {
        const hay = `${p.name} ${p.subtitle} ${p.colorName} ${p.fabricSpec}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === "price_asc") {
      return [...list].sort((a, b) => a.priceIdr - b.priceIdr);
    }
    if (sort === "price_desc") {
      return [...list].sort((a, b) => b.priceIdr - a.priceIdr);
    }
    return list;
  }, [products, fitFilter, category, query, sort]);

  // Keep archive index valid when filters narrow the list
  useEffect(() => {
    if (archiveIdx >= filtered.length) {
      setArchiveIdx(0);
    }
  }, [filtered.length, archiveIdx]);

  const hasFilters = fitFilter !== "all" || category !== "all" || query.trim() !== "";
  const activeArchiveProduct = filtered[archiveIdx] ?? filtered[0] ?? null;

  const stepArchive = (dir: -1 | 1) => {
    if (filtered.length === 0) return;
    setArchiveIdx((prev) => (prev + dir + filtered.length) % filtered.length);
  };

  return (
    <div className="relative min-h-[calc(100dvh-64px)] bg-[#070709] text-[#F4F2EE]">
      {/* Subtle Top Architectural Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_55%_65%_at_50%_0%,rgba(196,138,73,0.14),transparent_72%)]"
      />

      <div className="relative mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        {/* Editorial Header + View Mode Switcher */}
        <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#EA580C]">
              SOLANO WOMEN • DROP 01 ARCHIVE
            </p>
            <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#F4F2EE] sm:text-5xl">
              Katalog{" "}
              <span className="font-editorial italic font-normal text-zinc-300">
                Streetwear
              </span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-zinc-400">
              Koleksi Acubi &amp; Y2K streetwear wanita dengan stok live per ukuran dan On-Model
              Try-On instan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-2 font-dot text-xs text-zinc-300">
              <span className="text-[#F4F2EE]">{String(filtered.length).padStart(2, "0")}</span>
              <span className="mx-1 text-zinc-600">/</span>
              <span>{String(products.length).padStart(2, "0")} SKU</span>
            </div>

            {/* Grid vs 3D Archive Rack Toggle (Low Hour / RedRoom inspired) */}
            <div
              role="group"
              aria-label="Mode tampilan katalog"
              className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.04] p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-[#F4F2EE] text-[#070709] font-semibold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("archive")}
                aria-pressed={viewMode === "archive"}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === "archive"
                    ? "bg-[#EA580C] text-white font-semibold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>3D Archive</span>
              </button>
            </div>
          </div>
        </div>

        {/* Smoked-Glass Filter Rail */}
        <div className="mt-6 space-y-4 rounded-2xl border border-white/[0.08] bg-[#0D0D11]/90 p-4 backdrop-blur-md">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Silhouette Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Siluet
              </span>
              {FIT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFitFilter(opt.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    fitFilter === opt.id
                      ? "bg-[#F4F2EE] text-[#070709] font-semibold"
                      : "border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Search & Sort */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                  aria-hidden="true"
                />
                <label htmlFor="shop-search-input" className="sr-only">
                  Cari produk SOLANO
                </label>
                <input
                  id="shop-search-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari hoodie, warna, bahan..."
                  className="w-full rounded-full border border-white/[0.1] bg-[#070709] py-2 pl-9 pr-3.5 text-xs text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="shop-sort-select" className="sr-only">
                  Urutkan produk
                </label>
                <select
                  id="shop-sort-select"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortMode)}
                  className="rounded-full border border-white/[0.1] bg-[#070709] px-3.5 py-2 text-xs font-medium text-zinc-200 focus:border-[#EA580C] focus:outline-none cursor-pointer"
                >
                  <option value="newest">Terbaru (Drop 01)</option>
                  <option value="price_asc">Harga Terendah</option>
                  <option value="price_desc">Harga Tertinggi</option>
                </select>
              </div>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                Kategori
              </span>
              {CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    category === cat.id
                      ? "bg-[#EA580C] text-white font-semibold"
                      : "border border-white/[0.08] bg-white/[0.02] text-zinc-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setFitFilter("all");
                  setCategory("all");
                  setQuery("");
                }}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs font-medium text-zinc-300 hover:border-white/30 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Filter
              </button>
            ) : null}
          </div>
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-white/15 bg-[#0D0D11] px-6 py-16 text-center">
            <p className="font-display text-lg font-medium text-[#F4F2EE]">
              Tidak ada artikel yang cocok
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              Coba ubah filter siluet, kategori, atau kata kunci pencarianmu.
            </p>
            <button
              type="button"
              onClick={() => {
                setFitFilter("all");
                setCategory("all");
                setQuery("");
              }}
              className="mt-5 rounded-full bg-[#F4F2EE] px-5 py-2.5 text-xs font-semibold text-[#070709] hover:bg-[#EA580C] hover:text-white cursor-pointer"
            >
              Tampilkan Semua Artikel
            </button>
          </div>
        ) : viewMode === "archive" && activeArchiveProduct ? (
          /* =====================================================================
             3D STACKED SLEEVE ARCHIVE RACK (Inspired by Low Hour / RedRoom)
             ===================================================================== */
          <section
            aria-label="3D Archive Sleeve Rack"
            className="mt-8 overflow-hidden rounded-3xl border border-white/[0.09] bg-[#050507] p-6 sm:p-10"
          >
            <div className="grid items-center gap-10 lg:grid-cols-12">
              {/* Left Editorial Info for Active Sleeve */}
              <div className="lg:col-span-5 space-y-5 order-2 lg:order-1">
                <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-zinc-400">
                  <span className="font-dot text-sm text-[#EA580C]">
                    {String(archiveIdx + 1).padStart(2, "0")} /{" "}
                    {String(filtered.length).padStart(2, "0")}
                  </span>
                  <span className="text-white/20">•</span>
                  <span>{CATEGORY_LABELS[activeArchiveProduct.category]}</span>
                  <span className="text-white/20">•</span>
                  <span>{activeArchiveProduct.tryonFit.female?.fitStyle ?? "Acubi"}</span>
                </div>

                <div>
                  <h2 className="font-editorial italic text-4xl sm:text-5xl leading-[0.98] text-[#F4F2EE]">
                    {activeArchiveProduct.name.replace(/^SOLANO\s+/i, "")}
                  </h2>
                  <p className="mt-2 text-xs uppercase tracking-[0.16em] text-zinc-400">
                    {activeArchiveProduct.subtitle}
                  </p>
                </div>

                <p className="text-sm leading-relaxed text-zinc-300">
                  {activeArchiveProduct.description}
                </p>

                <div className="grid grid-cols-2 gap-3 border-y border-white/[0.08] py-4 text-xs">
                  <div>
                    <span className="block text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                      Warna &amp; Bahan
                    </span>
                    <span className="mt-1 inline-flex items-center gap-2 font-medium text-[#F4F2EE]">
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/25"
                        style={{ backgroundColor: activeArchiveProduct.colorHex }}
                      />
                      {activeArchiveProduct.colorName}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                      Harga
                    </span>
                    <span className="mt-1 block font-dot text-lg font-semibold text-[#F4F2EE]">
                      {formatIdr(activeArchiveProduct.priceIdr)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Link
                    href={`/shop/${activeArchiveProduct.slug}`}
                    className="inline-flex items-center gap-2 rounded-full bg-[#F4F2EE] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white"
                  >
                    <span>Pilih Ukuran &amp; Beli</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/try-on?equip=${encodeURIComponent(activeArchiveProduct.slug)}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-5 py-3 text-xs font-semibold text-white transition-colors hover:border-[#EA580C]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" />
                    <span>Coba di Try-On</span>
                  </Link>
                </div>

                {/* Sleeve Index Navigator */}
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => stepArchive(-1)}
                    aria-label="Artikel sebelumnya"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-zinc-200 hover:border-white/35 hover:text-white cursor-pointer"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepArchive(1)}
                    aria-label="Artikel berikutnya"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-zinc-200 hover:border-white/35 hover:text-white cursor-pointer"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <span className="ml-2 text-[11px] text-zinc-500">
                    Klik sleeve pada rak 3D atau gunakan panah untuk mengganti
                  </span>
                </div>
              </div>

              {/* Right: Vertical 3D Stacked Archive Sleeves */}
              <div className="lg:col-span-7 order-1 lg:order-2">
                <div className="solano-perspective relative flex h-[430px] sm:h-[500px] items-center justify-center overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(234,88,12,0.18)_0%,transparent_70%)] blur-2xl"
                  />

                  <div className="solano-preserve-3d relative h-full w-full">
                    {filtered.map((item, idx) => {
                      const diff = idx - archiveIdx;
                      const abs = Math.abs(diff);
                      if (abs > 3) return null;

                      const isActive = diff === 0;
                      const translateY = diff * 64;
                      const translateZ = isActive ? 40 : -abs * 95;
                      const rotateX = isActive ? 0 : diff > 0 ? -24 : 24;
                      const scale = isActive ? 1 : Math.max(0.76, 1 - abs * 0.08);
                      const opacity = isActive ? 1 : Math.max(0.24, 0.72 - abs * 0.18);

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setArchiveIdx(idx)}
                          aria-label={`Pilih sleeve ${item.name}`}
                          style={{
                            transform: `translate(-50%, -50%) translate3d(0px, ${translateY}px, ${translateZ}px) rotateX(${rotateX}deg) scale(${scale})`,
                            zIndex: 30 - abs * 5,
                            opacity,
                          }}
                          className={`group absolute left-1/2 top-1/2 w-[250px] sm:w-[300px] aspect-[4/5] rounded-2xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                            isActive
                              ? "shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
                              : "hover:opacity-90"
                          }`}
                        >
                          {/* Peeking Spec Disc/Card (inspired by vinyl sliding out of sleeve) */}
                          <div
                            aria-hidden="true"
                            className={`absolute inset-y-5 -right-10 w-24 rounded-r-2xl border border-white/15 bg-gradient-to-br from-[#1B1B22] to-[#0D0D11] p-3 flex flex-col justify-between text-right transition-transform duration-500 ${
                              isActive
                                ? "translate-x-5 opacity-100"
                                : "-translate-x-10 opacity-0"
                            }`}
                          >
                            <span className="font-dot text-[10px] text-[#EA580C]">
                              {item.slug.toUpperCase()}
                            </span>
                            <span
                              className="ml-auto h-5 w-5 rounded-full border border-white/25"
                              style={{ backgroundColor: item.colorHex }}
                            />
                            <span className="text-[9px] uppercase tracking-widest text-zinc-400">
                              {item.tryonFit.female?.fitStyle}
                            </span>
                          </div>

                          {/* Main Sleeve Cover */}
                          <div
                            className={`relative h-full w-full overflow-hidden rounded-2xl border bg-[#16161B] ${
                              isActive ? "border-white/30" : "border-white/10"
                            }`}
                          >
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-full w-full object-cover object-top"
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-t from-[#070709]/80 via-transparent to-transparent"
                            />
                            <div className="absolute inset-x-3.5 bottom-3.5 flex items-end justify-between text-left">
                              <div>
                                <span className="font-dot text-[10px] text-orange-300">
                                  {String(idx + 1).padStart(2, "0")} // {item.colorName}
                                </span>
                                <p className="text-xs font-semibold text-white line-clamp-1">
                                  {item.name.replace(/^SOLANO\s+/i, "")}
                                </p>
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* Clean Darkroom Editorial Grid */
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {filtered.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                lazy={index >= 4}
                index={index}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
