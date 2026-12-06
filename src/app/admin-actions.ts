"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq, desc, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  menuItems,
  settings,
  deliveryZones,
  customers,
  orders,
  orderLines,
} from "@/db/schema";
import { requireAdmin, rateLimit, clientIp, getSession, staffPasscodeHash, UnauthorizedError } from "@/lib/auth";
import { readStaffAccounts, writeStaffAccounts, HIDDEN_SETTING_KEYS } from "@/lib/staff";
import { cleanPerms, type StaffPerm } from "@/lib/staff-perms";
import { newId } from "@/db/queries";
import { readItemsLight, readSettingsLight, settingImageSql } from "@/db/light";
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
  const msg =
    error instanceof Error && (error.name === "UnauthorizedError" || error.name === "ZodError")
      ? error.message
      : fallback;
  if (!(error instanceof Error && error.name === "UnauthorizedError")) {
    console.error(fallback, error);
  }
  return { success: false, ok: false, error: msg };
}

function refreshSite() {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/menu");
  revalidatePath("/admin");
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------
const ORDER_STATUSES = ["pending", "confirmed", "preparing", "on_the_way", "delivered", "cancelled"] as const;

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
  const sess = await getSession(await readStaffAccounts());
  if (!sess) throw new UnauthorizedError();
  return { role: sess.role, staff: sess.staff ? { id: sess.staff.id, name: sess.staff.name, perms: cleanPerms(sess.staff.perms) } : undefined };
}

/** Owner, or a staff account the owner opened this section up to. */
async function requirePerm(perm: StaffPerm): Promise<void> {
  const sess = await getSession(await readStaffAccounts());
  if (!sess) throw new UnauthorizedError();
  if (sess.role === "admin") return;
  if (sess.staff && cleanPerms(sess.staff.perms).includes(perm)) return;
  throw new UnauthorizedError();
}

// ===========================================================================
// 1. Dashboard bundle
// ===========================================================================
export async function adminGetAllAction() {
  try {
    const { role, staff: staffAcc } = await requireStaffOrAdmin();
    const perms = cleanPerms(staffAcc?.perms);

    const [allCats, allItems, allZones, allSettings, allCustomers, allOrders, allLines] = await Promise.all([
      db.select().from(categories).orderBy(categories.sortOrder),
      readItemsLight(),
      db.select().from(deliveryZones).orderBy(deliveryZones.sortOrder),
      readSettingsLight(),
      db.select().from(customers).orderBy(desc(customers.id)),
      db.select().from(orders).orderBy(desc(orders.id)),
      db.select().from(orderLines),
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

    const zoneById = new Map(allZones.map((z) => [z.id, z]));
    const linesByOrder = new Map<number, typeof allLines>();
    for (const l of allLines) {
      const arr = linesByOrder.get(l.orderId) || [];
      arr.push(l);
      linesByOrder.set(l.orderId, arr);
    }

    const ordersOut = allOrders.map((o) => ({
      id: String(o.id),
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      primaryPhone: o.customerPhone,
      customerPhone: o.customerPhone,
      secondaryPhone: null,
      address: o.address,
      mapsLink: null,
      deliveryZone: (o.zoneId && zoneById.get(o.zoneId)?.nameAr) || "",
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
      total: o.totalAmount,
      totalAmount: o.totalAmount,
      status: String(o.status || "pending").toUpperCase(),
      notes: o.notes,
      orderType: o.orderType || "delivery",
      paymentMethod: o.paymentMethod || "cash",
      handledBy: o.handledBy || null,
      createdAt: (o.createdAt ?? new Date()).toISOString(),
      updatedAt: (o.createdAt ?? new Date()).toISOString(),
    }));

    const activeOrders = ordersOut.filter((o) => o.status !== "CANCELLED");
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const today = activeOrders.filter((o) => new Date(o.createdAt) >= startOfDay);

    const topMap = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of activeOrders) {
      for (const l of o.items) {
        const cur = topMap.get(l.nameAr) || { name: l.nameAr, qty: 0, revenue: 0 };
        cur.qty += l.quantity;
        cur.revenue += l.price * l.quantity;
        topMap.set(l.nameAr, cur);
      }
    }

    const stats = {
      revenue: activeOrders.reduce((a, o) => a + o.total, 0),
      ordersCount: ordersOut.length,
      customersCount: allCustomers.length,
      todayRevenue: today.reduce((a, o) => a + o.total, 0),
      todayOrders: today.length,
      pendingCount: ordersOut.filter((o) => o.status === "PENDING").length,
      topItems: [...topMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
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

    const customersOut = allCustomers.map((c) => ({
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
      ordersCount: c.totalOrders,
      totalOrders: c.totalOrders,
      ltv: c.totalSpent,
      totalSpent: c.totalSpent,
      loyaltyPoints: c.loyaltyPoints,
      discountPercent: c.discountPercent,
    }));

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
    await requirePerm("menu");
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
      refreshSite();
      return { success: true as const, ok: true as const };
    }

    const [inserted] = await db
      .insert(categories)
      .values({ id: newId(), nameAr: data.nameAr, nameEn, sortOrder: data.sortOrder ?? 0 })
      .returning();
    refreshSite();
    return { success: true as const, ok: true as const, category: inserted };
  } catch (error) {
    return fail(error, "فشل حفظ القسم");
  }
}

export async function deleteCategoryAction(categoryId: string | number) {
  try {
    await requirePerm("menu");
    const id = idSchema.parse(categoryId);
    // Remove the category's items first (menu_items.category_id has a foreign key).
    await db.transaction(async (tx) => {
      await tx.delete(menuItems).where(eq(menuItems.categoryId, id));
      await tx.delete(categories).where(eq(categories.id, id));
    });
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
    await requirePerm("menu");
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
      await db.update(menuItems).set(values).where(eq(menuItems.id, data.id));
      refreshSite();
      return { success: true as const, ok: true as const };
    }
    const [inserted] = await db
      .insert(menuItems)
      .values({ id: newId(), sortOrder: 0, ...values })
      .returning();
    refreshSite();
    return { success: true as const, ok: true as const, item: inserted };
  } catch (error) {
    return fail(error, "فشل حفظ الوجبة");
  }
}

export async function deleteMenuItemAction(itemId: string | number) {
  try {
    await requirePerm("menu");
    await db.delete(menuItems).where(eq(menuItems.id, idSchema.parse(itemId)));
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
    for (const model of ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-2.0-flash-lite"]) {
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
    await requirePerm("menu");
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
    await requirePerm("ops");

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
    await requirePerm("ops");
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
    await requirePerm("ops");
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

async function writeSettings(data: Record<string, unknown>) {
  const entries = Object.entries(data || {});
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
    await requirePerm("ops");
    await writeSettings(data);
    refreshSite();
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حفظ إعدادات العمليات");
  }
}

export async function saveFrontendSettingsAction(data: Record<string, unknown>) {
  try {
    await requirePerm("frontend");
    // old copies of the first three hero pictures (nothing reads them; the slider uses heroSlides)
    const { heroImage1: _h1, heroImage2: _h2, heroImage3: _h3, ...rest } = data || {};
    await writeSettings(rest);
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
export async function adminSetOrderStatusAction(orderId: string | number, status: string) {
  try {
    const who = await requireStaffOrAdmin();
    const id = z.coerce.number().int().positive().parse(orderId);
    const next = String(status || "").toLowerCase();
    if (!(ORDER_STATUSES as readonly string[]).includes(next)) throw new Error("حالة الطلب غير صحيحة");
    await db
      .update(orders)
      .set(who.staff ? { status: next, handledBy: who.staff.name } : { status: next })
      .where(eq(orders.id, id));
    revalidatePath("/admin");
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل تحديث حالة الطلب");
  }
}

/** Lightweight poll used by the dashboard to notice new orders (owner or orders-staff). */
export async function adminLatestOrderAction() {
  try {
    await requireStaffOrAdmin();
    const [latest] = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        customerName: orders.customerName,
        totalAmount: orders.totalAmount,
        orderType: orders.orderType,
      })
      .from(orders)
      .orderBy(desc(orders.id))
      .limit(1);
    const pendingRows = await db.select({ id: orders.id }).from(orders).where(eq(orders.status, "pending"));
    return {
      success: true as const,
      latest: latest ?? null,
      pendingCount: pendingRows.length,
    };
  } catch (error) {
    return fail(error, "تعذر فحص الطلبات الجديدة");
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
    await requirePerm("menu");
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
      if (pass.length < 6 || pass.length > 64) throw new Error("كلمة السر لازم تكون من 6 حروف/أرقام على الأقل");
      if (pass === admin) throw new Error("لازم تكون مختلفة عن كلمة سر المالك");
      const h = staffPasscodeHash(pass);
      if (list.some((a) => a.hash === h && a.id !== input?.id)) throw new Error("كلمة السر دي مستخدمة مع موظف تاني، اختار واحدة مختلفة");
    }
    if (input?.id) {
      const acc = list.find((a) => a.id === input.id);
      if (!acc) throw new Error("الموظف مش موجود");
      acc.name = name;
      acc.perms = cleanPerms(input?.perms);
      if (pass) acc.hash = staffPasscodeHash(pass);
    } else {
      if (!pass) throw new Error("اكتب كلمة سر للموظف");
      if (list.length >= 20) throw new Error("الحد الأقصى 20 موظف");
      list.push({ id: Math.random().toString(36).slice(2, 10), name, hash: staffPasscodeHash(pass), perms: cleanPerms(input?.perms) });
    }
    await writeStaffAccounts(list);
    revalidatePath("/admin");
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حفظ حساب الموظف");
  }
}

export async function deleteStaffAccountAction(id: string) {
  try {
    await requireAdmin();
    const list = (await readStaffAccounts()).filter((a) => a.id !== id);
    await writeStaffAccounts(list);
    revalidatePath("/admin");
    return { success: true as const, ok: true as const };
  } catch (error) {
    return fail(error, "فشل حذف حساب الموظف");
  }
}
