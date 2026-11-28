import type { CartItem } from "@/store/app-store";

interface AnyItem {
  id: string | number;
  nameAr?: string;
  nameEn?: string | null;
  name?: string;
  price?: number | string;
  image?: string | null;
  imageUrl?: string | null;
}

/** Builds a cart line in the exact shape the store/cart UI expects. */
export function toCartItem(
  item: AnyItem,
  opts: { unitPrice?: number; flavor?: CartItem["flavor"]; sizeId?: string | null; sizeLabel?: string | null } = {},
): Omit<CartItem, "qty"> {
  const id = String(item.id);
  const nameAr = item.nameAr || item.name || "وجبة";
  return {
    key: [id, opts.sizeId ?? "", opts.flavor ?? ""].join("|"),
    id,
    nameAr,
    nameEn: item.nameEn || nameAr,
    image: item.image || item.imageUrl || null,
    unitPrice: Number(opts.unitPrice ?? item.price ?? 0),
    flavor: opts.flavor ?? null,
    sizeId: opts.sizeId ?? null,
    sizeLabel: opts.sizeLabel ?? null,
  };
}
