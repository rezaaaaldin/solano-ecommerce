"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { SolanoMark } from "@/components/SolanoMark";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#070709] px-4 py-16 text-center text-[#F4F2EE]">
      <div className="max-w-md space-y-6">
        <div className="flex justify-center">
          <SolanoMark size={38} />
        </div>

        <div className="space-y-2">
          <p className="font-dot text-xs font-semibold uppercase tracking-[0.26em] text-[#EA580C]">
            SYSTEM INTERRUPT
          </p>
          <h1 className="font-editorial italic text-4xl sm:text-5xl leading-none text-[#F4F2EE]">
            Terjadi gangguan sementara
          </h1>
          <p className="pt-2 text-sm leading-relaxed text-zinc-400">
            Gagal memuat halaman ini. Kamu dapat mencoba memuat ulang atau kembali ke beranda
            SOLANO.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-full bg-[#F4F2EE] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Coba Lagi
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/35 hover:text-white"
          >
            Ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
