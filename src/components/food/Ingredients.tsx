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
