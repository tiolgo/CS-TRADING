import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import BottomTabBar from "@/components/BottomTabBar";
import { SITE_URL, SITE_NAME } from "@/lib/seo";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const DESCRIPTION =
  "Graphiques, indicateurs techniques et alertes de prix pour les skins Counter-Strike 2. Le terminal de trading des skins CS2.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "cschart — Tradez les skins CS2 comme des actifs",
    template: `%s · ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "CS2 skins",
    "prix skins CS2",
    "graphique skins",
    "Counter-Strike 2 market",
    "skin trading",
    "Skinport",
    "float",
    "investissement skins",
  ],
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: "cschart — Le terminal de trading des skins CS2",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "cschart — Le terminal de trading des skins CS2",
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
      lang="fr"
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
