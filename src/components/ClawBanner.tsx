import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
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
        <div className="mx-auto max-w-6xl drop-shadow-[0_30px_36px_rgba(170,60,0,0.45)]">
          <div
            className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 text-white"
            style={{ WebkitMaskImage: MASK_URL, maskImage: MASK_URL, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}
          >
            {/* torn, darkened rims around each gash */}
            <svg aria-hidden viewBox="0 0 1000 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full">
              <defs>
                <filter id="claw-r" x="-10%" y="-10%" width="120%" height="120%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" result="n" />
                  <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" />
                </filter>
                <filter id="claw-blur">
                  <feGaussianBlur stdDeviation="6" />
                </filter>
              </defs>
              <g filter="url(#claw-blur)" fill="none" stroke="rgba(70,14,0,0.55)" strokeWidth="22">
                {ALL.map((d) => (
                  <path key={`s${d}`} d={d} />
                ))}
              </g>
              <g filter="url(#claw-r)" fill="none">
                {ALL.map((d) => (
                  <path key={`k${d}`} d={d} stroke="rgba(60,10,0,0.85)" strokeWidth="7" />
                ))}
                {ALL.map((d) => (
                  <path key={`h${d}`} d={d} stroke="rgba(255,214,170,0.55)" strokeWidth="1.6" transform="translate(0 -5)" />
                ))}
              </g>
            </svg>
            {/* sheen */}
            <div className="pointer-events-none absolute -top-24 start-1/3 size-80 rounded-full bg-white/15 blur-3xl" />

            <div className="relative z-10 mx-auto max-w-2xl space-y-4 px-[17%] py-10 text-center md:px-6 md:py-14">
              <span className="inline-flex items-center rounded-full border border-white/30 bg-white/15 px-4 py-1.5 text-[11px] font-bold backdrop-blur md:text-xs">
                {badge}
              </span>
              <h2 className="heading text-xl sm:text-3xl md:text-4xl">{title}</h2>
              <p className="text-xs font-medium leading-relaxed text-white/90 sm:text-sm md:text-base">{sub}</p>
              <Link href={link} className="btn btn-lg bg-white text-brand-700 shadow-lg hover:bg-brand-50">
                <UtensilsCrossed className="size-4" strokeWidth={1.9} />
                {btn}
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
