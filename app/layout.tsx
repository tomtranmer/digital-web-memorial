import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "In Loving Memory of Neil Martin Tranmer",
  description: "A digital memorial to honor the life and legacy of Neil Martin Tranmer. Share memories, photos, and stories to keep his spirit alive forever.",
  keywords: ["memorial", "remembrance", "Neil Martin Tranmer", "digital memorial", "memories", "tribute"],
  authors: [{ name: "Memorial Site" }],
  creator: "Memorial Site",
  publisher: "Memorial Site",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://neil.tranmer.ca'), // Replace with your actual domain
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: "In Loving Memory of Neil Martin Tranmer",
    description: "A digital memorial to honor the life and legacy of Neil Martin Tranmer. Share memories, photos, and stories to keep his spirit alive forever.",
    url: '/',
    siteName: "Neil Martin Tranmer Memorial",
    images: [
      {
        url: '/hero.png', // Main memorial image
        width: 1200,
        height: 630,
        alt: 'Neil Martin Tranmer Memorial',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "In Loving Memory of Neil Martin Tranmer",
    description: "A digital memorial to honor the life and legacy of Neil Martin Tranmer. Share memories, photos, and stories to keep his spirit alive forever.",
    images: ['/hero.png'],
    creator: '@memorialsite', // Replace with actual Twitter handle if available
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    // Add verification codes for search engines if needed
    // google: 'your-google-verification-code',
    // yandex: 'your-yandex-verification-code',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
