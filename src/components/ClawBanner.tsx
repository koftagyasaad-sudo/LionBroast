import Link from "next/link";
import { BadgePercent, Bike, Crown, Star, UtensilsCrossed } from "lucide-react";
import VipPassButton from "@/components/VipPassButton";
import Reveal from "@/components/motion/Reveal";
import { stripEmoji } from "@/lib/text";

/** One tapered, slightly curved gash. Starts wide outside the edge and narrows to a point inside. */
function gash(x1: number, y1: number, x2: number, y2: number, bend: number, w: number) {
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2 + bend;
  return `M${x1} ${y1 - w / 2} Q${cx} ${cy - w * 0.32} ${x2} ${y2} Q${cx} ${cy + w * 0.32} ${x1} ${y1 + w / 2} Z`;
}

// viewBox 1000 x 400, stretched over the banner
const LEFT = [
  gash(-20, 62, 175, 118, -10, 30),
  gash(-20, 148, 190, 196, -8, 36),
  gash(-20, 234, 182, 270, -6, 32),
  gash(-20, 312, 150, 336, -4, 22),
];
const RIGHT = [
  gash(1020, 84, 830, 40, 8, 26),
  gash(1020, 168, 812, 120, 8, 34),
  gash(1020, 252, 820, 210, 6, 32),
  gash(1020, 330, 852, 300, 4, 22),
];
const ALL = [...LEFT, ...RIGHT];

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
    <section className="px-3 py-8 md:px-6" dir="rtl">
      <Reveal>
        <div className="mx-auto max-w-6xl drop-shadow-[0_24px_30px_rgba(120,50,0,0.18)] dark:drop-shadow-[0_30px_36px_rgba(170,60,0,0.45)]">
          <div
            className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#fffaf3] via-[#ffeedb] to-[#ffdfc0] text-[#2a1203] dark:from-[#3a1304] dark:via-[#2a0d03] dark:to-[#150702] dark:text-white"
            style={{ WebkitMaskImage: MASK_URL, maskImage: MASK_URL, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}
          >
            {/* fire glow from the bottom + warm light from the top corner */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-[radial-gradient(ellipse_at_50%_110%,rgba(255,150,60,0.35),rgba(255,106,0,0)_70%)] dark:bg-[radial-gradient(ellipse_at_50%_110%,rgba(255,106,0,0.55),rgba(255,106,0,0)_70%)]" />
            <div className="pointer-events-none absolute -top-24 start-1/4 size-80 rounded-full bg-amber-400/15 blur-3xl" />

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
              <g className="dark:hidden">
                <g filter="url(#claw-blur)" fill="none" stroke="rgba(60,20,4,0.35)" strokeWidth="22">
                  {ALL.map((d) => (
                    <path key={`ls${d}`} d={d} />
                  ))}
                </g>
                <g filter="url(#claw-r)" fill="none">
                  {ALL.map((d) => (
                    <path key={`lk${d}`} d={d} stroke="rgba(48,16,2,0.95)" strokeWidth="5" />
                  ))}
                  {ALL.map((d) => (
                    <path key={`lh${d}`} d={d} stroke="rgba(120,50,10,0.6)" strokeWidth="1.5" transform="translate(0 -4)" />
                  ))}
                </g>
              </g>
              <g className="hidden dark:block">
              <g filter="url(#claw-blur)" fill="none" stroke="rgba(255,106,0,0.75)" strokeWidth="24">
                  {ALL.map((d) => (
                    <path key={`s${d}`} d={d} />
                  ))}
                </g>
                <g filter="url(#claw-r)" fill="none">
                  {ALL.map((d) => (
                    <path key={`k${d}`} d={d} stroke="rgba(255,150,40,0.95)" strokeWidth="5" />
                  ))}
                  {ALL.map((d) => (
                    <path key={`h${d}`} d={d} stroke="rgba(255,226,170,0.85)" strokeWidth="1.5" transform="translate(0 -4)" />
                  ))}
                </g>
              </g>
            </svg>

            <div className="relative z-10 mx-auto max-w-2xl space-y-4 px-[17%] py-10 text-center md:px-6 md:py-14">
              <div className="mx-auto grid size-14 place-items-center rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 text-[#4a1604] shadow-[0_0_34px_rgba(251,191,36,0.55)] ring-2 ring-amber-100/60 md:size-16">
                <Crown className="size-7 md:size-8" strokeWidth={2} />
              </div>
              <span className="inline-flex items-center rounded-full border border-[#4a1604]/40 bg-[#4a1604]/5 px-4 py-1.5 text-[11px] font-extrabold tracking-wide text-[#4a1604] dark:border-amber-300/50 dark:bg-amber-300/10 dark:text-amber-200 md:text-xs">
                {badge}
              </span>
              <h2 className="heading text-xl text-[#2a1203] dark:text-white dark:[text-shadow:0_4px_28px_rgba(255,106,0,0.55)] sm:text-3xl md:text-4xl">{title}</h2>
              <p className="text-xs font-medium leading-relaxed text-[#2a1203]/80 dark:text-white/80 sm:text-sm md:text-base">{sub}</p>

              <ul className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-bold text-[#2a1203] dark:text-white/90 md:text-xs">
                {[
                  { Icon: BadgePercent, text: "خصم على أول طلب" },
                  { Icon: Star, text: "نقاط ولاء على كل طلب" },
                  { Icon: Bike, text: "توصيل سريع لحد بيتك" },
                ].map(({ Icon, text }) => (
                  <li key={text} className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 ring-1 ring-[#4a1604]/20 dark:bg-white/10 dark:ring-white/20">
                    <Icon className="size-3.5 text-brand-600 dark:text-amber-300" strokeWidth={2} />
                    {text}
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link href={link} className="btn btn-primary btn-lg shadow-[0_14px_34px_-10px_rgba(255,106,0,0.9)]">
                  <UtensilsCrossed className="size-4" strokeWidth={1.9} />
                  {btn}
                </Link>
                <VipPassButton className="btn btn-lg border border-[#4a1604]/40 bg-white/70 text-[#4a1604] hover:bg-white dark:btn-glass-dark dark:border-amber-300/50 dark:bg-transparent dark:text-amber-100" />
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
