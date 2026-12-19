import type { OrderDTO, OrderItemDTO, ProductDTO, SupportMessageDTO, SupportThreadDTO } from "./types";
import type { TryOnFit } from "./catalog-data";

export function serializeProduct(row: Record<string, unknown>): ProductDTO {
  const sizes = JSON.parse(String(row.sizes_json || "{}")) as Record<string, number>;
  const tryonFit = JSON.parse(String(row.tryon_fit_json || "{}")) as {
    male?: TryOnFit;
    female?: TryOnFit;
  };
  const totalStock = Object.values(sizes).reduce((acc, n) => acc + Number(n || 0), 0);

  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    subtitle: String(row.subtitle),
    description: String(row.description),
    gender: row.gender as ProductDTO["gender"],
    category: row.category as ProductDTO["category"],
    priceIdr: Number(row.price_idr),
    colorName: String(row.color_name),
    colorHex: String(row.color_hex),
    fabricSpec: String(row.fabric_spec),
    fitNote: String(row.fit_note),
    imageUrl: String(row.image_url),
    tryonLayerUrl: String(row.tryon_layer_url),
    tryonFit,
    sizes,
    totalStock,
    featured: Boolean(row.featured),
    active: Boolean(row.active),
    createdAt: String(row.created_at),
  };
}

export function serializeOrder(row: Record<string, unknown>, items: OrderItemDTO[]): OrderDTO {
  return {
    id: String(row.id),
    customerId: row.customer_id ? String(row.customer_id) : null,
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email),
    customerPhone: String(row.customer_phone),
    cityId: String(row.city_id),
    cityName: String(row.city_name),
    province: String(row.province),
    region: String(row.region),
    addressLine: String(row.address_line),
    lat: Number(row.lat),
    lng: Number(row.lng),
    courier: String(row.courier),
    shippingIdr: Number(row.shipping_idr),
    subtotalIdr: Number(row.subtotal_idr),
    totalIdr: Number(row.total_idr),
    paymentMethod: String(row.payment_method),
    status: row.status as OrderDTO["status"],
    fromTryon: Boolean(row.from_tryon),
    exchangeNote: row.exchange_note ? String(row.exchange_note) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    items,
  };
}

export function serializeOrderItem(row: Record<string, unknown>): OrderItemDTO {
  return {
    id: Number(row.id),
    productId: String(row.product_id),
    productName: String(row.product_name),
    productImage: String(row.product_image),
    gender: String(row.gender),
    category: String(row.category),
    size: String(row.size),
    qty: Number(row.qty),
    unitPriceIdr: Number(row.unit_price_idr),
  };
}

export function serializeThread(
  row: Record<string, unknown>,
  messages?: SupportMessageDTO[],
  lastMessage?: string,
): SupportThreadDTO {
  return {
    id: String(row.id),
    customerSessionId: String(row.customer_session_id),
    customerName: String(row.customer_name),
    customerEmail: row.customer_email ? String(row.customer_email) : null,
    orderId: row.order_id ? String(row.order_id) : null,
    topic: String(row.topic),
    status: row.status as SupportThreadDTO["status"],
    unreadAdmin: Number(row.unread_admin || 0),
    unreadCustomer: Number(row.unread_customer || 0),
    firstResponseSec: row.first_response_sec != null ? Number(row.first_response_sec) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    lastMessage,
    messages,
  };
}

export function serializeMessage(row: Record<string, unknown>): SupportMessageDTO {
  return {
    id: Number(row.id),
    threadId: String(row.thread_id),
    sender: row.sender as SupportMessageDTO["sender"],
    body: String(row.body),
    createdAt: String(row.created_at),
  };
}
