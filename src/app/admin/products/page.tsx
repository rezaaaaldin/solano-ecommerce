"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Package,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import { formatIdr, formatPad } from "@/lib/format";
import type { ProductDTO } from "@/lib/types";

const FIT_TABS = [
  { id: "all", label: "Semua Siluet" },
  { id: "Press-Body", label: "Press-Body" },
  { id: "Boxy", label: "Boxy" },
  { id: "Baggy", label: "Baggy" },
  { id: "Chunky", label: "Chunky" },
] as const;

const CATEGORY_TABS = [
  { id: "all", label: "Semua Kategori" },
  { id: "tops", label: "Atasan" },
  { id: "bottoms", label: "Bawahan" },
  { id: "footwear", label: "Sepatu" },
] as const;

const STUDIO_IMAGE_PRESETS = [
  { label: "Off-Shoulder Ribbed Top", url: "/images/products/sol-top-01.jpg", cutout: "/images/tryon/layers/female/sol-top-01.png" },
  { label: "Espresso Baby Tee", url: "/images/products/sol-top-02.jpg", cutout: "/images/tryon/layers/female/sol-top-02.png" },
  { label: "Cinched Pinstripe Shirt", url: "/images/products/sol-top-03.jpg", cutout: "/images/tryon/layers/female/sol-top-03.png" },
  { label: "Charcoal Zip Hoodie", url: "/images/products/sol-top-04.jpg", cutout: "/images/tryon/layers/female/sol-top-04.png" },
  { label: "Dirty-Wash Flare Jeans", url: "/images/products/sol-btm-01.jpg", cutout: "/images/tryon/layers/female/sol-btm-01.png" },
  { label: "Charcoal Parachute Cargo", url: "/images/products/sol-btm-02.jpg", cutout: "/images/tryon/layers/female/sol-btm-02.png" },
  { label: "Cream Parachute Cargo", url: "/images/products/sol-btm-03.jpg", cutout: "/images/tryon/layers/female/sol-btm-03.png" },
  { label: "Metallic Silver Runner", url: "/images/products/sol-shs-01.jpg", cutout: "/images/tryon/layers/female/sol-shs-01.png" },
  { label: "Platform Black Loafers", url: "/images/products/sol-shs-02.jpg", cutout: "/images/tryon/layers/female/sol-shs-02.png" },
  { label: "Suede Platform Mule", url: "/images/products/sol-shs-03.jpg", cutout: "/images/tryon/layers/female/sol-shs-03.png" },
] as const;

function defaultSizesForCategory(category: ProductDTO["category"]): Record<string, number> {
  if (category === "footwear") return { "36": 5, "37": 8, "38": 9, "39": 8, "40": 6, "41": 4 };
  return { XS: 6, S: 12, M: 12, L: 6 };
}

function ProductsWorkspace() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";

  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(initialQ);
  const [fitFilter, setFitFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Edit Price & Stock Modal State
  const [editingProduct, setEditingProduct] = useState<ProductDTO | null>(null);
  const [editPrice, setEditPrice] = useState<string>("");
  const [editSizes, setEditSizes] = useState<Record<string, number>>({});
  const [editFeatured, setEditFeatured] = useState(false);
  const [editActive, setEditActive] = useState(true);
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Create Product Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSubtitle, setNewSubtitle] = useState("Drop 01 Heavyweight Streetwear");
  const [newGender, setNewGender] = useState<ProductDTO["gender"]>("women");
  const [newCategory, setNewCategory] = useState<ProductDTO["category"]>("tops");
  const [newPrice, setNewPrice] = useState("599000");
  const [newColorName, setNewColorName] = useState("Obsidian Black");
  const [newColorHex, setNewColorHex] = useState("#1E1F22");
  const [newFabric, setNewFabric] = useState("100% Heavy Combed Cotton");
  const [newFit, setNewFit] = useState("Boxy streetwear silhouette");
  const [newImageIdx, setNewImageIdx] = useState(0);
  const [newSizes, setNewSizes] = useState<Record<string, number>>(
    defaultSizesForCategory("tops"),
  );
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (initialQ) setQuery(initialQ);
  }, [initialQ]);

  const loadProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { products: ProductDTO[] };
      setProducts(data.products);
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    const onEvent = () => {
      loadProducts();
    };
    window.addEventListener("solano:admin-event", onEvent);
    return () => window.removeEventListener("solano:admin-event", onEvent);
  }, [loadProducts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (fitFilter !== "all") {
        const fit = p.tryonFit.female?.fitStyle ?? "";
        if (fitFilter === "Chunky") {
          if (!["Chunky", "Structured", "Relaxed"].includes(fit)) return false;
        } else if (fit !== fitFilter) {
          return false;
        }
      }
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.colorName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, fitFilter, categoryFilter, query]);

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.active && p.totalStock <= 12),
    [products],
  );

  const openEditModal = (p: ProductDTO) => {
    setEditingProduct(p);
    setEditPrice(String(p.priceIdr));
    setEditSizes({ ...p.sizes });
    setEditFeatured(p.featured);
    setEditActive(p.active);
    setEditError("");
  };

  const handleToggleActive = async (p: ProductDTO) => {
    setTogglingId(p.id);
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(p.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !p.active }),
      });
      if (res.ok) {
        const data = (await res.json()) as { product: ProductDTO };
        setProducts((prev) =>
          prev.map((item) => (item.id === data.product.id ? data.product : item)),
        );
      }
    } finally {
      setTogglingId(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const priceNum = Math.round(Number(editPrice));
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setEditError("Harga produk harus lebih dari Rp 0.");
      return;
    }

    setSavingEdit(true);
    setEditError("");
    try {
      const res = await fetch(
        `/api/admin/products/${encodeURIComponent(editingProduct.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            priceIdr: priceNum,
            sizes: editSizes,
            featured: editFeatured,
            active: editActive,
          }),
        },
      );
      const data = (await res.json().catch(() => ({}))) as {
        product?: ProductDTO;
        error?: string;
      };
      if (!res.ok || !data.product) {
        setEditError(data.error || "Gagal menyimpan perubahan produk.");
        return;
      }
      setProducts((prev) =>
        prev.map((item) =>
          item.id === data.product!.id ? data.product! : item,
        ),
      );
      setEditingProduct(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Math.round(Number(newPrice));
    if (!newName.trim()) {
      setCreateError("Nama produk wajib diisi.");
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setCreateError("Harga harus lebih dari Rp 0.");
      return;
    }

    const preset = STUDIO_IMAGE_PRESETS[newImageIdx] ?? STUDIO_IMAGE_PRESETS[0];
    setCreating(true);
    setCreateError("");
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          subtitle: newSubtitle.trim(),
          gender: newGender,
          category: newCategory,
          priceIdr: priceNum,
          colorName: newColorName.trim(),
          colorHex: newColorHex.trim(),
          fabricSpec: newFabric.trim(),
          fitNote: newFit.trim(),
          imageUrl: preset.url,
          tryonLayerUrl: preset.cutout,
          sizes: newSizes,
          featured: true,
          active: true,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        product?: ProductDTO;
        error?: string;
      };
      if (!res.ok || !data.product) {
        setCreateError(data.error || "Gagal menambahkan produk.");
        return;
      }
      setProducts((prev) => [data.product!, ...prev]);
      setCreateOpen(false);
      setNewName("");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#141416]">
            Katalog &amp; Stok Drop 01
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
            Atur harga IDR, stok per ukuran, dan status aktif katalog yang langsung tersinkron ke storefront.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {lowStockProducts.length > 0 ? (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 flex items-center gap-2 text-xs text-rose-800">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              <span>
                <strong className="font-dot text-sm mr-1">
                  {lowStockProducts.length}
                </strong>
                produk stok menipis (&le; 12)
              </span>
            </div>
          ) : null}

          <div className="rounded-xl bg-white border border-zinc-200 px-3.5 py-2 flex items-center gap-2">
            <Package className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-xs text-zinc-500">SKU Aktif</span>
            <span className="font-dot text-base font-semibold text-[#141416]">
              {formatPad(products.filter((p) => p.active).length, 2)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setCreateError("");
              setNewSizes(defaultSizesForCategory(newCategory));
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] px-4 py-2.5 text-xs font-semibold text-white shadow-sm cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tambah Produk
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 mb-5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {FIT_TABS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFitFilter(f.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  fitFilter === f.id
                    ? "bg-[#141416] text-white"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <span className="hidden sm:inline text-zinc-300">|</span>

          <div className="flex flex-wrap items-center gap-1">
            {CATEGORY_TABS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryFilter(c.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  categoryFilter === c.id
                    ? "bg-[#EA580C] text-white font-semibold"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama produk, warna, slug..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-8 pr-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={loadProducts}
            aria-label="Muat ulang produk"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-600 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Product Management Table */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm overflow-hidden">
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="products-table-caption"
          className="overflow-x-auto"
        >
          <table className="w-full text-left border-collapse min-w-[940px]">
            <caption id="products-table-caption" className="visually-hidden">
              Daftar produk dan stok SOLANO
            </caption>
            <thead className="bg-zinc-50 border-b border-zinc-200 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <tr>
                <th scope="col" className="py-3.5 px-4">Produk</th>
                <th scope="col" className="py-3.5 px-4">Segmen</th>
                <th scope="col" className="py-3.5 px-4">Harga IDR</th>
                <th scope="col" className="py-3.5 px-4">Stok Ukuran</th>
                <th scope="col" className="py-3.5 px-4">Total</th>
                <th scope="col" className="py-3.5 px-4">Status</th>
                <th scope="col" className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-zinc-400">
                    Memuat katalog SOLANO...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-zinc-400">
                    Tidak ada produk yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const isLow = p.totalStock <= 12;
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-zinc-50/80 transition-colors ${
                        !p.active ? "opacity-60" : ""
                      }`}
                    >
                      <th scope="row" className="py-3.5 px-4 font-normal">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-12 h-14 rounded-xl object-cover bg-zinc-100 border border-zinc-200/70 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#141416] truncate">
                              {p.name}
                            </p>
                            <p className="text-xs text-zinc-500 truncate">
                              {p.subtitle}
                            </p>
                            <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400 mt-0.5">
                              <span
                                style={{ backgroundColor: p.colorHex }}
                                className="w-2.5 h-2.5 rounded-full border border-zinc-300"
                              />
                              {p.colorName}
                            </span>
                          </div>
                        </div>
                      </th>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-block rounded-md bg-zinc-900 text-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider mr-1.5">
                          {p.gender}
                        </span>
                        <span className="text-xs text-zinc-500 capitalize">
                          {p.category}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-[#141416] tabular-nums whitespace-nowrap">
                        {formatIdr(p.priceIdr)}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[240px]">
                          {Object.entries(p.sizes).map(([sz, qty]) => (
                            <span
                              key={sz}
                              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                                qty <= 3
                                  ? "bg-rose-50 border-rose-200 text-rose-700"
                                  : "bg-zinc-50 border-zinc-200 text-zinc-700"
                              }`}
                            >
                              {sz}:{qty}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`font-dot inline-flex items-center rounded-lg border px-2.5 py-1 text-sm font-semibold ${
                            isLow
                              ? "bg-rose-50 border-rose-200 text-rose-700"
                              : "bg-emerald-50 border-emerald-200 text-emerald-700"
                          }`}
                        >
                          {p.totalStock}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={p.active}
                          disabled={togglingId === p.id}
                          onClick={() => handleToggleActive(p)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                            p.active
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                              : "bg-zinc-100 text-zinc-500 border border-zinc-200 hover:bg-zinc-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              p.active ? "bg-emerald-500" : "bg-zinc-400"
                            }`}
                          />
                          {p.active ? "Aktif" : "Nonaktif"}
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 cursor-pointer transition-colors"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[#EA580C]" />
                          Atur Stok &amp; Harga
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Stock & Price ModalDialog */}
      <ModalDialog
        open={Boolean(editingProduct)}
        onClose={() => setEditingProduct(null)}
        title={editingProduct ? `Atur Stok & Harga` : "Edit Produk"}
        subtitle={editingProduct?.name}
      >
        {editingProduct ? (
          <form onSubmit={handleSaveEdit} className="p-6 space-y-5">
            {editError ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
              >
                {editError}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="edit-prod-price"
                className="block text-xs font-semibold text-zinc-800 mb-1.5"
              >
                Harga Jual (IDR)
              </label>
              <input
                id="edit-prod-price"
                type="number"
                min={1000}
                step={1000}
                required
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm font-semibold text-[#141416] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-800 mb-2">
                Stok per Ukuran
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {Object.entries(editSizes).map(([sz, qty]) => (
                  <div
                    key={sz}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5"
                  >
                    <label
                      htmlFor={`edit-sz-${sz}`}
                      className="block text-[11px] font-semibold text-zinc-600 mb-1"
                    >
                      Size {sz}
                    </label>
                    <input
                      id={`edit-sz-${sz}`}
                      type="number"
                      min={0}
                      step={1}
                      required
                      value={qty}
                      onChange={(e) =>
                        setEditSizes((prev) => ({
                          ...prev,
                          [sz]: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm font-dot font-semibold text-[#141416] focus:border-[#EA580C] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editActive}
                  onChange={(e) => setEditActive(e.target.checked)}
                  className="rounded border-zinc-300 accent-[#EA580C]"
                />
                Tampilkan di Storefront (Aktif)
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editFeatured}
                  onChange={(e) => setEditFeatured(e.target.checked)}
                  className="rounded border-zinc-300 accent-[#EA580C]"
                />
                Produk Unggulan Drop 01
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-xl border border-zinc-200 hover:bg-zinc-50 px-4 py-2 text-xs font-semibold text-zinc-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        ) : null}
      </ModalDialog>

      {/* Create New Product ModalDialog */}
      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Produk Drop 01"
        subtitle="Produk baru langsung muncul di katalog Storefront SOLANO"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateProduct} className="p-6 space-y-4">
          {createError ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
            >
              {createError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label
                htmlFor="new-prod-name"
                className="block text-xs font-semibold text-zinc-800 mb-1"
              >
                Nama Produk
              </label>
              <input
                id="new-prod-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Contoh: SOLANO Jakarta Heavy Cargo Jacket"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="new-prod-sub"
                className="block text-xs font-semibold text-zinc-800 mb-1"
              >
                Subjudul / Spesifikasi Singkat
              </label>
              <input
                id="new-prod-sub"
                type="text"
                value={newSubtitle}
                onChange={(e) => setNewSubtitle(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-prod-gender"
                className="block text-xs font-semibold text-zinc-800 mb-1"
              >
                Segmen
              </label>
              <select
                id="new-prod-gender"
                value={newGender}
                onChange={(e) =>
                  setNewGender(e.target.value as ProductDTO["gender"])
                }
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#EA580C] focus:outline-none"
              >
                <option value="women">Women (Acubi Drop 01)</option>
                <option value="unisex">Unisex</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-prod-cat"
                className="block text-xs font-semibold text-zinc-800 mb-1"
              >
                Kategori
              </label>
              <select
                id="new-prod-cat"
                value={newCategory}
                onChange={(e) => {
                  const cat = e.target.value as ProductDTO["category"];
                  setNewCategory(cat);
                  setNewSizes(defaultSizesForCategory(cat));
                }}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#EA580C] focus:outline-none"
              >
                <option value="tops">Atasan</option>
                <option value="bottoms">Bawahan</option>
                <option value="footwear">Sepatu</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-prod-price"
                className="block text-xs font-semibold text-zinc-800 mb-1"
              >
                Harga (IDR)
              </label>
              <input
                id="new-prod-price"
                type="number"
                min={1000}
                step={1000}
                required
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm font-semibold text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-prod-photo"
                className="block text-xs font-semibold text-zinc-800 mb-1"
              >
                Foto Studio Preset
              </label>
              <select
                id="new-prod-photo"
                value={newImageIdx}
                onChange={(e) => setNewImageIdx(Number(e.target.value))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#EA580C] focus:outline-none"
              >
                {STUDIO_IMAGE_PRESETS.map((preset, idx) => (
                  <option key={preset.url} value={idx}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-prod-color"
                className="block text-xs font-semibold text-zinc-800 mb-1"
              >
                Nama Warna
              </label>
              <input
                id="new-prod-color"
                type="text"
                value={newColorName}
                onChange={(e) => setNewColorName(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-prod-hex"
                className="block text-xs font-semibold text-zinc-800 mb-1"
              >
                Hex Warna
              </label>
              <input
                id="new-prod-hex"
                type="text"
                value={newColorHex}
                onChange={(e) => setNewColorHex(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm font-mono text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-prod-fabric"
                className="block text-xs font-semibold text-zinc-800 mb-1"
              >
                Material Kain
              </label>
              <input
                id="new-prod-fabric"
                type="text"
                value={newFabric}
                onChange={(e) => setNewFabric(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-prod-fit"
                className="block text-xs font-semibold text-zinc-800 mb-1"
              >
                Catatan Fit
              </label>
              <input
                id="new-prod-fit"
                type="text"
                value={newFit}
                onChange={(e) => setNewFit(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-zinc-800 mb-2">
              Stok Awal per Ukuran
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {Object.entries(newSizes).map(([sz, qty]) => (
                <div
                  key={sz}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 p-2"
                >
                  <label
                    htmlFor={`new-sz-${sz}`}
                    className="block text-[11px] font-semibold text-zinc-600 mb-1"
                  >
                    Size {sz}
                  </label>
                  <input
                    id={`new-sz-${sz}`}
                    type="number"
                    min={0}
                    step={1}
                    value={qty}
                    onChange={(e) =>
                      setNewSizes((prev) => ({
                        ...prev,
                        [sz]: Math.max(0, Math.round(Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-sm font-dot font-semibold text-[#141416] focus:border-[#EA580C] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-zinc-200 hover:bg-zinc-50 px-4 py-2 text-xs font-semibold text-zinc-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {creating ? "Menambahkan..." : "Publikasikan Produk"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 text-sm text-zinc-500">
          Memuat Katalog Produk...
        </div>
      }
    >
      <ProductsWorkspace />
    </Suspense>
  );
}
