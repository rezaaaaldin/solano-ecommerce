import { HomeExperience } from "@/components/storefront/HomeExperience";
import { getDb } from "@/lib/db";
import { serializeProduct } from "@/lib/serializers";

export const dynamic = "force-dynamic";

export default function StorefrontHomePage() {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM products WHERE active = 1 ORDER BY featured DESC, rowid ASC")
    .all() as Record<string, unknown>[];
  const products = rows.map(serializeProduct);

  return <HomeExperience products={products} />;
}
