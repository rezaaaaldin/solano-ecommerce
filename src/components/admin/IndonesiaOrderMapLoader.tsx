"use client";

import dynamic from "next/dynamic";

const IndonesiaOrderMap = dynamic(
  () =>
    import("@/components/admin/IndonesiaOrderMap").then(
      (mod) => mod.IndonesiaOrderMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="h-[680px] rounded-3xl bg-[#121317] border border-white/10 flex items-center justify-center text-sm text-zinc-400">
          Memuat Peta Interaktif SOLANO Nusantara...
        </div>
      </div>
    ),
  },
);

export function IndonesiaOrderMapLoader() {
  return <IndonesiaOrderMap />;
}
