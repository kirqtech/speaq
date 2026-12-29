import type { Metadata, Viewport } from "next";
import {
  Space_Grotesk,
  Fraunces,
  IBM_Plex_Sans_Arabic,
  Amiri,
  Readex_Pro,
  Sofia_Sans,
} from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ui-loaded",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-display-loaded",
  display: "swap",
});

const sofiaSans = Sofia_Sans({
  subsets: ["cyrillic", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cyrillic-loaded",
  preload: false,
  display: "swap",
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic-modern-loaded",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-arabic-classical-loaded",
  preload: false,
  display: "swap",
});

const readexPro = Readex_Pro({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic-display-loaded",
  preload: false,
  display: "swap",
});

const DEFAULT_SITE_URL = "https://speaq.czett.tech";
const SITE_TITLE = "speaq — Languages as they're actually spoken";
const SITE_DESCRIPTION =
  "Open-source spoken-language trainer built around how people actually talk. Flagship Arabic (Algerian Darja & Levantine Shami) plus German, Bulgarian, and Lithuanian starters. FSRS v6, pure BYOK Gemini, offline-ready PWA.";
const OG_IMAGE_ALT = "speaq — Languages as they're actually spoken.";

function resolveMetadataBase(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return new URL(DEFAULT_SITE_URL);
  try {
    const parsed = new URL(raw.replace(/\/+$/, ""));
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed;
    }
    return new URL(DEFAULT_SITE_URL);
  } catch {
    return new URL(DEFAULT_SITE_URL);
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: "speaq",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: OG_IMAGE_ALT,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/og-image.png"],
  },
  icons: {
    icon: [
      { url: "/icons/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon-180.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "speaq",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-visual",
  themeColor: "#090706",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`font-modern ${spaceGrotesk.variable} ${fraunces.variable} ${sofiaSans.variable} ${ibmPlexArabic.variable} ${amiri.variable} ${readexPro.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=localStorage.getItem('speaq_dialect');if(!d){var m=document.cookie.match(/(?:^|; )speaq_dialect=([^;]*)/);if(m)d=decodeURIComponent(m[1]);}var ok={shami:'#070908',algerian:'#090706',german:'#090807',bulgarian:'#070908',lithuanian:'#090806'};var t=d&&ok[d]?d:'algerian';var h=document.documentElement;h.dataset.dialect=t;h.dataset.dir=(t==='shami'||t==='algerian')?'rtl':'ltr';var tm=document.querySelector('meta[name="theme-color"]');if(tm)tm.setAttribute('content',ok[t]);var f=localStorage.getItem('speaq_arabic_font');if(f==='modern'||f==='classical'||f==='display'){h.classList.remove('font-modern','font-classical','font-display');h.classList.add('font-'+f);}var sm={S:'clamp(1.6rem, 4.2vw, 2.2rem)',M:'clamp(1.9rem, 5vw, 2.75rem)',L:'clamp(2.25rem, 5.8vw, 3.25rem)',XL:'clamp(2.6rem, 6.6vw, 3.85rem)'};var sz=localStorage.getItem('speaq_arabic_size');if(sz&&sm[sz]){h.style.setProperty('--arabic-sample-size',sm[sz]);}}catch(e){document.documentElement.dataset.dialect='algerian';document.documentElement.dataset.dir='rtl';}})();`,
          }}
        />
      </head>
      <body className="antialiased">
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  let hadController = Boolean(navigator.serviceWorker.controller);
                  let updateNotified = false;
                  navigator.serviceWorker.addEventListener('controllerchange', () => {
                    if (hadController && !updateNotified) {
                      updateNotified = true;
                      window.dispatchEvent(new CustomEvent('speaq:sw-updated'));
                    }
                    hadController = true;
                  });
                  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => {
                    document.addEventListener('visibilitychange', () => {
                      if (document.visibilityState === 'visible') {
                        reg.update().catch(() => {});
                      }
                    });
                  }).catch(() => {});
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
