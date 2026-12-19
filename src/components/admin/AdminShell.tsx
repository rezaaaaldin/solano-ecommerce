"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import { SolanoMark } from "@/components/SolanoMark";
import type { SolanoEvent } from "@/lib/events";
import { formatDateTimeId, formatIdr, ORDER_STATUS_META, THREAD_STATUS_META } from "@/lib/format";
import type {
  CustomerSummaryDTO,
  OrderDTO,
  OverviewMetricsDTO,
  ProductDTO,
  SupportMessageDTO,
  SupportThreadDTO,
} from "@/lib/types";

interface AdminInfo {
  id: string;
  email: string;
  name: string;
}

interface LiveNotificationItem {
  id: string;
  title: string;
  detail: string;
  href: string;
  ts: string;
  tone: "orange" | "amber" | "emerald";
  unread: boolean;
}

interface SearchResults {
  orders: OrderDTO[];
  products: ProductDTO[];
  customers: CustomerSummaryDTO[];
  threads: SupportThreadDTO[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SO";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/admin/login";

  const notifPopoverId = useId();
  const profilePopoverId = useId();
  const mobileNavId = useId();

  const notifTriggerRef = useRef<HTMLButtonElement>(null);
  const notifPanelRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);
  const profilePanelRef = useRef<HTMLDivElement>(null);

  const [admin, setAdmin] = useState<AdminInfo>({
    id: "usr-admin-01",
    email: "ops@solano.id",
    name: "Raka Mahendra",
  });
  const [badges, setBadges] = useState({
    unreadInbox: 0,
    pendingOrders: 0,
    lowStockCount: 0,
  });
  const [sseConnected, setSseConnected] = useState(false);

  const [notifications, setNotifications] = useState<LiveNotificationItem[]>([]);
  const [toasts, setToasts] = useState<LiveNotificationItem[]>([]);

  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [cmdLoading, setCmdLoading] = useState(false);
  const [cmdResults, setCmdResults] = useState<SearchResults>({
    orders: [],
    products: [],
    customers: [],
    threads: [],
  });

  const loadHeaderState = useCallback(async () => {
    try {
      const [meRes, ovRes] = await Promise.all([
        fetch("/api/auth/admin/me", { cache: "no-store" }),
        fetch("/api/admin/overview", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const meData = (await meRes.json()) as { admin?: AdminInfo };
        if (meData.admin) setAdmin(meData.admin);
      }
      if (ovRes.ok) {
        const ovData = (await ovRes.json()) as OverviewMetricsDTO;
        if (ovData.badges) {
          setBadges(ovData.badges);
        }
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    if (isLoginPage) return;
    loadHeaderState();
  }, [isLoginPage, loadHeaderState]);

  // Global Cmd+K / Ctrl+K shortcut & custom trigger event
  useEffect(() => {
    if (isLoginPage) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    const onOpenSearch = () => setCmdOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("solano:open-search", onOpenSearch);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("solano:open-search", onOpenSearch);
    };
  }, [isLoginPage]);

  // Debounced search query inside Command Palette
  useEffect(() => {
    if (!cmdOpen) return;
    const trimmed = cmdQuery.trim();
    if (!trimmed) {
      setCmdResults({ orders: [], products: [], customers: [], threads: [] });
      setCmdLoading(false);
      return;
    }

    let cancelled = false;
    setCmdLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/admin/search?q=${encodeURIComponent(trimmed)}`,
          { cache: "no-store" },
        );
        if (res.ok && !cancelled) {
          const data = (await res.json()) as SearchResults;
          setCmdResults(data);
        }
      } catch {
        // ignore
      } finally {
        if (!cancelled) setCmdLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cmdOpen, cmdQuery]);

  // Real-time SSE connection for Admin Live Ops
  useEffect(() => {
    if (isLoginPage) return;

    const es = new EventSource("/api/events?scope=admin");

    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);

    es.onmessage = (msg) => {
      if (!msg.data) return;
      try {
        const event = JSON.parse(msg.data) as SolanoEvent;
        window.dispatchEvent(
          new CustomEvent("solano:admin-event", { detail: event }),
        );
        loadHeaderState();

        let item: LiveNotificationItem | null = null;

        if (event.type === "order.created") {
          const order = event.payload?.order as OrderDTO | undefined;
          if (order) {
            item = {
              id: `ord-${order.id}-${event.ts}`,
              title: `Order Baru • ${order.cityName}`,
              detail: `${order.customerName} (${order.id}) • ${formatIdr(order.totalIdr)}`,
              href: `/admin/orders?q=${encodeURIComponent(order.id)}`,
              ts: event.ts,
              tone: "orange",
              unread: true,
            };
          }
        } else if (event.type === "order.updated") {
          const order = event.payload?.order as OrderDTO | undefined;
          if (order && order.status === "exchange_requested") {
            item = {
              id: `ex-${order.id}-${event.ts}`,
              title: `Permintaan Tukar Size`,
              detail: `${order.customerName} (${order.id}) • ${order.cityName}`,
              href: `/admin/orders?q=${encodeURIComponent(order.id)}`,
              ts: event.ts,
              tone: "amber",
              unread: true,
            };
          }
        } else if (event.type === "support.message") {
          const thread = event.payload?.thread as SupportThreadDTO | undefined;
          const message = event.payload?.message as SupportMessageDTO | undefined;
          if (thread && message?.sender === "customer") {
            item = {
              id: `msg-${thread.id}-${message.id}-${event.ts}`,
              title: `Pesan Baru • ${thread.customerName}`,
              detail: `${thread.topic}: ${message.body}`,
              href: `/admin/inbox?thread=${encodeURIComponent(thread.id)}`,
              ts: event.ts,
              tone: "amber",
              unread: true,
            };
          }
        }

        if (item) {
          const alertItem = item;
          setNotifications((prev) => [alertItem, ...prev].slice(0, 12));
          setToasts((prev) => [alertItem, ...prev].slice(0, 3));
          setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== alertItem.id));
          }, 6500);
        }
      } catch {
        // ignore malformed ping/comment
      }
    };

    return () => {
      es.close();
      setSseConnected(false);
    };
  }, [isLoginPage, loadHeaderState]);

  const positionPopoverToTrigger = (
    trigger: HTMLElement | null,
    panel: HTMLElement | null,
  ) => {
    if (!trigger || !panel) return;
    const rect = trigger.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;

    let top = rect.bottom + 8;
    if (top + panelRect.height > vh - margin && rect.top - panelRect.height - 8 > margin) {
      top = rect.top - panelRect.height - 8;
    }

    let left = rect.right - panelRect.width;
    left = Math.max(margin, Math.min(left, vw - panelRect.width - margin));

    panel.style.position = "fixed";
    panel.style.margin = "0";
    panel.style.inset = "auto";
    panel.style.top = `${Math.round(top)}px`;
    panel.style.left = `${Math.round(left)}px`;
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/admin/logout", { method: "POST" });
    } catch {
      // ignore
    }
    router.push("/admin/login");
    router.refresh();
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  const navItems = [
    {
      label: "Overview",
      href: "/admin",
      active: pathname === "/admin",
      badge: null as number | null,
      dot: false,
      icon: LayoutDashboard,
    },
    {
      label: "Inbox",
      href: "/admin/inbox",
      active: pathname.startsWith("/admin/inbox"),
      badge: badges.unreadInbox,
      dot: false,
      icon: MessageSquare,
    },
    {
      label: "Orders",
      href: "/admin/orders",
      active: pathname.startsWith("/admin/orders"),
      badge: badges.pendingOrders,
      dot: false,
      icon: ShoppingBag,
    },
    {
      label: "Map",
      href: "/admin/map",
      active: pathname.startsWith("/admin/map"),
      badge: null,
      dot: false,
      icon: MapPin,
    },
    {
      label: "Products",
      href: "/admin/products",
      active: pathname.startsWith("/admin/products"),
      badge: null,
      dot: badges.lowStockCount > 0,
      icon: Package,
    },
    {
      label: "Customers",
      href: "/admin/customers",
      active: pathname.startsWith("/admin/customers"),
      badge: null,
      dot: false,
      icon: Users,
    },
  ];

  const unreadAlertCount = notifications.filter((n) => n.unread).length;
  const hasRedAlertDot = unreadAlertCount > 0 || badges.unreadInbox > 0;

  const navigateFromSearch = (href: string) => {
    setCmdOpen(false);
    setCmdQuery("");
    router.push(href);
  };

  const hasAnySearchResults =
    cmdResults.orders.length > 0 ||
    cmdResults.threads.length > 0 ||
    cmdResults.products.length > 0 ||
    cmdResults.customers.length > 0;

  return (
    <div className="min-h-dvh flex flex-col bg-[#F4F4F6] text-[#141416]">
      {/* Dark Obsidian Top Shell */}
      <header className="sticky top-0 z-40 bg-[#111215]/95 backdrop-blur-md border-b border-white/[0.07]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Brand Logo -> stays inside /admin */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/admin"
              className="flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
            >
              <SolanoMark size={30} />
              <span className="font-display text-base font-bold tracking-tight text-white">
                SOLANO
              </span>
            </Link>
          </div>

          {/* Center Floating Pill Nav */}
          <nav aria-label="Navigasi SOLANO Ops" className="flex items-center">
            {/* Mobile popover trigger */}
            <button
              type="button"
              popoverTarget={mobileNavId}
              popoverTargetAction="toggle"
              aria-controls={mobileNavId}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.12] cursor-pointer"
            >
              <Menu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Menu</span>
            </button>

            <ul
              id={mobileNavId}
              popover="auto"
              className="lg:hidden m-0 fixed top-16 left-4 right-4 rounded-2xl bg-[#15161A] border border-white/12 p-2 shadow-2xl text-sm text-zinc-200 space-y-1"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={item.active ? "page" : undefined}
                      onClick={() => {
                        const el = document.getElementById(mobileNavId);
                        if (el && "hidePopover" in el) {
                          (el as HTMLElement & { hidePopover: () => void }).hidePopover();
                        }
                      }}
                      className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 transition-colors ${
                        item.active
                          ? "bg-[#EA580C] text-white font-semibold"
                          : "text-zinc-300 hover:bg-white/[0.07] hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.badge !== null && item.badge > 0 ? (
                        <span className="font-dot text-xs rounded-full bg-white/15 px-2 py-0.5">
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>

            {/* Desktop inline pill bar */}
            <ul className="hidden lg:flex items-center gap-1 rounded-full bg-white/[0.06] border border-white/[0.09] p-1">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={item.active ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] transition-all whitespace-nowrap ${
                      item.active
                        ? "bg-[#EA580C] text-white font-semibold shadow-[0_2px_10px_rgba(234,88,12,0.45)]"
                        : "text-zinc-400 font-medium hover:text-white hover:bg-white/[0.06]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge !== null && item.badge > 0 ? (
                      <span
                        className={`font-dot inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                          item.active
                            ? "bg-white/20 text-white"
                            : "bg-white/10 text-zinc-200"
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                    {item.dot ? (
                      <span
                        title={`${badges.lowStockCount} produk stok menipis`}
                        className="h-1.5 w-1.5 rounded-full bg-amber-400"
                      />
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Right Action Cluster */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Store Live Chip */}
            <div className="hidden sm:inline-flex items-center gap-2 rounded-full bg-white/[0.06] border border-white/[0.09] px-3 py-1.5 text-xs text-zinc-200">
              <span className="relative flex h-2 w-2">
                <span
                  className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    sseConnected ? "animate-ping bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    sseConnected ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
              </span>
              <span className="font-medium text-white">Store live</span>
              <span className="text-zinc-500">•</span>
              <span className="text-zinc-400">ID</span>
            </div>

            {/* Search ⌘K Trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Cari order, produk, atau pelanggan"
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] px-3 py-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-zinc-400" />
              <span className="hidden md:inline">Search</span>
              <kbd className="hidden sm:inline-flex items-center rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                ⌘K
              </kbd>
            </button>

            {/* Notification Bell + Popover */}
            <button
              ref={notifTriggerRef}
              type="button"
              popoverTarget={notifPopoverId}
              popoverTargetAction="toggle"
              aria-label="Notifikasi Operasional"
              onClick={() =>
                setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
              }
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-zinc-300 hover:text-white cursor-pointer transition-colors"
            >
              <Bell className="w-4 h-4" />
              {hasRedAlertDot ? (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[#111215]" />
              ) : null}
            </button>

            <div
              ref={notifPanelRef}
              id={notifPopoverId}
              popover="auto"
              onToggle={(e) => {
                const ev = e.nativeEvent as ToggleEvent;
                if (ev.newState === "open") {
                  requestAnimationFrame(() =>
                    positionPopoverToTrigger(notifTriggerRef.current, notifPanelRef.current),
                  );
                }
              }}
              className="w-80 sm:w-96 rounded-2xl border border-white/12 bg-[#16171C] text-zinc-100 shadow-2xl p-0 overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                <div>
                  <p className="text-xs font-semibold text-white">Notifikasi Live Ops</p>
                  <p className="text-[11px] text-zinc-400">
                    {badges.unreadInbox} inbox belum dibaca • {badges.pendingOrders} order menunggu
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                  ● SSE
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.07]">
                {notifications.length === 0 ? (
                  <div className="p-4 text-xs text-zinc-400 space-y-2">
                    <p>Belum ada event baru di sesi ini.</p>
                    <div className="flex gap-2 pt-1">
                      <Link
                        href="/admin/inbox"
                        className="rounded-lg bg-white/10 hover:bg-white/15 px-2.5 py-1.5 text-[11px] text-white"
                      >
                        Buka Inbox ({badges.unreadInbox})
                      </Link>
                      <Link
                        href="/admin/orders"
                        className="rounded-lg bg-white/10 hover:bg-white/15 px-2.5 py-1.5 text-[11px] text-white"
                      >
                        Cek Order ({badges.pendingOrders})
                      </Link>
                    </div>
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        notifPanelRef.current?.hidePopover();
                        router.push(n.href);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-white/[0.06] transition-colors cursor-pointer block"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{n.title}</span>
                        <span className="text-[10px] text-zinc-500">
                          {formatDateTimeId(n.ts)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5 line-clamp-2">{n.detail}</p>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Admin Profile & Logout Popover */}
            <button
              ref={profileTriggerRef}
              type="button"
              popoverTarget={profilePopoverId}
              popoverTargetAction="toggle"
              className="inline-flex items-center gap-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] pl-1.5 pr-2.5 py-1 cursor-pointer transition-colors"
            >
              <span className="h-7 w-7 rounded-full bg-[#EA580C] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(admin.name)}
              </span>
              <span className="hidden xl:block text-left leading-tight">
                <span className="block text-xs font-semibold text-white">
                  {admin.name}
                </span>
                <span className="block text-[10px] text-zinc-400">Ops Lead</span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            <div
              ref={profilePanelRef}
              id={profilePopoverId}
              popover="auto"
              onToggle={(e) => {
                const ev = e.nativeEvent as ToggleEvent;
                if (ev.newState === "open") {
                  requestAnimationFrame(() =>
                    positionPopoverToTrigger(profileTriggerRef.current, profilePanelRef.current),
                  );
                }
              }}
              className="w-64 rounded-2xl border border-white/12 bg-[#16171C] text-zinc-100 shadow-2xl p-2"
            >
              <div className="px-3 py-2.5 border-b border-white/10 mb-1.5">
                <p className="text-xs font-semibold text-white">{admin.name}</p>
                <p className="text-[11px] text-zinc-400">{admin.email}</p>
                <span className="mt-1.5 inline-block rounded-full bg-[#EA580C]/20 border border-[#EA580C]/40 px-2 py-0.5 text-[10px] font-medium text-orange-300">
                  Ops Lead • Jakarta HQ
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar dari SOLANO Ops
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Live SSE Toast Notifications (bottom-right) */}
      {toasts.length > 0 ? (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="rounded-2xl border border-white/12 bg-[#141519]/95 backdrop-blur-xl text-white p-3.5 shadow-2xl flex items-start gap-3"
            >
              <span
                className={`mt-1 h-2.5 w-2.5 rounded-full shrink-0 ${
                  toast.tone === "orange" ? "bg-[#EA580C]" : "bg-amber-400"
                }`}
              />
              <button
                type="button"
                onClick={() => {
                  setToasts((prev) => prev.filter((t) => t.id !== toast.id));
                  router.push(toast.href);
                }}
                className="flex-1 text-left cursor-pointer"
              >
                <p className="text-xs font-semibold text-white">{toast.title}</p>
                <p className="text-xs text-zinc-400 mt-0.5 line-clamp-2">{toast.detail}</p>
              </button>
              <button
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() =>
                  setToasts((prev) => prev.filter((t) => t.id !== toast.id))
                }
                className="text-zinc-500 hover:text-white p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {/* ⌘K Command Palette ModalDialog */}
      <ModalDialog
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        dark
        title="Pencarian Cepat SOLANO Ops"
        subtitle="Cari nomor pesanan, inbox pelanggan, produk Drop 01, atau kota tujuan"
        maxWidthClass="max-w-xl"
      >
        <div className="p-5 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
            <input
              type="search"
              autoFocus
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              placeholder="Ketik SLN-2026, Bandung, Obsidian, atau nama pelanggan..."
              className="w-full rounded-xl border border-white/15 bg-white/[0.06] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
            />
          </div>

          {!cmdQuery.trim() ? (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Pintasan Modul Ops
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => navigateFromSearch(item.href)}
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] px-3 py-2.5 text-xs font-medium text-zinc-200 cursor-pointer transition-colors"
                    >
                      <Icon className="w-3.5 h-3.5 text-[#EA580C]" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : cmdLoading ? (
            <p className="py-6 text-center text-xs text-zinc-400">
              Mencari data SOLANO Ops...
            </p>
          ) : !hasAnySearchResults ? (
            <p className="py-6 text-center text-xs text-zinc-400">
              Tidak ada hasil cocok untuk &ldquo;{cmdQuery}&rdquo;.
            </p>
          ) : (
            <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
              {cmdResults.orders.length > 0 ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Pesanan
                  </p>
                  <div className="space-y-1.5">
                    {cmdResults.orders.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() =>
                          navigateFromSearch(`/admin/orders?q=${encodeURIComponent(o.id)}`)
                        }
                        className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] px-3.5 py-2.5 text-left cursor-pointer transition-colors"
                      >
                        <div>
                          <p className="text-xs font-semibold text-white">
                            <span className="font-dot text-orange-400 mr-2">{o.id}</span>
                            {o.customerName}
                          </p>
                          <p className="text-[11px] text-zinc-400">
                            {o.cityName} • {o.courier} • {formatIdr(o.totalIdr)}
                          </p>
                        </div>
                        <span className="text-[10px] rounded-full bg-white/10 px-2 py-0.5 text-zinc-200 shrink-0">
                          {ORDER_STATUS_META[o.status]?.label ?? o.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {cmdResults.threads.length > 0 ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Inbox & Tukar Size
                  </p>
                  <div className="space-y-1.5">
                    {cmdResults.threads.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          navigateFromSearch(`/admin/inbox?thread=${encodeURIComponent(t.id)}`)
                        }
                        className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] px-3.5 py-2.5 text-left cursor-pointer transition-colors"
                      >
                        <div>
                          <p className="text-xs font-semibold text-white">
                            {t.customerName} — {t.topic}
                          </p>
                          <p className="text-[11px] text-zinc-400 line-clamp-1">
                            {t.lastMessage || "Buka percakapan"}
                          </p>
                        </div>
                        <span className="text-[10px] rounded-full bg-white/10 px-2 py-0.5 text-zinc-200 shrink-0">
                          {THREAD_STATUS_META[t.status]?.label ?? t.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {cmdResults.products.length > 0 ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Produk Katalog
                  </p>
                  <div className="space-y-1.5">
                    {cmdResults.products.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          navigateFromSearch(`/admin/products?q=${encodeURIComponent(p.name)}`)
                        }
                        className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] px-3.5 py-2 text-left cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-9 h-9 rounded-lg object-cover bg-zinc-800 shrink-0"
                          />
                          <div>
                            <p className="text-xs font-semibold text-white">{p.name}</p>
                            <p className="text-[11px] text-zinc-400">
                              {formatIdr(p.priceIdr)} • Stok: {p.totalStock}
                            </p>
                          </div>
                        </div>
                        <Sparkles className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {cmdResults.customers.length > 0 ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Pelanggan
                  </p>
                  <div className="space-y-1.5">
                    {cmdResults.customers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          navigateFromSearch(`/admin/customers?q=${encodeURIComponent(c.email)}`)
                        }
                        className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] px-3.5 py-2 text-left cursor-pointer transition-colors"
                      >
                        <div>
                          <p className="text-xs font-semibold text-white">{c.name}</p>
                          <p className="text-[11px] text-zinc-400">
                            {c.email} • {c.cityName}
                          </p>
                        </div>
                        <span className="font-dot text-xs text-orange-300 shrink-0">
                          {c.orderCount}x
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </ModalDialog>
    </div>
  );
}
