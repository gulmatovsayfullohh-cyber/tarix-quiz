import type { Metadata, Viewport } from "next";
import { Nunito, Russo_One } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-body",
});

const russo = Russo_One({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: "400",
  variable: "--font-display",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || "top-history.vercel.app"}`,
  ),
  title: "Top History вЂ” Interaktiv tarix testlari",
  description:
    "Top History вЂ” 8-sinf o'quvchilari uchun O'zbekiston va jahon tarixidan interaktiv test platformasi.",
  keywords: ["Top History", "tarix", "quiz", "test", "8-sinf", "O'zbekiston tarixi"],
  openGraph: {
    title: "Top History",
    description: "8-sinf uchun interaktiv tarix test platformasi.",
    type: "website",
    images: [{ url: "/brand/og-image.png", width: 1200, height: 630, alt: "Top History" }],
  },
  icons: {
    icon: [{ url: "/brand/favicon.svg", type: "image/svg+xml" }, { url: "/brand/favicon.ico" }],
    apple: [{ url: "/brand/apple-touch-icon.png", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FAF8FF",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light" />
      </head>
      <body className={`${nunito.variable} ${russo.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
