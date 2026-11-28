/** Small SVG accents that float around the hero food. */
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

/** Crispy fried-chicken drumstick for the hero. */
export function DrumstickPiece({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <radialGradient id="dsG" cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor="#ffc15a" />
          <stop offset="0.55" stopColor="#e8872a" />
          <stop offset="1" stopColor="#a84a10" />
        </radialGradient>
      </defs>
      <path d="M62 62 L84 84" stroke="#f7ead0" strokeWidth="8" strokeLinecap="round" />
      <circle cx="86" cy="80" r="6" fill="#f7ead0" />
      <circle cx="80" cy="88" r="6" fill="#f7ead0" />
      <path
        d="M14 52 C6 30 26 8 52 10 C78 12 92 34 80 56 C72 70 52 78 36 74 C26 72 18 64 14 52Z"
        fill="url(#dsG)"
      />
      <path d="M24 28 C32 18 48 14 60 18" stroke="#ffe3a3" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.75" />
      {[
        [30, 40], [44, 30], [58, 38], [38, 54], [54, 52], [66, 28], [26, 56], [70, 48],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 2 ? 2.2 : 3} fill="#8a3a0a" opacity="0.5" />
      ))}
    </svg>
  );
}
