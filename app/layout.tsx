import type { Metadata, Viewport } from "next";
import "@fontsource-variable/nunito";
import "./globals.css";
import PwaRegister from "@/components/PwaRegister";
import { SettingsProvider } from "@/lib/settings-store";

export const metadata: Metadata = {
  metadataBase: new URL("https://visola-psi.vercel.app"),
  title: "Top History — Level Up Your History",
  description:
    "Top History: Interactive history quiz and classroom league platform for school students (Grades 5-11).",
  keywords: ["Top History", "history quiz", "tarix", "test", "league", "Uzbekistan"],
  openGraph: {
    title: "Top History — Level Up Your History",
    description: "Interactive history quiz and classroom league platform for school students.",
    images: [{ url: "/brand/og-image.png", width: 1200, height: 630, alt: "Top History logo" }],
    type: "website",
  },
  icons: {
    icon: [{ url: "/brand/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/brand/apple-touch-icon.png", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FAF8FF",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" data-scroll-behavior="smooth">
      <body className="antialiased">
        <SettingsProvider initialLang={null}>
          <PwaRegister />
          {children}
        </SettingsProvider>
      </body>
    </html>
  );
}
