import { holdsBenefits, isReal } from "@/db/order-sql";
import { shownStatus } from "@/lib/order-status";
import { db } from "@/db";
import { parseSizes } from "@/lib/sizes";
import {
  categories,
  menuItems,
  settings,
  deliveryZones,
  customers,
  orders,
  orderLines,
} from "@/db/schema";
import { eq, asc, desc, inArray, sql } from "drizzle-orm";
import { randomInt, randomUUID } from "node:crypto";
import { readItemsLight, readSettingsLight } from "@/db/light";
import { pointsBalance, redeemable, type LoyaltyRule } from "@/lib/loyalty";
import { hoursShort, hoursText, parseStoreHours } from "@/lib/store-hours";

// =========================================================================
// 1. استعلامات صفحة المنيو وقوائم الطعام (حل خطأ getMenuData نهائياً)
// =========================================================================
function withSizes<T extends { sizes?: unknown }>(row: T) {
  return { ...row, sizes: parseSizes(row.sizes) };
}

export async function getCategoriesWithItems() {
  try {
    const cats = await db.select().from(categories).orderBy(asc(categories.sortOrder));
    const items = await readItemsLight();

    return cats.map((cat) => ({
      ...cat,
      items: items.filter((item) => String(item.categoryId) === String(cat.id)).map(withSizes),
    }));
  } catch (err) {
    console.error("getCategoriesWithItems error:", err);
    return [];
  }
}

export async function getMenuItems() {
  try {
    return (await readItemsLight()).map(withSizes);
  } catch (err) {
    console.error("getMenuItems error:", err);
    return [];
  }
}

export async function getMenuData() {
  try {
    const [cats, items, zones] = await Promise.all([
      getCategoriesWithItems(),
      getMenuItems(),
      getDeliveryZones(),
    ]);

    return {
      categories: cats,
      items,
      menuItems: items,
      zones,
    };
  } catch (err) {
    console.error("getMenuData error:", err);
    return { categories: [], items: [], menuItems: [], zones: [] };
  }
}

// =========================================================================
// 2. استعلامات العملاء وبطاقة الولاء VIP
// =========================================================================
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Cryptographically random loyalty code, e.g. LION-7K3QX9PM (≈ 40 bits). */
export function generateCustomerCode(): string {
  let s = "";
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  return `LION-${s}`;
}

/** Cryptographically random order number, e.g. LION-4H8TQ2WD. */
export function generateOrderNumber(): string {
  let s = "";
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  return `LION-${s}`;
}

function maskPhone(phone: string | null | undefined): string {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 7) return "";
  return `${digits.slice(0, 3)}****${digits.slice(-3)}`;
}

/**
 * Public loyalty-card lookup. Returns ONLY non-sensitive fields:
 * never the full phone number, address or internal ids.
 */
export async function getPassData(code: string) {
  try {
    const cleanCode = String(code || "").trim().toUpperCase().slice(0, 40);
    if (!cleanCode) return null;

    const customerRows = await db
      .select()
      .from(customers)
      .where(eq(customers.code, cleanCode))
      .limit(1);

    const customer = customerRows[0] || null;
    if (!customer) return null;

    // counters come from the orders themselves: placed (not cancelled) and money from delivered orders
    const phone = customer.phone || customer.primaryPhone || "";
    const [st] = phone
      ? await db
          .select({
            count: sql<number>`(count(*) filter (where ${isReal}))::int`,
            held: sql<number>`(count(*) filter (where ${holdsBenefits}))::int`,
            spent: sql<number>`coalesce(sum(${orders.totalAmount}) filter (where ${orders.status} = 'delivered'), 0)::float`,
            used: sql<number>`coalesce(sum(${orders.pointsUsed}) filter (where ${holdsBenefits}), 0)::int`,
          })
          .from(orders)
          .where(eq(orders.customerPhone, phone))
      : [{ count: 0, held: 0, spent: 0, used: 0 }];
    const totalOrders = Number(st?.count || 0);
    const held = Number(st?.held || 0);
    const totalSpent = Math.round(Number(st?.spent || 0));

    return {
      code: customer.code,
      passCode: customer.code,
      name: customer.name || customer.fullName || "عميل الأسد VIP",
      phone: maskPhone(customer.phone || customer.primaryPhone),
      // welcome bonus + 1 point for every 10 EGP of delivered orders − points already spent
      loyaltyPoints: pointsBalance(customer.loyaltyPoints, totalSpent, Number(st?.used || 0)),
      // the welcome discount is for the first order only
      discountPercent: held > 0 ? 0 : Number(customer.discountPercent || 0),
      welcomeDiscountUsed: held > 0,
      totalSpent,
      totalOrders,
      createdAt: customer.createdAt ? customer.createdAt.toISOString() : null,
    };
  } catch (err) {
    console.error("getPassData error:", err);
    return null;
  }
}

export const getCustomerByCode = getPassData;

export async function getCustomerByPhone(phone: string) {
  const cleanPhone = String(phone || "").trim();
  if (!cleanPhone) return null;

  const rows = await db
    .select()
    .from(customers)
    .where(eq(customers.phone, cleanPhone))
    .orderBy(asc(customers.id))
    .limit(1);

  return rows[0] || null;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Everything about one phone number (member card, first-order discount, points) happens one request at a time. */
async function lockPhone(tx: Tx, phone: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(7771002, hashtext(${phone}))`);
}

/** The member with this phone, created when there is none. Two simultaneous requests can never create two. */
async function findOrCreateIn(tx: Tx, data: { name: string; phone: string; loyaltyPoints?: number; discountPercent?: number }) {
  const [found] = await tx.select().from(customers).where(eq(customers.phone, data.phone)).orderBy(asc(customers.id)).limit(1);
  if (found) return { customer: found, created: false };
  const name = String(data.name || "").trim() || "عميل";
  const [customer] = await tx
    .insert(customers)
    .values({
      code: generateCustomerCode(),
      name,
      fullName: name,
      phone: data.phone,
      primaryPhone: data.phone,
      loyaltyPoints: Number(data.loyaltyPoints ?? 0),
      discountPercent: Number(data.discountPercent ?? 0),
      totalSpent: 0,
      totalOrders: 0,
    })
    .returning();
  return { customer, created: true };
}

export async function findOrCreateCustomer(data: { name: string; phone: string; loyaltyPoints?: number; discountPercent?: number }) {
  return db.transaction(async (tx) => {
    await lockPhone(tx, data.phone);
    return findOrCreateIn(tx, data);
  });
}

// =========================================================================
// 3. استعلامات مناطق التوصيل
// =========================================================================
export async function getDeliveryZoneById(id: string | number) {
  try {
    const zoneId = String(id ?? "").trim();
    if (!zoneId) return null;
    const rows = await db.select().from(deliveryZones).where(eq(deliveryZones.id, zoneId)).limit(1);
    return rows[0] || null;
  } catch (err) {
    console.error("getDeliveryZoneById error:", err);
    return null;
  }
}

export async function getDeliveryZones() {
  try {
    return await db.select().from(deliveryZones).orderBy(asc(deliveryZones.sortOrder));
  } catch (err) {
    console.error("getDeliveryZones error:", err);
    return [];
  }
}

// =========================================================================
// 4. استعلامات وإنشاء الطلبات (Orders)
// =========================================================================
export interface NewOrderInput {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  address: string;
  zoneId: string | null;
  subtotal: number;
  deliveryFee: number;
  maxDiscountPercent: number;
  /** spend loyalty points: only with the member's own card code */
  usePoints?: { passCode: string; rule: LoyaltyRule } | null;
  notes?: string;
  orderType?: string;
  paymentMethod?: string;
  idempotencyKey?: string | null;
  items: { itemId?: string | null; nameAr: string; price: number; quantity: number }[];
}

export class TooManyOrdersError extends Error {}
/** Orders from one phone still waiting for the restaurant, within the last hour. */
const MAX_WAITING_PER_PHONE = 4;

export async function getOrderByIdempotencyKey(key: string) {
  const [row] = await db.select().from(orders).where(eq(orders.idempotencyKey, key)).limit(1);
  return row ?? null;
}

/**
 * Creates the order, its lines and (for a new phone) the member card atomically. Throws on failure.
 * The first-order discount and the points are worked out here, under a lock on the phone number,
 * so two orders sent at the same moment cannot both use them.
 */
export async function createOrder(input: NewOrderInput) {
  return await db.transaction(async (tx) => {
    await lockPhone(tx, input.customerPhone);
    const { customer, created } = await findOrCreateIn(tx, { name: input.customerName, phone: input.customerPhone });

    const [st] = created
      ? [{ placed: 0, spent: 0, used: 0, waiting: 0 }]
      : await tx
          .select({
            placed: sql<number>`(count(*) filter (where ${holdsBenefits}))::int`,
            spent: sql<number>`coalesce(sum(${orders.totalAmount}) filter (where ${orders.status} = 'delivered'), 0)::float`,
            used: sql<number>`coalesce(sum(${orders.pointsUsed}) filter (where ${holdsBenefits}), 0)::int`,
            waiting: sql<number>`(count(*) filter (where ${orders.status} in ('pending', 'awaiting') and ${orders.createdAt} > now() - interval '1 hour'))::int`,
          })
          .from(orders)
          .where(eq(orders.customerPhone, input.customerPhone));
    if (st.waiting >= MAX_WAITING_PER_PHONE) throw new TooManyOrdersError();

    // the welcome discount is for the first order only (cancelled orders do not count)
    const percent = st.placed > 0 ? 0 : Math.min(input.maxDiscountPercent, Math.max(0, Number(customer.discountPercent || 0)));
    const discountAmount = Math.round((input.subtotal * percent) / 100);
    const spend =
      input.usePoints && input.usePoints.passCode === customer.code
        ? redeemable(pointsBalance(customer.loyaltyPoints, st.spent, st.used), input.subtotal - discountAmount, input.usePoints.rule)
        : { points: 0, value: 0 };
    const totalAmount = Math.max(0, input.subtotal - discountAmount - spend.value + input.deliveryFee);

    const [order] = await tx
      .insert(orders)
      .values({
        orderNumber: input.orderNumber,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        address: input.address,
        zoneId: input.zoneId,
        subtotal: input.subtotal,
        deliveryFee: input.deliveryFee,
        totalAmount,
        discountAmount,
        pointsUsed: spend.points,
        pointsDiscount: spend.value,
        // a real order only once the customer's WhatsApp message arrives and staff confirm it
        status: "awaiting",
        notes: input.notes || "",
        orderType: input.orderType || "delivery",
        paymentMethod: input.paymentMethod || "cash",
        idempotencyKey: input.idempotencyKey || null,
      })
      .returning();

    if (input.items.length > 0) {
      await tx.insert(orderLines).values(
        input.items.map((line) => ({
          orderId: order.id,
          itemId: line.itemId ?? null,
          nameAr: line.nameAr,
          price: line.price,
          quantity: line.quantity,
        }))
      );
    }
    return { order, customer, created };
  });
}

/** Public order tracking: by (unguessable) order number only, minimal fields. */
export async function getOrdersByNumbers(orderNumbers: string[]) {
  try {
    const nums = (orderNumbers || [])
      .map((n) => String(n || "").trim().toUpperCase())
      .filter((n) => n.length > 0 && n.length <= 40)
      .slice(0, 20);
    if (nums.length === 0) return [];

    const rows = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
        totalAmount: orders.totalAmount,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(inArray(orders.orderNumber, nums))
      .orderBy(desc(orders.createdAt));

    if (rows.length === 0) return [];
    const lines = await db
      .select({ orderId: orderLines.orderId, quantity: orderLines.quantity })
      .from(orderLines)
      .where(inArray(orderLines.orderId, rows.map((r) => r.id)));

    return rows.map((r) => ({
      orderNumber: r.orderNumber,
      status: shownStatus(r.status, r.createdAt),
      total: r.totalAmount,
      createdAt: r.createdAt ? r.createdAt.toISOString() : new Date().toISOString(),
      itemsCount: lines.filter((l) => l.orderId === r.id).reduce((a, l) => a + l.quantity, 0),
    }));
  } catch (err) {
    console.error("getOrdersByNumbers error:", err);
    return [];
  }
}

export function newId(): string {
  return randomUUID();
}

// =========================================================================
// 5. إعدادات الواجهة الحية (بدون كاش)
// =========================================================================
/** The opening-hours texts shown on the site always come from the real hours, so they can never disagree. */
export function hoursFields(raw: unknown) {
  const storeHours = parseStoreHours(raw);
  const now = new Date();
  const text = hoursText(storeHours, now);
  return { storeHours, workingHoursAr: text, working_hours_ar: text, workingHoursShort: hoursShort(storeHours, now) };
}

export async function getFrontendSettings() {
  try {
    // الصور بتتشال جوه الداتابيز نفسها وبتتحول لروابط قصيرة، فمفيش ميجابايتات بتتنقل مع كل صفحة
    const rows = await readSettingsLight();
    const map: Record<string, any> = {};

    for (let i = 0; i < rows.length; i++) {
      const { key, value } = rows[i];
      try {
        if (value && (value.startsWith("{") || value.startsWith("["))) {
          map[key] = JSON.parse(value);
        } else {
          map[key] = value;
        }
      } catch {
        map[key] = value;
      }
    }

    return {
      brandNameAr: map.brand_name_ar || map.brandNameAr || "بروست الأسد",
      brandNameEn: map.brand_name_en || map.brandNameEn || "Broast El-Assad",
      logoUrl: map.logo_url || map.logoUrl || "/img/logo-sm.webp",
      heroSlides: map.hero_slides || map.heroSlides || null,
      heroImage1: map.hero_image_1 || map.heroImage1 || "",
      heroImage2: map.hero_image_2 || map.heroImage2 || "",
      heroImage3: map.hero_image_3 || map.heroImage3 || "",
      marqueeTextAr:
        map.marquee_text_ar ||
        map.marqueeTextAr ||
        "🔥 أقوى بروست مقرمش وطازج في دسوق | اطلب الآن واستمتع بالطعم الأسدي الأصلي 🔥",
      addressAr:
        map.address_ar ||
        map.addressAr ||
        "دسوق - شارع الجيش - بجوار مستشفي النيل - أمام درويش للأجهزة الكهربائية",
      hotline: map.hotline || "0248813666",
      whatsapp: map.whatsapp || "201034419424",
      branchMapsUrl:
        map.branch_maps_url ||
        map.branchMapsUrl ||
        "https://www.google.com/maps/search/?api=1&query=%D8%A8%D8%B1%D9%88%D8%B3%D8%AA+%D8%A7%D9%84%D8%A3%D8%B3%D8%AF+%D8%AF%D8%B3%D9%88%D9%82",
      locationTitleAr: map.location_title_ar || map.locationTitleAr || "شرفنا في فرع بروست الأسد 🦁",
      locationSubtitleAr:
        map.location_subtitle_ar ||
        map.locationSubtitleAr ||
        "نقدم لك أعلى جودة وأسرع خدمة تيك واي ودليفري في دسوق والمناطق المجاورة.",
      promoBadgeAr: map.promo_badge_ar || map.promoBadgeAr || "عروض ومميزات بروست الأسد VIP 🍗",
      promoTitleAr:
        map.promo_title_ar ||
        map.promoTitleAr ||
        "أكبر قطعة بروست في دسوق.. قرمشة وتتبيلة ملهاش زي! 🍗",
      promoSubtitleAr:
        map.promo_subtitle_ar ||
        map.promoSubtitleAr ||
        "اطلب دلوقتي من المنيو واستمتع بأقوى عروض التوفير العائلية والفردية...",
      promoBtnTextAr: map.promo_btn_text_ar || map.promoBtnTextAr || "اطلب الآن 🍗",
      promoBtnLink: map.promo_btn_link || map.promoBtnLink || "/menu",
      ctaTitleAr: map.cta_title_ar || map.ctaTitleAr || "جوعان؟ الأسد مستنيك.",
      ctaSubtitleAr:
        map.cta_subtitle_ar ||
        map.ctaSubtitleAr ||
        "اطلب على واتساب في ٣٠ ثانية – أو كلم الخط الساخن والفرن يولّع على طول.",
      footerAboutAr:
        map.footer_about_ar ||
        map.footerAboutAr ||
        "مطعم بروست الأسد - يقدم أفضل الوجبات السريعة والبروست المقرمش في دسوق بأعلى جودة وأفضل سعر.",
      footerCopyrightAr:
        map.footer_copyright_ar ||
        map.footerCopyrightAr ||
        "© 2026 بروست الأسد . جميع الحقوق محفوظة.",
      footerSloganAr:
        map.footer_slogan_ar ||
        map.footerSloganAr ||
        "توصيل سريع داخل دسوق • طعم أسدي أصلي",
      ...map,
      ...hoursFields(map.storeHours),
    };
  } catch (err) {
    console.error("getFrontendSettings error:", err);
    return null;
  }
}

// =========================================================================
// 6. استعلام لوحة الإعلانات الترويجية
// =========================================================================
export async function getPromo() {
  try {
    // only the few promo keys (this runs on every /api/offer call) — never the whole settings table
    const rows = await db
      .select()
      .from(settings)
      .where(inArray(settings.key, ["promo", "promo_enabled", "bulletin_enabled", "promo_text_ar", "bulletin_text_ar", "promo_code"]));
    const map: Record<string, string> = {};
    for (let i = 0; i < rows.length; i++) {
      map[rows[i].key] = rows[i].value;
    }

    if (map["promo"]) {
      try {
        return JSON.parse(map["promo"]);
      } catch {}
    }

    const enabled = map["promo_enabled"] !== "false" && map["bulletin_enabled"] !== "false";
    const textAr = map["promo_text_ar"] || map["bulletin_text_ar"] || "";

    return {
      enabled,
      visible: enabled,
      textAr,
      title: textAr,
      code: map["promo_code"] || "LION15",
    };
  } catch (err) {
    console.error("getPromo error:", err);
    return null;
  }
}
