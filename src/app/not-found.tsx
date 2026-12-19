import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { SolanoMark } from "@/components/SolanoMark";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#070709] px-4 py-16 text-center text-[#F4F2EE]">
      <div className="max-w-md space-y-6">
        <div className="flex justify-center">
          <SolanoMark size={38} />
        </div>

        <div className="space-y-2">
          <p className="font-dot text-xs font-semibold uppercase tracking-[0.26em] text-[#EA580C]">
            404 // ARCHIVE NOT FOUND
          </p>
          <h1 className="font-editorial italic text-5xl sm:text-6xl leading-none text-[#F4F2EE]">
            Halaman tidak ditemukan
          </h1>
          <p className="pt-2 text-sm leading-relaxed text-zinc-400">
            Artikel atau rute yang kamu cari sudah berpindah atau tidak tersedia di SOLANO Drop 01.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-[#F4F2EE] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali ke Beranda
          </Link>
          <Link
            href="/try-on"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-3 text-xs font-medium text-zinc-200 transition-colors hover:border-[#EA580C] hover:text-orange-300"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
            Buka Fitting Room
          </Link>
        </div>
      </div>
    </main>
  );
}
