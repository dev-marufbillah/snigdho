import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter, Noto_Sans_Bengali } from "next/font/google";
import { Toaster } from "sonner";
import { BrandIntro, RouteProgress } from "@/components/shared/BrandLoader";
import { Analytics } from "@/components/shared/Analytics";
import "./globals.css";

const display = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const body = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

/**
 * Playfair and Inter ship Latin-only subsets, so the Taka sign (৳, U+09F3) and any
 * Bangla text have no glyph and render as a tofu box. This font is declared last in
 * the family chain in globals.css, so the browser only reaches for it per-glyph —
 * Latin text still uses the brand fonts.
 */
const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  variable: "--font-bengali",
  display: "swap",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "SNIGDHO FASHION — Elegance in Every Layer",
    template: "%s · SNIGDHO FASHION",
  },
  description:
    "Premium winter fashion from Bangladesh. Shop jackets, coats, sweaters, hoodies and accessories crafted for elegance and warmth.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  openGraph: {
    type: "website",
    siteName: "SNIGDHO FASHION",
    title: "SNIGDHO FASHION — Elegance in Every Layer",
    description: "Premium winter fashion from Bangladesh.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f4efe7",
  width: "device-width",
  initialScale: 1,
};

/**
 * Pre-paint brand-intro guard.
 *
 * The intro curtain is server-rendered so the logo is the first thing painted. This
 * runs in <head>, before the body exists, and decides whether this visit should see it
 * at all: repeat visits in the same session and reduced-motion visitors get the class
 * that removes it before the first frame, so there is never a flash of a curtain they
 * did not ask for. Inline and tiny on purpose — a network request here would defeat
 * the point.
 */
const INTRO_GUARD = `(function(){try{var d=document.documentElement;
if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){d.classList.add("snigdho-intro-off");return;}
if(sessionStorage.getItem("snigdho:intro")==="1"){d.classList.add("snigdho-intro-seen");return;}
d.classList.add("snigdho-intro-locked");}catch(e){d.classList.add("snigdho-intro-off");}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${bengali.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_GUARD }} />
      </head>
      <body className="min-h-screen bg-ivory text-ink antialiased">
        <Analytics
          ga4={process.env.NEXT_PUBLIC_GA4_ID}
          metaPixel={process.env.NEXT_PUBLIC_META_PIXEL_ID}
        />
        <RouteProgress />
        <BrandIntro />
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#1c1917",
              color: "#f4efe7",
              border: "1px solid #3f2c20",
              borderRadius: "2px",
              fontSize: "13px",
            },
          }}
        />
      </body>
    </html>
  );
}
