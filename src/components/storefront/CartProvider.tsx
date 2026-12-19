"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ArrowRight, CheckCircle2, Minus, Plus, ShoppingBag, Sparkles, Trash2, Truck } from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import { formatIdr } from "@/lib/format";
import type { CartItem } from "@/lib/types";

export interface CustomerSessionUser {
  id: string;
  email: string;
  name: string;
  cityId: string | null;
  phone: string | null;
}

export const FREE_SHIPPING_THRESHOLD_IDR = 1_500_000;
const CART_STORAGE_KEY = "solano_cart_v1";
const SESSION_STORAGE_KEY = "solano_session_id";

interface CartContextValue {
  items: CartItem[];
  sessionId: string;
  customer: CustomerSessionUser | null;
  customerLoading: boolean;
  refreshCustomer: () => Promise<void>;
  addItem: (item: Omit<CartItem, "qty"> & { qty?: number }) => void;
  addMany: (items: Array<Omit<CartItem, "qty"> & { qty?: number }>) => void;
  updateQty: (productId: string, size: string, delta: number) => void;
  removeItem: (productId: string, size: string) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  totalCount: number;
  subtotalIdr: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}

function generateSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `sess-${crypto.randomUUID().slice(0, 12)}`;
  }
  return `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [customer, setCustomer] = useState<CustomerSessionUser | null>(null);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [toastText, setToastText] = useState<string | null>(null);

  const refreshCustomer = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/customer/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: CustomerSessionUser | null };
        setCustomer(data.user ?? null);
      } else {
        setCustomer(null);
      }
    } catch {
      setCustomer(null);
    } finally {
      setCustomerLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const rawCart = window.localStorage.getItem(CART_STORAGE_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart) as unknown;
        if (Array.isArray(parsed)) {
          setItems(
            parsed.filter(
              (it): it is CartItem =>
                Boolean(it && typeof it === "object" && "productId" in it && "size" in it),
            ),
          );
        }
      }
    } catch {
      // ignore corrupted storage
    }

    try {
      let sid = window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (!sid) {
        sid = generateSessionId();
        window.localStorage.setItem(SESSION_STORAGE_KEY, sid);
      }
      setSessionId(sid);
    } catch {
      setSessionId(generateSessionId());
    }

    setHydrated(true);
    void refreshCustomer();
  }, [refreshCustomer]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!toastText) return;
    const timer = setTimeout(() => setToastText(null), 3200);
    return () => clearTimeout(timer);
  }, [toastText]);

  const mergeItems = useCallback(
    (incoming: Array<Omit<CartItem, "qty"> & { qty?: number }>) => {
      if (incoming.length === 0) return;
      setItems((prev) => {
        const next = [...prev];
        for (const entry of incoming) {
          const qtyToAdd = Math.max(1, entry.qty ?? 1);
          const idx = next.findIndex(
            (x) => x.productId === entry.productId && x.size === entry.size,
          );
          if (idx >= 0) {
            next[idx] = {
              ...next[idx],
              qty: next[idx].qty + qtyToAdd,
              fromTryon: next[idx].fromTryon || entry.fromTryon,
            };
          } else {
            next.push({ ...entry, qty: qtyToAdd });
          }
        }
        return next;
      });
    },
    [],
  );

  const addItem = useCallback(
    (item: Omit<CartItem, "qty"> & { qty?: number }) => {
      mergeItems([item]);
      setToastText(`${item.name} (${item.size}) ditambahkan ke keranjang`);
    },
    [mergeItems],
  );

  const addMany = useCallback(
    (list: Array<Omit<CartItem, "qty"> & { qty?: number }>) => {
      if (list.length === 0) return;
      mergeItems(list);
      setToastText(`${list.length} item outfit ditambahkan ke keranjang`);
    },
    [mergeItems],
  );

  const updateQty = useCallback((productId: string, size: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, qty: item.qty + delta }
            : item,
        )
        .filter((item) => item.qty > 0),
    );
  }, []);

  const removeItem = useCallback((productId: string, size: string) => {
    setItems((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size)),
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalCount = useMemo(
    () => items.reduce((acc, item) => acc + item.qty, 0),
    [items],
  );

  const subtotalIdr = useMemo(
    () => items.reduce((acc, item) => acc + item.priceIdr * item.qty, 0),
    [items],
  );

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_IDR - subtotalIdr);
  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotalIdr / FREE_SHIPPING_THRESHOLD_IDR) * 100),
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      sessionId,
      customer,
      customerLoading,
      refreshCustomer,
      addItem,
      addMany,
      updateQty,
      removeItem,
      clearCart,
      cartOpen,
      setCartOpen,
      totalCount,
      subtotalIdr,
    }),
    [
      items,
      sessionId,
      customer,
      customerLoading,
      refreshCustomer,
      addItem,
      addMany,
      updateQty,
      removeItem,
      clearCart,
      cartOpen,
      totalCount,
      subtotalIdr,
    ],
  );

  return (
    <CartContext.Provider value={value}>
      {children}

      {/* Non-blocking subtle toast when items are added */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-6 left-4 sm:left-6 z-40"
      >
        {toastText ? (
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/15 bg-[#121216]/95 px-4 py-2.5 text-xs font-medium text-[#F4F2EE] shadow-2xl backdrop-blur-xl">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
            <span>{toastText}</span>
            <button
              type="button"
              onClick={() => {
                setToastText(null);
                setCartOpen(true);
              }}
              className="ml-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-orange-300 hover:bg-white/20 cursor-pointer"
            >
              Lihat
            </button>
          </div>
        ) : null}
      </div>

      {/* Native <dialog> Cart Drawer */}
      <ModalDialog
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        variant="drawer"
        dark
        title="Bag Belanja"
        subtitle={
          totalCount > 0
            ? `${totalCount} artikel siap checkout`
            : "Belum ada artikel terpilih"
        }
      >
        <div className="flex h-full flex-col justify-between bg-[#0B0B0F] text-[#F4F2EE]">
          <div className="p-5 space-y-4">
            {/* Free shipping progress */}
            <div className="rounded-xl border border-white/[0.08] bg-[#131318] p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-zinc-200">
                  <Truck className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                  {remainingForFreeShipping === 0
                    ? "Gratis Ongkir Seluruh Indonesia aktif!"
                    : `Tambah ${formatIdr(remainingForFreeShipping)} lagi untuk Gratis Ongkir`}
                </span>
                <span className="font-dot text-[11px] font-semibold text-zinc-400">
                  {freeShippingProgress}%
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#EA580C] transition-[width] duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#0D0D11] px-6 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300">
                  <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mt-3 font-display text-base font-medium text-[#F4F2EE]">
                  Bag belanjamu masih kosong
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Jelajahi koleksi Drop 01 atau padukan outfit langsung di Try-On Studio.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <Link
                    href="/shop"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F2EE] px-4 py-2 text-xs font-semibold text-[#070709] hover:bg-[#EA580C] hover:text-white transition-colors"
                  >
                    Lihat Katalog
                  </Link>
                  <Link
                    href="/try-on"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-zinc-200 hover:border-[#EA580C] hover:text-orange-300 transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                    Try-On Studio
                  </Link>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.07]">
                {items.map((item) => (
                  <li key={`${item.productId}-${item.size}`} className="flex gap-3.5 py-3.5">
                    <Link
                      href={`/shop/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#16161B]"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        fetchPriority="low"
                        className="h-full w-full object-cover object-top"
                      />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/shop/${item.slug}`}
                            onClick={() => setCartOpen(false)}
                            className="block truncate text-sm font-medium text-[#F4F2EE] hover:text-orange-300"
                          >
                            {item.name}
                          </Link>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                              Size {item.size}
                            </span>
                            {item.fromTryon ? (
                              <span className="inline-flex items-center gap-1 rounded-md border border-[#EA580C]/35 bg-[#EA580C]/15 px-2 py-0.5 text-[11px] font-medium text-orange-300">
                                Try-On
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.size)}
                          aria-label={`Hapus ${item.name} ukuran ${item.size}`}
                          className="rounded-lg p-1 text-zinc-500 hover:bg-white/10 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-white/15 bg-[#070709]">
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, item.size, -1)}
                            aria-label={`Kurangi jumlah ${item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-l-full text-zinc-300 hover:bg-white/10 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span className="min-w-[26px] text-center text-xs font-semibold tabular-nums text-[#F4F2EE]">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, item.size, 1)}
                            aria-label={`Tambah jumlah ${item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-r-full text-zinc-300 hover:bg-white/10 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                        <span className="font-dot text-sm font-semibold text-[#F4F2EE] tabular-nums">
                          {formatIdr(item.priceIdr * item.qty)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {items.length > 0 ? (
            <div className="border-t border-white/[0.08] bg-[#101015] p-5 space-y-3.5">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-400">
                  Subtotal
                </span>
                <span className="font-dot text-xl font-semibold text-[#F4F2EE]">
                  {formatIdr(subtotalIdr)}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500">
                Tarif kurir &amp; metode pembayaran dipilih pada halaman checkout.
              </p>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F4F2EE] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white"
              >
                Lanjut ke Checkout
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </div>
      </ModalDialog>
    </CartContext.Provider>
  );
}
