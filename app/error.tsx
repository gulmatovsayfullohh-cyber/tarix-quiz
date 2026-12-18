"use client";

import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="brutal-card max-w-md w-full p-8 text-center space-y-4">
          <div className="text-5xl font-black text-(--accent)">500</div>
          <h1 className="text-2xl font-black">{dict.errors.serverErrorTitle}</h1>
          <p className="text-sm text-(--text-muted)">
            {dict.errors.serverErrorDesc}
          </p>
          <div className="flex gap-3 justify-center">
            <button type="button" onClick={reset} className="btn-primary">
              {dict.errors.retry}
            </button>
            <Link href="/" className="btn-ghost">
              {dict.errors.home}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
