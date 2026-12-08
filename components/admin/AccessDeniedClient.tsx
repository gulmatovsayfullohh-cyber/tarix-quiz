"use client";

import Link from "next/link";
import { ArrowLeft, KeyRound, ShieldAlert } from "lucide-react";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

export default function AccessDeniedClient() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);

  return (
    <div className="brutal-card max-w-md w-full p-8 text-center space-y-5 animate-fade-in">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-(--border) bg-(--accent) text-[#111111]">
        <ShieldAlert size={28} />
      </div>

      <h1 className="text-2xl font-black text-(--text)">
        {dict.admin.accessDeniedTitle}
      </h1>
      <p className="text-sm text-(--text-muted)">
        {dict.admin.accessDeniedDesc}
      </p>

      <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
        <Link href="/" className="btn-primary">
          <ArrowLeft size={16} />
          <span>{dict.admin.backHome}</span>
        </Link>
        <Link href="/admin/login" className="btn-ghost text-xs">
          <KeyRound size={15} />
          <span>{dict.admin.goLogin}</span>
        </Link>
      </div>
    </div>
  );
}
