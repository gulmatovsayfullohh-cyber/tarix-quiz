import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LandingClient from "@/components/LandingClient";
import { notFound } from "next/navigation";
import { SettingsProvider } from "@/lib/settings-store";
import type { Lang } from "@/types";

export function generateStaticParams() {
  return [{ locale: "uz" }, { locale: "ru" }, { locale: "en" }];
}

export default async function LocaleLandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "uz" && locale !== "ru" && locale !== "en") notFound();

  return (
    <SettingsProvider initialLang={locale as Lang}>
      <Navbar />
      <LandingClient />
      <Footer />
    </SettingsProvider>
  );
}
