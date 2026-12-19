import { OrdersClient } from "@/components/storefront/OrdersClient";

export const dynamic = "force-dynamic";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ highlight?: string }>;
}) {
  const sp = await searchParams;
  return <OrdersClient highlightOrderId={sp.highlight} />;
}
