import type { Metadata, Viewport } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import BottomTabBar from "@/components/BottomTabBar";
import { SITE_URL, SITE_NAME } from "@/lib/seo";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const DESCRIPTION =
  "Charts, technical indicators and price alerts for Counter-Strike 2 skins. The CS2 skin trading terminal.";

// viewport-fit=cover : Safari iOS 26 affiche les pages bord à bord; sans cover,
// le contenu défile visiblement au-dessus du header fixe (zone barre de statut).
export const viewport: Viewport = {
  themeColor: "#060608",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "cschart: trade CS2 skins like assets",
    template: `%s · ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "CS2 skins",
    "CS2 skin prices",
    "skin charts",
    "Counter-Strike 2 market",
    "skin trading",
    "Skinport",
    "float",
    "skin investing",
  ],
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: "cschart: the CS2 skin trading terminal",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "cschart: the CS2 skin trading terminal",
    description: DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {/* Police display iconique (Clash Display, Fontshare) — React 19 la hisse dans le head */}
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=clash-display@600,700&display=swap"
        />
        <SmoothScroll />
        {children}
        <BottomTabBar />
      </body>
    </html>
  );
}
