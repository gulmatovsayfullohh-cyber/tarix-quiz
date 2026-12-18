"use client";

import Link from "next/link";
import Image from "next/image";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import { InstagramIcon, TelegramIcon, YouTubeIcon } from "./Illustrations";

export default function Footer() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);

  const tgUrl = process.env.NEXT_PUBLIC_TELEGRAM_URL || "https://t.me";
  const igUrl = process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://instagram.com";
  const ytUrl = process.env.NEXT_PUBLIC_YOUTUBE_URL || "https://youtube.com";

  return (
    <footer className="border-t-[3px] border-(--border) bg-(--bg-muted) px-4 py-10">
      <div className="site-container flex flex-col items-center gap-5 text-center">
        <div className="flex items-center gap-2.5 text-lg font-black text-(--text)">
          <span className="inline-flex h-10 w-8 items-center justify-center rounded-lg border-2 border-(--border) bg-white p-0.5 overflow-hidden">
            <Image
              src="/logo.png"
              alt="Top History"
              width={28}
              height={45}
              className="h-full w-auto object-contain"
              loading="lazy"
            />
          </span>
          <span>Top History</span>
        </div>

        <p className="text-xs font-semibold text-(--text-muted)">
          {dict.footer.tagline}
        </p>

        {/* Social Links */}
        <div className="flex items-center gap-3">
          <a
            href={tgUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Telegram"
            className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-(--border) bg-(--bg-elevated) text-(--text) hover:bg-(--accent) hover:text-[#111111] transition-colors"
          >
            <TelegramIcon size={20} />
          </a>
          <a
            href={igUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-(--border) bg-(--bg-elevated) text-(--text) hover:bg-(--accent) hover:text-[#111111] transition-colors"
          >
            <InstagramIcon size={20} />
          </a>
          <a
            href={ytUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="YouTube"
            className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-(--border) bg-(--bg-elevated) text-(--text) hover:bg-(--accent) hover:text-[#111111] transition-colors"
          >
            <YouTubeIcon size={20} />
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-extrabold text-(--text-muted)">
          <span>© 2026 Top History. {dict.footer.rights}</span>
          <Link
            href="/admin"
            className="underline decoration-2 underline-offset-4 hover:text-(--accent)"
          >
            {dict.footer.adminLink}
          </Link>
        </div>
      </div>
    </footer>
  );
}
