"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { asc, eq, desc, inArray, sql, gt, gte, lt } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  menuItems,
  settings,
  deliveryZones,
  customers,
  orders,
  orderLines,
  auditLog,
} from "@/db/schema";
import { rateLimit, clientIp, ownerPrint, hashStaffPasscode, verifyStaffPasscode, UnauthorizedError } from "@/lib/auth";
import { currentSession, readStaffAccounts, requireAdmin, writeStaffAccounts, HIDDEN_SETTING_KEYS } from "@/lib/staff";
import { businessDayStart } from "@/lib/cairo-time";
import { parseStoreHours } from "@/lib/store-hours";
import { parseLoyalty, pointsBalance } from "@/lib/loyalty";
import { cleanPerms, type StaffPerm } from "@/lib/staff-perms";
import { newId } from "@/db/queries";
import { holdsBenefits, isAwaiting, isReal } from "@/db/order-sql";
import { shownStatus } from "@/lib/order-status";
import { pushPublicKey, pushToStaff, removeSubscription, saveSubscription, type PushOwner } from "@/lib/server/staff-push";
import { ordersChanged } from "@/lib/server/orders-pulse";
import { readItemsLight, readSettingImage, readSettingsLight, settingImageSql } from "@/db/light";
import { isOwnItemImageRef, settingImageRefs } from "@/lib/image-urls";
import { parseSizes } from "@/lib/sizes";
import { OFFICIAL_MENU } from "@/lib/menu-seed";

/**
 * EVERY exported function in this file is a public HTTP endpoint (Next.js
 * server actions can be invoked by anyone who knows the action id), so each
 * one starts with `await requireAdmin()` and validates its input.
 */

type Fail = { success: false; ok: false; error: string };
type Ok<T extends object = object> = { success: true; ok: true } & T;

function fail(error: unknown, fallback: string): Fail {
  let msg = fallback;
  if (error instanceof z.ZodError) {
    const first = error.issues[0]?.message ?? "";
    // our own messages are in Arabic; the library's built-in English ones mean nothing to the user
    msg = /[\u0600-\u06FF]/.test(first) ? first : `${fallback}: راجع البيانات المكتوبة`;
  } else if (error instanceof Error && (error.name === "UnauthorizedError" || (error.constructor === Error && /^[\u0600-\u06FF]/.test(error.message)))) {
    msg = error.message; // written by us, for the user
  }
  if (!(error instanceof Error && error.name === "UnauthorizedError")) {
    console.error(fallback, error);
  }
  return { success: false, ok: false, error: msg };
}

function refreshSite() {
  // the offer popup data (/api/offer) is cached until a save: drop it now so the next visitor gets the new one
  revalidateTag("offer", { expire: 0 });
  revalidateTag("site", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/menu");
  revalidatePath("/admin");
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------
const ORDER_STATUSES = ["awaiting", "pending", "confirmed", "preparing", "on_the_way", "delivered", "cancelled"] as const;
const STATUS_LABEL: Record<(typeof ORDER_STATUSES)[number], string> = {
  awaiting: "مستني الواتساب",
  pending: "تم الاستلام",
  confirmed: "تم التأكيد",
  preparing: "في الفرن",
  on_the_way: "في السكة",
  delivered: "اتسلّم",
  cancelled: "ملغي",
};

/** Allows relative paths, http(s), tel:, mailto: and https image data URLs only. */
function safeUrl(value: unknown): string {
  const v = String(value ?? "").trim();
  if (!v) return "";
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  if (/^https?:\/\//i.test(v)) return v;
  if (/^(tel|mailto):/i.test(v)) return v;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(v)) return v;
  return "";
}

function intOrZero(v: unknown, min = 0, max = 1_000_000): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return 0;
  return Math.min(max, Math.max(min, n));
}

const idSchema = z.union([z.string(), z.number()]).transform((v) => String(v).trim()).pipe(z.string().min(1).max(100));

const categorySchema = z.object({
  id: idSchema.optional().nullable(),
  nameAr: z.string().trim().min(1, "اسم القسم بالعربية مطلوب").max(120),
  nameEn: z.string().trim().max(120).optional(),
  sortOrder: z.coerce.number().int().min(0).max(10_000).optional(),
});

const itemSchema = z.object({
  id: idSchema.optional().nullable(),
  categoryId: idSchema.optional().nullable(),
  nameAr: z.string().trim().min(1, "اسم الوجبة مطلوب").max(160),
  nameEn: z.string().trim().max(160).optional(),
  descriptionAr: z.string().trim().max(1000).optional(),
  price: z.coerce.number().min(0, "السعر غير صحيح").max(100_000, "السعر غير صحيح"),
  image: z.string().max(3_000_000).optional().nullable(),
  badge: z.string().trim().max(60).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(10_000).optional(),
  isAvailable: z.union([z.boolean(), z.number(), z.string()]).optional(),
  sizes: z.array(z.object({ name: z.string().trim().min(1).max(40), price: z.coerce.number().min(0).max(100_000) })).max(8).optional(),
});

function toInt01(v: unknown, dflt: 0 | 1 = 1): 0 | 1 {
  if (v === undefined || v === null || v === "") return dflt;
  if (v === false || v === 0 || v === "0" || v === "false") return 0;
  return 1;
}

/** Owner or orders-staff. Returns the role (and the staff account for staff). */
async function requireStaffOrAdmin(): Promise<{ role: "admin" | "staff"; staff?: { id: string; name: string; perms: string[] } }> {
  const sess = await currentSession();
  if (!sess) throw new UnauthorizedError();
  return { role: sess.role, staff: sess.staff ? { id: sess.staff.id, name: sess.staff.name, perms: cleanPerms(sess.staff.perms) } : undefined };
}

/** Owner, or a staff account the owner opened this section up to. */
async function requirePerm(...anyOf: StaffPerm[]): Promise<string> {
  const sess = await currentSession();
  if (!sess) throw new UnauthorizedError();
  if (sess.role === "admin") return OWNER;
  if (sess.staff && cleanPerms(sess.staff.perms).some((p) => anyOf.includes(p))) return sess.staff.name;
  throw new UnauthorizedError();
}

const OWNER = "المالك";
const AUDIT_DAYS = 90;
/** One line in the change log. Never blocks or fails the change itself. */
async function audit(actor: string, action: string, detail = "") {
  try {
    const [row] = await db.insert(auditLog).values({ actor, action, detail: detail.slice(0, 300) }).returning({ id: auditLog.id });
    if (row.id % 100 === 0) await db.delete(auditLog).where(lt(auditLog.at, new Date(Date.now() - AUDIT_DAYS * 24 * 3600_000)));
  } catch (e) {
    console.error("audit log:", e);
  }
}

// ===========================================================================
// 1. Dashboard bundle
// ===========================================================================
/** The dashboard loads this many days of orders; older ones come in pages ("load older"). */
const RECENT_ORDER_DAYS = 30;
const OLDER_PAGE = 200;

type OrderRow = typeof orders.$inferSelect;
const needsFee = (o: OrderRow) => o.orderType === "delivery" && !o.zoneId && o.deliveryFee === 0;

/** Orders (+ their lines) in the shape the dashboard uses. */
async function shapeOrders(rows: OrderRow[], zoneNames: Map<string, string>) {
  const ids = rows.map((o) => o.id);
  const lines = ids.length ? await db.select().from(orderLines).where(inArray(orderLines.orderId, ids)) : [];
  const linesByOrder = new Map<number, typeof lines>();
  for (const l of lines) {
    const arr = linesByOrder.get(l.orderId) || [];
    arr.push(l);
    linesByOrder.set(l.orderId, arr);
  }
  return rows.map((o) => ({
    id: String(o.id),
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    primaryPhone: o.customerPhone,
    customerPhone: o.customerPhone,
    secondaryPhone: null,
    address: o.address,
    mapsLink: null,
    deliveryZone: (o.zoneId && zoneNames.get(o.zoneId)) || (needsFee(o) ? "خارج القائمة" : ""),
    /** delivery to an area that is not in the list: the fee is still to be agreed */
    needsFee: needsFee(o),
    items: (linesByOrder.get(o.id) || []).map((l) => ({
      id: l.id,
      nameAr: l.nameAr,
      price: l.price,
      quantity: l.quantity,
      qty: l.quantity,
      unitPrice: l.price,
    })),
    subtotal: o.subtotal,
    deliveryFee: o.deliveryFee,
    // older orders did not store the discount: it is whatever is missing between the parts and the total
    discount: o.discountAmount > 0 ? o.discountAmount : Math.max(0, Math.round(o.subtotal + o.deliveryFee - o.pointsDiscount - o.totalAmount)),
    pointsUsed: o.pointsUsed,
    pointsDiscount: o.pointsDiscount,
    total: o.totalAmount,
    totalAmount: o.totalAmount,
    status: shownStatus(o.status, o.createdAt),
    notes: o.notes,
    orderType: o.orderType || "delivery",
    paymentMethod: o.paymentMethod || "cash",
    handledBy: o.handledBy || null,
    createdAt: (o.createdAt ?? new Date()).toISOString(),
    updatedAt: (o.createdAt ?? new Date()).toISOString(),
  }));
}

async function zoneNameMap() {
  const zs = await db.select({ id: deliveryZones.id, nameAr: deliveryZones.nameAr }).from(deliveryZones);
  return new Map(zs.map((z) => [z.id, z.nameAr]));
}

export async function adminGetAllAction() {
  try {
    const { role, staff: staffAcc } = await requireStaffOrAdmin();
    const perms = cleanPerms(staffAcc?.perms);

    // the restaurant's day runs 6 AM – 6 AM Cairo, so a 1 AM order counts with the evening it belongs to
    const startOfDay = businessDayStart(new Date());
    const since = new Date(Date.now() - RECENT_ORDER_DAYS * 24 * 3600_000);

    const [allCats, allItems, allZones, allSettings, allCustomers, recentOrders, [totals], topRows, perPhone, [older]] = await Promise.all([
      db.select().from(categories).orderBy(categories.sortOrder),
      readItemsLight(),
      db.select().from(deliveryZones).orderBy(deliveryZones.sortOrder),
      readSettingsLight(),
      db.select().from(customers).orderBy(desc(customers.id)),
      db.select().from(orders).where(gte(orders.createdAt, since)).orderBy(desc(orders.id)),
      db
        .select({
          count: sql<number>`(count(*) filter (where ${orders.status} <> 'awaiting'))::int`,
          revenue: sql<number>`coalesce(sum(${orders.totalAmount}) filter (where ${isReal}), 0)::float`,
          active: sql<number>`(count(*) filter (where ${isReal}))::int`,
          pending: sql<number>`(count(*) filter (where ${orders.status} = 'pending'))::int`,
          todayRevenue: sql<number>`coalesce(sum(${orders.totalAmount}) filter (where ${isReal} and ${orders.createdAt} >= ${startOfDay}), 0)::float`,
          todayOrders: sql<number>`(count(*) filter (where ${isReal} and ${orders.createdAt} >= ${startOfDay}))::int`,
        })
        .from(orders),
      db
        .select({
          name: orderLines.nameAr,
          qty: sql<number>`sum(${orderLines.quantity})::int`,
          revenue: sql<number>`sum(${orderLines.price} * ${orderLines.quantity})::float`,
        })
        .from(orderLines)
        .innerJoin(orders, eq(orders.id, orderLines.orderId))
        .where(isReal)
        .groupBy(orderLines.nameAr)
        .orderBy(sql`2 desc`)
        .limit(5),
      // per customer: orders placed (not cancelled) and money from delivered orders, for the CRM and loyalty points
      db
        .select({
          phone: orders.customerPhone,
          count: sql<number>`(count(*) filter (where ${isReal}))::int`,
          spent: sql<number>`coalesce(sum(${orders.totalAmount}) filter (where ${orders.status} = 'delivered'), 0)::float`,
          used: sql<number>`coalesce(sum(${orders.pointsUsed}) filter (where ${holdsBenefits}), 0)::int`,
          last: sql<string | null>`to_char(max(${orders.createdAt}) filter (where ${isReal}), 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`,
        })
        .from(orders)
        .groupBy(orders.customerPhone),
      db.select({ n: sql<number>`count(*)::int` }).from(orders).where(lt(orders.createdAt, since)),
    ]);

    const settingsMap: Record<string, unknown> = {};
    for (const s of allSettings) {
      if (HIDDEN_SETTING_KEYS.has(s.key)) continue;
      let val: unknown = s.value;
      if (typeof val === "string" && (val.startsWith("{") || val.startsWith("["))) {
        try {
          val = JSON.parse(val);
        } catch {
          /* keep raw string */
        }
      }
      settingsMap[s.key] = val;
    }

    const ordersOut = await shapeOrders(recentOrders, new Map(allZones.map((z) => [z.id, z.nameAr])));

    const stats = {
      revenue: totals.revenue,
      orders: totals.count,
      totalOrders: totals.count,
      ordersCount: totals.count,
      avgOrder: totals.active > 0 ? Math.round(totals.revenue / totals.active) : 0,
      customersCount: allCustomers.length,
      todayRevenue: totals.todayRevenue,
      todayOrders: totals.todayOrders,
      pendingCount: totals.pending,
      topItems: topRows.map((r) => ({ name: r.name, qty: r.qty, revenue: r.revenue })),
    };

    const itemsOut = allItems.map((i) => ({
      ...i,
      id: i.id,
      image: i.imageUrl || undefined,
      isAvailable: Boolean(i.isAvailable),
      sizes: parseSizes(i.sizes),
      descriptionAr: i.descriptionAr || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    const zonesOut = allZones.map((z) => ({
      ...z,
      price: z.fee,
      deliveryFee: z.fee,
      isActive: true,
    }));

    const byPhone = new Map(perPhone.map((r) => [r.phone, r]));
    const customersOut = allCustomers.map((c) => {
      const phone = c.phone || c.primaryPhone || "";
      const st = byPhone.get(phone);
      const ordersCount = st?.count ?? 0;
      const spent = Math.round(st?.spent ?? 0);
      return {
        id: String(c.id),
        code: c.code,
        customerCode: c.code,
        name: c.name || c.fullName || "",
        primaryPhone: c.primaryPhone || c.phone || "",
        phone: c.phone || c.primaryPhone || "",
        secondaryPhone: null,
        street: c.address || c.primaryAddress || "",
        building: null,
        flat: null,
        landmark: null,
        zoneId: null,
        createdAt: (c.createdAt ?? new Date()).toISOString(),
        updatedAt: (c.updatedAt ?? new Date()).toISOString(),
        zone: null,
        ordersCount,
        totalOrders: ordersCount,
        ltv: spent,
        totalSpent: spent,
        loyaltyPoints: pointsBalance(c.loyaltyPoints, spent, st?.used ?? 0),
        lastOrderAt: st?.last ?? null,
        // the welcome discount only applies to the first order
        discountPercent: ordersCount > 0 ? 0 : c.discountPercent,
      };
    });

    const bundle = {
      stats,
      categories: allCats,
      menuItems: itemsOut,
      items: itemsOut,
      zones: zonesOut,
      deliveryZones: zonesOut,
      settings: settingsMap,
      frontend: settingsMap,
      customers: customersOut,
      orders: ordersOut,
      olderOrders: older?.n ?? 0,
    };

    if (role === "staff") {
      // Staff always get orders; every other section only if the owner opened it up for this account.
      const has = (k: StaffPerm) => perms.includes(k);
      const staffBundle = {
        role,
        perms,
        stats: has("overview") ? stats : { ...stats, revenue: 0, todayRevenue: 0, customersCount: 0, topItems: [] },
        categories: has("menu") ? allCats : [],
        menuItems: has("menu") ? itemsOut : [],
        items: has("menu") ? itemsOut : [],
        zones: has("ops") ? zonesOut : [],
        deliveryZones: has("ops") ? zonesOut : [],
        settings: has("frontend") || has("ops") ? settingsMap : {},
        frontend: has("frontend") || has("ops") ? settingsMap : {},
        customers: has("customers") ? customersOut : [],
        orders: ordersOut.map(({ handledBy: _h, ...rest }) => rest),
        olderOrders: older?.n ?? 0,
        staffEnabled: true,
      };
      return { success: true as const, ok: true as const, data: staffBundle, ...staffBundle };
    }

    const staffList = await readStaffAccounts();
    const full = { ...bundle, role, staffEnabled: staffList.length > 0, staffAccounts: staffList.map((a) => ({ id: a.id, name: a.name, perms: cleanPerms(a.perms) })) };
    return { success: true as const, ok: true as const, data: full, ...full };
  } catch (error) {
    const res = fail(error, "فشل جلب بيانات النظام");
    // The caller is already authenticated here, so the real cause is safe to show.
    if (error instanceof Error && error.name !== "UnauthorizedError" && error.name !== "ZodError") {
      // drizzle wraps the driver error ("Failed query: …"); the real reason (timeout, missing column, lock…) is in `cause`.
      const root = (error as any).cause;
      const why = root instanceof Error ? `${(root as any).code ? `[${(root as any).code}] ` : ""}${root.message}` : "";
      res.error = why ? `${res.error} — ${why.slice(0, 300)}` : `${res.error} — ${error.message.slice(0, 200)}`;
    }
    return res;
  }
}

/** Orders still being worked on (last 24 hours), oldest first, for the live screen. */
export async function adminLiveOrdersAction() {
  try {
    await requireStaffOrAdmin();
    const rows = await db
      .select()
      .from(orders)
      .where(sql`${orders.createdAt} > now() - interval '24 hours' and (${isAwaiting} or ${orders.status} in ('pending', 'confirmed', 'preparing', 'on_the_way'))`)
      .orderBy(asc(orders.id))
      .limit(200);
    return { success: true as const, ok: true as const, orders: await shapeOrders(rows, await zoneNameMap()) };
  } catch (error) {
    return { ...fail(error, "تعذر تحميل الطلبات"), orders: [] };
  }
}

/** "Load older" in the orders tab: the next page of orders older than `beforeId`. */
export async function adminOlderOrdersAction(beforeId: string | number) {
  try {
    const who = await requireStaffOrAdmin();
    const id = z.coerce.number().int().positive().parse(beforeId);
    const rows = await db.select().from(orders).where(lt(orders.id, id)).orderBy(desc(orders.id)).limit(OLDER_PAGE);
    let out = await shapeOrders(rows, await zoneNameMap());
    if (who.role === "staff") out = out.map((o) => ({ ...o, handledBy: null }));
    return { success: true as const, ok: true as const, orders: out, more: rows.length === OLDER_PAGE };
  } catch (error) {
    return { ...fail(error, "تعذر تحميل الطلبات الأقدم"), orders: [], more: false };
  }
}

// ===========================================================================
// 2. Categories
// ===========================================================================
export async function upsertCategoryAction(input: {
  id?: string | number;
  nameAr: string;
  nameEn?: string;
  sortOrder?: number;
  [k: string]: unknown;
}) {
  try {
    const actor = await requirePerm("menu");
    const data = categorySchema.parse(input);
    const nameEn = data.nameEn || data.nameAr;

    if (data.id) {
      await db
        .update(categories)
        .set({
          nameAr: data.nameAr,
          nameEn,
          ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
        })
        .where(eq(categories.id, data.id));
      await audit(actor, "تعديل قسم", data.nameAr);
      refreshSite();
      return { success: true as const, ok: true as const };
    }

    const [inserted] = await db
      .insert(categories)
      .values({ id: newId(), nameAr: data.nameAr, nameEn, sortOrder: data.sortOrder ?? 0 })
      .returning();
    await audit(actor, "إضافة قسم", data.nameAr);
    refreshSite();
    return { success: true as const, ok: true as const, category: inserted };
  } catch (error) {
    return fail(error, "فشل حفظ القسم");
  }
}

export async function deleteCategoryAction(categoryId: string | number) {
  try {
    const actor = await requirePerm("menu");
    const id = idSchema.parse(categoryId);
    const [gone] = await db.select({ name: categories.nameAr }).from(categories).where(eq(categories.id, id)).limit(1);
    // Remove the category's items first (menu_items.category_id has a foreign key).
    await db.transaction(async (tx) => {
      await tx.delete(menuItems).where(eq(menuItems.categoryId, id));
      await tx.delete(categories).where(eq(categories.id, id));
    });
    await audit(actor, "حذف قسم بأصنافه", gone?.name ?? id);
    refreshSite();
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حذف القسم");
  }
}

// ===========================================================================
// 3. Menu items
// ===========================================================================
async function resolveCategoryId(requested?: string | null): Promise<string> {
  if (requested) {
    const found = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, requested)).limit(1);
    if (found[0]) return found[0].id;
  }
  const first = await db.select({ id: categories.id }).from(categories).orderBy(categories.sortOrder).limit(1);
  if (first[0]) return first[0].id;
  const [created] = await db
    .insert(categories)
    .values({ id: newId(), nameAr: "وجبات البروست", nameEn: "Broast Meals", sortOrder: 0 })
    .returning();
  return created.id;
}

export async function upsertMenuItemAction(input: Record<string, unknown>) {
  try {
    const actor = await requirePerm("menu");
    const data = itemSchema.parse({
      ...input,
      nameAr: input?.nameAr ?? input?.name,
      descriptionAr: input?.descriptionAr ?? input?.description,
    });

    // The dashboard works with short image URLs now; getting one back means "image not changed".
    const keepImage = isOwnItemImageRef(data.image);
    const imageUrl = data.image && !keepImage ? safeUrl(data.image) || null : null;
    const categoryId = await resolveCategoryId(data.categoryId);
    const sizes = parseSizes(data.sizes);
    const values = {
      categoryId,
      nameAr: data.nameAr,
      nameEn: data.nameEn || data.nameAr,
      descriptionAr: data.descriptionAr || null,
      sizes: sizes.length ? JSON.stringify(sizes) : null,
      price: sizes.length ? Math.min(...sizes.map((x) => x.price)) : Math.round(data.price * 100) / 100,
      ...(keepImage && data.id ? {} : { imageUrl }),
      badge: data.badge || null,
      ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
      isAvailable: toInt01(data.isAvailable, 1),
    };

    if (data.id) {
      const [old] = await db
        .select({ price: menuItems.price, sizes: menuItems.sizes, isAvailable: menuItems.isAvailable })
        .from(menuItems)
        .where(eq(menuItems.id, data.id))
        .limit(1);
      await db.update(menuItems).set(values).where(eq(menuItems.id, data.id));
      const changes = [
        old && old.price !== values.price ? `السعر ${old.price} ← ${values.price}` : "",
        old && old.price === values.price && (old.sizes ?? null) !== values.sizes ? "الأحجام / أسعارها" : "",
        old && old.isAvailable !== values.isAvailable ? (values.isAvailable ? "بقى متاح" : "بقى غير متاح") : "",
      ].filter(Boolean);
      await audit(actor, changes.some((c) => c.startsWith("السعر") || c.startsWith("الأحجام")) ? "تغيير سعر" : "تعديل صنف", [data.nameAr, ...changes].join(" · "));
      refreshSite();
      return { success: true as const, ok: true as const };
    }
    const [inserted] = await db
      .insert(menuItems)
      .values({ id: newId(), sortOrder: 0, ...values })
      .returning({ id: menuItems.id });
    await audit(actor, "إضافة صنف", `${data.nameAr} · ${values.price} ج.م`);
    refreshSite();
    return { success: true as const, ok: true as const, item: inserted };
  } catch (error) {
    return fail(error, "فشل حفظ الوجبة");
  }
}

export async function deleteMenuItemAction(itemId: string | number) {
  try {
    const actor = await requirePerm("menu");
    const [gone] = await db.delete(menuItems).where(eq(menuItems.id, idSchema.parse(itemId))).returning({ name: menuItems.nameAr, price: menuItems.price });
    if (gone) await audit(actor, "حذف صنف", `${gone.name} · ${gone.price} ج.م`);
    refreshSite();
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حذف الصنف");
  }
}

// ===========================================================================
// 4. AI menu scanner (admin only, server-side key, no fake fallback data)
// ===========================================================================
export interface ScannedRow {
  categoryName: string;
  nameAr: string;
  nameEn?: string;
  descriptionAr?: string;
  price: number;
  sortOrder?: number;
}

const MAX_SCAN_BYTES = 6 * 1024 * 1024;

export async function scanMenuAction(imageDataUrl: string) {
  try {
    await requirePerm("menu");

    const ip = await clientIp();
    if (!rateLimit(`scan:${ip}`, 10, 60 * 60 * 1000)) {
      return { success: false as const, ok: false as const, error: "تجاوزت حد المسح المسموح. حاول لاحقاً." };
    }

    const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim().replace(/^["']|["']$/g, "");
    if (!apiKey) {
      return {
        success: false as const,
        ok: false as const,
        error: "مفتاح GEMINI_API_KEY غير مضبوط في إعدادات Vercel. أضف الأصناف يدوياً أو اضبط المفتاح.",
      };
    }

    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(imageDataUrl || ""));
    if (!match) {
      return { success: false as const, ok: false as const, error: "صيغة الصورة غير مدعومة (JPG / PNG / WEBP فقط)." };
    }
    const [, mimeType, base64] = match;
    if (base64.length * 0.75 > MAX_SCAN_BYTES) {
      return { success: false as const, ok: false as const, error: "حجم الصورة كبير جداً." };
    }

    const prompt = `Extract every category, dish and price from this restaurant menu image.
Return ONLY a JSON array, no markdown:
[{"categoryName":"Arabic category name","nameAr":"Arabic dish name","nameEn":"English name if present","descriptionAr":"ingredients if present","price":120}]`;

    let rawText = "";
    // Gemini 2.0 was shut down in June 2026: the "-latest" aliases follow Google's current models, the fixed names are fallbacks
    for (const model of ["gemini-flash-latest", "gemini-3.5-flash", "gemini-flash-lite-latest", "gemini-2.5-flash"]) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType, data: base64 } }] }],
            generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
          }),
        });
        if (res.ok) {
          const json = await res.json();
          rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          if (rawText) break;
        }
      } catch {
        /* try next model */
      }
    }

    if (!rawText) {
      return { success: false as const, ok: false as const, error: "خدمة الذكاء الاصطناعي غير متاحة الآن. حاول مرة أخرى." };
    }

    let parsed: unknown;
    try {
      const arr = rawText.match(/\[[\s\S]*\]/);
      parsed = JSON.parse(arr ? arr[0] : rawText);
    } catch {
      return { success: false as const, ok: false as const, error: "تعذر قراءة نتيجة المسح. جرّب صورة أوضح." };
    }

    const rows: ScannedRow[] = (Array.isArray(parsed) ? parsed : [])
      .slice(0, 300)
      .map((it: Record<string, unknown>, idx: number) => ({
        categoryName: String(it?.categoryName ?? it?.categoryNameAr ?? "أصناف المنيو").trim().slice(0, 120),
        nameAr: String(it?.nameAr ?? it?.itemNameAr ?? "").trim().slice(0, 160),
        nameEn: String(it?.nameEn ?? "").trim().slice(0, 160),
        descriptionAr: String(it?.descriptionAr ?? "").trim().slice(0, 1000),
        price: Math.min(100_000, Math.max(0, Number(it?.price) || 0)),
        sortOrder: idx,
      }))
      .filter((r) => r.nameAr);

    return { success: true as const, ok: true as const, data: rows, rows, items: rows };
  } catch (error) {
    return fail(error, "حدث خطأ أثناء معالجة الصورة.");
  }
}

export async function adminSaveScannedRowsAction(data: unknown) {
  try {
    const actor = await requirePerm("menu");
    const rows = z
      .array(
        z.object({
          categoryName: z.string().trim().max(120).optional(),
          categoryNameAr: z.string().trim().max(120).optional(),
          categoryId: idSchema.optional().nullable(),
          nameAr: z.string().trim().max(160).optional(),
          itemNameAr: z.string().trim().max(160).optional(),
          nameEn: z.string().trim().max(160).optional(),
          descriptionAr: z.string().trim().max(1000).optional(),
          price: z.coerce.number().min(0).max(100_000).optional(),
        })
      )
      .max(300)
      .parse(Array.isArray(data) ? data : []);

    const existingCats = await db.select().from(categories);
    const catIdByName = new Map(existingCats.map((c) => [c.nameAr.trim(), c.id]));
    let nextSort = existingCats.length;
    let saved = 0;

    for (const row of rows) {
      const itemName = row.nameAr || row.itemNameAr;
      if (!itemName) continue;

      let categoryId = row.categoryId || "";
      if (!categoryId) {
        const catName = (row.categoryName || row.categoryNameAr || "أصناف المنيو").trim();
        let id = catIdByName.get(catName);
        if (!id) {
          const [created] = await db
            .insert(categories)
            .values({ id: newId(), nameAr: catName, nameEn: catName, sortOrder: nextSort++ })
            .returning();
          id = created.id;
          catIdByName.set(catName, id);
        }
        categoryId = id;
      }

      await db.insert(menuItems).values({
        id: newId(),
        categoryId,
        nameAr: itemName,
        nameEn: row.nameEn || itemName,
        descriptionAr: row.descriptionAr || null,
        price: row.price ?? 0,
        sortOrder: saved,
        isAvailable: 1,
      });
      saved++;
    }

    await audit(actor, "إضافة أصناف من صورة", `${saved} صنف`);
    refreshSite();
    return { success: true as const, ok: true as const, count: saved };
  } catch (error) {
    return fail(error, "فشل حفظ الأصناف المعتمدة");
  }
}

// ===========================================================================
// 5. Zones, promo and site settings
// ===========================================================================
async function setSetting(key: string, value: string) {
  await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
}

function minutesFromLabel(label: unknown): number {
  const m = /\d+/.exec(String(label ?? ""));
  return m ? Math.min(600, Math.max(1, parseInt(m[0], 10))) : 30;
}

const zoneSchema = z.object({
  id: idSchema.optional().nullable(),
  nameAr: z.string().trim().min(1).max(160),
  nameEn: z.string().trim().max(160).optional(),
  deliveryFee: z.coerce.number().min(0).max(10_000),
  estimatedMinutes: z.union([z.string(), z.number()]).optional(),
});

async function syncZonesMirror(labels?: Map<string, string>) {
  const fresh = await db.select().from(deliveryZones).orderBy(deliveryZones.sortOrder);
  const mirror = fresh.map((z) => ({
    id: z.id,
    nameAr: z.nameAr,
    nameEn: z.nameEn,
    deliveryFee: z.fee,
    fee: z.fee,
    estimatedMinutes: labels?.get(z.id) || `${z.estimatedMinutes} دقيقة`,
  }));
  await setSetting("delivery_zones", JSON.stringify(mirror));
}

export async function saveZonesAndPromoAction(formData: { zones?: unknown[]; promo?: Record<string, unknown> }) {
  try {
    const actor = await requirePerm("ops");

    if (formData?.promo) await writePromo(formData.promo);

    if (Array.isArray(formData?.zones)) {
      const incoming = formData.zones.slice(0, 100).map((z) => {
        const r = z as Record<string, unknown>;
        return zoneSchema.parse({
          id: r.id ?? null,
          nameAr: r.nameAr ?? r.name,
          nameEn: r.nameEn,
          deliveryFee: r.deliveryFee ?? r.fee ?? r.price ?? 0,
          estimatedMinutes: r.estimatedMinutes ?? r.time,
        });
      });

      const labels = new Map<string, string>();
      const keepIds: string[] = [];
      for (let i = 0; i < incoming.length; i++) {
        const z = incoming[i];
        const label = String(z.estimatedMinutes ?? "").trim();
        const values = {
          nameAr: z.nameAr,
          nameEn: z.nameEn || z.nameAr,
          fee: z.deliveryFee,
          estimatedMinutes: minutesFromLabel(label),
          sortOrder: i,
        };
        let id = z.id || "";
        const existing = id ? await db.select({ id: deliveryZones.id }).from(deliveryZones).where(eq(deliveryZones.id, id)).limit(1) : [];
        if (existing[0]) {
          await db.update(deliveryZones).set(values).where(eq(deliveryZones.id, id));
        } else {
          id = newId();
          await db.insert(deliveryZones).values({ id, ...values });
        }
        keepIds.push(id);
        if (label) labels.set(id, label);
      }

      // Remove zones that were deleted in the UI. Zones referenced by past orders
      // cannot be deleted (foreign key) and are simply left in place.
      const all = await db.select({ id: deliveryZones.id }).from(deliveryZones);
      for (const row of all) {
        if (!keepIds.includes(row.id)) {
          await db.delete(deliveryZones).where(eq(deliveryZones.id, row.id)).catch(() => undefined);
        }
      }
      await syncZonesMirror(labels);
      await audit(actor, "تعديل مناطق التوصيل", `${incoming.length} منطقة`);
    }

    refreshSite();
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حفظ التعديلات");
  }
}

async function writePromo(promo: Record<string, unknown>) {
  const enabled = promo.enabled !== undefined ? Boolean(promo.enabled) : true;
  const textAr = String(promo.textAr ?? promo.title ?? promo.text ?? "").trim().slice(0, 300);
  const code = String(promo.code ?? "LION").trim().slice(0, 40) || "LION";
  const btnTextAr = String(promo.btnTextAr ?? "اطلب العرض الآن").trim().slice(0, 60) || "اطلب العرض الآن";
  const normalized = { enabled, textAr, title: textAr, code, btnTextAr };

  await setSetting("promo_enabled", enabled ? "true" : "false");
  await setSetting("promo_text_ar", textAr);
  await setSetting("promo", JSON.stringify(normalized));
}

export async function savePromoAction(promo: Record<string, unknown>) {
  try {
    // the strip is edited from both the zones tab and the site-settings tab
    await requirePerm("ops", "frontend");
    await writePromo(promo || {});
    refreshSite();
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حفظ الإعلان");
  }
}

// Timed offer: a popup that runs for a fixed time. The end time is stored on the server,
// so it counts down for every visitor and can never restart from the browser side.
export async function saveTimedOfferAction(input: {
  title?: string;
  text?: string;
  btnText?: string;
  link?: string;
  durationMinutes?: number;
  /** exact end time (ms since epoch), used instead of the duration when given */
  endsAt?: number;
  /** price in EGP: when set, the popup button adds the offer to the cart instead of opening a link */
  price?: number | null;
  /** data URL (new image), null (remove) or undefined (keep) */
  image?: string | null;
  action: "save" | "start" | "stop";
}) {
  try {
    const actor = await requirePerm("ops");
    const rows = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, "timed_offer")).limit(1);
    let prev: any = {};
    try {
      prev = rows[0] ? JSON.parse(rows[0].value) : {};
    } catch {}
    const action = input.action;
    const priceIn = input.price === undefined ? prev.price : input.price;
    const price = priceIn === null || priceIn === undefined || Number(priceIn) <= 0 ? 0 : Math.min(100000, Math.round(Number(priceIn) * 100) / 100);
    const clean = {
      title: String(input.title ?? prev.title ?? "").trim().slice(0, 80),
      text: String(input.text ?? prev.text ?? "").trim().slice(0, 300),
      btnText: String(input.btnText ?? prev.btnText ?? "اطلب الآن").trim().slice(0, 30) || "اطلب الآن",
      link: safeUrl(String(input.link ?? prev.link ?? "/menu")) || "/menu",
      durationMinutes: Math.min(10080, Math.max(1, Math.round(Number(input.durationMinutes ?? prev.durationMinutes ?? 60)))),
      price,
    };
    const next: Record<string, unknown> = { ...clean, startedAt: prev.startedAt ?? 0, endsAt: prev.endsAt ?? 0, imageV: prev.imageV ?? 0 };

    // image lives in its own setting so the small offer record can be polled cheaply
    if (input.image === null) {
      await setSetting("timed_offer_image", "");
      next.imageV = 0;
    } else if (typeof input.image === "string" && input.image) {
      if (!/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(input.image) || input.image.length > 3_000_000) {
        throw new Error("الصورة غير صالحة أو كبيرة جداً");
      }
      await setSetting("timed_offer_image", input.image);
      next.imageV = Date.now();
    }

    if (action === "start") {
      if (!clean.title) throw new Error("اكتب عنوان العرض الأول");
      const now = Date.now();
      let end = now + clean.durationMinutes * 60_000;
      if (input.endsAt !== undefined && input.endsAt !== null) {
        end = Math.round(Number(input.endsAt));
        if (!Number.isFinite(end) || end <= now + 30_000) throw new Error("وقت الانتهاء لازم يكون في المستقبل");
        if (end > now + 30 * 24 * 3600_000) throw new Error("أقصى مدة 30 يوم");
      }
      next.startedAt = now;
      next.endsAt = end;
    } else if (action === "stop") {
      next.endsAt = 0;
    }
    await setSetting("timed_offer", JSON.stringify(next));
    await audit(actor, action === "start" ? "تشغيل عرض مؤقت" : action === "stop" ? "إيقاف العرض المؤقت" : "تعديل العرض المؤقت", `${clean.title}${price ? ` · ${price} ج.م` : ""}`);
    refreshSite();
    return { success: true as const, ok: true as const, offer: next };
  } catch (error) {
    return fail(error, "فشل حفظ العرض المؤقت");
  }
}

// Settings keys the admin UI may write. Anything else is rejected, so the
// settings table cannot be filled with arbitrary data.
const SETTING_KEY = /^[A-Za-z][A-Za-z0-9_]{0,63}$/;
const URL_KEYS = /(link|url|image|logo)/i;

function cleanSettingValue(key: string, value: unknown): string {
  if (value !== null && typeof value === "object") {
    const walk = (v: unknown): unknown => {
      if (Array.isArray(v)) return v.map(walk);
      if (v && typeof v === "object") {
        return Object.fromEntries(
          Object.entries(v as Record<string, unknown>).map(([k, val]) => [
            k,
            typeof val === "string" && URL_KEYS.test(k) ? safeUrl(val) : walk(val),
          ])
        );
      }
      return typeof v === "string" ? v.slice(0, 5000) : v;
    };
    return JSON.stringify(walk(value));
  }
  const str = String(value ?? "");
  if (URL_KEYS.test(key)) return safeUrl(str);
  return str.slice(0, 5000);
}

/** What each settings screen may write. A staff account with one of them cannot reach prices, offers or zones through it. */
const SHARED_KEYS = ["hotline", "whatsapp", "addressAr", "address_ar"];
const OPS_KEYS = new Set(SHARED_KEYS);
const FRONTEND_KEYS = new Set([
  ...SHARED_KEYS,
  "brandNameAr", "logoUrl", "marqueeTextAr", "marquee_text_ar", "marqueeEnabled", "marqueeSpeed",
  "promoBadgeAr", "promoTitleAr", "promoSubtitleAr", "promoBtnTextAr", "promoBtnLink",
  "locationTitleAr", "locationSubtitleAr", "branchMapsUrl", "ctaTitleAr", "ctaSubtitleAr",
  "footerAboutAr", "footerCopyrightAr", "footerSloganAr",
  "socialFacebookUrl", "socialInstagramUrl", "socialTiktokUrl", "socialYoutubeUrl", "socialSnapchatUrl",
  "trustEnabled", "trustPills", "featureCards", "bestItemIds", "heroSlides", "metaPixelId",
]);

async function writeSettings(data: Record<string, unknown>, allowed?: Set<string>) {
  const entries = Object.entries(data || {}).filter(([k]) => !allowed || allowed.has(k));
  if (entries.length > 120) throw new Error("عدد الإعدادات كبير جداً");
  for (const [key, value] of entries) {
    if (!SETTING_KEY.test(key) || HIDDEN_SETTING_KEYS.has(key)) continue;
    const str = cleanSettingValue(key, value);
    if (str.length > 3_500_000) throw new Error("حجم البيانات كبير جداً");
    const refs = settingImageRefs(str);
    if (refs.length === 0) {
      await setSetting(key, str);
      continue;
    }
    // short image URLs coming back from the dashboard → the original images, swapped in by the database itself
    // (never a URL over an image, and the stored images are not downloaded just to be written back)
    let expr = sql`${str}::text`;
    for (const r of refs) expr = sql`replace(${expr}, ${r.ref}::text, coalesce(${settingImageSql(r.key, r.path)}, ''))`;
    await db.execute(sql`insert into settings (key, value) values (${key}, ${expr}) on conflict (key) do update set value = excluded.value`);
  }
}

export async function saveOpsSettingsAction(data: Record<string, unknown>) {
  try {
    const actor = await requirePerm("ops");
    await writeSettings(data, OPS_KEYS);
    await audit(actor, "تعديل بيانات الفرع");
    refreshSite();
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حفظ إعدادات العمليات");
  }
}

/** Opening hours, or stopping / slowing orders by hand. */
export async function saveStoreHoursAction(input: unknown) {
  try {
    const actor = await requirePerm("ops");
    const hours = parseStoreHours(input);
    await setSetting("storeHours", JSON.stringify(hours));
    const mode = { auto: "تلقائي", busy: "مشغولين", closed: "مقفول يدوي" }[hours.mode];
    await audit(actor, "مواعيد العمل", `${hours.open} – ${hours.closeWinter} شتاء / ${hours.closeSummer} صيف · ${mode}`);
    refreshSite();
    return { success: true as const, ok: true as const, hours };
  } catch (error) {
    return fail(error, "فشل حفظ المواعيد");
  }
}

export async function saveLoyaltyRuleAction(input: unknown) {
  try {
    await requireAdmin();
    const rule = parseLoyalty(input);
    await setSetting("loyalty", JSON.stringify(rule));
    await audit(OWNER, "نظام النقاط", rule.enabled ? `كل ${rule.points} نقطة = ${rule.value} ج.م` : "متوقف");
    refreshSite();
    return { success: true as const, ok: true as const, rule };
  } catch (error) {
    return fail(error, "فشل حفظ نظام النقاط");
  }
}

export async function saveFrontendSettingsAction(data: Record<string, unknown>) {
  try {
    const actor = await requirePerm("frontend");
    // old copies of the first three hero pictures (nothing reads them; the slider uses heroSlides)
    const { heroImage1: _h1, heroImage2: _h2, heroImage3: _h3, ...rest } = data || {};
    await writeSettings(rest, FRONTEND_KEYS);
    await audit(actor, "تعديل واجهة الموقع");
    await db.delete(settings).where(inArray(settings.key, ["heroImage1", "heroImage2", "heroImage3"]));
    refreshSite();
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حفظ إعدادات الواجهة");
  }
}

// ===========================================================================
// 6. Orders and customers
// ===========================================================================
/**
 * An order nobody confirmed within the hour gave its discount / points back. If the customer used them since,
 * bringing it back would hand them out twice.
 */
async function refuseSpentBenefits(id: number, next: string) {
  if (next === "cancelled" || next === "awaiting") return;
  const [o] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!o || shownStatus(o.status, o.createdAt) !== "EXPIRED" || (o.discountAmount <= 0 && o.pointsUsed <= 0)) return;
  const [later] = await db
    .select({ n: orders.orderNumber })
    .from(orders)
    .where(sql`${orders.customerPhone} = ${o.customerPhone} and ${orders.id} > ${id} and ${holdsBenefits}${o.discountAmount > 0 ? sql`` : sql` and ${orders.pointsUsed} > 0`}`)
    .limit(1);
  if (later) throw new Error(`عدّى على الطلب ساعة والعميل عمل طلب تاني (${later.n})، والخصم مينفعش يتحسب مرتين. كمّل على الطلب الجديد.`);
}

export async function adminSetOrderStatusAction(orderId: string | number, status: string) {
  try {
    const who = await requireStaffOrAdmin();
    const id = z.coerce.number().int().positive().parse(orderId);
    const next = String(status || "").toLowerCase();
    if (!(ORDER_STATUSES as readonly string[]).includes(next)) throw new Error("حالة الطلب غير صحيحة");
    await refuseSpentBenefits(id, next);
    const [row] = await db
      .update(orders)
      .set(who.staff ? { status: next, handledBy: who.staff.name } : { status: next })
      .where(eq(orders.id, id))
      .returning({ n: orders.orderNumber });
    if (!row) throw new Error("الطلب ده مش موجود");
    ordersChanged();
    await audit(who.staff?.name ?? OWNER, "حالة طلب", `${row.n} · ${STATUS_LABEL[next as (typeof ORDER_STATUSES)[number]]}`);
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل تحديث حالة الطلب");
  }
}

/** The delivery fee of an order to an area that is not in the list, once agreed with the customer. */
export async function adminSetDeliveryFeeAction(orderId: string | number, fee: number) {
  try {
    const who = await requireStaffOrAdmin();
    const id = z.coerce.number().int().positive().parse(orderId);
    const value = z.coerce.number("سعر التوصيل غير صحيح").min(1, "سعر التوصيل غير صحيح").max(10_000, "سعر التوصيل غير صحيح").parse(fee);
    const [row] = await db
      .update(orders)
      .set({ deliveryFee: value, totalAmount: sql`${orders.totalAmount} - ${orders.deliveryFee} + ${value}` })
      .where(sql`${orders.id} = ${id} and ${orders.orderType} = 'delivery' and ${orders.zoneId} is null`)
      .returning({ n: orders.orderNumber, total: orders.totalAmount });
    if (!row) throw new Error("سعر التوصيل للطلب ده متحدد من المنطقة");
    ordersChanged();
    await audit(who.staff?.name ?? OWNER, "سعر توصيل", `${row.n} · ${value} ج.م`);
    return { success: true as const, ok: true as const, deliveryFee: value, total: row.total };
  } catch (error) {
    return fail(error, "فشل حفظ سعر التوصيل");
  }
}

export async function adminDeleteOrderAction(orderId: string | number) {
  try {
    await requireAdmin();
    const id = z.coerce.number().int().positive().parse(orderId);
    await db.transaction(async (tx) => {
      await tx.delete(orderLines).where(inArray(orderLines.orderId, [id]));
      await tx.delete(orders).where(eq(orders.id, id));
    });
    ordersChanged();
    await audit(OWNER, "حذف طلب", `#${id}`);
    revalidatePath("/admin");
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حذف الطلب");
  }
}


// ===========================================================================
// 7. One-click import of the printed menu (idempotent: upserts by fixed ids)
// ===========================================================================
export async function importOfficialMenuAction() {
  try {
    const actor = await requirePerm("menu");
    let sort = 0;
    let itemCount = 0;
    for (const cat of OFFICIAL_MENU) {
      await db
        .insert(categories)
        .values({ id: cat.id, nameAr: cat.nameAr, nameEn: cat.nameEn, sortOrder: sort++ })
        .onConflictDoUpdate({ target: categories.id, set: { nameAr: cat.nameAr, nameEn: cat.nameEn, sortOrder: sort - 1 } });
      let order = 0;
      for (const it of cat.items) {
        const values = {
          categoryId: cat.id,
          nameAr: it.nameAr,
          nameEn: it.nameEn,
          descriptionAr: it.descriptionAr ?? null,
          descriptionEn: null,
          price: it.sizes?.length ? Math.min(...it.sizes.map((x) => x.price)) : it.price,
          sizes: it.sizes?.length ? JSON.stringify(it.sizes) : null,
          imageUrl: it.image ?? null,
          badge: it.badge ?? null,
          sortOrder: order++,
          isAvailable: 1,
        };
        await db.insert(menuItems).values({ id: it.id, ...values }).onConflictDoUpdate({ target: menuItems.id, set: values });
        itemCount++;
      }
    }
    await audit(actor, "رفع المنيو المطبوع", `${itemCount} صنف`);
    refreshSite();
    return { success: true as const, ok: true as const, categories: OFFICIAL_MENU.length, items: itemCount };
  } catch (error) {
    return fail(error, "فشل رفع المنيو");
  }
}


// ===========================================================================
// 8. Orders-only staff accounts (owner adds / renames / changes passcode / removes)
// ===========================================================================
export async function saveStaffAccountAction(input: { id?: string; name: string; passcode?: string; perms?: string[] }) {
  try {
    await requireAdmin();
    const name = String(input?.name || "").trim().slice(0, 40);
    if (!name) throw new Error("اكتب اسم الموظف");
    const pass = String(input?.passcode || "").trim();
    const list = await readStaffAccounts();
    const admin = (process.env.ADMIN_PASSCODE || "").trim();
    if (pass) {
      if (pass.length < 8 || pass.length > 64) throw new Error("كلمة السر لازم تكون 8 حروف/أرقام على الأقل");
      if (pass === admin) throw new Error("لازم تكون مختلفة عن كلمة سر المالك");
      for (const a of list) {
        if (a.id !== input?.id && (await verifyStaffPasscode(pass, a.hash))) throw new Error("كلمة السر دي مستخدمة مع موظف تاني، اختار واحدة مختلفة");
      }
    }
    if (input?.id) {
      const acc = list.find((a) => a.id === input.id);
      if (!acc) throw new Error("الموظف مش موجود");
      acc.name = name;
      acc.perms = cleanPerms(input?.perms);
      if (pass) acc.hash = await hashStaffPasscode(pass);
    } else {
      if (!pass) throw new Error("اكتب كلمة سر للموظف");
      if (list.length >= 20) throw new Error("الحد الأقصى 20 موظف");
      list.push({ id: newId().slice(0, 8), name, hash: await hashStaffPasscode(pass), perms: cleanPerms(input?.perms) });
    }
    await writeStaffAccounts(list);
    await audit(OWNER, input?.id ? "تعديل حساب موظف" : "إضافة موظف", name);
    revalidatePath("/admin");
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حفظ حساب الموظف");
  }
}

export async function deleteStaffAccountAction(id: string) {
  try {
    await requireAdmin();
    const all = await readStaffAccounts();
    await writeStaffAccounts(all.filter((a) => a.id !== id));
    await audit(OWNER, "حذف حساب موظف", all.find((a) => a.id === id)?.name ?? "");
    revalidatePath("/admin");
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حذف حساب الموظف");
  }
}

// ===========================================================================
// 9. Backup / restore of the menu, zones and site settings (owner only)
//    Done in parts so no single request or response gets near the 4.5 MB limit:
//    the text first, then the pictures a few at a time.
// ===========================================================================
const BACKUP_FORMAT = "lionbroast-backup-1";
const IMAGE_BATCH_BYTES = 3_000_000;
const SETTING_IMG_REF = /^\/api\/img\?t=s&k=([\w\-]+)(?:&p=([\w.%\-]*))?&v=\w+$/;

/** Part 1: everything except the pictures, plus the list of pictures to fetch. */
export async function adminBackupAction() {
  try {
    await requireAdmin();
    const [cats, items, zones, sets] = await Promise.all([
      db.select().from(categories).orderBy(categories.sortOrder),
      readItemsLight(),
      db.select().from(deliveryZones).orderBy(deliveryZones.sortOrder),
      readSettingsLight(),
    ]);
    const settingsOut: Record<string, string> = {};
    const settingRefs: string[] = [];
    for (const s of sets) {
      if (HIDDEN_SETTING_KEYS.has(s.key)) continue;
      settingsOut[s.key] = s.value;
      for (const r of settingImageRefs(s.value)) settingRefs.push(r.ref);
    }
    const itemRefs = items.filter((i) => isOwnItemImageRef(i.imageUrl)).map((i) => i.id);
    return {
      success: true as const,
      ok: true as const,
      backup: { format: BACKUP_FORMAT, createdAt: new Date().toISOString(), categories: cats, items, zones, settings: settingsOut },
      pending: { items: itemRefs, settings: [...new Set(settingRefs)] },
    };
  } catch (error) {
    return { ...fail(error, "تعذر تجهيز النسخة الاحتياطية"), backup: null, pending: { items: [], settings: [] } };
  }
}

/** Part 2 (repeated): pictures for the given refs, up to ~3 MB per call. Returns what it could not fit. */
export async function adminBackupImagesAction(input: { items?: string[]; settings?: string[] }) {
  try {
    await requireAdmin();
    const itemIds = (input?.items ?? []).map(String).slice(0, 500);
    const refs = (input?.settings ?? []).map(String).slice(0, 500);
    const itemImages: Record<string, string> = {};
    const settingImages: Record<string, string> = {};
    let used = 0;
    const left = { items: [] as string[], settings: [] as string[] };
    for (const id of itemIds) {
      if (used >= IMAGE_BATCH_BYTES) {
        left.items.push(id);
        continue;
      }
      const [row] = await db.select({ img: menuItems.imageUrl }).from(menuItems).where(eq(menuItems.id, id)).limit(1);
      if (row?.img && row.img.startsWith("data:image/")) {
        itemImages[id] = row.img;
        used += row.img.length;
      }
    }
    for (const ref of refs) {
      if (used >= IMAGE_BATCH_BYTES) {
        left.settings.push(ref);
        continue;
      }
      const m = SETTING_IMG_REF.exec(ref);
      if (!m) continue;
      const img = await readSettingImage(m[1], decodeURIComponent(m[2] || ""));
      if (img) {
        settingImages[ref] = img;
        used += img.length;
      }
    }
    return { success: true as const, ok: true as const, itemImages, settingImages, left };
  } catch (error) {
    return { ...fail(error, "تعذر تحميل صور النسخة الاحتياطية"), itemImages: {}, settingImages: {}, left: { items: [], settings: [] } };
  }
}

const restoreSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  categories: z.array(z.object({ id: z.string().min(1).max(100), nameAr: z.string().max(120), nameEn: z.string().max(120), sortOrder: z.number().int() })).max(200),
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(100),
        categoryId: z.string().min(1).max(100),
        nameAr: z.string().max(160),
        nameEn: z.string().max(160),
        descriptionAr: z.string().max(1000).nullable(),
        descriptionEn: z.string().max(1000).nullable(),
        price: z.number().min(0).max(100_000),
        imageUrl: z.string().max(2000).nullable(),
        badge: z.string().max(60).nullable(),
        sortOrder: z.number().int(),
        isAvailable: z.number().int(),
        sizes: z.string().max(5000).nullable(),
      }),
    )
    .max(1000),
  zones: z.array(z.object({ id: z.string().min(1).max(100), nameAr: z.string().max(160), nameEn: z.string().max(160), fee: z.number().min(0).max(10_000), estimatedMinutes: z.number().int(), sortOrder: z.number().int() })).max(100),
  settings: z.record(z.string(), z.string().max(200_000)),
});

/**
 * Restore part 1: the menu, zones and settings text. Items/categories/zones that are not in the backup are removed
 * (zones used by old orders stay). Pictures keep their current version until part 2 writes the backed-up ones.
 */
export async function adminRestoreAction(input: unknown) {
  try {
    await requireAdmin();
    const b = restoreSchema.parse(input);
    if (b.categories.length === 0 || b.items.length === 0) throw new Error("الملف مفيهوش منيو");
    const catIds = b.categories.map((c) => c.id);
    for (const c of b.items) if (!catIds.includes(c.categoryId)) throw new Error("الملف فيه صنف من غير قسم");

    for (const c of b.categories) {
      await db.insert(categories).values(c).onConflictDoUpdate({ target: categories.id, set: { nameAr: c.nameAr, nameEn: c.nameEn, sortOrder: c.sortOrder } });
    }
    for (const it of b.items) {
      // an image that lives in the database comes back in part 2; until then the current one (if any) stays
      const keepImage = isOwnItemImageRef(it.imageUrl);
      const values = { ...it, imageUrl: keepImage ? null : it.imageUrl };
      const { id: _id, imageUrl, ...rest } = values;
      await db
        .insert(menuItems)
        .values(values)
        .onConflictDoUpdate({ target: menuItems.id, set: keepImage ? rest : { ...rest, imageUrl } });
    }
    const itemIds = b.items.map((i) => i.id);
    await db.delete(menuItems).where(sql`${menuItems.id} not in (${sql.join(itemIds.map((i) => sql`${i}`), sql`, `)})`);
    await db.delete(categories).where(sql`${categories.id} not in (${sql.join(catIds.map((i) => sql`${i}`), sql`, `)})`).catch(() => undefined);

    for (const zn of b.zones) {
      await db.insert(deliveryZones).values(zn).onConflictDoUpdate({ target: deliveryZones.id, set: { nameAr: zn.nameAr, nameEn: zn.nameEn, fee: zn.fee, estimatedMinutes: zn.estimatedMinutes, sortOrder: zn.sortOrder } });
    }
    const zoneIds = new Set(b.zones.map((z) => z.id));
    for (const row of await db.select({ id: deliveryZones.id }).from(deliveryZones)) {
      if (!zoneIds.has(row.id)) await db.delete(deliveryZones).where(eq(deliveryZones.id, row.id)).catch(() => undefined);
    }

    // settings go through the normal save path: image URLs are swapped for the stored images inside the database
    // (JSON values go in as objects, like the dashboard sends them, so long ones are not cut)
    const plain: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(b.settings)) {
      let val: unknown = v;
      if (v.startsWith("{") || v.startsWith("[")) {
        try {
          val = JSON.parse(v);
        } catch {
          /* keep as text */
        }
      }
      plain[k] = val;
    }
    await writeSettings(plain);
    await audit(OWNER, "استرجاع نسخة احتياطية", `${b.items.length} صنف`);

    refreshSite();
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل استرجاع النسخة الاحتياطية");
  }
}

/** Restore part 2 (repeated): the pictures from the backup file, a few at a time. */
export async function adminRestoreImagesAction(input: { itemImages?: Record<string, string>; settingImages?: Record<string, string> }) {
  try {
    await requireAdmin();
    const okImg = (v: unknown): v is string => typeof v === "string" && /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(v) && v.length <= 3_500_000;
    for (const [id, img] of Object.entries(input?.itemImages ?? {})) {
      if (!okImg(img)) continue;
      await db.update(menuItems).set({ imageUrl: img }).where(eq(menuItems.id, String(id)));
    }
    for (const [ref, img] of Object.entries(input?.settingImages ?? {})) {
      const m = SETTING_IMG_REF.exec(ref);
      if (!m || !okImg(img) || HIDDEN_SETTING_KEYS.has(m[1])) continue;
      const path = decodeURIComponent(m[2] || "");
      if (!path) {
        await setSetting(m[1], img);
      } else {
        await db.execute(
          sql`update settings set value = jsonb_set(value::jsonb, string_to_array(${path}, '.'), to_jsonb(${img}::text), true)::text where key = ${m[1]} and left(value, 1) in ('{', '[')`,
        );
      }
    }
    refreshSite();
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل استرجاع صور النسخة الاحتياطية");
  }
}


// ===========================================================================
// 10. Backup / restore of customers and orders (owner only), a page at a time
// ===========================================================================
const DATA_PAGE = 500;
const isoOrNull = (d: Date | null) => (d ? d.toISOString() : null);

/** One page of customers or orders (with their lines), oldest first. `next` is null on the last page. */
export async function adminExportDataAction(input: { part: "customers" | "orders"; after?: number }) {
  try {
    await requireAdmin();
    const part = z.enum(["customers", "orders"]).parse(input?.part);
    const after = z.coerce.number().int().min(0).parse(input?.after ?? 0);
    if (part === "customers") {
      const rows = await db.select().from(customers).where(gt(customers.id, after)).orderBy(asc(customers.id)).limit(DATA_PAGE);
      const out = rows.map(({ id: _id, createdAt, updatedAt, ...c }) => ({ ...c, createdAt: isoOrNull(createdAt), updatedAt: isoOrNull(updatedAt) }));
      return { success: true as const, ok: true as const, rows: out, next: rows.length === DATA_PAGE ? rows[rows.length - 1].id : null };
    }
    const rows = await db.select().from(orders).where(gt(orders.id, after)).orderBy(asc(orders.id)).limit(DATA_PAGE);
    const lines = rows.length ? await db.select().from(orderLines).where(inArray(orderLines.orderId, rows.map((o) => o.id))) : [];
    const byOrder = new Map<number, unknown[]>();
    for (const { id: _id, orderId, ...l } of lines) byOrder.set(orderId, [...(byOrder.get(orderId) ?? []), l]);
    const out = rows.map(({ id, idempotencyKey: _k, createdAt, ...o }) => ({ ...o, createdAt: isoOrNull(createdAt), lines: byOrder.get(id) ?? [] }));
    return { success: true as const, ok: true as const, rows: out, next: rows.length === DATA_PAGE ? rows[rows.length - 1].id : null };
  } catch (error) {
    return { ...fail(error, "تعذر تجهيز نسخة العملاء والطلبات"), rows: [], next: null };
  }
}

const dateIn = z.string().max(40).nullable().transform((v) => (v && !Number.isNaN(Date.parse(v)) ? new Date(v) : new Date()));
const money = z.number().min(-1_000_000).max(10_000_000);
const text = (max: number) => z.string().max(max).nullable();
const customerIn = z.object({
  code: z.string().min(1).max(40),
  fullName: text(200), name: text(200), primaryPhone: text(40), phone: text(40), primaryAddress: text(1000), address: text(1000), notes: text(5000),
  totalOrders: z.number().int(), totalSpent: money, loyaltyPoints: z.number().int(), discountPercent: z.number().int().min(0).max(100),
  createdAt: dateIn, updatedAt: dateIn,
});
const orderIn = z.object({
  orderNumber: z.string().min(1).max(40),
  customerPhone: z.string().max(40), customerName: z.string().max(200), address: z.string().max(1000), zoneId: text(100),
  subtotal: money, deliveryFee: money, totalAmount: money, discountAmount: money,
  pointsUsed: z.number().int().min(0), pointsDiscount: money,
  status: z.enum(ORDER_STATUSES), notes: text(10_000), orderType: z.string().max(20), paymentMethod: z.string().max(20), handledBy: text(80),
  createdAt: dateIn,
  lines: z.array(z.object({ itemId: text(100), nameAr: z.string().max(400), price: money, quantity: z.number().int().min(1).max(1000) })).max(200),
});

/** Puts back customers / orders that are missing. Anything already in the system is left exactly as it is. */
export async function adminImportDataAction(input: { part: "customers" | "orders"; rows: unknown[] }) {
  try {
    await requireAdmin();
    const part = z.enum(["customers", "orders"]).parse(input?.part);
    if (part === "customers") {
      const rows = z.array(customerIn).max(DATA_PAGE).parse(input.rows);
      if (!rows.length) return { success: true as const, ok: true as const, added: 0 };
      const added = await db.insert(customers).values(rows).onConflictDoNothing({ target: customers.code }).returning({ id: customers.id });
      return { success: true as const, ok: true as const, added: added.length };
    }
    const rows = z.array(orderIn).max(DATA_PAGE).parse(input.rows);
    const zones = new Set((await db.select({ id: deliveryZones.id }).from(deliveryZones)).map((x) => x.id));
    const added = await db.transaction(async (tx) => {
      if (!rows.length) return 0;
      const inserted = await tx
        .insert(orders)
        .values(rows.map(({ lines: _l, ...o }) => ({ ...o, zoneId: o.zoneId && zones.has(o.zoneId) ? o.zoneId : null })))
        .onConflictDoNothing({ target: orders.orderNumber })
        .returning({ id: orders.id, n: orders.orderNumber });
      const ids = new Map(inserted.map((o) => [o.n, o.id]));
      const lines = rows.flatMap((o) => (ids.has(o.orderNumber) ? o.lines.map((l) => ({ ...l, orderId: ids.get(o.orderNumber)! })) : []));
      for (let i = 0; i < lines.length; i += 1000) await tx.insert(orderLines).values(lines.slice(i, i + 1000));
      return inserted.length;
    });
    return { success: true as const, ok: true as const, added };
  } catch (error) {
    return { ...fail(error, "فشل استرجاع العملاء والطلبات"), added: 0 };
  }
}

// ===========================================================================
// 11. Change log (owner only)
// ===========================================================================
export async function adminAuditAction(before?: number) {
  try {
    await requireAdmin();
    const id = before ? z.coerce.number().int().positive().parse(before) : null;
    const rows = await db
      .select()
      .from(auditLog)
      .where(id ? lt(auditLog.id, id) : undefined)
      .orderBy(desc(auditLog.id))
      .limit(60);
    return { success: true as const, ok: true as const, rows: rows.map((r) => ({ ...r, at: r.at.toISOString() })), more: rows.length === 60 };
  } catch (error) {
    return { ...fail(error, "تعذر تحميل سجل التعديلات"), rows: [], more: false };
  }
}

// ===========================================================================
// New-order notifications (work with the page closed)
// ===========================================================================
async function pushOwner(): Promise<PushOwner> {
  const sess = await currentSession();
  if (!sess) throw new UnauthorizedError();
  return sess.staff ? { account: sess.staff.id, print: sess.staff.hash.slice(0, 16) } : { account: "owner", print: ownerPrint() };
}

export async function adminPushKeyAction() {
  try {
    await pushOwner();
    return { success: true as const, ok: true as const, key: await pushPublicKey() };
  } catch (error) {
    return fail(error, "الإشعارات مش متاحة دلوقتي");
  }
}

export async function adminPushSubscribeAction(input: { endpoint: string; p256dh: string; auth: string; device?: string; test?: boolean }) {
  try {
    const who = await pushOwner();
    await saveSubscription(who, input ?? {});
    const sent = input.test
      ? await pushToStaff({ title: "الإشعارات شغالة ✓", body: "أي طلب جديد هيوصلك هنا حتى لو الصفحة مقفولة.", tag: "test", url: "/admin?live=1" }, who)
      : null;
    return { success: true as const, ok: true as const, sent };
  } catch (error) {
    return fail(error, "الإشعارات متفعلتش");
  }
}

export async function adminPushUnsubscribeAction(endpoint: string) {
  try {
    await removeSubscription(await pushOwner(), endpoint);
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "الإشعارات متقفلتش");
  }
}
