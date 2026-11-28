"use client";

import { motion, useScroll, useSpring } from "framer-motion";

/** Thin orange progress bar pinned to the top that follows page scroll. */
export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX, transformOrigin: "var(--progress-origin, 100% 50%)" }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] bg-gradient-to-l from-brand-400 via-brand-500 to-brand-700"
    />
  );
}
