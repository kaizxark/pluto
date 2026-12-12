import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Urbanist, Fraunces, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import NavigationProgress from "@/components/NavigationProgress";
import PlutoLogo from "@/components/PlutoLogo";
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
            <footer className="mt-14 border-t border-white/[0.08] bg-white/[0.02] backdrop-blur-xl w-full pb-28">
              <div className="flex w-full flex-col items-center justify-between gap-4 px-4 py-7 text-xs text-[#94a3b8] sm:flex-row sm:px-6 lg:px-10 xl:px-14">
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <PlutoLogo className="h-6 w-6 shrink-0" />
                  <span className="font-serif-brand text-base font-semibold tracking-tight">
                    <span className="text-[#f8fafc]">Plu</span>
                    <span className="italic text-[#d9f45f]">to</span>
                  </span>
                </div>
                <p className="text-white/55">
                  Millions of tracks, albums &amp; synced lyrics — free to stream.
                </p>
              </div>
            </footer>
            <BottomPillNav />
          </GlobalPlayerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
