"use server";

import { z } from "zod";
import { parseSizes } from "@/lib/sizes";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { menuItems, orders, settings } from "@/db/schema";
import {
  createCustomer,
  getCustomerByPhone,
  getOrderByIdempotencyKey,
  createOrder,
  getPassData,
  getOrdersByNumbers,
  getDeliveryZoneById,
  generateCustomerCode,
  generateOrderNumber,
} from "@/db/queries";
import { readStaffAccounts, writeStaffAccounts } from "@/lib/staff";
import { normalizeEgyptPhone } from "@/lib/utils";
import { adminLogin, adminLogout, getRole, hashStaffPasscode, rateLimitIp } from "@/lib/auth";

const MAX_DISCOUNT_PERCENT = 30;

// 8–15 digits, optional leading +. Covers Egyptian mobiles in any common format.
const phoneSchema = z
  .string()
  .trim()
  // one format everywhere (01XXXXXXXXX for Egyptian numbers), so a member's orders always match their card
  .transform((v) => normalizeEgyptPhone(v.replace(/[\s\-()]/g, "")))
  .refine((v) => /^\+?\d{8,15}$/.test(v), "رقم الهاتف غير صحيح");

const orderSchema = z.object({
  customerName: z.string().trim().min(2, "الاسم مطلوب").max(80),
  customerPhone: phoneSchema,
  address: z.string().trim().min(5, "العنوان مطلوب").max(300),
  orderType: z.enum(["delivery", "takeaway", "dinein"]).default("delivery"),
  paymentMethod: z.enum(["cash", "wallet", "instapay"]).default("cash"),
  deliveryZoneId: z.string().trim().max(80).optional().nullable(),
  notes: z.string().trim().max(500).optional().default(""),
  items: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        size: z.string().trim().max(40).optional().default(""),
        flavor: z.enum(["", "original", "spicy"]).optional().default(""),
        note: z.string().trim().max(120).optional().default(""),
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
  size?: string | null;
  flavor?: string | null;
  note?: string | null;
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
  orderType?: string;
  paymentMethod?: string;
  /** Random id made once per checkout attempt; a repeated submit with the same id returns the same order. */
  idempotencyKey?: string;
  /** Hidden field real visitors never see or fill (bots do). */
  website?: string;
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
export type SubmitOrderResult = {
  ok: boolean;
  success: boolean;
  error?: string;
  orderId?: string;
  orderNumber?: string;
  passCode?: string;
  totalAmount?: number;
  subtotal?: number;
  deliveryFee?: number;
  discountAmount?: number;
};

async function existingOrderResult(key: string): Promise<SubmitOrderResult | null> {
  const o = await getOrderByIdempotencyKey(key);
  if (!o) return null;
  const c = await getCustomerByPhone(o.customerPhone);
  return {
    ok: true,
    success: true,
    orderId: String(o.id),
    orderNumber: o.orderNumber,
    passCode: c?.code ?? "",
    totalAmount: o.totalAmount,
    subtotal: o.subtotal,
    deliveryFee: o.deliveryFee,
    discountAmount: o.discountAmount ?? 0,
  };
}

export async function submitOrderAction(payload: OrderInputPayload): Promise<SubmitOrderResult> {
  try {
    const idemKey = /^[A-Za-z0-9_-]{16,64}$/.test(String(payload?.idempotencyKey ?? "")) ? String(payload.idempotencyKey) : "";
    // A repeated submit (retry / refresh / double tap) gets the original order back — no duplicate, no rate-limit hit.
    if (idemKey) {
      const prev = await existingOrderResult(idemKey);
      if (prev) return prev;
    }
    if (String(payload?.website ?? "").trim()) {
      return { ok: false, success: false, error: "حدث خطأ أثناء تسجيل الطلب. حاول مرة أخرى." };
    }
    if (!(await rateLimitIp("order", 10, 10 * 60 * 1000))) {
      return { ok: false, success: false, error: "طلبات كثيرة. حاول بعد قليل." };
    }

    const parsed = orderSchema.safeParse({
      customerName: payload?.customerName ?? payload?.name,
      customerPhone: payload?.customerPhone ?? payload?.phone,
      address: payload?.address ?? payload?.addressDetails,
      deliveryZoneId: payload?.deliveryZoneId != null ? String(payload.deliveryZoneId) : null,
      notes: payload?.notes ?? "",
      orderType: payload?.orderType || "delivery",
      paymentMethod: payload?.paymentMethod || "cash",
      items: Array.isArray(payload?.items)
        ? payload.items.map((i) => ({
            id: String(i?.menuItemId ?? i?.id ?? ""),
            size: String(i?.size ?? ""),
            flavor: (["original", "spicy"].includes(String(i?.flavor)) ? String(i?.flavor) : "") as "" | "original" | "spicy",
            note: String(i?.note ?? "").replace(/\s+/g, " ").slice(0, 120),
            quantity: Number(i?.quantity ?? 1),
          }))
        : [],
    });
    if (!parsed.success) {
      return { ok: false, success: false, error: firstError(parsed.error) };
    }
    const data = parsed.data;

    // Merge duplicate lines (same item + same size), then price every line from the database.
    const lineQty = new Map<string, { id: string; size: string; flavor: string; qty: number; note: string }>();
    for (const it of data.items) {
      const key = `${it.id}|${it.size}|${it.flavor}`;
      const cur = lineQty.get(key) || { id: it.id, size: it.size, flavor: it.flavor, qty: 0, note: "" };
      cur.qty = Math.min(50, cur.qty + it.quantity);
      if (it.note && !cur.note.includes(it.note)) cur.note = cur.note ? `${cur.note} / ${it.note}` : it.note;
      lineQty.set(key, cur);
    }
    const allLines = [...lineQty.values()];
    const offerLines = allLines.filter((l) => l.id.startsWith("offer:"));
    const ids = [...new Set(allLines.filter((l) => !l.id.startsWith("offer:")).map((l) => l.id))];

    // A timed offer in the cart is priced from the running offer on the server, and only while it is running.
    let offerRec: { startedAt: number; endsAt: number; title: string; price: number } | null = null;
    if (offerLines.length > 0) {
      const rows = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, "timed_offer")).limit(1);
      try {
        const o = rows[0] ? JSON.parse(rows[0].value) : null;
        if (o && Number(o.endsAt) > Date.now() && Number(o.price) > 0) {
          offerRec = { startedAt: Number(o.startedAt), endsAt: Number(o.endsAt), title: String(o.title || "عرض"), price: Number(o.price) };
        }
      } catch {}
      if (!offerRec || offerLines.some((l) => l.id !== `offer:${offerRec!.startedAt}`)) {
        return { ok: false, success: false, error: "العرض انتهى. شيل العرض من السلة وحاول مرة أخرى." };
      }
    }

    const dbItems = ids.length > 0 ? await db.select({ id: menuItems.id, nameAr: menuItems.nameAr, price: menuItems.price, sizes: menuItems.sizes, isAvailable: menuItems.isAvailable }).from(menuItems).where(inArray(menuItems.id, ids)) : [];
    if (dbItems.length !== ids.length) {
      return { ok: false, success: false, error: "بعض الأصناف لم تعد متاحة. حدّث السلة وحاول مرة أخرى." };
    }
    const byId = new Map(dbItems.map((r) => [r.id, r]));

    const lines: { itemId: string; nameAr: string; price: number; quantity: number }[] = [];
    const itemNotes: string[] = [];
    let subtotal = 0;
    for (const l of lineQty.values()) {
      if (l.id.startsWith("offer:") && offerRec) {
        lines.push({ itemId: l.id, nameAr: `${offerRec.title} (عرض)`, price: offerRec.price, quantity: l.qty });
        if (l.note) itemNotes.push(`${offerRec.title} (عرض): ${l.note}`);
        subtotal += offerRec.price * l.qty;
        continue;
      }
      const row = byId.get(l.id)!;
      if (!row.isAvailable) {
        return { ok: false, success: false, error: `الصنف "${row.nameAr}" غير متاح حالياً.` };
      }
      const sizes = parseSizes(row.sizes);
      let price = row.price;
      let nameAr = row.nameAr;
      if (sizes.length > 0) {
        const chosen = sizes.find((s) => s.name === l.size) || sizes[0];
        price = chosen.price;
        nameAr = `${row.nameAr} (${chosen.name})`;
      }
      if (l.flavor === "spicy") nameAr += " - سبايسي";
      else if (l.flavor === "original") nameAr += " - عادي";
      lines.push({ itemId: row.id, nameAr, price, quantity: l.qty });
      if (l.note) itemNotes.push(`${nameAr}: ${l.note}`);
      subtotal += price * l.qty;
    }

    let deliveryFee = 0;
    let zoneId: string | null = null;
    if (data.orderType === "delivery" && data.deliveryZoneId) {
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

    // The welcome discount is for the first order only (orders that were cancelled do not count).
    const [{ n: previousOrders }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(orders)
      .where(and(eq(orders.customerPhone, data.customerPhone), ne(orders.status, "cancelled")));
    const discountPercent =
      previousOrders > 0 ? 0 : Math.min(MAX_DISCOUNT_PERCENT, Math.max(0, Number(customer.discountPercent || 0)));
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
      discountAmount,
      notes: [data.notes, itemNotes.length ? `ملحوظات الأصناف:\n${itemNotes.map((n) => `- ${n}`).join("\n")}` : ""].filter(Boolean).join("\n") || data.notes,
      orderType: data.orderType,
      paymentMethod: data.paymentMethod,
      idempotencyKey: idemKey || null,
      items: lines,
    }).catch(async (e: any) => {
      // two identical requests raced: the unique index let one in — return that one
      if (idemKey && String(e?.code ?? e?.cause?.code) === "23505") {
        const prev = await existingOrderResult(idemKey);
        if (prev) return prev;
      }
      throw e;
    });
    if ("ok" in order) return order as SubmitOrderResult;

    return {
      ok: true,
      success: true,
      orderId: String(order.id),
      orderNumber: order.orderNumber,
      passCode: customer.code,
      totalAmount,
      subtotal,
      deliveryFee,
      discountAmount,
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
  website?: string;
}) {
  try {
    if (String(data?.website ?? "").trim()) {
      return { ok: false, success: false, error: "حدث خطأ غير متوقع" };
    }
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
  const staff = await readStaffAccounts();
  // a staff account saved with the old fast hash is moved to scrypt the first time it logs in
  const res = await adminLogin(String(passcode || ""), staff, async (account, pass) => {
    const hash = await hashStaffPasscode(pass);
    const list = staff.map((a) => (a.id === account.id ? { ...a, hash } : a));
    await writeStaffAccounts(list);
    return { ...account, hash };
  });
  if (res.ok) return { ok: true, success: true, role: res.role ?? "admin" };
  return { ok: false, success: false, error: res.error };
}

export async function adminLogoutAction() {
  await adminLogout();
  return { ok: true };
}

export async function adminSessionAction() {
  const role = await getRole(await readStaffAccounts());
  return { ok: Boolean(role), role };
}
