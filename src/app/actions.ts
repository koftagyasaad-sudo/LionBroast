"use server";

import { z } from "zod";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { menuItems } from "@/db/schema";
import {
  createCustomer,
  getCustomerByPhone,
  createOrder,
  getPassData,
  getOrdersByNumbers,
  getDeliveryZoneById,
  generateCustomerCode,
  generateOrderNumber,
} from "@/db/queries";
import { adminLogin, adminLogout, isAdmin, rateLimitIp } from "@/lib/auth";

const MAX_DISCOUNT_PERCENT = 30;

// 8–15 digits, optional leading +. Covers Egyptian mobiles in any common format.
const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-()]/g, ""))
  .refine((v) => /^\+?\d{8,15}$/.test(v), "رقم الهاتف غير صحيح");

const orderSchema = z.object({
  customerName: z.string().trim().min(2, "الاسم مطلوب").max(80),
  customerPhone: phoneSchema,
  address: z.string().trim().min(5, "العنوان مطلوب").max(300),
  deliveryZoneId: z.string().trim().max(80).optional().nullable(),
  notes: z.string().trim().max(500).optional().default(""),
  items: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1, "السلة فارغة")
    .max(50),
});

const customerSchema = z.object({
  name: z.string().trim().min(2, "الاسم مطلوب").max(80),
  phone: phoneSchema,
});

export interface OrderInputItemPayload {
  menuItemId?: string | number;
  id?: string | number;
  quantity?: number;
}

export interface OrderInputPayload {
  customerName?: string;
  name?: string;
  customerPhone?: string;
  phone?: string;
  address?: string;
  addressDetails?: string;
  deliveryZoneId?: string | number;
  notes?: string;
  items?: OrderInputItemPayload[];
}

function firstError(err: z.ZodError): string {
  return err.issues[0]?.message || "بيانات غير صحيحة";
}

/**
 * Places an order. NOTHING price-related is trusted from the client:
 * prices come from the menu table, the delivery fee from the zone table and
 * the discount from the customer's stored loyalty discount.
 */
export async function submitOrderAction(payload: OrderInputPayload) {
  try {
    if (!(await rateLimitIp("order", 10, 10 * 60 * 1000))) {
      return { ok: false, success: false, error: "طلبات كثيرة. حاول بعد قليل." };
    }

    const parsed = orderSchema.safeParse({
      customerName: payload?.customerName ?? payload?.name,
      customerPhone: payload?.customerPhone ?? payload?.phone,
      address: payload?.address ?? payload?.addressDetails,
      deliveryZoneId: payload?.deliveryZoneId != null ? String(payload.deliveryZoneId) : null,
      notes: payload?.notes ?? "",
      items: Array.isArray(payload?.items)
        ? payload.items.map((i) => ({
            id: String(i?.menuItemId ?? i?.id ?? ""),
            quantity: Number(i?.quantity ?? 1),
          }))
        : [],
    });
    if (!parsed.success) {
      return { ok: false, success: false, error: firstError(parsed.error) };
    }
    const data = parsed.data;

    // Merge duplicate lines, then price every line from the database.
    const qtyById = new Map<string, number>();
    for (const it of data.items) qtyById.set(it.id, Math.min(50, (qtyById.get(it.id) || 0) + it.quantity));

    const dbItems = await db
      .select()
      .from(menuItems)
      .where(inArray(menuItems.id, [...qtyById.keys()]));

    if (dbItems.length !== qtyById.size) {
      return { ok: false, success: false, error: "بعض الأصناف لم تعد متاحة. حدّث السلة وحاول مرة أخرى." };
    }

    const lines: { itemId: string; nameAr: string; price: number; quantity: number }[] = [];
    let subtotal = 0;
    for (const row of dbItems) {
      if (!row.isAvailable) {
        return { ok: false, success: false, error: `الصنف "${row.nameAr}" غير متاح حالياً.` };
      }
      const quantity = qtyById.get(row.id) || 1;
      lines.push({ itemId: row.id, nameAr: row.nameAr, price: row.price, quantity });
      subtotal += row.price * quantity;
    }

    let deliveryFee = 0;
    let zoneId: string | null = null;
    if (data.deliveryZoneId) {
      const zone = await getDeliveryZoneById(data.deliveryZoneId);
      if (!zone) return { ok: false, success: false, error: "منطقة التوصيل غير صحيحة." };
      zoneId = zone.id;
      deliveryFee = zone.fee;
    }

    let customer = await getCustomerByPhone(data.customerPhone);
    if (!customer) {
      customer = await createCustomer({
        name: data.customerName,
        phone: data.customerPhone,
        code: generateCustomerCode(),
      });
    }

    const discountPercent = Math.min(MAX_DISCOUNT_PERCENT, Math.max(0, Number(customer.discountPercent || 0)));
    const discountAmount = Math.round((subtotal * discountPercent) / 100);
    const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);

    const order = await createOrder({
      orderNumber: generateOrderNumber(),
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      address: data.address,
      zoneId,
      subtotal,
      deliveryFee,
      totalAmount,
      notes: data.notes,
      items: lines,
    });

    return {
      ok: true,
      success: true,
      orderId: String(order.id),
      orderNumber: order.orderNumber,
      passCode: customer.code,
      totalAmount,
    };
  } catch (err) {
    console.error("Error in submitOrderAction:", err);
    return { ok: false, success: false, error: "حدث خطأ أثناء تسجيل الطلب. حاول مرة أخرى." };
  }
}

export async function createOrderAction(payload: OrderInputPayload) {
  return submitOrderAction(payload);
}

export async function saveCustomerAction(data: {
  name?: string;
  phone?: string;
  fullName?: string;
  primaryPhone?: string;
}) {
  try {
    if (!(await rateLimitIp("customer", 10, 10 * 60 * 1000))) {
      return { ok: false, success: false, error: "محاولات كثيرة. حاول بعد قليل." };
    }

    const parsed = customerSchema.safeParse({
      name: data?.name ?? data?.fullName,
      phone: data?.phone ?? data?.primaryPhone,
    });
    if (!parsed.success) {
      return { ok: false, success: false, error: firstError(parsed.error) };
    }
    const { name, phone } = parsed.data;

    let customer = await getCustomerByPhone(phone);
    if (!customer) {
      // New members get the standard welcome benefits. Values are fixed on the server.
      customer = await createCustomer({
        name,
        phone,
        code: generateCustomerCode(),
        loyaltyPoints: 50,
        discountPercent: 10,
      });
    }

    return {
      ok: true,
      success: true,
      code: customer.code,
      passCode: customer.code,
      loyaltyPoints: customer.loyaltyPoints,
      customer: {
        id: String(customer.id),
        name: customer.name || customer.fullName || "",
        passCode: customer.code,
        code: customer.code,
      },
    };
  } catch (err) {
    console.error("saveCustomerAction error:", err);
    return { ok: false, success: false, error: "حدث خطأ غير متوقع" };
  }
}

export async function fetchCustomerPassAction(passCode: string) {
  try {
    if (!(await rateLimitIp("pass", 30, 10 * 60 * 1000))) {
      return { ok: false, success: false, error: "محاولات كثيرة. حاول بعد قليل." };
    }
    const code = String(passCode || "").trim();
    if (!code) return { ok: false, success: false, error: "كود البطاقة مطلوب" };

    const passData = await getPassData(code);
    if (!passData) {
      return { ok: false, success: false, error: "لم نتمكن من العثور على بطاقة الولاء بهذا الكود" };
    }
    return { ok: true, success: true, data: passData };
  } catch (err) {
    console.error("fetchCustomerPassAction error:", err);
    return { ok: false, success: false, error: "حدث خطأ غير متوقع" };
  }
}

export async function passStatsAction(passCode: string) {
  return fetchCustomerPassAction(passCode);
}

export async function fetchOrdersByNumbersAction(orderNumbers: string[]) {
  try {
    if (!(await rateLimitIp("track", 30, 10 * 60 * 1000))) {
      return { ok: false, success: false, error: "محاولات كثيرة. حاول بعد قليل.", orders: [] };
    }
    if (!Array.isArray(orderNumbers) || orderNumbers.length === 0) {
      return { ok: true, success: true, orders: [] };
    }
    const ordersList = await getOrdersByNumbers(orderNumbers.map(String));
    return { ok: true, success: true, orders: ordersList };
  } catch (err) {
    console.error("fetchOrdersByNumbersAction error:", err);
    return { ok: false, success: false, error: "حدث خطأ غير متوقع", orders: [] };
  }
}

export async function trackOrdersAction(orderNumbers: string[]) {
  return fetchOrdersByNumbersAction(orderNumbers);
}

// ---------------------------------------------------------------------------
// Admin session (the passcode is verified ONLY on the server, against the
// ADMIN_PASSCODE environment variable; a signed httpOnly cookie is issued).
// ---------------------------------------------------------------------------
export async function verifyAdminAction(passcode: string) {
  const res = await adminLogin(String(passcode || ""));
  if (res.ok) return { ok: true, success: true };
  return { ok: false, success: false, error: res.error };
}

export async function adminLogoutAction() {
  await adminLogout();
  return { ok: true };
}

export async function adminSessionAction() {
  return { ok: await isAdmin() };
}
