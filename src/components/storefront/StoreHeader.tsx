"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, ShoppingBag, User } from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import { SolanoMark } from "@/components/SolanoMark";
import { useCart } from "./CartProvider";

const NAV_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/shop", label: "Katalog" },
  { href: "/try-on", label: "Try-On Studio", highlight: true },
  { href: "/orders", label: "Pesanan Saya" },
] as const;

export function StoreHeader() {
  const pathname = usePathname();
  const { totalCount, setCartOpen, customer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const firstName = customer?.name ? customer.name.split(" ")[0] : null;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#070709]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          {/* Left: Brand Monogram + Archive Index */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="group inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C]"
            >
              <SolanoMark size={28} className="transition-transform duration-300 group-hover:scale-105" />
              <div className="flex items-center gap-2.5">
                <span className="font-display text-sm font-semibold tracking-[0.22em] text-[#F4F2EE]">
                  SOLANO
                </span>
                <span className="hidden sm:inline-block h-3 w-px bg-white/15" aria-hidden="true" />
                <span className="hidden sm:inline-block text-[10px] font-medium uppercase tracking-[0.24em] text-zinc-400">
                  Archive 01
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Floating Smoked-Glass Capsule */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-1 rounded-full border border-white/[0.09] bg-white/[0.04] p-1"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium tracking-wide transition-colors ${
                    active
                      ? "bg-[#F4F2EE] text-[#070709] font-semibold"
                      : "text-zinc-300 hover:bg-white/[0.07] hover:text-white"
                  }`}
                >
                  {"highlight" in link && link.highlight ? (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        active ? "bg-[#EA580C]" : "bg-[#EA580C] shadow-[0_0_8px_#EA580C]"
                      }`}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Account + Bag HUD Controls */}
          <div className="flex items-center gap-2">
            <Link
              href="/account"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                isActive("/account")
                  ? "border-[#F4F2EE] bg-[#F4F2EE] text-[#070709] font-semibold"
                  : "border-white/[0.12] bg-white/[0.04] text-zinc-200 hover:border-white/30 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{firstName ?? "Akun"}</span>
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Buka keranjang belanja, ${totalCount} item`}
              className="inline-flex items-center gap-2 rounded-full bg-[#F4F2EE] px-3.5 py-1.5 text-xs font-semibold text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Bag</span>
              <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-black/10 px-1.5 py-0.5 font-dot text-[11px] font-bold leading-none">
                {String(totalCount).padStart(2, "0")}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.05] text-zinc-200 hover:bg-white/[0.12] md:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <ModalDialog
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        variant="drawer"
        dark
        title="SOLANO Archive"
        subtitle="Drop 01 • Women's Streetwear Indonesia"
      >
        <nav aria-label="Menu seluler" className="flex flex-col gap-1.5 p-5">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#F4F2EE] text-[#070709] font-semibold"
                    : "border border-white/[0.07] bg-white/[0.03] text-zinc-200 hover:bg-white/[0.08]"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {"highlight" in link && link.highlight ? (
                    <span className="h-2 w-2 rounded-full bg-[#EA580C]" aria-hidden="true" />
                  ) : null}
                  {link.label}
                </span>
              </Link>
            );
          })}
          <Link
            href="/account"
            onClick={() => setMobileOpen(false)}
            className="mt-2 flex items-center justify-between rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-sm font-medium text-zinc-200 hover:bg-white/[0.09]"
          >
            <span>{firstName ? `Akun (${firstName})` : "Masuk / Daftar Akun"}</span>
            <User className="h-4 w-4 text-zinc-400" aria-hidden="true" />
          </Link>
        </nav>
      </ModalDialog>
    </>
  );
}
