"use server";

import { after } from "next/server";
import { z } from "zod";
import { parseSizes } from "@/lib/sizes";
import { eq, inArray } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { db } from "@/db";
import { menuItems, settings } from "@/db/schema";
import {
  findOrCreateCustomer,
  TooManyOrdersError,
  getCustomerByPhone,
  getOrderByIdempotencyKey,
  createOrder,
  getPassData,
  getOrdersByNumbers,
  getDeliveryZoneById,
  generateOrderNumber,
} from "@/db/queries";
import { currentSession, readStaffAccounts, revokeSession, writeStaffAccounts } from "@/lib/staff";
import { isEgyptMobile, normalizeEgyptPhone } from "@/lib/utils";
import { adminLogin, adminLogout, hashStaffPasscode, rateLimitIp } from "@/lib/auth";
import { OUT_OF_RANGE } from "@/lib/constants";
import { parseStoreHours, storeStatus } from "@/lib/store-hours";
import { parseLoyalty } from "@/lib/loyalty";
import { pushToStaff } from "@/lib/server/staff-push";
import { loginAllowed, loginFailed, loginSucceeded } from "@/lib/server/login-guard";
import { ordersChanged } from "@/lib/server/orders-pulse";

const MAX_DISCOUNT_PERCENT = 30;
const ORDER_TYPE_AR: Record<string, string> = { delivery: "دليفري", takeaway: "تيك أواي", dinein: "حجز ترابيزة" };

// Egyptian mobiles in any common format, stored one way everywhere (01XXXXXXXXX) so a member's orders always match their card.
const phoneSchema = z
  .string()
  .trim()
  .transform((v) => normalizeEgyptPhone(v))
  .refine((v) => isEgyptMobile(v), "اكتب رقم موبايل مصري صحيح (مثال 01012345678)");

/** Opening hours and points rules, kept in the server cache until the dashboard saves (no database read per order). */
const readOrderRules = unstable_cache(
  async () => {
    const rows = await db.select().from(settings).where(inArray(settings.key, ["storeHours", "loyalty"]));
    const get = (k: string) => rows.find((r) => r.key === k)?.value;
    return { hours: get("storeHours") ?? null, loyalty: get("loyalty") ?? null };
  },
  ["order-rules-v1"],
  { tags: ["site"], revalidate: 86400 },
);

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
  /** The visitor's own loyalty card code, kept on their device. Proves the card is theirs. */
  passCode?: string;
  /** Spend loyalty points on this order (needs passCode). */
  usePoints?: boolean;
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
  pointsUsed?: number;
  pointsDiscount?: number;
};

const cleanCode = (v: unknown) => String(v ?? "").trim().toUpperCase().slice(0, 40);

/**
 * `passCode` is the card code the visitor already has. A card code is only ever sent to someone who just created
 * that card or already knows its code: a phone number alone must never reveal who it belongs to.
 */
async function existingOrderResult(key: string, passCode: string): Promise<SubmitOrderResult | null> {
  const o = await getOrderByIdempotencyKey(key);
  if (!o) return null;
  const c = await getCustomerByPhone(o.customerPhone);
  return {
    ok: true,
    success: true,
    orderId: String(o.id),
    orderNumber: o.orderNumber,
    // same timestamp = the card was created together with this very order
    passCode: c && (c.code === passCode || c.createdAt?.getTime() === o.createdAt?.getTime()) ? c.code : "",
    totalAmount: o.totalAmount,
    subtotal: o.subtotal,
    deliveryFee: o.deliveryFee,
    discountAmount: o.discountAmount ?? 0,
    pointsUsed: o.pointsUsed,
    pointsDiscount: o.pointsDiscount,
  };
}

export async function submitOrderAction(payload: OrderInputPayload): Promise<SubmitOrderResult> {
  try {
    const idemKey = /^[A-Za-z0-9_-]{16,64}$/.test(String(payload?.idempotencyKey ?? "")) ? String(payload.idempotencyKey) : "";
    const givenCode = cleanCode(payload?.passCode);
    // A repeated submit (retry / refresh / double tap) gets the original order back — no duplicate, no rate-limit hit.
    if (idemKey) {
      const prev = await existingOrderResult(idemKey, givenCode);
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

    const rules = await readOrderRules().catch(() => ({ hours: null, loyalty: null }));
    const status = storeStatus(parseStoreHours(rules.hours), new Date());
    // a table can be booked ahead; food orders need an open kitchen
    if (!status.open && data.orderType !== "dinein") return { ok: false, success: false, error: status.message };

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
    if (data.orderType === "delivery") {
      // an area outside the list is allowed, but it has to say so (its fee is agreed on the phone, and the dashboard flags it)
      const outside = data.deliveryZoneId === OUT_OF_RANGE || (!data.deliveryZoneId && /^\[منطقة: .+\]/.test(data.address));
      if (!data.deliveryZoneId && !outside) return { ok: false, success: false, error: "اختار منطقة التوصيل." };
      if (outside && !/^\[منطقة: .+\]/.test(data.address)) return { ok: false, success: false, error: "اكتب اسم منطقتك." };
      if (!outside) {
      const zone = await getDeliveryZoneById(data.deliveryZoneId!);
      if (!zone) return { ok: false, success: false, error: "منطقة التوصيل غير صحيحة." };
      zoneId = zone.id;
      deliveryFee = zone.fee;
      }
    }

    const placed = await createOrder({
      orderNumber: generateOrderNumber(),
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      address: data.address,
      zoneId,
      subtotal,
      deliveryFee,
      maxDiscountPercent: MAX_DISCOUNT_PERCENT,
      usePoints: payload?.usePoints && givenCode ? { passCode: givenCode, rule: parseLoyalty(rules.loyalty) } : null,
      notes: [data.notes, itemNotes.length ? `ملحوظات الأصناف:\n${itemNotes.map((n) => `- ${n}`).join("\n")}` : ""].filter(Boolean).join("\n"),
      orderType: data.orderType,
      paymentMethod: data.paymentMethod,
      idempotencyKey: idemKey || null,
      items: lines,
    }).catch(async (e: any) => {
      // two identical requests raced: the unique index let one in — return that one
      if (idemKey && String(e?.code ?? e?.cause?.code) === "23505") {
        const prev = await existingOrderResult(idemKey, givenCode);
        if (prev) return prev;
      }
      throw e;
    });
    if ("ok" in placed) return placed;
    ordersChanged();
    const { order, customer, created } = placed;
    // after the answer has left, so the customer never waits for it
    after(() =>
      pushToStaff({
        title: `🛒 طلب جديد: ${order.customerName}`,
        body: `${order.totalAmount} ج.م · ${ORDER_TYPE_AR[order.orderType] ?? "دليفري"}\nمستني رسالة الواتساب عشان يتأكد`,
        tag: order.orderNumber,
        url: "/admin?live=1",
      }).catch((e) => console.error("order push:", e)),
    );

    return {
      ok: true,
      success: true,
      orderId: String(order.id),
      orderNumber: order.orderNumber,
      passCode: created || customer.code === givenCode ? customer.code : "",
      totalAmount: order.totalAmount,
      subtotal,
      deliveryFee,
      discountAmount: order.discountAmount,
      pointsUsed: order.pointsUsed,
      pointsDiscount: order.pointsDiscount,
    };
  } catch (err) {
    if (err instanceof TooManyOrdersError) {
      return { ok: false, success: false, error: "عندك طلبات لسه مستنية التأكيد. كلمنا على التليفون أو الواتساب عشان نأكدها." };
    }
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
  /** the card code this device already has, if any */
  passCode?: string;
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

    // New members get the standard welcome benefits. Values are fixed on the server.
    const { customer, created } = await findOrCreateCustomer({ name, phone, loyaltyPoints: 50, discountPercent: 10 });
    // Already a member: the card (its name, code and history) is only shown to whoever already holds the code.
    if (!created && customer.code !== cleanCode(data?.passCode)) {
      return {
        ok: false,
        success: false,
        exists: true,
        error: "الرقم ده مسجل عندنا قبل كده. اكتب كود بطاقتك، أو ابعتلنا على واتساب من نفس الرقم ونبعتلك الكود.",
      };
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
  const given = String(passcode || "").slice(0, 200);
  if (!(await loginAllowed())) {
    return { ok: false, success: false, error: "محاولات كثيرة. حاول مرة أخرى بعد 15 دقيقة." };
  }
  const staff = await readStaffAccounts();
  // a staff account saved with the old fast hash is moved to scrypt the first time it logs in
  const res = await adminLogin(given, staff, async (account, pass) => {
    const hash = await hashStaffPasscode(pass);
    const list = staff.map((a) => (a.id === account.id ? { ...a, hash } : a));
    await writeStaffAccounts(list);
    return { ...account, hash };
  });
  if (res.ok) {
    await loginSucceeded().catch(() => undefined);
    return { ok: true, success: true, role: res.role ?? "admin" };
  }
  await loginFailed().catch(() => undefined);
  return { ok: false, success: false, error: res.error };
}

export async function adminLogoutAction() {
  const revoked = await adminLogout();
  if (revoked) await revokeSession(revoked);
  return { ok: true };
}

export async function adminSessionAction() {
  const role = (await currentSession())?.role ?? null;
  return { ok: Boolean(role), role };
}
