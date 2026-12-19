"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Layers,
  Sparkles,
} from "lucide-react";
import { formatIdr } from "@/lib/format";
import type { ProductDTO } from "@/lib/types";
import { ProductCard } from "./ProductCard";

interface CampaignScene {
  id: string;
  index: string;
  label: string;
  kicker: string;
  titleItalic: string;
  titleRoman: string;
  caption: string;
  image: string;
  objectPosition: string;
  equipSlug: string;
}

const CAMPAIGN_SCENES: CampaignScene[] = [
  {
    id: "afterdark",
    index: "01",
    label: "Concrete Dusk",
    kicker: "DROP 01 • WOMEN'S ACUBI & Y2K ARCHIVE",
    titleItalic: "Silent Form,",
    titleRoman: "SOLANO 01.",
    caption:
      "Kontras siluet press-body Acubi, cropped zip hoodie, dan baggy parachute drape yang dirancang untuk gaya urban wanita Indonesia.",
    image: "/images/hero-campaign.jpg",
    objectPosition: "object-[72%_28%]",
    equipSlug: "sol-top-04",
  },
  {
    id: "pressbody",
    index: "02",
    label: "Glass Knit",
    kicker: "SCENE 02 • PRESS-BODY CONTOUR",
    titleItalic: "Sculpted",
    titleRoman: "Press-Body.",
    caption:
      "Rajut halus off-shoulder asimetris yang mengikuti lekuk bahu dan pinggang secara presisi, dipadukan cargo parachute bervolume.",
    image: "/images/editorial-pressbody.jpg",
    objectPosition: "object-[58%_20%]",
    equipSlug: "sol-top-01",
  },
  {
    id: "cropped",
    index: "03",
    label: "Brutalist Zip",
    kicker: "SCENE 03 • BOXY CROPPED PROPORTION",
    titleItalic: "Sharp Cut,",
    titleRoman: "Fluid Drape.",
    caption:
      "Cropped zip hoodie warna arang washed bertemu celana parachute krem longgar untuk proporsi streetwear Seoul–Jakarta yang effortless.",
    image: "/images/editorial-cropped.jpg",
    objectPosition: "object-[56%_22%]",
    equipSlug: "sol-top-04",
  },
  {
    id: "baggy",
    index: "04",
    label: "Corridor Flare",
    kicker: "SCENE 04 • DIRTY-WASH WIDE FLARE",
    titleItalic: "Weight &",
    titleRoman: "Movement.",
    caption:
      "Denim wide-flare dirty-wash yang jatuh menyapu chunky loafers, diimbangi espresso baby tee berpotongan ringkas.",
    image: "/images/editorial-baggy.jpg",
    objectPosition: "object-[54%_22%]",
    equipSlug: "sol-btm-01",
  },
];

interface CorridorChapter {
  id: string;
  index: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
  accentGlow: string;
  shopHref: string;
  tryonSlug: string;
  spec: string;
}

const CORRIDOR_CHAPTERS: CorridorChapter[] = [
  {
    id: "press-body",
    index: "01",
    name: "Press-Body",
    tagline: "Asymmetric Ribbed & Baby Tee",
    description:
      "Potongan atas yang memeluk kontur bahu dan pinggang secara rapi—fondasi kontras dari siluet Acubi modern.",
    image: "/images/editorial-pressbody.jpg",
    accentGlow: "rgba(234, 88, 12, 0.24)",
    shopHref: "/shop?gender=Press-Body",
    tryonSlug: "sol-top-01",
    spec: "230–240 GSM STRETCH KNIT",
  },
  {
    id: "boxy-cropped",
    index: "02",
    name: "Boxy Cropped",
    tagline: "Washed Charcoal Zip Layer",
    description:
      "Bahu jatuh terstruktur dengan panjang tepat di garis pinggang untuk menonjolkan celana bervolume di bawahnya.",
    image: "/images/editorial-cropped.jpg",
    accentGlow: "rgba(196, 138, 73, 0.28)",
    shopHref: "/shop?gender=Boxy",
    tryonSlug: "sol-top-04",
    spec: "HEAVY WASHED FLEECE",
  },
  {
    id: "baggy-drape",
    index: "03",
    name: "Baggy Drape",
    tagline: "Dirty-Wash Flare & Parachute",
    description:
      "Volume kaki lebar yang mengalir dinamis saat melangkah—tersedia dalam vintage dirty-wash denim dan parachute cargo.",
    image: "/images/editorial-baggy.jpg",
    accentGlow: "rgba(148, 163, 184, 0.24)",
    shopHref: "/shop?gender=Baggy",
    tryonSlug: "sol-btm-01",
    spec: "WIDE-LEG ARCHITECTURE",
  },
  {
    id: "chunky-sole",
    index: "04",
    name: "Chunky Sole",
    tagline: "Metallic Runner & Platform",
    description:
      "Proporsi bawah yang kokoh agar kelim celana baggy bertumpu sempurna tanpa menyentuh permukaan jalan.",
    image: "/images/editorial-footwear.jpg",
    accentGlow: "rgba(228, 228, 231, 0.2)",
    shopHref: "/shop?category=footwear",
    tryonSlug: "sol-shs-01",
    spec: "EU 36–41 SCULPTED SOLE",
  },
];

interface ZineSpread {
  index: string;
  label: string;
  title: string;
  subtitle: string;
  note: string;
  image: string;
  caption: string;
  skuSlugs: string[];
  tryonSlug: string;
}

const ZINE_SPREADS: ZineSpread[] = [
  {
    index: "00",
    label: "Sampul",
    title: "SOLANO — Issue 01",
    subtitle: "Acubi & Y2K Streetwear Lookbook",
    note: "Buka sampul buku lookbook interaktif ini untuk menelusuri 3 studi siluet utama Drop 01, lengkap dengan artikel yang bisa langsung dicoba di Fitting Room.",
    image: "/images/editorial-pressbody.jpg",
    caption: "EDISI TERBATAS • JAKARTA 2026",
    skuSlugs: ["sol-top-01", "sol-btm-02"],
    tryonSlug: "sol-top-01",
  },
  {
    index: "01",
    label: "Hlm. 02–03",
    title: "Contour × Volume",
    subtitle: "Studi 01 — Press-Body Rib Knit & Charcoal Cargo",
    note: "Permainan ketegangan antara rajut off-shoulder Warm Bone yang rapat dengan jatuh santai celana parachute arang. Ringan dipakai harian, tajam secara visual.",
    image: "/images/editorial-pressbody.jpg",
    caption: "LOOK 01 // OFF-SHOULDER KNIT + PARACHUTE CARGO",
    skuSlugs: ["sol-top-01", "sol-btm-02"],
    tryonSlug: "sol-top-01",
  },
  {
    index: "02",
    label: "Hlm. 04–05",
    title: "Brutalist Layer",
    subtitle: "Studi 02 — Cropped Zip Hoodie & Cream Parachute",
    note: "Layer luaran bertekstur washed-charcoal berpotongan cropped yang membingkai celana parachute warna krem hangat serta platform loafers hitam pekat.",
    image: "/images/editorial-cropped.jpg",
    caption: "LOOK 02 // CROPPED ZIP HOODIE + CREAM CARGO",
    skuSlugs: ["sol-top-04", "sol-btm-03", "sol-shs-02"],
    tryonSlug: "sol-top-04",
  },
  {
    index: "03",
    label: "Hlm. 06–07",
    title: "Corridor Motion",
    subtitle: "Studi 03 — Dirty-Wash Flare Denim & Metallic Sole",
    note: "Espresso baby tee berpotongan pendek bertemu dirty-wash flare denim dan kilau metallic runner—kombinasi Y2K yang paling banyak dipadukan di Try-On Studio.",
    image: "/images/editorial-baggy.jpg",
    caption: "LOOK 03 // ESPRESSO BABY TEE + DIRTY-WASH FLARE",
    skuSlugs: ["sol-top-02", "sol-btm-01", "sol-shs-01"],
    tryonSlug: "sol-btm-01",
  },
];

export function HomeExperience({ products }: { products: ProductDTO[] }) {
  const [heroIdx, setHeroIdx] = useState(0);
  const [corridorIdx, setCorridorIdx] = useState(0);
  // 0 = closed cover, 1 = spread 01, 2 = spread 02, 3 = spread 03
  const [bookPage, setBookPage] = useState(0);
  const [glassRevealIdx, setGlassRevealIdx] = useState<number | null>(null);

  const activeScene = CAMPAIGN_SCENES[heroIdx] ?? CAMPAIGN_SCENES[0];
  const activeChapter = CORRIDOR_CHAPTERS[corridorIdx] ?? CORRIDOR_CHAPTERS[0];
  const activeSpread = ZINE_SPREADS[bookPage] ?? ZINE_SPREADS[0];

  const featuredProducts = useMemo(() => products.slice(0, 8), [products]);

  const productBySlug = useMemo(() => {
    const map = new Map<string, ProductDTO>();
    for (const p of products) map.set(p.slug, p);
    return map;
  }, [products]);

  const spreadProducts = useMemo(
    () =>
      activeSpread.skuSlugs
        .map((s) => productBySlug.get(s))
        .filter((p): p is ProductDTO => Boolean(p)),
    [activeSpread, productBySlug],
  );

  const totalCombinations = useMemo(() => {
    const tops = products.filter((p) => p.category === "tops").length;
    const bottoms = products.filter((p) => p.category === "bottoms").length;
    const footwear = products.filter((p) => p.category === "footwear").length;
    return Math.max(1, tops) * Math.max(1, bottoms) * Math.max(1, footwear);
  }, [products]);

  const stepCorridor = (dir: -1 | 1) => {
    setCorridorIdx((prev) => (prev + dir + CORRIDOR_CHAPTERS.length) % CORRIDOR_CHAPTERS.length);
  };

  return (
    <div className="relative bg-[#070709] text-[#F4F2EE]">
      {/* =====================================================================
          ACT 1 — CINEMATIC DARKROOM HERO + 35MM FILMSTRIP REEL
         ===================================================================== */}
      <section className="relative flex min-h-[680px] lg:min-h-[min(calc(100svh-64px),880px)] flex-col justify-between overflow-hidden bg-[#070709]">
        {/* Crossfading Full-Bleed Campaign Plates */}
        {CAMPAIGN_SCENES.map((scene, idx) => (
          <img
            key={scene.id}
            src={scene.image}
            alt={`Kampanye SOLANO Drop 01 — ${scene.label}`}
            fetchPriority={idx === 0 ? "high" : "low"}
            loading={idx === 0 ? undefined : "lazy"}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${scene.objectPosition} transition-opacity duration-700 ease-out ${
              idx === heroIdx ? "opacity-90" : "opacity-0"
            }`}
          />
        ))}

        {/* Architectural Vignette + Film Grain */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/45 to-[#070709]/40 lg:bg-gradient-to-r lg:from-[#070709]/95 lg:via-[#070709]/55 lg:to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 solano-grain"
        />

        {/* Top Architectural HUD Bar inside Hero */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between px-4 pt-6 text-[10px] uppercase tracking-[0.24em] text-zinc-400 sm:px-6 lg:px-10">
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#EA580C]" aria-hidden="true" />
            <span>{activeScene.kicker}</span>
          </span>
          <span className="hidden sm:inline font-dot tracking-[0.2em] text-zinc-300">
            SCENE {activeScene.index} / 04
          </span>
        </div>

        {/* Center-Left Editorial Headline & Actions */}
        <div className="relative z-10 mx-auto my-auto w-full max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
          <div className="max-w-2xl">
            <h1 className="leading-[0.92] tracking-tight text-[#F4F2EE]">
              <span className="block font-editorial italic text-[clamp(3.3rem,8vw,6.8rem)] font-normal text-[#F4F2EE]">
                {activeScene.titleItalic}
              </span>
              <span className="block font-display text-[clamp(2.9rem,6.8vw,5.6rem)] font-semibold tracking-[-0.03em] text-white">
                {activeScene.titleRoman}
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-sm leading-relaxed text-zinc-300 sm:text-base">
              {activeScene.caption}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#F4F2EE] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white"
              >
                <span>Jelajahi Drop 01</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href={`/try-on?equip=${encodeURIComponent(activeScene.equipSlug)}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F4F2EE] backdrop-blur-md transition-colors hover:border-white/45 hover:bg-white/[0.14]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                <span>Buka Fitting Room</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Hero Strip: Quiet Telemetry + 35mm Filmstrip Scene Switcher */}
        <div className="relative z-10 border-t border-white/[0.08] bg-[#070709]/70 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3.5 pb-16 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10 lg:pb-3.5 lg:pr-44">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] uppercase tracking-[0.16em] text-zinc-400">
              <span>
                <strong className="font-dot text-xs text-[#F4F2EE]">
                  {String(products.length).padStart(2, "0")}
                </strong>{" "}
                Artikel
              </span>
              <span className="text-white/15" aria-hidden="true">
                /
              </span>
              <span>
                <strong className="font-dot text-xs text-[#F4F2EE]">{totalCombinations}</strong>{" "}
                Try-On Looks
              </span>
              <span className="text-white/15" aria-hidden="true">
                /
              </span>
              <span>27+ Kota ID</span>
              <span className="text-white/15" aria-hidden="true">
                /
              </span>
              <span className="text-orange-300">Tukar Size 7 Hari</span>
            </div>

            {/* Interactive 35mm Filmstrip Selector */}
            <div
              role="tablist"
              aria-label="Pilih adegan kampanye Drop 01"
              className="flex shrink-0 items-center gap-2 overflow-x-auto pb-1 lg:pb-0"
            >
              {CAMPAIGN_SCENES.map((scene, idx) => {
                const active = idx === heroIdx;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setHeroIdx(idx)}
                    className={`group relative flex shrink-0 items-center gap-2 rounded-xl border p-1.5 pr-2.5 text-left transition-all cursor-pointer ${
                      active
                        ? "border-[#EA580C]/70 bg-white/[0.1]"
                        : "border-white/[0.08] bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.07]"
                    }`}
                  >
                    <div className="relative h-8 w-10 overflow-hidden rounded-lg bg-zinc-900">
                      <img
                        src={scene.image}
                        alt=""
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div>
                      <span
                        className={`block font-dot text-[9px] leading-none ${
                          active ? "text-[#EA580C]" : "text-zinc-500"
                        }`}
                      >
                        {scene.index}
                      </span>
                      <span className="mt-1 block text-[11px] font-medium text-zinc-200 whitespace-nowrap">
                        {scene.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          ACT 2 — 3D PERSPECTIVE WIREFRAME CORRIDOR (SILHOUETTE EXHIBITION)
         ===================================================================== */}
      <section className="relative overflow-hidden border-t border-white/[0.07] bg-[#050507] py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          {/* Section Header */}
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#EA580C]">
                02 // 3D SPATIAL ARCHIVE
              </p>
              <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#F4F2EE] sm:text-4xl">
                Lorong Siluet{" "}
                <span className="font-editorial italic font-normal text-zinc-300">Drop 01</span>
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {CORRIDOR_CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setCorridorIdx(idx)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    idx === corridorIdx
                      ? "bg-[#F4F2EE] text-[#070709] font-semibold"
                      : "border border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25 hover:text-white"
                  }`}
                >
                  <span className="font-dot mr-1.5 text-[10px] opacity-70">{ch.index}</span>
                  <span className="hidden sm:inline">{ch.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 3D Perspective Wireframe Tunnel Viewport */}
          <div className="relative h-[540px] sm:h-[600px] overflow-hidden rounded-3xl border border-white/[0.09] bg-[#040406]">
            {/* Dynamic ambient back-portal glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-700"
              style={{
                background: `radial-gradient(ellipse 48% 58% at 50% 48%, ${activeChapter.accentGlow} 0%, rgba(4,4,6,0) 72%)`,
              }}
            />

            {/* 3D Wireframe Architectural Room */}
            <div
              aria-hidden="true"
              className="solano-perspective pointer-events-none absolute inset-0 overflow-hidden"
            >
              <div className="solano-preserve-3d relative h-full w-full">
                {/* Back Vanishing Portal */}
                <div
                  className="absolute left-1/2 top-1/2 h-[220px] w-[300px] -translate-x-1/2 -translate-y-1/2 border border-white/[0.14]"
                  style={{ transform: "translateZ(-460px)" }}
                />
                {/* Left Perspective Wall */}
                <div
                  className="solano-wireframe-grid absolute left-1/2 top-1/2 h-[660px] w-[1080px] -translate-x-1/2 -translate-y-1/2 opacity-55"
                  style={{
                    transform: "translateX(-460px) translateZ(-120px) rotateY(76deg)",
                  }}
                />
                {/* Right Perspective Wall */}
                <div
                  className="solano-wireframe-grid absolute left-1/2 top-1/2 h-[660px] w-[1080px] -translate-x-1/2 -translate-y-1/2 opacity-55"
                  style={{
                    transform: "translateX(460px) translateZ(-120px) rotateY(-76deg)",
                  }}
                />
                {/* Floor Grid */}
                <div
                  className="solano-wireframe-grid absolute left-1/2 top-1/2 h-[1080px] w-[1120px] -translate-x-1/2 -translate-y-1/2 opacity-45"
                  style={{
                    transform: "translateY(270px) translateZ(-120px) rotateX(78deg)",
                  }}
                />
                {/* Ceiling Grid */}
                <div
                  className="solano-wireframe-grid absolute left-1/2 top-1/2 h-[1080px] w-[1120px] -translate-x-1/2 -translate-y-1/2 opacity-35"
                  style={{
                    transform: "translateY(-270px) translateZ(-120px) rotateX(-78deg)",
                  }}
                />
              </div>
            </div>

            {/* 3D Floating Exhibition Plates positioned along Z-depth */}
            <div className="solano-perspective absolute inset-0 flex items-center justify-center">
              <div className="solano-preserve-3d relative h-full w-full">
                {CORRIDOR_CHAPTERS.map((ch, idx) => {
                  // Circular relative offset: -1 (left recess), 0 (active center), +1 (right recess), +2 (far back)
                  const total = CORRIDOR_CHAPTERS.length;
                  let rel = (idx - corridorIdx + total) % total;
                  if (rel > total / 2) rel -= total;

                  let transformStyle = "translate(-50%, -50%) translate3d(0px, -16px, 0px) scale(1)";
                  let opacityClass = "opacity-100";
                  let zLayer = 30;

                  if (rel === -1) {
                    transformStyle =
                      "translate(-50%, -50%) translate3d(-320px, -24px, -210px) rotateY(24deg) scale(0.84)";
                    opacityClass = "opacity-50 hover:opacity-80";
                    zLayer = 20;
                  } else if (rel === 1) {
                    transformStyle =
                      "translate(-50%, -50%) translate3d(320px, -24px, -210px) rotateY(-24deg) scale(0.84)";
                    opacityClass = "opacity-50 hover:opacity-80";
                    zLayer = 20;
                  } else if (rel !== 0) {
                    transformStyle =
                      "translate(-50%, -50%) translate3d(0px, -36px, -440px) scale(0.58)";
                    opacityClass = "opacity-20 pointer-events-none";
                    zLayer = 10;
                  }

                  const isActive = rel === 0;

                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setCorridorIdx(idx)}
                      aria-label={`Tampilkan chapter siluet ${ch.name}`}
                      style={{
                        transform: transformStyle,
                        zIndex: zLayer,
                      }}
                      className={`absolute left-1/2 top-[46%] w-[240px] sm:w-[278px] aspect-[3/4] overflow-hidden rounded-2xl border transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${opacityClass} ${
                        isActive
                          ? "border-white/30 shadow-[0_32px_90px_rgba(0,0,0,0.9)]"
                          : "border-white/10"
                      }`}
                    >
                      <img
                        src={ch.image}
                        alt={`Editorial SOLANO ${ch.name}`}
                        loading="lazy"
                        className="h-full w-full object-cover object-top"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#050507]/85 via-transparent to-black/25"
                      />
                      <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 font-dot text-[10px] text-zinc-200 backdrop-blur-md">
                        {ch.index} // {ch.spec}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Corridor HUD Overlay (just like Afterglow / Cloud Room) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#040406] via-[#040406]/80 to-transparent z-30"
            />
            <div className="absolute inset-x-0 bottom-0 z-40 flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
              <div className="max-w-md">
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-orange-300">
                  {activeChapter.tagline}
                </p>
                <h3 className="mt-1 font-display text-3xl font-medium tracking-tight text-white sm:text-4xl">
                  {activeChapter.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">
                  {activeChapter.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href={activeChapter.shopHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F4F2EE] px-4 py-2.5 text-xs font-semibold text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white"
                >
                  <span>Filter Siluet Ini</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href={`/try-on?equip=${encodeURIComponent(activeChapter.tryonSlug)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:border-white/35"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                  <span>Try-On</span>
                </Link>

                <div className="ml-1 inline-flex items-center gap-1 rounded-full border border-white/12 bg-black/50 p-1 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => stepCorridor(-1)}
                    aria-label="Siluet sebelumnya"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 font-dot text-xs text-zinc-300">
                    {activeChapter.index}/04
                  </span>
                  <button
                    type="button"
                    onClick={() => stepCorridor(1)}
                    aria-label="Siluet berikutnya"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          ACT 3 — INTERACTIVE 3D LOOKBOOK FLIPBOOK ("SOLANO — ISSUE 01")
         ===================================================================== */}
      <section className="relative overflow-hidden border-t border-white/[0.07] bg-[#09090C] py-20 lg:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/3 top-1/2 h-[420px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(196,138,73,0.14)_0%,transparent_70%)] blur-2xl"
        />

        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-12 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#EA580C]">
                03 // INTERACTIVE LOOKBOOK ZINE
              </p>
              <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#F4F2EE] sm:text-4xl">
                Buka &amp; Balik{" "}
                <span className="font-editorial italic font-normal text-zinc-300">
                  Issue 01
                </span>
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <BookOpen className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
              <span>Klik halaman buku atau tombol navigasi untuk membalik halaman 3D</span>
            </div>
          </div>

          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* LEFT: Physical 3D Interactive Book Stage */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div className="solano-book-perspective relative flex h-[320px] sm:h-[450px] w-full items-center justify-center overflow-hidden">
                {/* Book Drop Shadow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-5 h-10 w-[72%] rounded-[100%] bg-black/75 blur-2xl"
                />

                {/* 3D Book Assembly (shifts slightly right when open so spine stays centered) */}
                <div
                  className="solano-preserve-3d relative h-[230px] w-[162px] sm:h-[400px] sm:w-[285px] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transform:
                      bookPage === 0
                        ? "rotateX(8deg) rotateY(-22deg) translateX(0px)"
                        : "rotateX(5deg) rotateY(-4deg) translateX(48%)",
                  }}
                >
                  {/* Back Base Page (Final Right Page — Spread 03 Right: Footwear plate) */}
                  <div className="absolute inset-0 overflow-hidden rounded-r-xl border border-white/15 bg-[#121216] shadow-2xl">
                    <img
                      src="/images/editorial-footwear.jpg"
                      alt="SOLANO Footwear Editorial Plate"
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-4">
                      <p className="font-dot text-[10px] tracking-widest text-orange-300">
                        PAGE 07 // FINAL PLATE
                      </p>
                      <p className="mt-0.5 font-editorial italic text-xl text-white">
                        Metallic Runner &amp; Flare
                      </p>
                    </div>
                  </div>

                  {/* LEAF 3 (Flips on page >= 3): Front = Spread 2 Right (Cropped note) | Back = Spread 3 Left (Baggy photo) */}
                  <div
                    onClick={() => setBookPage((p) => (p >= 3 ? 2 : 3))}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setBookPage((p) => (p >= 3 ? 2 : 3));
                      }
                    }}
                    aria-label="Balik lembar 3 lookbook"
                    className="solano-book-leaf absolute inset-0 cursor-pointer"
                    style={{
                      transform: bookPage >= 3 ? "rotateY(-180deg)" : "rotateY(0deg)",
                      zIndex: bookPage >= 3 ? 30 : 10,
                    }}
                  >
                    {/* Front: Spread 2 Right (Museum paper editorial layout) */}
                    <div className="solano-book-face absolute inset-0 flex flex-col justify-between rounded-r-xl border border-black/10 bg-[#ECEAE4] p-5 sm:p-6 text-[#121215] shadow-xl">
                      <div className="flex items-center justify-between border-b border-black/10 pb-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
                        <span>STUDY 02</span>
                        <span>05</span>
                      </div>
                      <div className="space-y-2.5">
                        <p className="font-editorial italic text-3xl leading-none text-[#121215]">
                          Brutalist Layer
                        </p>
                        <p className="text-[11px] leading-relaxed text-zinc-600">
                          Cropped Zip Hoodie Charcoal bertemu Cream Parachute Cargo &amp; Chunky
                          Loafers. Siluet boxy pendek memanjangkan proporsi kaki secara alami.
                        </p>
                      </div>
                      <div className="border-t border-black/10 pt-2.5 flex items-center justify-between text-[10px] font-semibold text-zinc-700">
                        <span>SOL-TOP-04 + SOL-BTM-03</span>
                        <span className="text-[#EA580C]">Balik →</span>
                      </div>
                    </div>

                    {/* Back: Spread 3 Left (Baggy Corridor Photo) */}
                    <div className="solano-book-face solano-book-face-back absolute inset-0 overflow-hidden rounded-l-xl border border-white/10 bg-[#111114] shadow-xl">
                      <img
                        src="/images/editorial-baggy.jpg"
                        alt="SOLANO Look 03 Dirty-Wash Flare Corridor"
                        loading="lazy"
                        className="h-full w-full object-cover object-top"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                        <span className="font-dot text-[10px] text-zinc-300">PAGE 06 // LOOK 03</span>
                      </div>
                    </div>
                  </div>

                  {/* LEAF 2 (Flips on page >= 2): Front = Spread 1 Right (Press-Body photo) | Back = Spread 2 Left (Cropped photo) */}
                  <div
                    onClick={() => setBookPage((p) => (p >= 2 ? 1 : 2))}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setBookPage((p) => (p >= 2 ? 1 : 2));
                      }
                    }}
                    aria-label="Balik lembar 2 lookbook"
                    className="solano-book-leaf absolute inset-0 cursor-pointer"
                    style={{
                      transform: bookPage >= 2 ? "rotateY(-180deg)" : "rotateY(0deg)",
                      zIndex: bookPage >= 2 ? 25 : 20,
                    }}
                  >
                    {/* Front: Spread 1 Right (Press-Body Editorial Photo) */}
                    <div className="solano-book-face absolute inset-0 overflow-hidden rounded-r-xl border border-white/10 bg-[#121216] shadow-xl">
                      <img
                        src="/images/editorial-pressbody.jpg"
                        alt="SOLANO Look 01 Off-Shoulder Press-Body"
                        loading="lazy"
                        className="h-full w-full object-cover object-top"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 flex items-end justify-between">
                        <span className="font-dot text-[10px] text-zinc-200">PAGE 03 // LOOK 01</span>
                        <span className="text-[10px] font-semibold text-orange-300">Balik →</span>
                      </div>
                    </div>

                    {/* Back: Spread 2 Left (Cropped Stairwell Photo) */}
                    <div className="solano-book-face solano-book-face-back absolute inset-0 overflow-hidden rounded-l-xl border border-white/10 bg-[#121216] shadow-xl">
                      <img
                        src="/images/editorial-cropped.jpg"
                        alt="SOLANO Look 02 Cropped Zip Hoodie"
                        loading="lazy"
                        className="h-full w-full object-cover object-top"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                        <span className="font-dot text-[10px] text-zinc-200">PAGE 04 // LOOK 02</span>
                      </div>
                    </div>
                  </div>

                  {/* LEAF 1 (COVER — Flips on page >= 1): Front = Hardcover | Back = Spread 1 Left (Manifesto paper) */}
                  <div
                    onClick={() => setBookPage((p) => (p >= 1 ? 0 : 1))}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setBookPage((p) => (p >= 1 ? 0 : 1));
                      }
                    }}
                    aria-label={bookPage === 0 ? "Buka sampul lookbook SOLANO" : "Tutup sampul lookbook"}
                    className="solano-book-leaf absolute inset-0 cursor-pointer"
                    style={{
                      transform: bookPage >= 1 ? "rotateY(-180deg)" : "rotateY(0deg)",
                      zIndex: bookPage >= 1 ? 20 : 30,
                    }}
                  >
                    {/* Front Hardcover (Silver/Charcoal Matte Zine Cover like Salt / Halden Grotesk) */}
                    <div className="solano-book-face absolute inset-0 flex flex-col justify-between overflow-hidden rounded-r-xl border border-white/20 bg-gradient-to-br from-[#232329] via-[#151519] to-[#0B0B0E] p-6 sm:p-7 shadow-[24px_26px_60px_rgba(0,0,0,0.85)]">
                      {/* Spine crease highlight */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/60 via-white/10 to-transparent"
                      />
                      <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.26em] text-zinc-400">
                        <span>ARCHIVE ZINE</span>
                        <span className="font-dot text-orange-300">NO. 01</span>
                      </div>

                      <div className="my-auto space-y-2">
                        <p className="font-editorial italic text-4xl sm:text-5xl leading-[0.95] text-[#F4F2EE]">
                          Solano
                        </p>
                        <p className="font-display text-xs uppercase tracking-[0.28em] text-zinc-400">
                          Drop 01 Lookbook
                        </p>
                      </div>

                      <div className="flex items-center justify-between border-t border-white/12 pt-3 text-[10px] uppercase tracking-[0.18em] text-zinc-400">
                        <span>Jakarta • 2026</span>
                        <span className="text-[#F4F2EE]">Klik Buka →</span>
                      </div>
                    </div>

                    {/* Back of Cover: Spread 1 Left (Editorial Paper Manifesto) */}
                    <div className="solano-book-face solano-book-face-back absolute inset-0 flex flex-col justify-between rounded-l-xl border border-black/10 bg-[#ECEAE4] p-5 sm:p-6 text-[#121215] shadow-xl">
                      <div className="flex items-center justify-between border-b border-black/10 pb-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
                        <span>02</span>
                        <span>ISSUE 01</span>
                      </div>
                      <div className="space-y-3">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#EA580C]">
                          STUDY 01
                        </p>
                        <p className="font-editorial italic text-3xl leading-none text-[#121215]">
                          Contour &amp; Volume
                        </p>
                        <p className="text-[11px] leading-relaxed text-zinc-600">
                          Eksplorasi Acubi streetwear wanita: atasan rajut press-body Warm Bone
                          sebagai kontras alami terhadap siluet celana parachute bervolume.
                        </p>
                      </div>
                      <p className="border-t border-black/10 pt-2.5 text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                        SOLANO WOMEN ARCHIVE
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile / Direct Book Step Controls */}
              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBookPage((p) => Math.max(0, p - 1))}
                  disabled={bookPage === 0}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/30 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Sebelumnya</span>
                </button>

                <div className="flex items-center gap-1.5 px-2">
                  {ZINE_SPREADS.map((sp, idx) => (
                    <button
                      key={sp.index}
                      type="button"
                      onClick={() => setBookPage(idx)}
                      aria-label={`Buka ${sp.label}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === bookPage
                          ? "w-7 bg-[#EA580C]"
                          : "w-2 bg-white/20 hover:bg-white/45"
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setBookPage((p) => Math.min(ZINE_SPREADS.length - 1, p + 1))}
                  disabled={bookPage === ZINE_SPREADS.length - 1}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F2EE] px-4 py-2 text-xs font-semibold text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>{bookPage === 0 ? "Buka Buku" : "Halaman Berikutnya"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* RIGHT: Active Spread Editorial Spec & Shoppable Pieces */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3 border-b border-white/[0.08] pb-6">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.22em] text-zinc-400">
                  <span>{activeSpread.label}</span>
                  <span className="font-dot text-orange-300">
                    {String(bookPage).padStart(2, "0")} / 03
                  </span>
                </div>
                <h3 className="font-editorial italic text-4xl sm:text-5xl leading-none text-[#F4F2EE]">
                  {activeSpread.title}
                </h3>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400">
                  {activeSpread.subtitle}
                </p>
                <p className="text-sm leading-relaxed text-zinc-300">{activeSpread.note}</p>
              </div>

              {/* Shoppable Items featured on this page */}
              {spreadProducts.length > 0 ? (
                <div className="space-y-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-500">
                    Artikel pada Halaman Ini
                  </p>
                  <ul className="space-y-2">
                    {spreadProducts.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/shop/${item.slug}`}
                          className="group flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-2.5 transition-colors hover:border-white/25 hover:bg-white/[0.07]"
                        >
                          <div className="h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              loading="lazy"
                              className="h-full w-full object-cover object-top"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[#F4F2EE] group-hover:text-orange-300 transition-colors">
                              {item.name.replace(/^SOLANO\s+/i, "")}
                            </p>
                            <p className="mt-0.5 text-[11px] text-zinc-400">{item.colorName}</p>
                          </div>
                          <span className="font-dot text-xs font-semibold text-zinc-200 shrink-0">
                            {formatIdr(item.priceIdr)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href={`/try-on?equip=${encodeURIComponent(activeSpread.tryonSlug)}`}
                  className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#c2410c]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Coba Look Ini di Studio</span>
                </Link>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/35 hover:text-white"
                >
                  <span>Semua Artikel</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          ACT 4 — CURATED DROP 01 DARKROOM PRODUCT GALLERY
         ===================================================================== */}
      <section className="border-t border-white/[0.07] bg-[#070709] py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#EA580C]">
                04 // CURATED PIECES
              </p>
              <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#F4F2EE] sm:text-4xl">
                Pilihan Utama{" "}
                <span className="font-editorial italic font-normal text-zinc-300">Drop 01</span>
              </h2>
            </div>

            <Link
              href="/shop"
              className="inline-flex items-center gap-2 self-start rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-[#F4F2EE] transition-colors hover:border-[#EA580C] hover:bg-[#EA580C] hover:text-white sm:self-auto"
            >
              <span>Buka Katalog &amp; 3D Archive ({products.length})</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {featuredProducts.map((product, index) => (
              <ProductCard key={product.id} product={product} lazy index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          ACT 5 — FROSTED GLASS FITTING ROOM TEASER
         ===================================================================== */}
      <section className="border-t border-white/[0.07] bg-[#050507] py-20 lg:py-28">
        <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-10">
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#EA580C]/35 bg-[#EA580C]/10 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-orange-300">
              <Layers className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
              <span>ON-MODEL FITTING ROOM</span>
            </div>

            <h2 className="leading-[0.98] text-[#F4F2EE]">
              <span className="block font-editorial italic text-4xl sm:text-5xl font-normal">
                Seen Behind Glass,
              </span>
              <span className="mt-1 block font-display text-3xl sm:text-4xl font-medium tracking-tight">
                Fitted On Model.
              </span>
            </h2>

            <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
              Padukan atasan press-body, cropped zip hoodie, dirty-wash flare jeans, parachute
              cargo, hingga metallic runners langsung di badan model sebelum checkout—lalu
              masukkan seluruh look ke keranjang dalam satu klik.
            </p>

            <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08] text-xs text-zinc-300">
              <li className="flex items-center justify-between py-3">
                <span>Real on-model fit (press-body &amp; baggy drape)</span>
                <span className="font-dot text-[11px] text-[#EA580C]">01</span>
              </li>
              <li className="flex items-center justify-between py-3">
                <span>{totalCombinations} kombinasi outfit instan dalam 1 panggung</span>
                <span className="font-dot text-[11px] text-[#EA580C]">02</span>
              </li>
              <li className="flex items-center justify-between py-3">
                <span>Simpan &amp; muat ulang Look favorit di sesi belanja</span>
                <span className="font-dot text-[11px] text-[#EA580C]">03</span>
              </li>
              <li className="flex items-center justify-between py-3">
                <span>Pilih ukuran XS–L &amp; EU 36–41 lalu checkout 1-klik</span>
                <span className="font-dot text-[11px] text-[#EA580C]">04</span>
              </li>
            </ul>

            <div className="pt-2">
              <Link
                href="/try-on"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#F4F2EE] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white"
              >
                <Sparkles className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                <span>Masuk Fitting Room</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Architectural Frosted-Glass Mullion Window */}
          <div className="lg:col-span-7">
            <div className="relative aspect-[16/11] w-full overflow-hidden rounded-3xl border border-white/[0.12] bg-[#121216] shadow-[0_30px_90px_rgba(0,0,0,0.75)]">
              {/* Underlying Split Outfit Photography */}
              <div className="absolute inset-0 grid grid-cols-2">
                <img
                  src="/images/editorial-pressbody.jpg"
                  alt="Preview SOLANO Press-Body Try-On"
                  loading="lazy"
                  className="h-full w-full object-cover object-top"
                />
                <img
                  src="/images/editorial-cropped.jpg"
                  alt="Preview SOLANO Cropped Boxy Try-On"
                  loading="lazy"
                  className="h-full w-full object-cover object-top"
                />
              </div>

              {/* 4x3 Interactive Architectural Fluted Glass Panes */}
              <div className="absolute inset-0 grid grid-cols-4 grid-rows-3">
                {Array.from({ length: 12 }, (_, idx) => {
                  // Keep center panes subtly clearer by default; hover/tap clears any pane
                  const defaultClear = idx === 5 || idx === 6;
                  const isCleared = glassRevealIdx === idx || (glassRevealIdx === null && defaultClear);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onMouseEnter={() => setGlassRevealIdx(idx)}
                      onFocus={() => setGlassRevealIdx(idx)}
                      onClick={() => setGlassRevealIdx(idx)}
                      aria-label={`Singkap panel kaca studio ${idx + 1}`}
                      className={`border border-white/[0.12] cursor-pointer transition-all duration-500 ${
                        isCleared
                          ? "bg-transparent backdrop-blur-none opacity-100"
                          : "solano-fluted-pane"
                      }`}
                    />
                  );
                })}
              </div>

              {/* Floating Window Corner Caption */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#050507]/90 via-[#050507]/35 to-transparent p-5 sm:p-6">
                <div>
                  <span className="block font-editorial italic text-2xl sm:text-3xl text-[#F4F2EE]">
                    Behind studio glass
                  </span>
                  <span className="mt-0.5 block text-[10px] uppercase tracking-[0.22em] text-zinc-400">
                    Arahkan kursor pada panel kaca untuk menyingkap siluet
                  </span>
                </div>
                <Link
                  href="/try-on"
                  className="pointer-events-auto hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#070709]/80 px-4 py-2 text-[11px] font-semibold text-white backdrop-blur-md transition-colors hover:border-[#EA580C] hover:bg-[#EA580C]"
                >
                  <span>Coba Sekarang</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
