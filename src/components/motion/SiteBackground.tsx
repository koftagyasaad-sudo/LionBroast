"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

/** Fixed, layered backdrop: drifting colour aurora, fine dot grid and film grain. */
export default function SiteBackground() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const y1 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -220]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 260]);
  const y3 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -120]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-bg">
      {/* aurora blobs */}
      <motion.div style={{ y: y1 }} className="absolute -end-[12%] -top-[18%] size-[46rem] rounded-full bg-[radial-gradient(closest-side,rgba(255,106,0,0.42),transparent)] blur-3xl animate-[drift_26s_ease-in-out_infinite] dark:bg-[radial-gradient(closest-side,rgba(255,106,0,0.32),transparent)]" />
      <motion.div style={{ y: y2 }} className="absolute -start-[14%] top-[22%] size-[40rem] rounded-full bg-[radial-gradient(closest-side,rgba(255,176,102,0.5),transparent)] blur-3xl animate-[drift_32s_ease-in-out_infinite_reverse] dark:bg-[radial-gradient(closest-side,rgba(255,140,40,0.22),transparent)]" />
      <motion.div style={{ y: y3 }} className="absolute -bottom-[16%] end-[8%] size-[44rem] rounded-full bg-[radial-gradient(closest-side,rgba(255,84,40,0.3),transparent)] blur-3xl animate-[drift_30s_ease-in-out_infinite] dark:bg-[radial-gradient(closest-side,rgba(255,84,40,0.22),transparent)]" />
      <div className="absolute start-[28%] top-[8%] size-[26rem] rounded-full bg-[radial-gradient(closest-side,rgba(255,214,150,0.55),transparent)] blur-3xl animate-[drift_22s_ease-in-out_infinite_reverse] dark:opacity-30" />

      {/* fine dot grid, fading toward the edges */}
      <div
        className="absolute inset-0 opacity-[0.55] dark:opacity-30"
        style={{
          backgroundImage: "radial-gradient(rgba(214,90,0,0.28) 1px, transparent 1.4px)",
          backgroundSize: "26px 26px",
          maskImage: "radial-gradient(ellipse 80% 70% at 50% 40%, #000 20%, transparent 78%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 50% 40%, #000 20%, transparent 78%)",
        }}
      />

      {/* film grain */}
      <div
        className="absolute inset-0 opacity-[0.07] mix-blend-multiply dark:opacity-[0.12] dark:mix-blend-screen"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />
    </div>
  );
}
