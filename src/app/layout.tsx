// src/app/layout.tsx
import type { Metadata } from "next";
import { Press_Start_2P, Rajdhani, Space_Mono } from "next/font/google";
import "./globals.css";

const pixelFont = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-pixel",
});

const displayFont = Rajdhani({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-display",
});

const bodyFont = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "ALLO // INVENTORY NEXUS",
  description: "Multi-warehouse inventory & reservation platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${pixelFont.variable} ${displayFont.variable} ${bodyFont.variable}`}>
      <body className="bg-pixel-bg text-pixel-text antialiased">
        {children}
      </body>
    </html>
  );
}
