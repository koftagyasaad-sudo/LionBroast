
/** Fixed, static layered backdrop (kept still so the glass panels above it scroll smoothly): colour aurora, fine dot grid and film grain. */
export default function SiteBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-bg">
      {/* aurora blobs */}
      <div className="hidden dark:block absolute -end-[12%] -top-[18%] size-[46rem] rounded-full bg-[radial-gradient(closest-side,rgba(255,106,0,0.22),transparent)] dark:bg-[radial-gradient(closest-side,rgba(255,106,0,0.32),transparent)]" />
      <div className="hidden dark:block absolute -start-[14%] top-[22%] size-[40rem] rounded-full bg-[radial-gradient(closest-side,rgba(255,176,102,0.26),transparent)] dark:bg-[radial-gradient(closest-side,rgba(255,140,40,0.22),transparent)]" />
      <div className="hidden dark:block absolute -bottom-[16%] end-[8%] size-[44rem] rounded-full bg-[radial-gradient(closest-side,rgba(255,84,40,0.16),transparent)] dark:bg-[radial-gradient(closest-side,rgba(255,84,40,0.22),transparent)]" />
      <div className="hidden dark:block absolute start-[28%] top-[8%] size-[26rem] rounded-full bg-[radial-gradient(closest-side,rgba(255,214,150,0.3),transparent)] dark:opacity-30" />

      {/* fine dot grid, fading toward the edges */}
      <div
        className="absolute inset-0 opacity-70 dark:opacity-30"
        style={{
          backgroundImage: "radial-gradient(rgba(150,110,80,0.2) 1.1px, transparent 1.5px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* film grain */}
      <div
        className="absolute inset-0 opacity-0 mix-blend-multiply dark:opacity-[0.12] dark:mix-blend-screen"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />
    </div>
  );
}
