import type { Metadata, Viewport } from "next";
import { DM_Sans, Geist_Mono, Instrument_Serif } from "next/font/google";
import { CookieNotice } from "@/shared/components/cookie-notice";
import { ServiceWorkerRegistration } from "@/shared/components/service-worker-registration";
import { themeBootstrapScript } from "@/shared/lib/theme";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8F7F3" },
    { media: "(prefers-color-scheme: dark)", color: "#151515" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: "RestauManager",
    template: "%s | RestauManager",
  },
  applicationName: "RestauManager",
  description: "Gestion des commandes, de la production, des livraisons et de la caisse",
  manifest: "/manifest.webmanifest",
  icons: {
    apple: "/icon-192x192.png",
  },
  appleWebApp: {
    capable: true,
    title: "RestauManager",
    statusBarStyle: "default",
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
      className={`${dmSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-canvas text-ink antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
        {children}
        <CookieNotice />
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
