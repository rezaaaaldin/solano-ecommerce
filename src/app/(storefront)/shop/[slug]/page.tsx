import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";
import { getDb } from "@/lib/db";
import { serializeProduct } from "@/lib/serializers";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = getDb();

  const row = db
    .prepare("SELECT * FROM products WHERE (slug = ? OR id = ?) AND active = 1 LIMIT 1")
    .get(slug, slug) as Record<string, unknown> | undefined;

  if (!row) {
    notFound();
  }

  const product = serializeProduct(row);

  const relatedRows = db
    .prepare(
      "SELECT * FROM products WHERE active = 1 AND id != ? AND category != ? ORDER BY featured DESC, rowid ASC LIMIT 4",
    )
    .all(product.id, product.category) as Record<string, unknown>[];

  const related = relatedRows.map(serializeProduct);

  return <ProductDetailClient product={product} related={related} />;
}
