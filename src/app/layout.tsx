import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import IntroLoader from "@/components/IntroLoader";
import TimedOffer from "@/components/TimedOffer";
import ClientBoot from "@/components/ClientBoot";
import ClickFeedback from "@/components/ClickFeedback";
import Toaster from "@/components/Toaster";
import ScrollProgress from "@/components/motion/ScrollProgress";
import SiteBackground from "@/components/motion/SiteBackground";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "بروست الأسد | Broast El-Assad — طعم يليق بالأسود",
    template: "%s | بروست الأسد دسوق",
  },
  description:
    "بروست الأسد — أكرسبي بروست في دسوق. دجاج طازج يومياً، تتبيلة سرية من 1998، وتوصيل سريع لحد باب البيت. Egyptian crispy broast, pressure-fried fresh, delivered hot.",
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/img/icon-192.png", apple: "/img/icon-512.png" },
  openGraph: {
    title: "بروست الأسد | Broast El-Assad",
    description: "طعم يليق بالأسود — A Taste Fit for Lions",
    locale: "ar_EG",
    type: "website",
    siteName: "بروست الأسد",
    images: [{ url: "/img/og.jpg", width: 1200, height: 630, alt: "بروست الأسد - دسوق" }],
  },
  twitter: { card: "summary_large_image", images: ["/img/og.jpg"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#120B06" },
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        {/* Apply the saved theme before first paint (default: light). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(sessionStorage.getItem('intro-seen'))document.documentElement.classList.add('no-intro')}catch(e){}try{var s=JSON.parse(localStorage.getItem('broast-asad-store')||'{}');if(s&&s.state&&s.state.theme==='dark'){document.documentElement.classList.add('dark')}}catch(e){}",
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@200;300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-bg font-sans text-ink antialiased">
        <IntroLoader />
        <SiteBackground />
        <ClientBoot />
        <ClickFeedback />
        <ScrollProgress />
        {children}
        <Toaster />
        <TimedOffer />
      </body>
    </html>
  );
}
