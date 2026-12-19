import { TryOnStudio } from "@/components/storefront/TryOnStudio";
import { getDb } from "@/lib/db";
import { serializeProduct } from "@/lib/serializers";

export const dynamic = "force-dynamic";

export default async function TryOnPage({
  searchParams,
}: {
  searchParams: Promise<{ equip?: string }>;
}) {
  const sp = await searchParams;
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM products WHERE active = 1 ORDER BY featured DESC, rowid ASC")
    .all() as Record<string, unknown>[];
  const products = rows.map(serializeProduct);

  return <TryOnStudio products={products} initialEquipSlug={sp.equip} />;
}
