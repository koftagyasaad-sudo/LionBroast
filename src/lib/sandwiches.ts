/** Signature sandwiches shown in the scroll showcase (photos live in /public/img/sandwiches). */
export interface Signature {
  slug: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  image: string;
  cutout: string;
  portrait?: boolean;
  isNew?: boolean;
}

export const SIGNATURES: Signature[] = [
  {
    slug: "simba",
    nameAr: "سيمبا",
    nameEn: "Simba",
    descAr: "قطعة صدر الدجاج المتبل بالخلطة السرية مع صوص شيدر وصوص الأسد ومايونيز.",
    image: "/img/sandwiches/simba.webp",
    cutout: "/img/sandwiches/cut-simba.webp",
    isNew: true,
  },
  {
    slug: "mega-bites",
    nameAr: "ميجا بايتس",
    nameEn: "Mega Bites",
    descAr: "قطعة صدر الدجاج المتبل بالخلطة السرية مع موتزاريلا ستيكس وصوص شيدر وصوص الأسد.",
    image: "/img/sandwiches/mega-bites.webp",
    cutout: "/img/sandwiches/cut-mega-bites.webp",
    portrait: true,
    isNew: true,
  },
  {
    slug: "chicken-king",
    nameAr: "تشيكن كينج",
    nameEn: "Chicken King",
    descAr: "قطع صدور الدجاج المتبلة بالخلطة السرية مع مايونيز وصوص شيدر وسموك بيف وتركي وصوص الأسد.",
    image: "/img/sandwiches/chicken-king.webp",
    cutout: "/img/sandwiches/cut-chicken-king.webp",
    isNew: true,
  },
  {
    slug: "hot-scar",
    nameAr: "هوت سكار",
    nameEn: "Hot Scar",
    descAr: "قطعة صدر الدجاج المتبل بالخلطة السرية مع تايجر صوص وصوص شيدر وتركي وصوص الأسد.",
    image: "/img/sandwiches/hot-scar.webp",
    cutout: "/img/sandwiches/cut-hot-scar.webp",
    isNew: true,
  },
  {
    slug: "gen-z",
    nameAr: "جين زي",
    nameEn: "Gen Z",
    descAr: "قطعة صدر الدجاج المتبل بالخلطة السرية مع سموك بيف ودوريتوس وصوص شيدر وصوص الأسد.",
    image: "/img/sandwiches/gen-z.webp",
    cutout: "/img/sandwiches/cut-gen-z.webp",
    portrait: true,
    isNew: true,
  },
  {
    slug: "fire-dickers",
    nameAr: "فاير ديكرز",
    nameEn: "Triple Fire Dickers",
    descAr: "قطع صدور الدجاج المتبلة بالخلطة السرية مع تايجر صوص وصوص شيدر وتركي وصوص الأسد.",
    image: "/img/sandwiches/fire-dickers.webp",
    cutout: "/img/sandwiches/cut-fire-dickers.webp",
    isNew: true,
  },
];
