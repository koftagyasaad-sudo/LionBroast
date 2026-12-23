import type { CategoryDTO, MenuItemDTO, ZoneDTO } from "@/lib/types";

export interface AdminOrderItem {
  id?: number | string;
  nameAr: string;
  price?: number;
  quantity?: number;
  qty?: number;
  unitPrice?: number;
  flavor?: "spicy" | "original" | null;
  sizeLabel?: string | null;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  primaryPhone: string;
  secondaryPhone: string | null;
  address: string;
  mapsLink: string | null;
  deliveryZone: string;
  items: AdminOrderItem[];
  subtotal: number;
  deliveryFee: number;
  /** welcome discount taken off this order (0 when none) */
  discount?: number;
  /** loyalty points spent on this order and what they took off it */
  pointsUsed?: number;
  pointsDiscount?: number;
  /** delivery to an area outside the list: the fee is still to be agreed */
  needsFee?: boolean;
  total: number;
  status: string;
  notes: string | null;
  orderType?: string;
  paymentMethod?: string;
  handledBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCustomer {
  id: string;
  customerCode: string;
  name: string;
  primaryPhone: string;
  secondaryPhone: string | null;
  street: string;
  building: string | null;
  flat: string | null;
  landmark: string | null;
  zoneId: string | null;
  createdAt: string;
  updatedAt: string;
  zone: ZoneDTO | null;
  ordersCount: number;
  ltv: number;
  loyaltyPoints?: number;
  discountPercent?: number;
  lastOrderAt?: string | null;
}

export interface AdminStats {
  revenue: number;
  ordersCount: number;
  customersCount: number;
  todayRevenue: number;
  todayOrders: number;
  pendingCount: number;
  topItems: { name: string; qty: number; revenue: number }[];
}

export interface AdminItem extends MenuItemDTO {
  createdAt: string;
  updatedAt: string;
}

export interface AdminBundle {
  stats: AdminStats;
  orders: AdminOrder[];
  customers: AdminCustomer[];
  categories: CategoryDTO[];
  items: AdminItem[];
  zones: ZoneDTO[];
  settings: Record<string, unknown>;
}
