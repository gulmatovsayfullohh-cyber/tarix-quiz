"use client";

import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

export default function NotFound() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="brutal-card max-w-md w-full p-8 text-center space-y-4">
          <div className="text-5xl font-black text-(--accent)">404</div>
          <h1 className="text-2xl font-black">{dict.errors.notFoundTitle}</h1>
          <p className="text-sm text-(--text-muted)">
            {dict.errors.notFoundDesc}
          </p>
          <Link href="/" className="btn-primary inline-flex">
            {dict.errors.home}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
