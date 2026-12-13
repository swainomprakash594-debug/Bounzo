import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/AppShell";
import { StoreProvider } from "@/lib/store";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = "https://bounzo.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Bounzo — 24/7 Smart Lockers for Delivery & Returns",
  description:
    "Bounzo lets you receive deliveries and drop returns at 24/7 smart lockers near your office, hostel or metro station — no waiting at home.",
  alternates: {
    canonical: "./",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Bounzo",
    title: "Bounzo — 24/7 Smart Lockers for Delivery & Returns",
    description:
      "Bounzo lets you receive deliveries and drop returns at 24/7 smart lockers near your office, hostel or metro station — no waiting at home.",
    images: [
      {
        url: "/logo-full.png",
        alt: "Bounzo — 24/7 Smart Lockers for Delivery & Returns",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Bounzo — 24/7 Smart Lockers for Delivery & Returns",
    description:
      "Bounzo lets you receive deliveries and drop returns at 24/7 smart lockers near your office, hostel or metro station — no waiting at home.",
    images: ["/logo-full.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  );
}
