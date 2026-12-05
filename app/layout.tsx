import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { CursorBubble } from "@/components/CursorBubble";
import { ServiceWorker } from "@/components/ServiceWorker";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "CINEVERSE 3D — Book the big screen",
    template: "%s · CINEVERSE 3D",
  },
  description:
    "Pick your movie, walk into a 3D theatre and choose your seat in real time. Trailers on the big screen, current shows and instant tickets.",
  keywords: ["3D movie tickets", "cinema booking", "movie tickets", "IMAX 3D"],
  applicationName: "CINEVERSE 3D",
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: "CINEVERSE 3D",
    title: "CINEVERSE 3D — Book the big screen",
    description:
      "Step into a live 3D theatre, pick your exact seat and get an instant QR ticket.",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "CINEVERSE 3D — Book the big screen",
    description:
      "A 3D auditorium in your browser. Pick a seat, watch the trailer, get your ticket.",
  },
  robots: {
    index: true,
    follow: true,
  },
  appleWebApp: {
    capable: true,
    title: "CINEVERSE 3D",
    statusBarStyle: "black-translucent",
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#05050a",
};

const THEME_INIT = `(function(){try{var s=localStorage.getItem("cineverse-theme");var t=s==="light"||s==="dark"?s:(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");var r=document.documentElement;r.dataset.theme=t;r.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Runs before hydration to set data-theme; Next manages the inline
            script so it works with CSP and does not cause a hydration mismatch. */}
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_INIT}
        </Script>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* App Router loads this globally from the root layout, so the
            pages/_document rule does not apply. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600;700;800&family=Outfit:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-full flex-col">
        <div className="grain-overlay" aria-hidden />
        <CursorBubble />
        <ServiceWorker />
        {children}
      </body>
    </html>
  );
}
