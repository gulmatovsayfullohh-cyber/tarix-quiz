import type { Metadata, Viewport } from "next";
import "@fontsource-variable/nunito";
import "./globals.css";
import PwaRegister from "@/components/PwaRegister";

export const metadata: Metadata = {
  metadataBase: new URL("https://visola-psi.vercel.app"),
  title: "Top History — Level Up Your History",
  description:
    "Top History: Interactive history quiz and classroom league platform for school students (Grades 5-11).",
  keywords: ["Top History", "history quiz", "tarix", "test", "league", "Uzbekistan"],
  openGraph: {
    title: "Top History — Level Up Your History",
    description: "Interactive history quiz and classroom league platform for school students.",
    images: [{ url: "/logo.png", width: 332, height: 534, alt: "Top History logo" }],
    type: "website",
  },
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0D0D10" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
