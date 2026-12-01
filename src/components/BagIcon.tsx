/** Shopping basket glyph (woven basket with a handle), inherits currentColor. */
export default function BagIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M7.5 9.5 10.6 3.8M16.5 9.5 13.4 3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M3.2 9.5h17.6c.5 0 .9.5.8 1l-1.7 7.8a2.6 2.6 0 0 1-2.5 2.1H6.6a2.6 2.6 0 0 1-2.5-2.1l-1.7-7.8c-.1-.5.3-1 .8-1Z"
        fill="currentColor"
        fillOpacity=".18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M9 13v4M12 13v4M15 13v4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
