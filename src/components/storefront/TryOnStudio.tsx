"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkPlus,
  Check,
  RotateCcw,
  ShoppingBag,
  Shuffle,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { formatIdr } from "@/lib/format";
import type { CartItem, ProductDTO } from "@/lib/types";
import { useCart } from "./CartProvider";
import { CATEGORY_LABELS } from "./ProductCard";

type CategoryKey = ProductDTO["category"];

const CATEGORIES: CategoryKey[] = ["tops", "bottoms", "footwear"];

const CATEGORY_TABS: Array<{ id: CategoryKey; label: string }> = [
  { id: "tops", label: "Atasan" },
  { id: "bottoms", label: "Bawahan" },
  { id: "footwear", label: "Sepatu" },
];

const DEFAULT_SLUGS: Partial<Record<CategoryKey, string>> = {
  tops: "sol-top-04",
  bottoms: "sol-btm-01",
  footwear: "sol-shs-02",
};

interface SavedLookItem {
  slug: string;
  size: string;
  category: CategoryKey;
}

interface SavedLookDTO {
  id: string;
  customerSessionId: string;
  name: string;
  modelGender: "female";
  items: SavedLookItem[] | string[];
  createdAt: string;
}

function getDefaultSize(product: ProductDTO): string {
  const entries = Object.entries(product.sizes);
  const preferred = ["S", "M", "38", "37", "XS", "L", "39"];
  for (const p of preferred) {
    if ((product.sizes[p] ?? 0) > 0) return p;
  }
  return entries.find(([, q]) => q > 0)?.[0] ?? entries[0]?.[0] ?? "S";
}

export function TryOnStudio({
  products,
  initialEquipSlug,
}: {
  products: ProductDTO[];
  initialEquipSlug?: string;
}) {
  const { sessionId, addMany, setCartOpen } = useCart();

  const findProductBySlug = useCallback(
    (slug?: string | null) => {
      if (!slug) return undefined;
      return products.find((p) => p.slug === slug || p.id === slug);
    },
    [products],
  );

  const buildDefaultOutfit = useCallback(
    (extraSlug?: string): Partial<Record<CategoryKey, ProductDTO>> => {
      const next: Partial<Record<CategoryKey, ProductDTO>> = {};
      for (const cat of CATEGORIES) {
        const p = findProductBySlug(DEFAULT_SLUGS[cat]) ?? products.find((x) => x.category === cat);
        if (p) next[cat] = p;
      }
      if (extraSlug) {
        const extra = findProductBySlug(extraSlug);
        if (extra) next[extra.category] = extra;
      }
      return next;
    },
    [findProductBySlug, products],
  );

  const initialSetup = useMemo(() => {
    const target = findProductBySlug(initialEquipSlug);
    const outfit = buildDefaultOutfit(target?.slug);
    const sizes: Partial<Record<CategoryKey, string>> = {};
    for (const [cat, prod] of Object.entries(outfit)) {
      if (prod) sizes[cat as CategoryKey] = getDefaultSize(prod);
    }
    return { outfit, sizes, tab: (target?.category ?? "tops") as CategoryKey };
  }, [findProductBySlug, buildDefaultOutfit, initialEquipSlug]);

  const [activeTab, setActiveTab] = useState<CategoryKey>(initialSetup.tab);
  const [equipped, setEquipped] = useState<Partial<Record<CategoryKey, ProductDTO>>>(
    initialSetup.outfit,
  );
  const [selectedSizes, setSelectedSizes] = useState<Partial<Record<CategoryKey, string>>>(
    initialSetup.sizes,
  );
  const [lookName, setLookName] = useState("");
  const [savedLooks, setSavedLooks] = useState<SavedLookDTO[]>([]);
  const [savingLook, setSavingLook] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    const loadSaved = async () => {
      try {
        const res = await fetch(
          `/api/store/tryon?sessionId=${encodeURIComponent(sessionId)}`,
          { cache: "no-store" },
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { savedLooks: SavedLookDTO[] };
        if (!cancelled) setSavedLooks(data.savedLooks ?? []);
      } catch {
        // ignore transient network errors
      }
    };
    void loadSaved();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const equippedList = useMemo(
    () => CATEGORIES.map((cat) => equipped[cat]).filter((p): p is ProductDTO => Boolean(p)),
    [equipped],
  );

  const totalOutfitPrice = useMemo(
    () => equippedList.reduce((acc, p) => acc + p.priceIdr, 0),
    [equippedList],
  );

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (equippedList.length === 0) return;

    const timer = setTimeout(() => {
      void fetch("/api/store/tryon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "event",
          modelGender: "female",
          items: equippedList.map((p) => p.slug),
          addedToCart: false,
        }),
      }).catch(() => {});
    }, 900);

    return () => clearTimeout(timer);
  }, [equippedList]);

  const toggleEquip = (product: ProductDTO) => {
    const currentlyEquipped = equipped[product.category]?.id === product.id;
    if (currentlyEquipped) {
      setEquipped((prev) => {
        const next = { ...prev };
        delete next[product.category];
        return next;
      });
      return;
    }

    setEquipped((prev) => ({ ...prev, [product.category]: product }));
    setSelectedSizes((prev) => ({
      ...prev,
      [product.category]:
        prev[product.category] && product.sizes[prev[product.category]!] !== undefined
          ? prev[product.category]
          : getDefaultSize(product),
    }));
  };

  const handleRandomize = () => {
    const next: Partial<Record<CategoryKey, ProductDTO>> = {};
    const nextSizes: Partial<Record<CategoryKey, string>> = {};
    for (const cat of CATEGORIES) {
      const pool = products.filter((p) => p.category === cat);
      if (pool.length === 0) continue;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      next[cat] = pick;
      nextSizes[cat] = getDefaultSize(pick);
    }
    setEquipped(next);
    setSelectedSizes(nextSizes);
  };

  const handleReset = () => {
    const defaults = buildDefaultOutfit();
    const sizes: Partial<Record<CategoryKey, string>> = {};
    for (const [cat, prod] of Object.entries(defaults)) {
      if (prod) sizes[cat as CategoryKey] = getDefaultSize(prod);
    }
    setEquipped(defaults);
    setSelectedSizes(sizes);
  };

  const handleClearAll = () => setEquipped({});

  const handleAddAllToCart = () => {
    const cartItems: CartItem[] = [];
    for (const item of equippedList) {
      if (item.totalStock <= 0) continue;
      const chosenSize = selectedSizes[item.category] ?? getDefaultSize(item);
      if ((item.sizes[chosenSize] ?? 0) <= 0) continue;
      cartItems.push({
        productId: item.id,
        slug: item.slug,
        name: item.name,
        imageUrl: item.imageUrl,
        gender: item.gender,
        category: item.category,
        size: chosenSize,
        priceIdr: item.priceIdr,
        qty: 1,
        fromTryon: true,
      });
    }
    if (cartItems.length === 0) return;

    addMany(cartItems);
    setCartOpen(true);

    void fetch("/api/store/tryon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "event",
        modelGender: "female",
        items: equippedList.map((p) => p.slug),
        addedToCart: true,
      }),
    }).catch(() => {});
  };

  const handleSaveLook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId || equippedList.length === 0 || savingLook) return;
    setSavingLook(true);
    setSaveFeedback(null);
    const payloadItems: SavedLookItem[] = equippedList.map((p) => ({
      slug: p.slug,
      category: p.category,
      size: selectedSizes[p.category] ?? getDefaultSize(p),
    }));
    const title = lookName.trim() || `SOLANO Look #${savedLooks.length + 1}`;

    try {
      const res = await fetch("/api/store/tryon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save",
          sessionId,
          modelGender: "female",
          name: title,
          items: payloadItems,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { look: SavedLookDTO };
        setSavedLooks((prev) => [data.look, ...prev]);
        setLookName("");
        setSaveFeedback("Look tersimpan");
        setTimeout(() => setSaveFeedback(null), 2000);
      }
    } finally {
      setSavingLook(false);
    }
  };

  const loadSavedLook = (look: SavedLookDTO) => {
    const next: Partial<Record<CategoryKey, ProductDTO>> = {};
    const nextSizes: Partial<Record<CategoryKey, string>> = {};
    for (const entry of look.items) {
      const slug = typeof entry === "string" ? entry : entry.slug;
      const prod = findProductBySlug(slug);
      if (prod) {
        next[prod.category] = prod;
        nextSizes[prod.category] =
          typeof entry === "string" ? getDefaultSize(prod) : entry.size || getDefaultSize(prod);
      }
    }
    setEquipped(next);
    setSelectedSizes(nextSizes);
  };

  const deleteSavedLook = async (id: string) => {
    if (!sessionId) return;
    setSavedLooks((prev) => prev.filter((l) => l.id !== id));
    await fetch(
      `/api/store/tryon?id=${encodeURIComponent(id)}&sessionId=${encodeURIComponent(sessionId)}`,
      { method: "DELETE" },
    ).catch(() => {});
  };

  const activeProducts = useMemo(
    () => products.filter((p) => p.category === activeTab),
    [products, activeTab],
  );

  const countByCategory = useMemo(() => {
    const counts: Record<CategoryKey, number> = { tops: 0, bottoms: 0, footwear: 0 };
    for (const p of products) counts[p.category] += 1;
    return counts;
  }, [products]);

  const totalCombinations = useMemo(
    () => Math.max(1, countByCategory.tops) * Math.max(1, countByCategory.bottoms) * Math.max(1, countByCategory.footwear),
    [countByCategory],
  );

  return (
    <div className="min-h-[calc(100dvh-64px)] bg-[#070709] text-[#F4F2EE]">
      {/* Top Darkroom Studio HUD Bar */}
      <div className="border-b border-white/[0.08] bg-[#0B0B0F]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white">
              <Sparkles className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-display text-base font-medium tracking-tight text-[#F4F2EE] sm:text-lg">
                  SOLANO{" "}
                  <span className="font-editorial italic font-normal text-zinc-300">
                    Fitting Room
                  </span>
                </h1>
                <span className="rounded-full border border-[#EA580C]/35 bg-[#EA580C]/10 px-2.5 py-0.5 font-dot text-[10px] font-semibold text-orange-300">
                  {totalCombinations} KOMBINASI
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-zinc-400">
                Real on-model fitting — siluet press-body, cropped boxy &amp; baggy drape instan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRandomize}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#EA580C] hover:text-orange-300 cursor-pointer"
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              Acak Look
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/35 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* 3-Column Obsidian Atelier Workspace */}
      <div className="mx-auto grid max-w-[1440px] gap-4 p-4 sm:p-5 lg:grid-cols-[340px_1fr_340px] xl:grid-cols-[360px_1fr_360px] lg:items-start lg:px-10">
        {/* LEFT PANEL: Wardrobe Picker */}
        <section
          aria-label="Lemari Pakaian SOLANO"
          className="order-2 lg:order-1 flex flex-col rounded-2xl border border-white/[0.08] bg-[#0D0D11] p-4 lg:max-h-[calc(100dvh-150px)]"
        >
          <div className="flex items-center justify-between pb-3">
            <h2 className="font-display text-sm font-medium text-[#F4F2EE]">Pilih Koleksi</h2>
            <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              Klik untuk coba
            </span>
          </div>

          {/* 3 Clean Category Tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.06] bg-[#070709] p-1">
            {CATEGORY_TABS.map((tab) => {
              const active = activeTab === tab.id;
              const hasEquipped = Boolean(equipped[tab.id]);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#F4F2EE] text-[#070709] font-semibold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`ml-1 text-[10px] ${active ? "text-zinc-600" : "text-zinc-500"}`}
                  >
                    ({countByCategory[tab.id]})
                  </span>
                  {hasEquipped ? (
                    <span
                      className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-[#EA580C] align-middle"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* 2-Column Studio Cards */}
          <div className="mt-3.5 grid grid-cols-2 gap-2.5 overflow-y-auto pr-0.5">
            {activeProducts.map((product) => {
              const isEquipped = equipped[product.category]?.id === product.id;
              const soldOut = product.totalStock <= 0;
              const fitLabel = product.tryonFit.female?.fitStyle ?? "Acubi Fit";

              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => toggleEquip(product)}
                  aria-pressed={isEquipped}
                  className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                    isEquipped
                      ? "border-[#EA580C] bg-[#EA580C]/10 ring-1 ring-[#EA580C]/70"
                      : "border-white/[0.08] bg-[#131318] hover:border-white/25"
                  }`}
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#1B1B20]">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute left-2 top-2 rounded-full bg-[#070709]/80 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-100 backdrop-blur-xs">
                      {fitLabel}
                    </span>
                    {isEquipped ? (
                      <span className="absolute right-2 top-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#EA580C] text-white shadow-sm">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                    ) : null}
                    {soldOut ? (
                      <span className="absolute bottom-2 left-2 rounded-full bg-[#070709]/85 px-2 py-0.5 text-[9px] font-semibold text-zinc-300">
                        Habis
                      </span>
                    ) : null}
                  </div>
                  <div className="p-2.5">
                    <p className="line-clamp-2 text-[11px] font-medium leading-tight text-[#F4F2EE]">
                      {product.name.replace("SOLANO ", "")}
                    </p>
                    <p className="mt-1 font-dot text-[11px] font-semibold text-zinc-300">
                      {formatIdr(product.priceIdr)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* CENTER STAGE: Darkroom Aperture framing Calibrated Neutral On-Model Studio */}
        <section
          aria-label="Panggung Try-On Live"
          className="order-1 lg:order-2 relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/[0.1] bg-[#0B0B0F] px-4 py-5 shadow-[0_30px_90px_rgba(0,0,0,0.65)] min-h-[480px] lg:min-h-[calc(100dvh-150px)]"
        >
          {/* Subtle architectural warm backlight behind studio aperture */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_45%,rgba(234,88,12,0.12),transparent_70%)]"
          />

          {/* Top Architectural HUD markers */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 top-4 flex items-center justify-between text-[9px] uppercase tracking-[0.24em] text-zinc-500"
          >
            <span>CALIBRATED STUDIO // 896×1200</span>
            <span className="font-dot text-orange-300/80">LIVE LAYER COMPOSITOR</span>
          </div>

          {/* Pixel-Locked 896x1200 Full-Canvas Compositor inside Illuminated Lightbox */}
          <div className="relative z-10 mt-4 mx-auto aspect-[896/1200] w-[min(86vw,390px)] max-w-full lg:h-[min(74dvh,640px)] lg:w-auto select-none overflow-hidden rounded-2xl border border-white/15 bg-[#EAEAEA] shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
            {/* Base Model (LCP) */}
            <img
              src="/images/tryon/female-base.jpg"
              alt="Model SOLANO Women Try-On Studio"
              fetchPriority="high"
              className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            />

            {/* Pixel-Locked On-Model Garment Layers (Footwear z-10 -> Bottoms z-20 -> Tops z-30) */}
            {(["footwear", "bottoms", "tops"] as CategoryKey[]).map((cat) => {
              const item = equipped[cat];
              if (!item) return null;
              const fit = item.tryonFit.female;
              if (!fit) return null;

              return (
                <img
                  key={item.id}
                  src={fit.layerUrl}
                  alt={item.name}
                  style={{ zIndex: fit.zIndex }}
                  className="pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ease-out"
                />
              );
            })}
          </div>

          {/* Stage Quick Footer Pill */}
          <div className="relative z-10 mt-4 flex items-center gap-2.5 rounded-full border border-white/12 bg-[#070709]/85 px-4 py-1.5 text-[11px] font-medium text-zinc-300 backdrop-blur-md">
            <span className="font-dot font-semibold text-[#EA580C]">ON-MODEL FIT</span>
            <span className="text-white/15">•</span>
            <span>{equippedList.length}/3 terpasang</span>
            {equippedList.length > 0 ? (
              <>
                <span className="text-white/15">•</span>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="font-semibold text-zinc-400 hover:text-rose-400 cursor-pointer"
                >
                  Lepas Semua
                </button>
              </>
            ) : null}
          </div>
        </section>

        {/* RIGHT PANEL: Dipakai Sekarang / Outfit Breakdown */}
        <aside
          aria-label="Outfit Dipakai Sekarang"
          className="order-3 flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#0D0D11] p-4 lg:max-h-[calc(100dvh-150px)] lg:overflow-y-auto"
        >
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
            <div>
              <h2 className="font-display text-sm font-medium text-[#F4F2EE]">
                Dipakai Sekarang
              </h2>
              <p className="text-[11px] text-zinc-400">
                Pilih ukuran lalu masukkan ke keranjang.
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-dot text-[11px] font-semibold text-[#F4F2EE]">
              {equippedList.length}/3
            </span>
          </div>

          {equippedList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 bg-[#070709] px-4 py-8 text-center">
              <p className="text-xs text-zinc-400">
                Belum ada item dipakai. Klik produk di sebelah kiri untuk mulai styling.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {equippedList.map((item) => {
                const chosenSize = selectedSizes[item.category] ?? getDefaultSize(item);
                const sizeEntries = Object.entries(item.sizes);
                const fitStyle = item.tryonFit.female?.fitStyle;
                return (
                  <li
                    key={item.id}
                    className="flex gap-3 rounded-xl border border-white/[0.07] bg-[#131318] p-2.5"
                  >
                    <Link
                      href={`/shop/${item.slug}`}
                      className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-[#1B1B20]"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover object-top"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                              {CATEGORY_LABELS[item.category]}
                            </span>
                            {fitStyle ? (
                              <span className="rounded bg-white/[0.07] px-1.5 py-0.5 text-[9px] font-medium text-zinc-300">
                                {fitStyle}
                              </span>
                            ) : null}
                          </div>
                          <Link
                            href={`/shop/${item.slug}`}
                            className="block truncate text-xs font-medium text-[#F4F2EE] hover:text-orange-300"
                          >
                            {item.name.replace("SOLANO ", "")}
                          </Link>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleEquip(item)}
                          aria-label={`Lepas ${item.name}`}
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-white/10 hover:text-white cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="font-dot text-xs font-semibold text-[#F4F2EE]">
                          {formatIdr(item.priceIdr)}
                        </span>
                        <label className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                          <span>Size:</span>
                          <select
                            aria-label={`Ukuran untuk ${item.name}`}
                            value={chosenSize}
                            onChange={(e) =>
                              setSelectedSizes((prev) => ({
                                ...prev,
                                [item.category]: e.target.value,
                              }))
                            }
                            className="rounded-lg border border-white/15 bg-[#070709] px-2 py-0.5 text-[11px] font-semibold text-[#F4F2EE] focus:border-[#EA580C] focus:outline-none cursor-pointer"
                          >
                            {sizeEntries.map(([sz, qty]) => (
                              <option key={sz} value={sz} disabled={qty <= 0}>
                                {sz}
                                {qty <= 0 ? " (Habis)" : ""}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Total & Shop the Look CTA */}
          <div className="space-y-3 border-t border-white/[0.07] pt-3">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-zinc-400">Total Outfit</span>
              <span className="font-dot text-lg font-semibold text-[#F4F2EE]">
                {formatIdr(totalOutfitPrice)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAddAllToCart}
              disabled={equippedList.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F4F2EE] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Tambah Semua ke Bag
            </button>

            <form onSubmit={handleSaveLook} className="flex gap-2">
              <label htmlFor="save-look-name" className="sr-only">
                Nama kombinasi Look
              </label>
              <input
                id="save-look-name"
                type="text"
                value={lookName}
                onChange={(e) => setLookName(e.target.value)}
                placeholder="Nama Look (opsional)..."
                className="flex-1 rounded-full border border-white/[0.1] bg-[#070709] px-3.5 py-2 text-xs text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
              />
              <button
                type="submit"
                disabled={equippedList.length === 0 || savingLook}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/35 hover:text-white disabled:opacity-35 cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Simpan
              </button>
            </form>
            {saveFeedback ? (
              <p className="text-center text-[11px] font-semibold text-emerald-400">
                {saveFeedback}
              </p>
            ) : null}
          </div>

          {/* Saved Looks Strip */}
          {savedLooks.length > 0 ? (
            <div className="border-t border-white/[0.07] pt-3">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
                  Look Tersimpan
                </h3>
                <span className="font-dot text-[10px] font-semibold text-zinc-500">
                  {savedLooks.length}
                </span>
              </div>
              <ul className="space-y-1.5">
                {savedLooks.map((look) => (
                  <li
                    key={look.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#131318] px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => loadSavedLook(look)}
                      className="flex-1 truncate text-left text-xs font-medium text-[#F4F2EE] hover:text-orange-300 cursor-pointer"
                    >
                      {look.name}
                      <span className="ml-1.5 text-[10px] font-normal text-zinc-500">
                        ({look.items.length} item)
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavedLook(look.id)}
                      aria-label={`Hapus ${look.name}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full text-zinc-500 hover:bg-white/10 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
