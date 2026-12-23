import type { CartItem } from "@/store/app-store";
import type { MenuItemDTO } from "@/lib/types";
import { toCartItem } from "@/lib/cart";

/** What is remembered (on the visitor's device) about a past order so it can be ordered again. */
export interface OrderedLine {
  id: string;
  size?: string | null;
  flavor?: CartItem["flavor"];
  qty: number;
  note?: string;
  nameAr: string;
}

/** Past lines → cart lines at today's prices. Items or sizes that are gone are reported, never guessed. */
export function rebuildCart(lines: OrderedLine[], menu: MenuItemDTO[]): { items: { item: Omit<CartItem, "qty">; qty: number }[]; missing: string[] } {
  const byId = new Map(menu.map((m) => [String(m.id), m]));
  const items: { item: Omit<CartItem, "qty">; qty: number }[] = [];
  const missing: string[] = [];
  for (const l of lines) {
    const m = byId.get(l.id);
    const sizes = m?.sizes ?? [];
    const size = sizes.find((s) => s.name === l.size);
    if (!m || !m.isAvailable || (sizes.length > 0 && !size)) {
      missing.push(l.nameAr);
      continue;
    }
    const flavor = m.spicyOption ? (l.flavor === "spicy" ? "spicy" : "original") : null;
    items.push({
      item: { ...toCartItem(m, { unitPrice: size?.price ?? m.price, flavor, sizeId: size?.name ?? null, sizeLabel: size?.name ?? null }), note: l.note },
      qty: l.qty,
    });
  }
  return { items, missing };
}
