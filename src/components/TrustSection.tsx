import { Award, Bike, ChefHat, Clock, Flame, Heart, Leaf, ShieldCheck, Smile, Star, type LucideIcon } from "lucide-react";
import { resolveFeatureCards, resolveTrustPills } from "@/lib/trust-defaults";

const ICONS: Record<string, LucideIcon> = {
  clock: Clock,
  star: Star,
  shield: ShieldCheck,
  leaf: Leaf,
  chef: ChefHat,
  flame: Flame,
  bike: Bike,
  heart: Heart,
  award: Award,
  smile: Smile,
};

/** Small trust chips (feature cards + pills) shown side by side right under the moving text strip. Content comes from the dashboard. */
export default function TrustSection({ settings }: { settings: Record<string, any> }) {
  if (String(settings.trustEnabled ?? "true") === "false") return null;
  const pills = resolveTrustPills(settings.trustPills);
  const cards = resolveFeatureCards(settings.featureCards);
  if (!pills.length && !cards.length) return null;

  return (
    <section className="px-3 pb-1 pt-2 md:px-6" dir="rtl" aria-label="مميزاتنا">
      <ul className="mx-auto flex max-w-6xl flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap md:justify-center md:overflow-visible [&::-webkit-scrollbar]:hidden">
        {cards.map(({ icon, title, sub }, i) => {
          const Icon = ICONS[icon] ?? Star;
          return (
            <li
              key={`c${i}`}
              title={sub || undefined}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-brand-500/25 bg-brand-500/10 px-2.5 py-1 text-[10px] font-extrabold md:text-[11px] text-brand-700 dark:text-brand-300"
            >
              <Icon className="size-3 shrink-0" strokeWidth={2} />
              {title}
            </li>
          );
        })}
        {pills.map(({ icon, text }, i) => {
          const Icon = ICONS[icon] ?? Star;
          return (
            <li key={`p${i}`} className="glass inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold md:text-[11px] text-ink-2">
              <Icon className="size-3 shrink-0 text-brand-600" strokeWidth={1.9} />
              {text}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
