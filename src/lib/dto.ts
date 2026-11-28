import { parseSizes } from "@/lib/sizes";
import type { MenuItemDTO } from "@/lib/types";

/** Maps a menu_items DB row to the shape the storefront components use. */
export function toItemDto(it: {
  id: string;
  categoryId: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  price: number;
  imageUrl: string | null;
  badge: string | null;
  sortOrder: number;
  isAvailable: number;
  sizes?: string | null;
}): MenuItemDTO & { badge?: string | null } {
  return {
    id: String(it.id),
    categoryId: String(it.categoryId),
    nameAr: it.nameAr,
    nameEn: it.nameEn,
    descriptionAr: it.descriptionAr || undefined,
    descriptionEn: it.descriptionEn || undefined,
    price: it.price,
    image: it.imageUrl || undefined,
    sizes: parseSizes(it.sizes),
    badge: it.badge,
    sortOrder: it.sortOrder,
    isAvailable: Boolean(it.isAvailable),
  };
}
