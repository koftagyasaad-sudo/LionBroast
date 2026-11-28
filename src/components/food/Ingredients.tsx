import type { ReactNode } from "react";

/**
 * Hand-built SVG ingredient layers (no external assets) used by the exploding
 * sandwich and the floating hero accents. Warm palette to match the brand.
 */
export type LayerKey = "topBun" | "sauce" | "tomato" | "lettuce" | "cheese" | "chicken" | "bottomBun";

const wrap = (vb: string, children: ReactNode) => (
  <svg viewBox={vb} className="block h-full w-full overflow-visible" aria-hidden>
    {children}
  </svg>
);

export const LAYERS: Record<LayerKey, { vb: string; h: number; node: ReactNode }> = {
  topBun: {
    vb: "0 0 320 110",
    h: 110,
    node: wrap(
      "0 0 320 110",
      <>
        <defs>
          <linearGradient id="bunTop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc46b" />
            <stop offset="0.55" stopColor="#f08a24" />
            <stop offset="1" stopColor="#c2621a" />
          </linearGradient>
        </defs>
        <path d="M10 100 C10 30 70 4 160 4 C250 4 310 30 310 100 C310 108 300 110 290 110 L30 110 C20 110 10 108 10 100Z" fill="url(#bunTop)" />
        <path d="M40 60 C60 28 110 16 160 16" stroke="#ffe2a8" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.55" />
        {[
          [110, 36, -20], [160, 28, 8], [210, 38, 24], [135, 60, 12], [190, 62, -12], [85, 66, 30], [235, 68, -28],
        ].map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx="9" ry="4.5" fill="#fff1cf" transform={`rotate(${r} ${x} ${y})`} />
        ))}
      </>,
    ),
  },
  sauce: {
    vb: "0 0 320 60",
    h: 60,
    node: wrap(
      "0 0 320 60",
      <>
        <defs>
          <linearGradient id="sauceG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff5a1f" />
            <stop offset="1" stopColor="#c62d0b" />
          </linearGradient>
        </defs>
        <path d="M14 18 C60 6 110 22 160 14 C210 6 270 22 306 14 L306 30 C290 34 286 52 272 52 C258 52 262 34 244 34 C228 34 232 46 216 46 C200 46 206 30 186 30 C166 30 172 54 152 54 C132 54 140 32 118 32 C98 32 104 48 88 48 C72 48 76 30 56 30 C40 30 34 38 14 32Z" fill="url(#sauceG)" />
        <path d="M40 18 C80 12 120 22 160 18" stroke="#ff9a6a" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.7" />
      </>,
    ),
  },
  tomato: {
    vb: "0 0 320 56",
    h: 56,
    node: wrap(
      "0 0 320 56",
      <>
        <defs>
          <radialGradient id="tomG" cx="0.5" cy="0.4" r="0.7">
            <stop offset="0" stopColor="#ff6b4a" />
            <stop offset="1" stopColor="#d4220f" />
          </radialGradient>
        </defs>
        {[48, 130, 212, 280].map((x, i) => (
          <g key={i}>
            <ellipse cx={x} cy="28" rx="46" ry="22" fill="url(#tomG)" />
            <ellipse cx={x} cy="28" rx="30" ry="12" fill="#ff9a86" opacity="0.55" />
            <circle cx={x - 10} cy="26" r="2.5" fill="#fff1c9" />
            <circle cx={x + 8} cy="30" r="2.5" fill="#fff1c9" />
          </g>
        ))}
      </>,
    ),
  },
  lettuce: {
    vb: "0 0 340 70",
    h: 70,
    node: wrap(
      "0 0 340 70",
      <>
        <defs>
          <linearGradient id="letG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9be25a" />
            <stop offset="1" stopColor="#4a9a22" />
          </linearGradient>
        </defs>
        <path d="M4 40 C14 22 26 46 40 28 C54 10 66 44 82 26 C98 8 108 46 126 26 C142 8 152 46 170 26 C188 8 198 46 216 26 C234 8 244 46 262 26 C280 8 292 44 306 28 C320 12 330 36 336 40 C330 62 300 66 260 62 C200 68 140 64 80 64 C40 64 10 62 4 40Z" fill="url(#letG)" />
        <path d="M20 40 C60 34 100 46 150 38 C200 32 250 46 320 38" stroke="#d6f7a6" strokeWidth="3" fill="none" opacity="0.7" />
      </>,
    ),
  },
  cheese: {
    vb: "0 0 320 70",
    h: 70,
    node: wrap(
      "0 0 320 70",
      <>
        <defs>
          <linearGradient id="chG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffd24a" />
            <stop offset="1" stopColor="#f5a10c" />
          </linearGradient>
        </defs>
        <path d="M6 14 L314 14 L314 30 C300 32 296 62 282 62 C268 62 270 32 252 32 L70 32 C58 32 54 52 42 52 C30 52 32 32 6 30Z" fill="url(#chG)" />
        <path d="M18 20 L300 20" stroke="#fff0a8" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      </>,
    ),
  },
  chicken: {
    vb: "0 0 320 100",
    h: 100,
    node: wrap(
      "0 0 320 100",
      <>
        <defs>
          <linearGradient id="chkG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e9a23b" />
            <stop offset="1" stopColor="#a8571a" />
          </linearGradient>
        </defs>
        <path d="M8 56 C8 22 60 8 160 8 C260 8 312 22 312 56 C312 86 262 96 160 96 C58 96 8 86 8 56Z" fill="url(#chkG)" />
        {Array.from({ length: 26 }).map((_, i) => {
          const x = 24 + ((i * 37) % 270);
          const y = 18 + ((i * 53) % 64);
          return <circle key={i} cx={x} cy={y} r={3 + (i % 3)} fill={i % 2 ? "#ffd58a" : "#8a3f10"} opacity="0.75" />;
        })}
        <path d="M28 36 C70 18 140 14 220 20" stroke="#ffe0a3" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.5" />
      </>,
    ),
  },
  bottomBun: {
    vb: "0 0 320 64",
    h: 64,
    node: wrap(
      "0 0 320 64",
      <>
        <defs>
          <linearGradient id="bunBot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6a43a" />
            <stop offset="1" stopColor="#b9581a" />
          </linearGradient>
        </defs>
        <path d="M10 6 L310 6 C312 40 300 62 270 62 L50 62 C20 62 8 40 10 6Z" fill="url(#bunBot)" />
        <path d="M30 18 L290 18" stroke="#ffd79a" strokeWidth="5" strokeLinecap="round" opacity="0.5" />
      </>,
    ),
  },
};

/** Stack order, top to bottom. */
export const ORDER: LayerKey[] = ["topBun", "sauce", "tomato", "lettuce", "cheese", "chicken", "bottomBun"];

/* ---------- floating accents for the hero ---------- */
export function TomatoSlice({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <radialGradient id="tsG" cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#ff8a6b" />
          <stop offset="1" stopColor="#d4220f" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill="url(#tsG)" />
      <circle cx="50" cy="50" r="38" fill="none" stroke="#ffb7a3" strokeWidth="3" opacity="0.7" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="50" cy="32" rx="6" ry="12" fill="#ffd9cc" opacity="0.85" transform={`rotate(${a} 50 50)`} />
      ))}
    </svg>
  );
}

export function LeafPiece({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path d="M10 70 C6 30 40 8 92 10 C94 56 70 90 24 88 C18 86 12 80 10 70Z" fill="#6fbf3a" />
      <path d="M14 82 C40 56 62 36 88 14" stroke="#c9f09a" strokeWidth="3" fill="none" />
    </svg>
  );
}

export function ChiliPiece({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path d="M22 18 C40 8 70 30 78 62 C82 80 74 90 66 84 C54 70 30 52 18 34 C14 28 16 22 22 18Z" fill="#d62718" />
      <path d="M22 18 C18 10 24 4 32 6" stroke="#3f8a1e" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M30 26 C44 34 58 52 66 72" stroke="#ff7d6a" strokeWidth="3" fill="none" opacity="0.7" />
    </svg>
  );
}

export function SesameSeed({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 20" className={className} aria-hidden>
      <ellipse cx="20" cy="10" rx="17" ry="7" fill="#fff1cf" />
    </svg>
  );
}
