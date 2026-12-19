"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import {
  Flame,
  Layers,
  MapPin,
  Radio,
  RotateCcw,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import type { SolanoEvent } from "@/lib/events";
import {
  formatDateTimeId,
  formatIdr,
  formatIdrCompact,
  formatPad,
  ORDER_STATUS_META,
} from "@/lib/format";
import { INDONESIA_ARCHIPELAGO_GEOJSON } from "@/lib/indonesia-geo";
import type {
  CityClusterDTO,
  GeoMapResponseDTO,
  GeoOrderPointDTO,
  OrderDTO,
} from "@/lib/types";

type MapViewMode = "cluster" | "heatmap" | "live_today";

const RANGE_OPTIONS = [
  { id: "all", label: "Semua Waktu" },
  { id: "today", label: "Hari Ini" },
  { id: "7d", label: "7 Hari" },
  { id: "30d", label: "30 Hari" },
] as const;

const STATUS_OPTIONS = [
  { id: "all", label: "Semua Status" },
  { id: "pending", label: "Menunggu" },
  { id: "packed", label: "Dikemas" },
  { id: "shipped", label: "Dikirim" },
  { id: "delivered", label: "Selesai" },
  { id: "exchange_requested", label: "Tukar Size" },
] as const;

const CATEGORY_OPTIONS = [
  { id: "all", label: "Semua" },
  { id: "tops", label: "Atasan" },
  { id: "bottoms", label: "Bawahan" },
  { id: "footwear", label: "Sepatu" },
] as const;

const INDONESIA_CENTER: [number, number] = [-2.4, 118.0];
const INDONESIA_ZOOM = 5;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatClusterCount(n: number): string {
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(n);
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  const d = new Date(Date.UTC(y, m - 1, 1));
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

function buildOrderPopupHtml(point: GeoOrderPointDTO): string {
  const statusLabel = ORDER_STATUS_META[point.status]?.label ?? point.status;
  return `
    <div style="min-width:210px;padding:2px 2px 4px;font-family:var(--font-sans),sans-serif;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <span style="font-family:var(--font-dot),monospace;font-size:13px;font-weight:700;color:#FB923C;">${escapeHtml(point.id)}</span>
        <span style="font-size:10px;padding:2px 7px;border-radius:999px;background:rgba(234,88,12,0.18);color:#FDBA74;border:1px solid rgba(234,88,12,0.4);">${escapeHtml(statusLabel)}</span>
      </div>
      <div style="font-size:13px;font-weight:600;color:#FFFFFF;">${escapeHtml(point.customerName)}</div>
      <div style="font-size:11px;color:#A1A1AA;margin-top:2px;">${escapeHtml(point.cityName)}, ${escapeHtml(point.province)}</div>
      <div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.1);display:flex;justify-content:space-between;font-size:11px;color:#D4D4D8;">
        <span>${escapeHtml(point.courier)}</span>
        <strong style="color:#FFFFFF;">${escapeHtml(formatIdr(point.totalIdr))}</strong>
      </div>
    </div>
  `;
}

export function IndonesiaOrderMap() {
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [viewMode, setViewMode] = useState<MapViewMode>("cluster");
  const [range, setRange] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const [data, setData] = useState<GeoMapResponseDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapZoom, setMapZoom] = useState(INDONESIA_ZOOM);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [liveArrivalBanner, setLiveArrivalBanner] = useState<{
    orderId: string;
    cityName: string;
    totalIdr: number;
  } | null>(null);

  const loadMapData = useCallback(async () => {
    try {
      const sp = new URLSearchParams();
      if (selectedMonth) {
        sp.set("month", selectedMonth);
      } else {
        sp.set("range", range);
      }
      if (statusFilter !== "all") sp.set("status", statusFilter);
      if (categoryFilter !== "all") sp.set("category", categoryFilter);

      const res = await fetch(`/api/admin/map?${sp.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as GeoMapResponseDTO;
      setData(json);
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [range, selectedMonth, statusFilter, categoryFilter]);

  useEffect(() => {
    loadMapData();
  }, [loadMapData]);

  // Listen to live SSE events dispatched by AdminShell
  useEffect(() => {
    const onAdminEvent = (ev: Event) => {
      const custom = ev as CustomEvent<SolanoEvent>;
      const event = custom.detail;
      if (!event) return;
      if (event.type === "order.created" || event.type === "order.updated") {
        loadMapData();
        if (event.type === "order.created") {
          const order = event.payload?.order as OrderDTO | undefined;
          if (order) {
            setLiveArrivalBanner({
              orderId: order.id,
              cityName: order.cityName,
              totalIdr: order.totalIdr,
            });
            if (mapRef.current) {
              mapRef.current.flyTo(
                [order.lat, order.lng],
                Math.max(mapRef.current.getZoom(), 7),
                { duration: 1.0 },
              );
            }
          }
        }
      }
    };
    window.addEventListener("solano:admin-event", onAdminEvent);
    return () => window.removeEventListener("solano:admin-event", onAdminEvent);
  }, [loadMapData]);

  // Initialize Leaflet Map once on mount
  useEffect(() => {
    const container = mapElRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: INDONESIA_CENTER,
      zoom: INDONESIA_ZOOM,
      minZoom: 4,
      maxZoom: 15,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    // Custom pane so heat circles & zoomed markers always sit cleanly above GeoJSON islands
    const heatPane = map.createPane("solanoHeatPane");
    heatPane.style.zIndex = "430";

    // Dark CartoDB tile layer
    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        subdomains: "abcd",
        maxZoom: 19,
        opacity: 0.78,
      },
    ).addTo(map);

    // Crisp Nusantara Vector Archipelago layer (works offline & online)
    L.geoJSON(INDONESIA_ARCHIPELAGO_GEOJSON, {
      style: {
        fillColor: "#1B1E24",
        fillOpacity: 0.84,
        color: "rgba(234, 88, 12, 0.28)",
        weight: 1.25,
      },
      interactive: false,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const onZoom = () => setMapZoom(map.getZoom());
    map.on("zoomend", onZoom);

    return () => {
      map.off("zoomend", onZoom);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  const flyToCity = useCallback(
    (cityId: string, lat: number, lng: number, targetZoom = 10) => {
      setSelectedCityId(cityId);
      if (mapRef.current) {
        mapRef.current.flyTo([lat, lng], targetZoom, { duration: 0.85 });
      }
    },
    [],
  );

  const resetZoomNusantara = useCallback(() => {
    setSelectedCityId(null);
    if (mapRef.current) {
      mapRef.current.flyTo(INDONESIA_CENTER, INDONESIA_ZOOM, { duration: 0.85 });
    }
  }, []);

  // Sync markers/clusters/heatmap onto Leaflet layerGroup whenever data, mode, zoom, or selection changes
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group || !data) return;

    group.clearLayers();

    if (viewMode === "cluster") {
      if (mapZoom < 9) {
        // City Cluster View (scales to 100k+ orders smoothly!)
        for (const cluster of data.clusters) {
          const isSelected = selectedCityId === cluster.cityId;
          const sizePx = Math.round(
            30 + Math.min(34, Math.log10(cluster.orderCount + 1) * 14),
          );
          const countLabel = formatClusterCount(cluster.orderCount);
          const hasToday = cluster.todayCount > 0;

          const icon = L.divIcon({
            className: "solano-cluster-wrapper",
            iconSize: [sizePx, sizePx],
            iconAnchor: [sizePx / 2, sizePx / 2],
            html: `
              <div style="
                width:${sizePx}px;
                height:${sizePx}px;
                border-radius:9999px;
                display:flex;
                align-items:center;
                justify-content:center;
                background:${isSelected ? "#FFFFFF" : "rgba(234, 88, 12, 0.92)"};
                color:${isSelected ? "#EA580C" : "#FFFFFF"};
                border:2px solid ${isSelected ? "#EA580C" : hasToday ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.45)"};
                box-shadow:0 0 0 ${isSelected ? "6px rgba(234,88,12,0.35)" : "4px rgba(234,88,12,0.22)"}, 0 8px 20px rgba(0,0,0,0.45);
                font-family:var(--font-dot),monospace;
                font-size:${sizePx > 46 ? 13 : 11}px;
                font-weight:700;
                cursor:pointer;
                transition:transform 0.15s ease;
              ">${escapeHtml(countLabel)}</div>
            `,
          });

          const marker = L.marker([cluster.lat, cluster.lng], { icon });
          marker.bindTooltip(
            `<strong>${escapeHtml(cluster.cityName)}</strong><br/>${cluster.orderCount} order • ${escapeHtml(formatIdrCompact(cluster.revenueIdr))}`,
            { direction: "top", offset: [0, -sizePx / 2] },
          );
          marker.on("click", () => {
            flyToCity(cluster.cityId, cluster.lat, cluster.lng, 10);
          });
          marker.addTo(group);
        }
      } else {
        // Zoomed-in City Detail: split clusters into individual order pins!
        for (const point of data.points) {
          if (point.isToday) {
            const pulseIcon = L.divIcon({
              className: "",
              iconSize: [14, 14],
              iconAnchor: [7, 7],
              html: `<div class="solano-map-pulse"></div>`,
            });
            const m = L.marker([point.lat, point.lng], { icon: pulseIcon });
            m.bindPopup(buildOrderPopupHtml(point));
            m.on("click", () => setSelectedCityId(point.cityId));
            m.addTo(group);
          } else {
            const cm = L.circleMarker([point.lat, point.lng], {
              pane: "solanoHeatPane",
              radius: 6,
              fillColor: "#F59E0B",
              color: "#FFFFFF",
              weight: 1.5,
              fillOpacity: 0.9,
            });
            cm.bindPopup(buildOrderPopupHtml(point));
            cm.on("click", () => setSelectedCityId(point.cityId));
            cm.addTo(group);
          }
        }
      }
    } else if (viewMode === "heatmap") {
      const maxCount = Math.max(
        1,
        ...data.clusters.map((c) => c.orderCount),
      );
      for (const cluster of data.clusters) {
        const intensity = Math.max(
          0.18,
          Math.log10(cluster.orderCount + 1) / Math.log10(maxCount + 1),
        );

        const outer = L.circleMarker([cluster.lat, cluster.lng], {
          pane: "solanoHeatPane",
          radius: 18 + intensity * 30,
          fillColor: "#EA580C",
          fillOpacity: 0.14 + intensity * 0.1,
          stroke: false,
        });
        const mid = L.circleMarker([cluster.lat, cluster.lng], {
          pane: "solanoHeatPane",
          radius: 10 + intensity * 18,
          fillColor: "#F97316",
          fillOpacity: 0.25 + intensity * 0.16,
          stroke: false,
        });
        const core = L.circleMarker([cluster.lat, cluster.lng], {
          pane: "solanoHeatPane",
          radius: 4 + intensity * 7,
          fillColor: "#FDBA74",
          fillOpacity: 0.85,
          color: "#EA580C",
          weight: 1.5,
        });

        const tooltipHtml = `<strong>${escapeHtml(cluster.cityName)}</strong><br/>${cluster.orderCount} order • ${escapeHtml(formatIdrCompact(cluster.revenueIdr))}`;
        outer.bindTooltip(tooltipHtml, { direction: "top" });
        const onHeatClick = () => {
          flyToCity(cluster.cityId, cluster.lat, cluster.lng, 9);
        };
        outer.on("click", onHeatClick);
        mid.on("click", onHeatClick);
        core.on("click", onHeatClick);

        outer.addTo(group);
        mid.addTo(group);
        core.addTo(group);
      }
    } else if (viewMode === "live_today") {
      const todayPoints = data.points.filter((p) => p.isToday);
      for (const point of todayPoints) {
        const pulseIcon = L.divIcon({
          className: "",
          iconSize: [14, 14],
          iconAnchor: [7, 7],
          html: `<div class="solano-map-pulse"></div>`,
        });
        const marker = L.marker([point.lat, point.lng], { icon: pulseIcon });
        marker.bindPopup(buildOrderPopupHtml(point));
        marker.bindTooltip(
          `${escapeHtml(point.id)} • ${escapeHtml(point.cityName)}`,
          { direction: "top", offset: [0, -8] },
        );
        marker.on("click", () => setSelectedCityId(point.cityId));
        marker.addTo(group);
      }
    }
  }, [data, viewMode, mapZoom, selectedCityId, flyToCity]);

  const selectedCityCluster: CityClusterDTO | null = useMemo(() => {
    if (!data || !selectedCityId) return null;
    return data.clusters.find((c) => c.cityId === selectedCityId) ?? null;
  }, [data, selectedCityId]);

  const selectedCityOrders: GeoOrderPointDTO[] = useMemo(() => {
    if (!data || !selectedCityId) return [];
    const list = data.points.filter((p) => p.cityId === selectedCityId);
    return viewMode === "live_today" ? list.filter((p) => p.isToday) : list;
  }, [data, selectedCityId, viewMode]);

  const maxTopCount = useMemo(() => {
    if (!data || data.topCities.length === 0) return 1;
    return Math.max(1, ...data.topCities.map((c) => c.orderCount));
  }, [data]);

  const todayPointCount = useMemo(
    () => (data ? data.points.filter((p) => p.isToday).length : 0),
    [data],
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Header & Top Filter Command Bar */}
      <div className="bg-[#121317] text-white rounded-3xl border border-white/10 p-5 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C]/20 border border-[#EA580C]/40 px-2.5 py-0.5 text-[11px] font-semibold text-orange-300">
                <MapPin className="w-3 h-3" />
                Nusantara Geo Ops
              </span>
              <span className="text-xs text-zinc-400">
                27 Kota Utama Indonesia
              </span>
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-white mt-1.5">
              Peta Distribusi &amp; Order Indonesia
            </h1>
          </div>

          {/* View Mode Switcher Pill Group */}
          <div
            role="group"
            aria-label="Mode tampilan peta"
            className="inline-flex items-center rounded-full bg-white/[0.06] border border-white/10 p-1 self-start lg:self-auto"
          >
            <button
              type="button"
              onClick={() => setViewMode("cluster")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                viewMode === "cluster"
                  ? "bg-[#EA580C] text-white shadow-sm"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Cluster
            </button>
            <button
              type="button"
              onClick={() => setViewMode("heatmap")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                viewMode === "heatmap"
                  ? "bg-[#EA580C] text-white shadow-sm"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              Heatmap
            </button>
            <button
              type="button"
              onClick={() => setViewMode("live_today")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                viewMode === "live_today"
                  ? "bg-[#EA580C] text-white shadow-sm"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              Live Today
            </button>
          </div>
        </div>

        {/* Period / Month / Status / Gender Filters */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-3 justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {/* Period Pills */}
            <div className="flex items-center gap-1 rounded-xl bg-white/[0.05] border border-white/10 p-1">
              {RANGE_OPTIONS.map((opt) => {
                const active = !selectedMonth && range === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedMonth("");
                      setRange(opt.id);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? "bg-white text-[#141416] font-semibold"
                        : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Month Selector Dropdown */}
            <div>
              <label htmlFor="map-month-filter" className="sr-only">
                Pilih Bulan
              </label>
              <select
                id="map-month-filter"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-xl border border-white/15 bg-[#1B1D23] px-3 py-1.5 text-xs font-medium text-zinc-100 focus:border-[#EA580C] focus:outline-none cursor-pointer"
              >
                <option value="">Pilih Bulan (Semua)</option>
                {(data?.availableMonths ?? []).map((ym) => (
                  <option key={ym} value={ym}>
                    {formatMonthLabel(ym)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div>
              <label htmlFor="map-status-filter" className="sr-only">
                Filter Status Pesanan
              </label>
              <select
                id="map-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-white/15 bg-[#1B1D23] px-3 py-1.5 text-xs font-medium text-zinc-100 focus:border-[#EA580C] focus:outline-none cursor-pointer"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1 rounded-xl bg-white/[0.05] border border-white/10 p-1">
              {CATEGORY_OPTIONS.map((opt) => {
                const active = categoryFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCategoryFilter(opt.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? "bg-[#EA580C] text-white font-semibold"
                        : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="rounded-2xl bg-white/[0.05] border border-white/10 px-4 py-3">
            <span className="text-[11px] text-zinc-400">Total Order Terfilter</span>
            <p className="font-dot text-2xl sm:text-3xl text-white mt-1">
              {data ? formatPad(data.summary.totalOrders, 3) : "---"}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.05] border border-white/10 px-4 py-3">
            <span className="text-[11px] text-zinc-400">Total Revenue (IDR)</span>
            <p
              title={data ? formatIdr(data.summary.totalRevenueIdr) : ""}
              className="font-dot text-2xl sm:text-3xl text-white mt-1"
            >
              {data ? formatIdrCompact(data.summary.totalRevenueIdr) : "---"}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.05] border border-white/10 px-4 py-3">
            <span className="text-[11px] text-zinc-400">Kota Aktif</span>
            <p className="font-dot text-2xl sm:text-3xl text-white mt-1">
              {data ? formatPad(data.summary.activeCities, 2) : "--"}
              <span className="text-xs font-sans text-zinc-400 ml-1.5">/ 27 kota</span>
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.05] border border-white/10 px-4 py-3">
            <span className="text-[11px] text-zinc-400 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#EA580C] animate-pulse" />
              Order Hari Ini
            </span>
            <p className="font-dot text-2xl sm:text-3xl text-orange-300 mt-1">
              {data ? formatPad(data.summary.todayOrders, 3) : "---"}
            </p>
          </div>
        </div>
      </div>

      {/* Live SSE Order Arrival Banner */}
      {liveArrivalBanner ? (
        <div
          role="status"
          className="rounded-2xl border border-[#EA580C]/40 bg-[#1B1512] text-white px-4 py-3 flex items-center justify-between gap-3 shadow-lg"
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C] animate-ping shrink-0" />
            <span>
              <strong>Order baru masuk dari {liveArrivalBanner.cityName}!</strong>{" "}
              <span className="font-dot text-orange-300 mx-1">
                {liveArrivalBanner.orderId}
              </span>
              • {formatIdr(liveArrivalBanner.totalIdr)}
            </span>
          </div>
          <button
            type="button"
            aria-label="Tutup banner"
            onClick={() => setLiveArrivalBanner(null)}
            className="text-zinc-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {/* Main Split Grid: Map (8 cols) + Top Cities & City Detail Panel (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Leaflet Map Canvas */}
        <div className="xl:col-span-8 relative rounded-3xl overflow-hidden border border-white/10 bg-[#0E0F12] shadow-xl h-[540px] lg:h-[620px]">
          <div ref={mapElRef} className="w-full h-full z-0" />

          {/* Top-left floating mode status + reset zoom */}
          <div className="absolute top-3.5 left-3.5 z-[450] flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#141519]/90 backdrop-blur-md border border-white/15 px-3 py-1.5 text-[11px] font-medium text-zinc-200 shadow-lg">
              {viewMode === "cluster"
                ? mapZoom >= 9
                  ? "Detail Titik Order (Zoom keluar untuk cluster)"
                  : "Mode Cluster Kota • Klik angka untuk zoom"
                : viewMode === "heatmap"
                  ? "Heatmap Zona Permintaan Tertinggi"
                  : `Pin Live Hari Ini (${todayPointCount} order)`}
            </span>

            {(mapZoom !== INDONESIA_ZOOM || selectedCityId) ? (
              <button
                type="button"
                onClick={resetZoomNusantara}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] hover:bg-[#DC4C04] px-3 py-1.5 text-[11px] font-semibold text-white shadow-lg cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Zoom Nusantara
              </button>
            ) : null}
          </div>

          {/* Bottom-left subtle legend */}
          <div className="absolute bottom-3.5 left-3.5 z-[450] rounded-2xl bg-[#141519]/90 backdrop-blur-md border border-white/12 px-3.5 py-2 text-[11px] text-zinc-300 flex items-center gap-3 shadow-lg">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C]" />
              Order Aktif / Hari Ini
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              Riwayat Order
            </span>
          </div>

          {loading ? (
            <div className="absolute inset-0 z-[500] bg-[#0E0F12]/70 flex items-center justify-center text-xs text-zinc-300">
              Memuat koordinat order Indonesia...
            </div>
          ) : null}
        </div>

        {/* Right Side Panel: Top Cities or Selected City Orders */}
        <aside className="xl:col-span-4 bg-white rounded-3xl border border-zinc-200/80 shadow-sm p-5 flex flex-col h-[540px] lg:h-[620px] overflow-hidden">
          {selectedCityCluster ? (
            <>
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-zinc-100 shrink-0">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#EA580C]">
                    {selectedCityCluster.province} • {selectedCityCluster.region}
                  </span>
                  <h2 className="font-display text-lg font-semibold text-[#141416] mt-0.5">
                    Orders di {selectedCityCluster.cityName}
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    <span className="font-dot text-sm text-[#141416] mr-1">
                      {selectedCityCluster.orderCount}
                    </span>
                    order • {formatIdr(selectedCityCluster.revenueIdr)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={resetZoomNusantara}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 hover:bg-zinc-50 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Nusantara
                </button>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 mt-2 pr-1">
                {selectedCityOrders.length === 0 ? (
                  <p className="py-10 text-center text-xs text-zinc-400">
                    Tidak ada order pada mode ini untuk {selectedCityCluster.cityName}.
                  </p>
                ) : (
                  selectedCityOrders.map((ord) => {
                    const meta =
                      ORDER_STATUS_META[ord.status] ?? ORDER_STATUS_META.pending;
                    return (
                      <Link
                        key={ord.id}
                        href={`/admin/orders?q=${encodeURIComponent(ord.id)}`}
                        className="block py-3 hover:bg-zinc-50 -mx-2 px-2 rounded-xl transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-dot text-xs font-semibold text-[#141416]">
                            {ord.id}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <span className="text-xs font-medium text-zinc-800 truncate">
                            {ord.customerName}
                          </span>
                          <span className="text-xs font-semibold text-[#141416] tabular-nums">
                            {formatIdr(ord.totalIdr)}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-0.5">
                          {ord.courier} • {ord.itemCount} item •{" "}
                          {formatDateTimeId(ord.createdAt)}
                        </p>
                      </Link>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-zinc-100 shrink-0">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#141416] flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-[#EA580C]" />
                    Top Cities Indonesia
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Klik kota untuk zoom &amp; lihat rincian order
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-2 py-0.5 text-[10px] font-semibold text-[#EA580C]">
                  <Sparkles className="w-2.5 h-2.5" />
                  Live
                </span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 mt-3 pr-1">
                {!data || data.topCities.length === 0 ? (
                  <p className="py-10 text-center text-xs text-zinc-400">
                    Tidak ada order pada filter terpilih.
                  </p>
                ) : (
                  data.topCities.map((city, idx) => {
                    const pct = Math.max(
                      12,
                      Math.round((city.orderCount / maxTopCount) * 100),
                    );
                    return (
                      <button
                        key={city.cityId}
                        type="button"
                        onClick={() =>
                          flyToCity(city.cityId, city.lat, city.lng, 10)
                        }
                        className="w-full text-left rounded-2xl border border-zinc-100 hover:border-orange-200 hover:bg-orange-50/40 p-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-dot text-xs w-5 text-zinc-400 shrink-0">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#141416] truncate">
                                {city.cityName}
                              </p>
                              <p className="text-[11px] text-zinc-400 truncate">
                                {city.province}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-dot text-sm font-semibold text-[#141416]">
                              {city.orderCount}
                            </p>
                            <p className="text-[10px] text-zinc-500">
                              {formatIdrCompact(city.revenueIdr)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-amber-500"
                          />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
