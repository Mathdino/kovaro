import type { Metadata, Viewport } from "next";
import { Geist, Space_Grotesk } from "next/font/google";
import { getLocale } from "@/lib/i18n/server";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap", weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "KOVARO", template: "%s · KOVARO" },
  robots: { index: false, follow: false },
  icons: { icon: [{ url: "/favicon-32.png", sizes: "32x32" }, { url: "/favicon.png", sizes: "64x64" }], apple: "/apple-touch-icon.png" },
};
export const viewport: Viewport = { themeColor: "#101214", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${geist.variable} ${spaceGrotesk.variable}`}>
      <body className="font-sans antialiased min-h-dvh">{children}</body>
    </html>
  );
}
