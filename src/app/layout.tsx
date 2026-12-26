import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";
import { I18nProvider } from "@/components/I18nProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-playfair",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CrossLab — Downloadable Cross Stitch PDF Patterns | Stitch Your Happiness",
    template: "%s | CrossLab",
  },
  description:
    "Discover premium, instant-download cross stitch PDF patterns crafted with crisp color & B&W symbol charts, DMC floss lists, and Pattern Keeper compatibility.",
  keywords: [
    "cross stitch patterns",
    "PDF cross stitch",
    "digital embroidery chart",
    "DMC floss pattern",
    "Pattern Keeper PDF",
    "beginner cross stitch",
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#fdf9f4] text-[#2b1416] antialiased">
        <I18nProvider>
          <StoreProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </StoreProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
