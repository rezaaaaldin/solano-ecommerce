"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  MapPin,
  MessageSquare,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Wallet,
} from "lucide-react";
import { SolanoMark } from "@/components/SolanoMark";
import {
  formatDurationMMSS,
  formatIdr,
  formatIdrCompact,
  formatPad,
  THREAD_STATUS_META,
} from "@/lib/format";
import type { OverviewMetricsDTO, ScheduleItemDTO } from "@/lib/types";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SCHEDULE_TONE_CLASSES: Record<ScheduleItemDTO["tone"], string> = {
  neutral: "bg-zinc-50 border-zinc-200/80 text-zinc-900",
  blue: "bg-indigo-50/75 border-indigo-200/70 text-indigo-950",
  rose: "bg-rose-50/80 border-rose-200/70 text-rose-950",
  amber: "bg-amber-50/80 border-amber-200/70 text-amber-950",
};

function ResponseSpeedGauge({
  avgSeconds,
  participants,
}: {
  avgSeconds: number;
  participants: Array<{ name: string; color: string }>;
}) {
  const cx = 160;
  const cy = 148;
  const totalTicks = 45;
  const startDeg = -200;
  const sweepDeg = 220;

  // Map response speed: <= 15s is ~88% high speed; 180s+ is ~22%
  const clamped = Math.max(10, Math.min(180, avgSeconds));
  const speedRatio = 0.88 - ((clamped - 10) / 170) * 0.64;
  const needleTick = Math.round(speedRatio * (totalTicks - 1));
  const needleDeg = startDeg + speedRatio * sweepDeg;
  const needleRad = (needleDeg * Math.PI) / 180;

  const tickNodes = Array.from({ length: totalTicks }, (_, i) => {
    const deg = startDeg + (i / (totalTicks - 1)) * sweepDeg;
    const rad = (deg * Math.PI) / 180;
    const isHighlight = i >= needleTick - 5 && i <= needleTick + 1;
    const rInner = isHighlight ? 76 : 79;
    const rOuter = 96;
    const x1 = cx + Math.cos(rad) * rInner;
    const y1 = cy + Math.sin(rad) * rInner;
    const x2 = cx + Math.cos(rad) * rOuter;
    const y2 = cy + Math.sin(rad) * rOuter;
    return {
      i,
      x1,
      y1,
      x2,
      y2,
      isHighlight,
    };
  });

  const nx1 = cx + Math.cos(needleRad) * 68;
  const ny1 = cy + Math.sin(needleRad) * 68;
  const nx2 = cx + Math.cos(needleRad) * 104;
  const ny2 = cy + Math.sin(needleRad) * 104;

  // 5 rim avatars positioned cleanly along outer arc
  const rimAngles = [-172, -135, -90, -45, -10];
  const fallbackCrew = [
    { name: "Raka Mahendra", color: "#EA580C" },
    { name: "Clara Wijaya", color: "#E11D48" },
    { name: "Dimas Pratama", color: "#2563EB" },
    { name: "Alya Kusuma", color: "#059669" },
    { name: "Nabila Putri", color: "#D97706" },
  ];
  const mergedCrew = rimAngles.map((_, idx) => participants[idx] ?? fallbackCrew[idx]);

  return (
    <div className="relative mx-auto w-full max-w-[320px] pt-1">
      <svg
        viewBox="0 0 320 210"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`Rata-rata respon pertama ${formatDurationMMSS(avgSeconds)}`}
      >
        {tickNodes.map((t) => (
          <line
            key={t.i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.isHighlight ? "#EA580C" : "#D4D4D8"}
            strokeWidth={t.isHighlight ? 2.4 : 1.7}
            strokeLinecap="round"
          />
        ))}

        {/* Active needle */}
        <line
          x1={nx1}
          y1={ny1}
          x2={nx2}
          y2={ny2}
          stroke="#EA580C"
          strokeWidth={2.6}
          strokeLinecap="round"
        />

        {/* Floating participant avatar dots along outer rim */}
        {rimAngles.map((deg, idx) => {
          const rad = (deg * Math.PI) / 180;
          const ax = cx + Math.cos(rad) * 120;
          const ay = cy + Math.sin(rad) * 120;
          const person = mergedCrew[idx];
          const initials = getInitials(person.name);
          return (
            <g key={`${person.name}-${idx}`} transform={`translate(${ax}, ${ay})`}>
              <circle r={13.5} fill="#FFFFFF" stroke="#E4E4E7" strokeWidth={1.2} />
              <circle r={11.5} fill={person.color} />
              <text
                x={0}
                y={3.5}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize={8.5}
                fontWeight={700}
                fontFamily="var(--font-sans), sans-serif"
              >
                {initials}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Center Readout overlaid inside the semicircle */}
      <div className="absolute inset-x-0 bottom-3 flex flex-col items-center text-center pointer-events-none">
        <span className="text-[11px] font-medium text-zinc-400">avg</span>
        <span className="font-dot text-[38px] leading-none text-[#141416] mt-0.5">
          {formatDurationMMSS(avgSeconds)}
        </span>
        <span className="text-[11px] text-zinc-400 mt-1.5">
          detik rata-rata respon pertama
        </span>
      </div>
    </div>
  );
}

export function OverviewDashboard() {
  const [data, setData] = useState<OverviewMetricsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (!res.ok) {
        setError("Gagal memuat ringkasan operasional.");
        return;
      }
      const json = (await res.json()) as OverviewMetricsDTO;
      setData(json);
      setError("");
    } catch {
      setError("Koneksi terganggu saat mengambil metrik overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    const onEvent = () => {
      fetchOverview();
    };
    window.addEventListener("solano:admin-event", onEvent);
    return () => window.removeEventListener("solano:admin-event", onEvent);
  }, [fetchOverview]);

  if (loading && !data) {
    return (
      <div>
        <section className="solano-ops-hero px-4 sm:px-6 lg:px-8 pt-8 pb-24">
          <div className="max-w-[1440px] mx-auto h-64 rounded-3xl bg-white/[0.04] animate-pulse" />
        </section>
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-10 pb-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 rounded-2xl bg-white border border-zinc-200 animate-pulse"
              />
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-2xl border border-rose-200 bg-white p-6 text-sm text-rose-700">
          {error || "Data overview tidak tersedia."}
        </div>
      </div>
    );
  }

  const ticks =
    data.hero.hourlyTicks.length === 28
      ? data.hero.hourlyTicks
      : new Array<number>(28).fill(1);
  const maxTick = Math.max(1, ...ticks);
  const spectrum =
    data.hero.orderSpectrum.length === 18
      ? data.hero.orderSpectrum
      : new Array<number>(18).fill(35);

  return (
    <div>
      {/* SECTION 1 — Dark Atmospheric Hero */}
      <section className="solano-ops-hero px-4 sm:px-6 lg:px-8 pt-6 pb-20 sm:pt-8 sm:pb-24">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[270px_1fr_270px] items-end gap-8">
          {/* Left Hero Column: Support & Try-On + 28-tick timeline + 2 glass/white chips */}
          <div className="flex flex-col items-start">
            <span className="text-xs font-medium text-zinc-400">
              Support &amp; Try-On
            </span>
            <p className="font-dot text-[52px] sm:text-[58px] leading-none text-white mt-2">
              {formatPad(data.hero.supportAndLooksToday, 3)}
            </p>

            {/* 28-tick horizontal timeline ruler */}
            <div className="mt-4 w-full max-w-[224px]">
              <div
                className="flex items-end justify-between gap-[4px] h-5"
                aria-hidden="true"
              >
                {ticks.map((val, idx) => {
                  const isNowZone = idx >= 14 && idx <= 19;
                  const ratio = val / maxTick;
                  const heightPx = Math.round(10 + ratio * 9);
                  return (
                    <span
                      key={idx}
                      style={{ height: `${heightPx}px` }}
                      className={`w-[2px] rounded-full transition-all ${
                        idx === 16
                          ? "bg-[#EA580C]"
                          : isNowZone
                            ? "bg-amber-400/95"
                            : val > 0
                              ? "bg-white/80"
                              : "bg-white/35"
                      }`}
                    />
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] text-zinc-400 mt-1.5">
                <span>09:00</span>
                <span className="text-zinc-300">sekarang</span>
                <span>00:00</span>
              </div>
            </div>

            {/* Two side-by-side chips */}
            <div className="mt-6 flex items-stretch gap-2.5">
              <Link
                href="/admin/map"
                className="rounded-2xl bg-white text-[#141416] px-3.5 py-3 shadow-[0_14px_30px_rgba(0,0,0,0.38)] flex flex-col justify-between min-w-[154px] hover:bg-zinc-50 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-6 h-6 rounded-full bg-zinc-100 border border-zinc-200/80 flex items-center justify-center">
                    <Store className="w-3 h-3 text-zinc-800" />
                  </span>
                  <span className="w-6 h-6 rounded-full bg-orange-50 border border-orange-200/80 flex items-center justify-center">
                    <Sparkles className="w-3 h-3 text-[#EA580C]" />
                  </span>
                  <span className="w-6 h-6 rounded-full bg-zinc-100 border border-zinc-200/80 flex items-center justify-center">
                    <MessageSquare className="w-3 h-3 text-zinc-800" />
                  </span>
                  <span className="w-6 h-6 rounded-full bg-zinc-100 border border-zinc-200/80 flex items-center justify-center">
                    <MapPin className="w-3 h-3 text-zinc-800" />
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-zinc-800 mt-2.5">
                  Web Store • Live
                </span>
              </Link>

              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent("solano:open-search"))
                }
                className="rounded-2xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 backdrop-blur-md px-4 py-3 flex flex-col justify-between min-w-[88px] text-left cursor-pointer transition-colors"
              >
                <Search className="w-4 h-4 text-zinc-300" />
                <span className="text-[11px] font-medium text-zinc-200 mt-2.5">
                  Search
                </span>
              </button>
            </div>
          </div>

          {/* Center Hero Column: Emblem + Brand Title + Live Subtitle */}
          <div className="flex flex-col items-center text-center justify-center pb-1">
            <div className="w-14 h-14 rounded-full bg-[#1C1D22] border-2 border-white/25 shadow-[0_14px_34px_rgba(0,0,0,0.45)] flex items-center justify-center mb-4">
              <SolanoMark size={38} />
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight text-white leading-[1.03]">
              SOLANO
              <span className="block">Streetwear</span>
            </h1>
            <p className="mt-3.5 text-xs sm:text-[13px] text-zinc-300/90">
              {data.hero.dateLabel} &bull; {data.hero.tryonLooksToday} Try-On looks &amp;{" "}
              {data.hero.activeSupportToday} support hari ini
            </p>
          </div>

          {/* Right Hero Column: Orders today + 18-bar white/orange pulse spectrum */}
          <div className="flex flex-col items-start lg:items-end justify-between">
            <span className="text-xs font-medium text-zinc-400">
              Orders today
            </span>
            <p className="font-dot text-[52px] sm:text-[58px] leading-none text-white mt-2">
              {formatPad(data.hero.ordersToday, 3)}
            </p>

            {/* 18-bar pulse spectrum */}
            <div
              className="mt-8 flex items-end gap-[5px] h-16"
              aria-hidden="true"
            >
              {spectrum.map((pct, idx) => {
                const isOrangeTail = idx >= 13;
                const heightPx = isOrangeTail
                  ? Math.max(4, Math.round((pct / 100) * 18))
                  : Math.max(8, Math.round((pct / 100) * 60));
                return (
                  <span
                    key={idx}
                    style={{ height: `${heightPx}px` }}
                    className={`w-[3.5px] rounded-full transition-all ${
                      isOrangeTail ? "bg-[#EA580C]/85" : "bg-white/90"
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — 4 Overlapping Crisp White KPI Bridge Cards */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* KPI 1: Sales */}
          <article className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_8px_24px_rgba(15,15,20,0.06)] p-5 flex flex-col justify-between min-h-[124px]">
            <div>
              <h2 className="text-sm font-semibold text-[#141416]">Sales</h2>
              <p className="text-xs text-zinc-400 mt-0.5">Hari ini</p>
            </div>
            <div className="flex items-end justify-between gap-3 mt-4">
              <span className="w-9 h-9 rounded-xl bg-zinc-50 border border-zinc-200/80 flex items-center justify-center text-zinc-700 shrink-0">
                <Wallet className="w-4 h-4" />
              </span>
              <p
                title={formatIdr(data.kpis.salesTodayIdr)}
                className="font-dot text-[28px] sm:text-[32px] leading-none text-[#141416] text-right"
              >
                {formatIdrCompact(data.kpis.salesTodayIdr)}
              </p>
            </div>
          </article>

          {/* KPI 2: Orders */}
          <article className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_8px_24px_rgba(15,15,20,0.06)] p-5 flex flex-col justify-between min-h-[124px]">
            <div>
              <h2 className="text-sm font-semibold text-[#141416]">Orders</h2>
              <p className="text-xs text-zinc-400 mt-0.5">Masuk hari ini</p>
            </div>
            <div className="flex items-end justify-between gap-3 mt-4">
              <span className="w-9 h-9 rounded-xl bg-zinc-50 border border-zinc-200/80 flex items-center justify-center text-zinc-700 shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <p className="font-dot text-[32px] sm:text-[34px] leading-none text-[#141416]">
                {formatPad(data.kpis.ordersToday, 3)}
              </p>
            </div>
          </article>

          {/* KPI 3: Support */}
          <article className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_8px_24px_rgba(15,15,20,0.06)] p-5 flex flex-col justify-between min-h-[124px]">
            <div>
              <h2 className="text-sm font-semibold text-[#141416]">Support</h2>
              <p className="text-xs text-zinc-400 mt-0.5">Chat &amp; Tiket</p>
            </div>
            <div className="flex items-end justify-between gap-3 mt-4">
              <span className="w-9 h-9 rounded-xl bg-zinc-50 border border-zinc-200/80 flex items-center justify-center text-zinc-700 shrink-0">
                <MessageSquare className="w-4 h-4" />
              </span>
              <p className="font-dot text-[32px] sm:text-[34px] leading-none text-[#141416]">
                {formatPad(data.kpis.supportAnswered, 3)}
              </p>
            </div>
          </article>

          {/* KPI 4: Fulfillment */}
          <article className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_8px_24px_rgba(15,15,20,0.06)] p-5 flex flex-col justify-between min-h-[124px]">
            <div>
              <h2 className="text-sm font-semibold text-[#141416]">Fulfillment</h2>
              <p className="text-xs text-zinc-400 mt-0.5">Tepat waktu</p>
            </div>
            <div className="flex items-end justify-between gap-3 mt-4">
              <span className="w-9 h-9 rounded-xl bg-zinc-50 border border-zinc-200/80 flex items-center justify-center text-zinc-700 shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <p className="font-dot text-[32px] sm:text-[34px] leading-none text-[#141416]">
                {data.kpis.fulfillmentRatePct}%
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* SECTION 3 — 3-Column Crisp White Bento Row */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-5 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Needs you */}
          <article className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_8px_24px_rgba(15,15,20,0.04)] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-base font-semibold text-[#141416]">Needs you</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">Antrean prioritas</p>
                </div>
                <Link
                  href="/admin/inbox"
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors"
                >
                  <span>Hari ini</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </Link>
              </div>

              <div className="divide-y divide-zinc-100">
                {data.needsAttention.length === 0 ? (
                  <p className="py-8 text-center text-xs text-zinc-400">
                    Semua antrean prioritas sudah ditangani.
                  </p>
                ) : (
                  data.needsAttention.map((item) => {
                    const meta = THREAD_STATUS_META[item.status] ?? THREAD_STATUS_META.waiting;
                    return (
                      <Link
                        key={item.id}
                        href={`/admin/inbox?thread=${encodeURIComponent(item.refId)}`}
                        className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1 hover:bg-zinc-50/80 -mx-2 px-2 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative shrink-0">
                            <span
                              style={{ backgroundColor: item.avatarColor }}
                              className="w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center"
                            >
                              {getInitials(item.name)}
                            </span>
                            <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-white border border-zinc-200 flex items-center justify-center">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C]" />
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#141416] truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-zinc-500 truncate">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium ${meta.pillClass}`}
                        >
                          {meta.label}
                        </span>
                      </Link>
                    );
                  })
                )}
              </div>
            </div>
          </article>

          {/* Card 2: Response speed */}
          <article className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_8px_24px_rgba(15,15,20,0.04)] p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div>
                <h2 className="text-base font-semibold text-[#141416]">
                  Response speed
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">Rata-rata respon tim</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            </div>

            <ResponseSpeedGauge
              avgSeconds={data.responseGauge.avgSeconds}
              participants={data.responseGauge.participants}
            />
          </article>

          {/* Card 3: Today */}
          <article className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_8px_24px_rgba(15,15,20,0.04)] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-base font-semibold text-[#141416]">Today</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Pickup kurir &amp; restock
                  </p>
                </div>
                <Link
                  href="/admin/orders"
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors"
                >
                  <span>Kurir</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </Link>
              </div>

              <div className="space-y-2.5">
                {data.todaySchedule.map((item) => (
                  <div key={item.id} className="flex items-start gap-3">
                    <span className="w-10 pt-2.5 text-[11px] font-medium text-zinc-400 tabular-nums shrink-0">
                      {item.slotHour}
                    </span>
                    <div
                      className={`flex-1 rounded-xl border px-3.5 py-3 flex items-center justify-between gap-2 ${
                        SCHEDULE_TONE_CLASSES[item.tone] ??
                        SCHEDULE_TONE_CLASSES.neutral
                      }`}
                    >
                      <span className="text-xs font-medium truncate">
                        {item.title}
                      </span>
                      <span className="text-[11px] opacity-70 tabular-nums shrink-0">
                        {item.timeLabel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-zinc-100 flex items-baseline justify-between">
              <span className="font-dot text-[32px] leading-none text-[#141416]">
                {data.totalParcelsToday}
              </span>
              <span className="text-xs text-zinc-400">paket hari ini</span>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
