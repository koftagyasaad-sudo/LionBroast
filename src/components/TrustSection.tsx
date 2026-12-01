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

/** Trust pills + feature cards, placed at the bottom of the homepage. Content comes from the dashboard. */
export default function TrustSection({ settings }: { settings: Record<string, any> }) {
  if (String(settings.trustEnabled ?? "true") === "false") return null;
  const pills = resolveTrustPills(settings.trustPills);
  const cards = resolveFeatureCards(settings.featureCards);
  if (!pills.length && !cards.length) return null;

  return (
    <section className="px-3 py-10 md:px-6" dir="rtl">
      <div className="mx-auto max-w-6xl space-y-5">
        {cards.length > 0 && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {cards.map(({ icon, title, sub }, i) => {
              const Icon = ICONS[icon] ?? Star;
              return (
                <div key={i} className="glass flex items-center gap-3 rounded-3xl p-3.5">
                  <span className="icon-tile shrink-0">
                    <Icon className="size-[18px]" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-extrabold md:text-sm">{title}</div>
                    {sub && <div className="truncate text-[10px] text-ink-2 md:text-xs">{sub}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {pills.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2.5 text-xs font-semibold">
            {pills.map(({ icon, text }, i) => {
              const Icon = ICONS[icon] ?? Star;
              return (
                <span key={i} className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-ink-2">
                  <Icon className="size-3.5 text-brand-600" strokeWidth={1.9} />
                  {text}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
