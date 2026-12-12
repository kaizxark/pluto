import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Urbanist, Fraunces, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import NavigationProgress from "@/components/NavigationProgress";
import { AuthProvider } from "@/components/AuthProvider";
import { GlobalPlayerProvider } from "@/components/GlobalPlayerProvider";
import BottomPillNav from "@/components/BottomPillNav";
import FocusModalityGuard from "@/components/FocusModalityGuard";

const urbanist = Urbanist({
  variable: "--font-urbanist",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#08080a",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Pluto — Stream Music, Albums & Live Radio Free",
  description:
    "Massive Hi-Fi music streaming library with millions of songs, albums, artists, synced lyrics, music videos, and instant radio.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Pluto",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-icon.png",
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
      className={`${urbanist.variable} ${fraunces.variable} ${geistMono.variable} dark h-full antialiased`}
      style={{ colorScheme: "dark", backgroundColor: "#08080a" }}
    >
      <body className="min-h-full flex flex-col bg-[#08080a] text-[#f8fafc] selection:bg-white/25 selection:text-[#f8fafc]">
        <AuthProvider>
          <GlobalPlayerProvider>
            <FocusModalityGuard />
            <Suspense fallback={null}>
              <NavigationProgress />
            </Suspense>
            <Navbar />
            <main className="flex-1 w-full">{children}</main>
            <BottomPillNav />
          </GlobalPlayerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
