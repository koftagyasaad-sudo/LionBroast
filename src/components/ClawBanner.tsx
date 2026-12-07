import Link from "next/link";
import { BadgePercent, Bike, Crown, Star, UtensilsCrossed } from "lucide-react";
import VipPassButton from "@/components/VipPassButton";
import Reveal from "@/components/motion/Reveal";
import { stripEmoji } from "@/lib/text";

/** One tapered, slightly curved gash. Starts wide outside the edge and narrows to a point inside. */
function gash(x1: number, y1: number, x2: number, y2: number, bend: number, w: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const mx = (x1 + x2) / 2 + nx * bend;
  const my = (y1 + y2) / 2 + ny * bend;
  const a = [x1 + (nx * w) / 2, y1 + (ny * w) / 2];
  const b = [x1 - (nx * w) / 2, y1 - (ny * w) / 2];
  const c1 = [mx + nx * w * 0.3, my + ny * w * 0.3];
  const c2 = [mx - nx * w * 0.3, my - ny * w * 0.3];
  return `M${a[0]} ${a[1]} Q${c1[0]} ${c1[1]} ${x2} ${y2} Q${c2[0]} ${c2[1]} ${b[0]} ${b[1]} Z`;
}

// viewBox 1000 x 400, stretched over the banner: claws rip in from the top edge and from the bottom edge
const TOP = [
  gash(70, -20, 110, 52, 4, 30),
  gash(260, -20, 320, 62, -4, 36),
  gash(470, -20, 520, 48, 4, 28),
  gash(690, -20, 760, 66, -4, 36),
  gash(880, -20, 920, 50, 4, 28),
];
const BOTTOM = [
  gash(120, 420, 170, 350, -4, 30),
  gash(330, 420, 390, 338, 4, 36),
  gash(540, 420, 590, 352, -4, 28),
  gash(740, 420, 810, 336, 4, 36),
  gash(930, 420, 960, 352, -4, 26),
];
const ALL = [...TOP, ...BOTTOM];

const ROUGH = `<filter id='r' x='-10%' y='-10%' width='120%' height='120%'><feTurbulence type='fractalNoise' baseFrequency='0.09' numOctaves='2' seed='4' result='n'/><feDisplacementMap in='SourceGraphic' in2='n' scale='9' xChannelSelector='R' yChannelSelector='G'/></filter>`;

const MASK_SVG = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 400' preserveAspectRatio='none'><defs>${ROUGH}<mask id='m'><rect width='1000' height='400' fill='white'/><g fill='black' filter='url(#r)'>${ALL.map((d) => `<path d='${d}'/>`).join("")}</g></mask></defs><rect width='1000' height='400' fill='black' mask='url(#m)'/></svg>`;
const MASK_URL = `url("data:image/svg+xml;utf8,${encodeURIComponent(MASK_SVG)}")`;

/** VIP banner that looks ripped open by a lion's claws on both sides. Texts come from the dashboard. */
export default function ClawBanner({ settings }: { settings: Record<string, any> }) {
  const badge = stripEmoji(settings.promoBadgeAr || settings.promo_badge_ar || "عروض ومميزات بروست الأسد VIP");
  const title = stripEmoji(settings.promoTitleAr || settings.promo_title_ar || "أكبر قطعة بروست في دسوق.. قرمشة وتتبيلة ملهاش زي!");
  const sub = stripEmoji(
    settings.promoSubtitleAr ||
      settings.promo_subtitle_ar ||
      "اطلب دلوقتي من المنيو واستمتع بأقوى عروض التوفير العائلية والفردية، توصيل سريع وسخن لحد باب بيتك في دسوق وجميع القرى المجاورة.",
  );
  const btn = stripEmoji(settings.promoBtnTextAr || settings.promo_btn_text_ar || "اطلب الآن");
  const link = String(settings.promoBtnLink || settings.promo_btn_link || "/menu");

  return (
    <section className="py-8 md:px-6" dir="rtl">
      <Reveal>
        <div className="mx-auto max-w-6xl drop-shadow-[0_26px_34px_rgba(170,60,0,0.4)]">
          <div
            className="relative overflow-hidden bg-gradient-to-b from-[#FFA63F] via-[#FF6A00] to-[#B83A00] text-white md:rounded-[2rem]"
            style={{ WebkitMaskImage: MASK_URL, maskImage: MASK_URL, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-[radial-gradient(ellipse_at_50%_-10%,rgba(255,236,190,0.55),rgba(255,236,190,0)_65%)]" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[radial-gradient(ellipse_at_50%_120%,rgba(90,20,0,0.5),rgba(90,20,0,0)_70%)]" />

            {/* glowing, torn rims around each claw mark */}
            <svg aria-hidden viewBox="0 0 1000 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full">
              <defs>
                <filter id="claw-r" x="-10%" y="-10%" width="120%" height="120%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" result="n" />
                  <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" />
                </filter>
                <filter id="claw-blur">
                  <feGaussianBlur stdDeviation="7" />
                </filter>
              </defs>
              <g filter="url(#claw-blur)" fill="none" stroke="rgba(70,20,0,0.5)" strokeWidth="20">
                {ALL.map((d) => (
                  <path key={`s${d}`} d={d} />
                ))}
              </g>
              <g filter="url(#claw-r)" fill="none">
                {ALL.map((d) => (
                  <path key={`k${d}`} d={d} stroke="rgba(110,35,0,0.95)" strokeWidth="5" />
                ))}
                {ALL.map((d) => (
                  <path key={`h${d}`} d={d} stroke="rgba(255,214,150,0.9)" strokeWidth="1.8" transform="translate(0 -3)" />
                ))}
              </g>
            </svg>

            <div className="relative z-10 mx-auto max-w-2xl space-y-4 px-6 py-24 text-center md:py-24">
              <div className="mx-auto grid size-14 place-items-center rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 text-[#4a1604] shadow-[0_8px_24px_rgba(90,20,0,0.45)] ring-2 ring-amber-100/70 md:size-16">
                <Crown className="size-7 md:size-8" strokeWidth={2} />
              </div>
              <span className="inline-flex items-center rounded-full border border-white/60 bg-white/15 px-4 py-1.5 text-[11px] font-extrabold tracking-wide text-white md:text-xs">
                {badge}
              </span>
              <h2 className="heading text-xl text-white [text-shadow:0_3px_18px_rgba(90,20,0,0.55)] sm:text-3xl md:text-4xl">{title}</h2>
              <p className="text-xs font-medium leading-relaxed text-white/90 sm:text-sm md:text-base">{sub}</p>

              <ul className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-bold text-white md:text-xs">
                {[
                  { Icon: BadgePercent, text: "خصم على أول طلب" },
                  { Icon: Star, text: "نقاط ولاء على كل طلب" },
                  { Icon: Bike, text: "توصيل سريع لحد بيتك" },
                ].map(({ Icon, text }) => (
                  <li key={text} className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 ring-1 ring-white/40">
                    <Icon className="size-3.5 text-amber-200" strokeWidth={2} />
                    {text}
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link href={link} className="btn btn-lg bg-white text-[#B83A00] shadow-[0_14px_30px_-10px_rgba(90,20,0,0.7)] hover:bg-amber-50">
                  <UtensilsCrossed className="size-4" strokeWidth={1.9} />
                  {btn}
                </Link>
                <VipPassButton className="btn btn-lg border border-white/70 bg-white/10 text-white hover:bg-white/20" />
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
