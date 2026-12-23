export interface AddOn {
  id: string;
  nameAr: string;
  nameEn: string;
  price: number;
  image?: string;
}

const EXTRA = /مشروب|عصير|بيبسي|كولا|مياه|بطاطس|اضاف|إضاف|صوص|ثومي|كول ?سلو|مقبلات|سلط|drink|fries|side|sauce|extra/i;

/** Drinks, fries and sides to offer in the cart: cheap, single-size items from the matching menu sections. */
export function pickAddOns(cats: { nameAr?: string; nameEn?: string; items?: any[] }[]): AddOn[] {
  const lists = cats
    .filter((c) => EXTRA.test(`${c.nameAr ?? ""} ${c.nameEn ?? ""}`))
    .map((c) => (c.items ?? []).filter((i) => i.isAvailable !== false && !(i.sizes?.length > 0) && !i.spicyOption && i.price > 0 && i.price <= 120));
  // one from each section in turn, so it is not three kinds of cola
  const out: AddOn[] = [];
  for (let n = 0; out.length < 8 && lists.some((l) => l.length > n); n++) {
    for (const l of lists) if (l[n] && out.length < 8) out.push({ id: l[n].id, nameAr: l[n].nameAr, nameEn: l[n].nameEn || l[n].nameAr, price: l[n].price, image: l[n].image });
  }
  return out;
}
