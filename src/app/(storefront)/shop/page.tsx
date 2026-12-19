import { ShopCatalogClient } from "@/components/storefront/ShopCatalogClient";
import { getDb } from "@/lib/db";
import { serializeProduct } from "@/lib/serializers";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ gender?: string; category?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM products WHERE active = 1 ORDER BY featured DESC, rowid ASC")
    .all() as Record<string, unknown>[];
  const products = rows.map(serializeProduct);

  return (
    <ShopCatalogClient
      products={products}
      initialGender={sp.gender?.toLowerCase() ?? "all"}
      initialCategory={sp.category?.toLowerCase() ?? "all"}
      initialQuery={sp.q ?? ""}
    />
  );
}
