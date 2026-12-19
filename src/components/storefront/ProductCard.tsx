import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { formatIdr } from "@/lib/format";
import type { ProductDTO } from "@/lib/types";

export const GENDER_LABELS: Record<ProductDTO["gender"], string> = {
  men: "MEN",
  women: "WOMEN",
  unisex: "UNISEX",
};

export const CATEGORY_LABELS: Record<ProductDTO["category"], string> = {
  tops: "Atasan",
  bottoms: "Bawahan",
  footwear: "Sepatu",
};

export function ProductCard({
  product,
  lazy = true,
  index,
}: {
  product: ProductDTO;
  lazy?: boolean;
  index?: number;
}) {
  const soldOut = product.totalStock <= 0;
  const lowStock = !soldOut && product.totalStock <= 6;
  const fitLabel = product.tryonFit.female?.fitStyle ?? "Acubi Fit";
  const formattedPrice = formatIdr(product.priceIdr).replace(/^Rp\s?/, "");

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D0D11] transition-all duration-300 hover:-translate-y-1 hover:border-white/[0.2] hover:shadow-[0_24px_50px_rgba(0,0,0,0.6)]">
      {/* Studio Photography Frame */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#16161B]">
        <Link href={`/shop/${product.slug}`} className="block h-full w-full">
          <img
            src={product.imageUrl}
            alt={product.name}
            loading={lazy ? "lazy" : undefined}
            className={`h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.05] ${
              soldOut ? "opacity-45 grayscale" : ""
            }`}
          />
        </Link>

        {/* Subtle bottom darkroom vignette for hover bar legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#070709]/85 via-[#070709]/25 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-100"
        />

        {/* Minimal Top Corner HUD */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-full border border-black/10 bg-[#070709]/70 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#F4F2EE] backdrop-blur-md">
            {index !== undefined ? `${String(index + 1).padStart(2, "0")} • ` : ""}
            {fitLabel}
          </span>
          {soldOut ? (
            <span className="rounded-full bg-[#070709]/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-300 backdrop-blur-md">
              Habis
            </span>
          ) : lowStock ? (
            <span className="rounded-full border border-[#EA580C]/40 bg-[#070709]/80 px-2.5 py-0.5 text-[10px] font-semibold text-orange-300 backdrop-blur-md">
              Sisa {product.totalStock}
            </span>
          ) : null}
        </div>

        {/* Frosted Quick-Action Bar */}
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 translate-y-1 opacity-95 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <Link
            href={`/try-on?equip=${encodeURIComponent(product.slug)}`}
            aria-label={`Coba ${product.name} di Try-On Studio`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#070709]/75 px-3 py-1.5 text-[11px] font-medium text-[#F4F2EE] backdrop-blur-md transition-colors hover:border-[#EA580C] hover:bg-[#EA580C] hover:text-white"
          >
            <Sparkles className="h-3 w-3 text-[#EA580C] group-hover:text-current" aria-hidden="true" />
            <span>Try-On</span>
          </Link>

          <Link
            href={`/shop/${product.slug}`}
            aria-label={`Lihat detail ${product.name}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-[#F4F2EE] hover:text-[#070709]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Editorial Product Meta */}
      <Link href={`/shop/${product.slug}`} className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] text-zinc-400">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/20"
              style={{ backgroundColor: product.colorHex }}
              aria-hidden="true"
            />
            <span className="truncate">{product.colorName}</span>
            <span className="text-zinc-600" aria-hidden="true">
              /
            </span>
            <span className="text-zinc-500">{CATEGORY_LABELS[product.category]}</span>
          </div>
          <h3 className="mt-2 font-display text-sm font-medium leading-snug text-[#F4F2EE] transition-colors group-hover:text-orange-300">
            {product.name.replace(/^SOLANO\s+/i, "")}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500">{product.subtitle}</p>
        </div>

        <div className="mt-3.5 flex items-baseline justify-between border-t border-white/[0.07] pt-3">
          <span className="font-dot text-sm font-semibold text-[#F4F2EE]">
            <span className="mr-1 text-[11px] font-normal text-zinc-500">Rp</span>
            {formattedPrice}
          </span>
          <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
            {Object.keys(product.sizes).length} size
          </span>
        </div>
      </Link>
    </article>
  );
}
