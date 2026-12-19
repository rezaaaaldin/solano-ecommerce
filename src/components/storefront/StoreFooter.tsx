import Link from "next/link";
import { SolanoMark } from "@/components/SolanoMark";

export function StoreFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-white/[0.08] bg-[#050507] text-zinc-400">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(ellipse_50%_60%_at_50%_0%,rgba(234,88,12,0.12),transparent_70%)]"
      />

      <div className="relative mx-auto max-w-[1440px] px-4 pt-16 pb-10 sm:px-6 lg:px-10">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5 space-y-5">
            <div className="flex items-center gap-3">
              <SolanoMark size={28} />
              <span className="font-display text-sm font-semibold tracking-[0.22em] text-[#F4F2EE]">
                SOLANO
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-orange-300">
                Drop 01
              </span>
            </div>
            <p className="font-editorial italic text-2xl sm:text-3xl leading-snug text-[#F4F2EE]">
              Silent form, urban silhouette.
            </p>
            <p className="max-w-md text-xs sm:text-sm leading-relaxed text-zinc-400">
              Label streetwear wanita Indonesia bernuansa Acubi &amp; Y2K. Memadukan kontras
              siluet press-body dan baggy drape dengan On-Model Fitting Room instan sebelum
              checkout.
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-zinc-500">
              JAKARTA • BANDUNG • SURABAYA • DENPASAR • 27+ KOTA
            </p>
          </div>

          <div className="md:col-span-3 space-y-4">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-500">
              Indeks Koleksi
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/shop?category=tops" className="text-zinc-300 hover:text-white transition-colors">
                  Atasan — Press-Body &amp; Cropped
                </Link>
              </li>
              <li>
                <Link href="/shop?category=bottoms" className="text-zinc-300 hover:text-white transition-colors">
                  Bawahan — Flare &amp; Parachute
                </Link>
              </li>
              <li>
                <Link href="/shop?category=footwear" className="text-zinc-300 hover:text-white transition-colors">
                  Sepatu — Runners &amp; Platform
                </Link>
              </li>
              <li>
                <Link
                  href="/try-on"
                  className="inline-flex items-center gap-2 text-orange-300 hover:text-orange-200 transition-colors"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#EA580C]" aria-hidden="true" />
                  On-Model Try-On Studio
                </Link>
              </li>
              <li>
                <Link href="/orders" className="text-zinc-300 hover:text-white transition-colors">
                  Lacak Pesanan Live
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-4">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-500">
              Pengiriman &amp; Layanan
            </h2>
            <div className="flex flex-wrap gap-2">
              {["JNE Reguler", "SiCepat BEST", "Paxel Same Day", "GoSend Instant"].map((c) => (
                <span
                  key={c}
                  className="rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-1 text-[11px] font-medium text-zinc-300"
                >
                  {c}
                </span>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-zinc-400">
              Gratis ongkir otomatis untuk total belanja di atas{" "}
              <span className="text-[#F4F2EE]">Rp 1.500.000</span> serta garansi tukar size 7 hari
              setelah paket diterima.
            </p>
          </div>
        </div>

        {/* Oversized Editorial Watermark */}
        <div
          aria-hidden="true"
          className="mt-12 select-none overflow-hidden border-t border-white/[0.06] pt-6 text-center"
        >
          <span className="block font-display text-[clamp(3.6rem,14vw,11.5rem)] font-semibold leading-[0.82] tracking-[0.18em] text-white/[0.045]">
            SOLANO
          </span>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/[0.06] pt-6 text-[11px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 SOLANO Indonesia — Archive Drop 01. Seluruh hak cipta dilindungi.</p>
          <div className="flex items-center gap-6">
            <Link href="/shop" className="hover:text-zinc-200 transition-colors">
              Katalog
            </Link>
            <Link href="/try-on" className="hover:text-zinc-200 transition-colors">
              Try-On Studio
            </Link>
            <Link href="/account" className="hover:text-zinc-200 transition-colors">
              Akun Pelanggan
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
