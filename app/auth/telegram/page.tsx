"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

function TelegramAuthInner() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");

  useEffect(() => {
    const tgId = searchParams.get("tg_id");
    const username = searchParams.get("username") || "";
    const firstName = searchParams.get("first_name") || "Student";

    if (!tgId) {
      return;
    }

    fetch("/api/auth/telegram", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mode: "telegram",
        telegramId: tgId,
        username,
        firstName,
      }),
    })
      .then((res) => setStatus(res.ok ? "ok" : "error"))
      .catch(() => setStatus("error"));
  }, [searchParams]);

  const statusValue = !searchParams.get("tg_id") ? "error" : status;

  return (
    <div className="brutal-card max-w-md w-full p-8 text-center space-y-5">
      {statusValue === "loading" && (
        <p className="text-base font-bold text-(--text-muted)">
          {dict.admin.checking}
        </p>
      )}
      {statusValue === "ok" && (
        <>
          <CheckCircle2 size={44} className="mx-auto text-(--success)" />
          <p className="text-lg font-black text-(--text)">
            {dict.auth.telegramSuccess}
          </p>
        </>
      )}
      {statusValue === "error" && (
        <>
          <AlertCircle size={44} className="mx-auto text-(--danger)" />
          <p className="text-base font-bold text-(--text)">
            {dict.auth.telegramInvalid}
          </p>
        </>
      )}
      <Link href="/" className="btn-primary inline-flex">
        {dict.auth.backHome}
      </Link>
    </div>
  );
}

export default function TelegramAuthPage() {
  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-4">
        <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
          <TelegramAuthInner />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
