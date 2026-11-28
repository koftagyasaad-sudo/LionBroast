"use client";

import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useRef } from "react";
import { LAYERS, ORDER, type LayerKey } from "@/components/food/Ingredients";

const LABELS: Record<LayerKey, string> = {
  topBun: "عيش طازج",
  sauce: "صوص الأسد السري",
  tomato: "طماطم طازجة",
  lettuce: "خس مقرمش",
  cheese: "جبنة ذائبة",
  chicken: "دجاج بروست مقرمش",
  bottomBun: "عيش محمّص",
};

const SCALE = 0.95;

function Layer({
  k,
  index,
  progress,
  reduce,
}: {
  k: LayerKey;
  index: number;
  progress: MotionValue<number>;
  reduce: boolean;
}) {
  const mid = (ORDER.length - 1) / 2;
  const { h, node } = LAYERS[k];

  // Assembled: layers overlap slightly. Exploded: they spread out and drift/rotate.
  const spread = reduce ? 0 : (index - mid) * 40;
  const y = useTransform(progress, [0, 0.12, 0.8], [-260 + index * 24, 0, spread]);
  const x = useTransform(progress, [0.12, 0.8], [0, reduce ? 0 : (index % 2 ? 1 : -1) * 22]);
  const rotate = useTransform(progress, [0.12, 0.8], [0, reduce ? 0 : (index % 2 ? 1 : -1) * 3.5]);
  const opacity = useTransform(progress, [0, 0.1], [0, 1]);
  const labelOpacity = useTransform(progress, [0.45 + index * 0.03, 0.62 + index * 0.03], [0, 1]);
  const labelX = useTransform(progress, [0.45, 0.7], [-12, 0]);

  return (
    <motion.div
      style={{ y, x, rotate, opacity, height: h * SCALE, marginTop: index === 0 ? 0 : -10 }}
      className="relative w-[230px] sm:w-[300px] md:w-[340px]"
    >
      <div className="drop-shadow-[0_14px_14px_rgba(120,50,0,0.28)]">{node}</div>
      <motion.div
        style={{ opacity: labelOpacity, x: labelX }}
        className="glass absolute start-full top-1/2 ms-2 flex -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold sm:ms-4 sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-xs"
      >
        <span className="size-1.5 rounded-full bg-brand-500" />
        {LABELS[k]}
      </motion.div>
    </motion.div>
  );
}

/** Sticky scroll-scrubbed sandwich: assembles, then pulls apart layer by layer. */
export default function ExplodedSandwich() {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  const glow = useTransform(progress, [0, 1], [0.5, 1]);

  return (
    <div ref={ref} className="relative h-[230vh] md:h-[260vh]">
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
        <motion.div
          style={{ opacity: glow }}
          className="pointer-events-none absolute left-1/2 top-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-brand-300/60 to-brand-500/20 blur-3xl"
        />

        <div className="relative flex items-center">
          <div className="flex origin-center translate-x-12 scale-[0.88] flex-col items-center pt-14 sm:translate-x-0 md:scale-100 md:pt-10">
            {ORDER.map((k, i) => (
              <Layer key={k} k={k} index={i} progress={progress} reduce={reduce} />
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}
