/** Modern shopping-bag glyph (rounded bag + handle), inherits currentColor. */
export default function BagIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M8.2 8.5V7a3.8 3.8 0 0 1 7.6 0v1.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M5.4 8.2h13.2c.6 0 1.1.5 1.1 1.1l-.6 9.4a2.6 2.6 0 0 1-2.6 2.4H7.5a2.6 2.6 0 0 1-2.6-2.4l-.6-9.4c0-.6.5-1.1 1.1-1.1Z"
        fill="currentColor"
        fillOpacity=".18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M9 12.2a3 3 0 0 0 6 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
