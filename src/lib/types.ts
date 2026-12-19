import type { TryOnFit } from "./catalog-data";

export interface ProductDTO {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  gender: "men" | "women" | "unisex";
  category: "tops" | "bottoms" | "footwear";
  priceIdr: number;
  colorName: string;
  colorHex: string;
  fabricSpec: string;
  fitNote: string;
  imageUrl: string;
  tryonLayerUrl: string;
  tryonFit: {
    male?: TryOnFit;
    female?: TryOnFit;
  };
  sizes: Record<string, number>;
  totalStock: number;
  featured: boolean;
  active: boolean;
  createdAt: string;
}

export interface OrderItemDTO {
  id: number;
  productId: string;
  productName: string;
  productImage: string;
  gender: string;
  category: string;
  size: string;
  qty: number;
  unitPriceIdr: number;
}

export interface OrderDTO {
  id: string;
  customerId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  cityId: string;
  cityName: string;
  province: string;
  region: string;
  addressLine: string;
  lat: number;
  lng: number;
  courier: string;
  shippingIdr: number;
  subtotalIdr: number;
  totalIdr: number;
  paymentMethod: string;
  status: "pending" | "packed" | "shipped" | "delivered" | "exchange_requested" | "cancelled";
  fromTryon: boolean;
  exchangeNote: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDTO[];
}

export interface SupportMessageDTO {
  id: number;
  threadId: string;
  sender: "customer" | "assistant" | "admin";
  body: string;
  createdAt: string;
}

export interface SupportThreadDTO {
  id: string;
  customerSessionId: string;
  customerName: string;
  customerEmail: string | null;
  orderId: string | null;
  topic: string;
  status: "waiting" | "in_progress" | "approved" | "resolved";
  unreadAdmin: number;
  unreadCustomer: number;
  firstResponseSec: number | null;
  createdAt: string;
  updatedAt: string;
  lastMessage?: string;
  messages?: SupportMessageDTO[];
}

export interface ScheduleItemDTO {
  id: string;
  title: string;
  timeLabel: string;
  slotHour: string;
  parcelCount: number;
  kind: "pickup" | "restock" | "drop";
  tone: "neutral" | "blue" | "rose" | "amber";
  scheduleDate: string;
}

export interface OverviewMetricsDTO {
  hero: {
    supportAndLooksToday: number;
    ordersToday: number;
    tryonLooksToday: number;
    activeSupportToday: number;
    hourlyTicks: number[];
    orderSpectrum: number[];
    dateLabel: string;
    subtitle: string;
  };
  kpis: {
    salesTodayIdr: number;
    ordersToday: number;
    supportAnswered: number;
    fulfillmentRatePct: number;
  };
  needsAttention: Array<{
    id: string;
    name: string;
    subtitle: string;
    status: "waiting" | "in_progress" | "approved" | "resolved";
    kind: "thread" | "order" | "stock";
    refId: string;
    avatarColor: string;
    channel: string;
  }>;
  responseGauge: {
    avgSeconds: number;
    activeCount: number;
    participants: Array<{ name: string; color: string }>;
  };
  todaySchedule: ScheduleItemDTO[];
  totalParcelsToday: number;
  badges: {
    unreadInbox: number;
    pendingOrders: number;
    lowStockCount: number;
  };
}

export interface GeoOrderPointDTO {
  id: string;
  customerName: string;
  cityId: string;
  cityName: string;
  province: string;
  region: string;
  lat: number;
  lng: number;
  totalIdr: number;
  status: string;
  courier: string;
  genders: string[];
  itemCount: number;
  createdAt: string;
  isToday: boolean;
}

export interface CityClusterDTO {
  cityId: string;
  cityName: string;
  province: string;
  region: string;
  lat: number;
  lng: number;
  orderCount: number;
  revenueIdr: number;
  todayCount: number;
}

export interface GeoMapResponseDTO {
  points: GeoOrderPointDTO[];
  clusters: CityClusterDTO[];
  topCities: CityClusterDTO[];
  availableMonths: string[];
  summary: {
    totalOrders: number;
    totalRevenueIdr: number;
    activeCities: number;
    todayOrders: number;
  };
}

export interface CustomerSummaryDTO {
  id: string;
  name: string;
  email: string;
  phone: string;
  cityId: string;
  cityName: string;
  province: string;
  avatarColor: string;
  orderCount: number;
  totalSpentIdr: number;
  lastOrderAt: string | null;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  gender: "men" | "women" | "unisex";
  category: "tops" | "bottoms" | "footwear";
  size: string;
  priceIdr: number;
  qty: number;
  fromTryon?: boolean;
}
