"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

export default function SectionHead({
  icon,
  kicker,
  title,
  sub,
}: {
  icon?: ReactNode;
  kicker: string;
  title: string;
  sub?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className="eyebrow">
        {icon}
        {kicker}
      </span>
      <h2 className="heading mt-4 max-w-xl text-3xl sm:text-4xl md:text-5xl">{title}</h2>
      {sub && <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-2 md:text-base">{sub}</p>}
    </motion.div>
  );
}
