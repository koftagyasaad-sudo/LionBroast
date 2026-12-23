import { parseSizes } from "@/lib/sizes";
import type { MenuItemDTO } from "@/lib/types";
import { itemImageUrl } from "@/lib/image-urls";
import { imgAt } from "@/lib/img-width";

/** Sandwiches come as they are: no regular / spicy choice. */
const SANDWICH = /سندوتش|ساندوتش|سندويتش|ساندويتش|sandwich/i;

/** Drinks don't get the spicy / regular choice; everything else does. */
const NO_SPICY = /كولا|cola|عصير|juice|مياه|water|بيبسي|pepsi|سفن|7up|صودا|soda|مشروب|drink|شاي|قهوة/i;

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
    image: imgAt(itemImageUrl(String(it.id), it.imageUrl), 640),
    sizes: parseSizes(it.sizes),
    spicyOption: !NO_SPICY.test(`${it.nameAr} ${it.nameEn}`) && !SANDWICH.test(`${it.nameAr} ${it.nameEn} ${it.categoryId}`),
    badge: it.badge,
    sortOrder: it.sortOrder,
    isAvailable: Boolean(it.isAvailable),
  };
}
