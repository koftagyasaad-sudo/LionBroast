import type { Size } from "@/lib/sizes";

export interface SeedItem {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  price: number;
  sizes?: Size[];
  image?: string;
  badge?: string;
}
export interface SeedCategory {
  id: string;
  nameAr: string;
  nameEn: string;
  items: SeedItem[];
}

const sw = (slug: string) => `/img/sandwiches/cut-${slug}.webp`;
const sc = (single: number, dbl: number): Size[] => [
  { name: "سنجل", price: single },
  { name: "دبل", price: dbl },
];
const nr = (normal: number, sup: number): Size[] => [
  { name: "عادي", price: normal },
  { name: "سوبر", price: sup },
];

/** The printed menu (two images), transcribed. */
export const OFFICIAL_MENU: SeedCategory[] = [
  {
    id: "cat-sandwiches",
    nameAr: "الساندوتشات",
    nameEn: "Sandwiches",
    items: [
      { id: "sw-simba", nameAr: "سيمبا", nameEn: "Simba", price: 79, image: sw("simba"), badge: "جديد", descriptionAr: "قطعة صدر الدجاج المتبل بالخلطة السرية مع صوص شيدر وصوص الأسد ومايونيز." },
      { id: "sw-hot-scar", nameAr: "هوت سكار", nameEn: "Hot Scar", price: 135, sizes: sc(135, 175), image: sw("hot-scar"), badge: "جديد", descriptionAr: "قطعة صدر الدجاج المتبل بالخلطة السرية مع تايجر صوص وصوص شيدر وتركي وصوص الأسد." },
      { id: "sw-mega-bites", nameAr: "ميجا بايتس", nameEn: "Mega Bites", price: 140, sizes: sc(140, 180), image: sw("mega-bites"), badge: "جديد", descriptionAr: "قطعة صدر الدجاج المتبل بالخلطة السرية مع موتزاريلا ستيكس وصوص شيدر وصوص الأسد." },
      { id: "sw-gen-z", nameAr: "جين زي", nameEn: "Gen Z", price: 140, sizes: sc(140, 175), image: sw("gen-z"), badge: "جديد", descriptionAr: "قطعة صدر الدجاج المتبل بالخلطة السرية مع سموك بيف ودريتوس وصوص شيدر وصوص الأسد." },
      { id: "sw-chicken-king", nameAr: "تشيكن كينج", nameEn: "Chicken King", price: 225, image: sw("chicken-king"), badge: "جديد", descriptionAr: "قطع صدور الدجاج المتبلة بالخلطة السرية مع مايونيز وصوص شيدر وسموك بيف وتركي وصوص الأسد." },
      { id: "sw-fire-dickers", nameAr: "فاير ديكرز (تريبل)", nameEn: "Fire Dickers Triple", price: 230, image: sw("fire-dickers"), badge: "جديد", descriptionAr: "قطع صدور الدجاج المتبلة بالخلطة السرية مع تايجر صوص وصوص شيدر وتركي وصوص الأسد." },
    ],
  },
  {
    id: "cat-single-meals",
    nameAr: "الوجبات الفردية",
    nameEn: "Single Meals",
    items: [
      { id: "sm-quarter-breast", nameAr: "ربع فرخة صدر", nameEn: "Quarter Chicken Breast", price: 160, sizes: nr(160, 185), descriptionAr: "2 قطعة + بطاطس + ثومية + عيش" },
      { id: "sm-quarter-leg", nameAr: "ربع فرخة ورك", nameEn: "Quarter Chicken Leg", price: 150, sizes: nr(150, 175), descriptionAr: "2 قطعة + بطاطس + ثومية + عيش" },
      { id: "sm-half", nameAr: "نص فرخة", nameEn: "Half Chicken", price: 260, sizes: nr(260, 285), descriptionAr: "4 قطع + بطاطس + ثومية + 2 عيش" },
    ],
  },
  {
    id: "cat-mix-elasad",
    nameAr: "ميكس الأسد",
    nameEn: "Mix Elasad",
    items: [
      { id: "mx-king-breast", nameAr: "كينج ميل صدر", nameEn: "King Meal Breast", price: 230, descriptionAr: "صدر + 2 ستربس + بطاطس + ثومية + كولسلو + بيج كولا + ميني ريزو + عيش" },
      { id: "mx-king-leg", nameAr: "كينج ميل ورك", nameEn: "King Meal Leg", price: 220, descriptionAr: "ورك + 2 ستربس + بطاطس + ثومية + كولسلو + بيج كولا + ميني ريزو + عيش" },
      { id: "mx-extreme-box", nameAr: "اكستريم بوكس", nameEn: "Extreme Box", price: 260, descriptionAr: "ورك + ساندويتش سيمبا + بطاطس + ثومية + كولسلو + بيج كولا + عيش" },
    ],
  },
  {
    id: "cat-family-meal",
    nameAr: "وجبات عائلية كاملة",
    nameEn: "Family Meal",
    items: [
      { id: "fm-8", nameAr: "وجبة 8 قطع", nameEn: "Family Meal 8 Pcs", price: 575, descriptionAr: "8 قطع + 6 كاتشب + 5 عيش + ثومية + بطاطس" },
      { id: "fm-12", nameAr: "وجبة 12 قطعة", nameEn: "Family Meal 12 Pcs", price: 700, descriptionAr: "12 قطعة + 8 كاتشب + 6 عيش + ثومية + بطاطس" },
      { id: "fm-20", nameAr: "وجبة 20 قطعة", nameEn: "Family Meal 20 Pcs", price: 1100, descriptionAr: "20 قطعة + 10 كاتشب + 10 عيش + ثومية + بطاطس" },
    ],
  },
  {
    id: "cat-family-dark",
    nameAr: "وجبات ورك عائلية",
    nameEn: "Family Dark Meat",
    items: [
      { id: "fd-8", nameAr: "وجبة ورك الكاملة 8 قطع", nameEn: "Family Dark Meat 8 Pcs", price: 480, descriptionAr: "8 قطعة فخذ و دبوس + 6 كاتشب + بطاطس + 4 كولا + 4 ثومية + 3 ميني ريزو + 4 عيش" },
      { id: "fd-12", nameAr: "وجبة ورك الكاملة 12 قطعة", nameEn: "Family Dark Meat 12 Pcs", price: 600, descriptionAr: "12 قطعة فخذ و دبوس + 8 كاتشب + بطاطس + كولا + 6 ثومية + 3 ميني ريزو + 6 عيش" },
      { id: "fd-20", nameAr: "وجبة ورك الكاملة 20 قطعة", nameEn: "Family Dark Meat 20 Pcs", price: 900, descriptionAr: "20 قطعة فخذ و دبوس + 10 كاتشب + بطاطس + كولا + 6 ثومية + 5 ميني ريزو + 10 عيش" },
      { id: "fd-saving-8", nameAr: "وجبة ورك التوفير 8 قطع", nameEn: "Dark Meat Saver 8 Pcs", price: 400, descriptionAr: "8 ورك + 6 كاتشب + 5 عيش" },
    ],
  },
  {
    id: "cat-family-mix",
    nameAr: "وجبات ميكس عائلية",
    nameEn: "Family Mix Meal",
    items: [
      { id: "fx-8", nameAr: "وجبة ميكس 8 قطع", nameEn: "Family Mix 8 Pcs", price: 480, descriptionAr: "3 فخذ + 1 دبوس + 4 ستربس + 6 كاتشب + بطاطس + 4 ثومية + 3 ميني ريزو + كولا + 4 عيش" },
      { id: "fx-12", nameAr: "وجبة ميكس 12 قطعة", nameEn: "Family Mix 12 Pcs", price: 600, descriptionAr: "4 فخذ + 2 دبوس + 6 ستربس + 8 كاتشب + بطاطس + 6 ثومية + 4 ميني ريزو + كولا + 6 عيش" },
      { id: "fx-16", nameAr: "وجبة ميكس 16 قطعة", nameEn: "Family Mix 16 Pcs", price: 650, descriptionAr: "6 فخذ + 2 دبوس + 8 ستربس + 8 كاتشب + بطاطس + 6 ثومية + 4 ميني ريزو + كولا + 8 عيش" },
      { id: "fx-20", nameAr: "وجبة ميكس 20 قطعة", nameEn: "Family Mix 20 Pcs", price: 900, descriptionAr: "6 فخذ + 4 دبوس + 10 ستربس + 10 كاتشب + بطاطس + 6 ثومية + 5 ميني ريزو + كولا + 10 عيش" },
    ],
  },
  {
    id: "cat-strips-meals",
    nameAr: "وجبات الاستربس",
    nameEn: "Strips Meals",
    items: [
      { id: "st-3", nameAr: "وجبة 3 استربس", nameEn: "3 Strips Meal", price: 160, descriptionAr: "3 قطع استربس + ثومية + عيش + بطاطس" },
      { id: "st-5", nameAr: "وجبة 5 استربس", nameEn: "5 Strips Meal", price: 220, descriptionAr: "5 قطع استربس + ثومية + 2 عيش + بطاطس" },
    ],
  },
  {
    id: "cat-kids",
    nameAr: "وجبات أطفال",
    nameEn: "Kids Meal",
    items: [
      { id: "kd-strips", nameAr: "وجبة استربس", nameEn: "Kids Strips Meal", price: 125, descriptionAr: "2 قطعة استربس + بطاطس + عيش + كاتشب + لعبة" },
      { id: "kd-drumstick", nameAr: "وجبة دبوس", nameEn: "Kids Drumstick Meal", price: 125, descriptionAr: "قطعة دبوس + بطاطس + عيش + كاتشب + لعبة" },
      { id: "kd-simba", nameAr: "وجبة سيمبا", nameEn: "Kids Simba Meal", price: 125, descriptionAr: "ساندويتش سيمبا + بطاطس + كاتشب + لعبة" },
    ],
  },
  {
    id: "cat-rizo",
    nameAr: "ريزو",
    nameEn: "Rizo",
    items: [
      { id: "rz-plain", nameAr: "ريزو سادة", nameEn: "Plain Rizo", price: 25, sizes: [{ name: "صغير", price: 25 }, { name: "كبير", price: 55 }] },
      { id: "rz-strips", nameAr: "ريزو ستربس", nameEn: "Strips Rizo", price: 95 },
    ],
  },
  {
    id: "cat-fatta",
    nameAr: "الفتات",
    nameEn: "Fatta",
    items: [
      { id: "ft-ranch", nameAr: "بسمتيو رانش", nameEn: "Basmatio Ranch", price: 120 },
      { id: "ft-cheddar", nameAr: "بسمتيو شيدر", nameEn: "Basmatio Cheddar", price: 120 },
      { id: "ft-bbq", nameAr: "بسمتيو باربكيو", nameEn: "Basmatio BBQ", price: 120 },
    ],
  },
  {
    id: "cat-fries",
    nameAr: "البطاطس",
    nameEn: "Fries",
    items: [
      { id: "fr-plain", nameAr: "بطاطس سادة", nameEn: "Plain Fries", price: 40 },
      { id: "fr-cheddar", nameAr: "بطاطس شيدر", nameEn: "Cheddar Fries", price: 60 },
      { id: "fr-bbq", nameAr: "بطاطس باربكيو", nameEn: "BBQ Fries", price: 65 },
      { id: "fr-nachos", nameAr: "بطاطس ناتشوز", nameEn: "Nachos Fries", price: 70 },
      { id: "fr-jalapeno", nameAr: "بطاطس تشيكن هالبينو", nameEn: "Chicken Jalapeno Fries", price: 95 },
    ],
  },
  {
    id: "cat-drinks",
    nameAr: "مشروبات",
    nameEn: "Drinks",
    items: [
      { id: "dr-v-cola", nameAr: "V Cola", nameEn: "V Cola", price: 25 },
      { id: "dr-big-cola", nameAr: "Big Cola", nameEn: "Big Cola", price: 15, sizes: [{ name: "عادي", price: 15 }, { name: "كبير", price: 20 }] },
      { id: "dr-juice", nameAr: "عصير", nameEn: "Juice", price: 45 },
    ],
  },
  {
    id: "cat-extras",
    nameAr: "إضافات",
    nameEn: "Extras",
    items: [
      { id: "ex-piece", nameAr: "قطعة بروست (فخذ / دبوس)", nameEn: "Broast Piece", price: 45 },
      { id: "ex-strip", nameAr: "قطعة استربس", nameEn: "Strip Piece", price: 30 },
      { id: "ex-bread", nameAr: "قطعة خبز", nameEn: "Bread", price: 5 },
      { id: "ex-garlic", nameAr: "ثومية", nameEn: "Garlic Sauce", price: 15 },
      { id: "ex-coleslaw", nameAr: "كولسلو", nameEn: "Coleslaw", price: 20 },
      { id: "ex-sauces", nameAr: "صوصات", nameEn: "Sauces", price: 20 },
      { id: "ex-combo", nameAr: "إضافة كومبو للساندوتش", nameEn: "Sandwich Combo Add-on", price: 35 },
    ],
  },
];
