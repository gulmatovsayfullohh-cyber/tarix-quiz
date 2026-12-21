"use client";

import { useEffect, useRef, useState } from "react";
import { X, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import { TelegramIcon } from "./Illustrations";

interface ContinueModalProps {
  open: boolean;
  onClose: () => void;
  onSessionUpdated?: () => void;
}

export default function ContinueModal({
  open,
  onClose,
  onSessionUpdated,
}: ContinueModalProps) {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const [guestNotice, setGuestNotice] = useState(false);
  const [loading, setLoading] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!open) return;
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [open]);

  if (!open) return null;

  const botUsername = process.env.NEXT_PUBLIC_BOT_USERNAME || "";
  const handleTelegramClick = async () => {
    if (!botUsername || botUsername.includes("placeholder")) {
      setGuestNotice(true);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/telegram", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "telegram", language: lang }),
      });
      const data = await res.json();
      if (!res.ok || !data.token || !data.url) throw new Error(data.error || "Login failed");
      window.open(data.url, "_blank", "noopener,noreferrer");

      let attempts = 0;
      pollRef.current = setInterval(async () => {
        attempts += 1;
        if (attempts > 90) {
          if (pollRef.current) clearInterval(pollRef.current);
          return;
        }
        const statusRes = await fetch(`/api/auth/status?token=${encodeURIComponent(data.token)}`, { cache: "no-store" });
        const status = await statusRes.json();
        if (status.status === "confirmed") {
          if (pollRef.current) clearInterval(pollRef.current);
          onSessionUpdated?.();
          onClose();
        }
      }, 2000);
    } catch {
      setGuestNotice(true);
    } finally {
      setLoading(false);
    }
  };

  const handleGuestContinue = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/telegram", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "guest" }),
      });
      onSessionUpdated?.();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="continue-modal-title"
    >
      <div className="brutal-card w-full max-w-md p-6 sm:p-8 relative animate-fade-in">
        <button
          type="button"
          onClick={onClose}
          aria-label={dict.auth.close}
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-(--border) bg-(--bg-muted) text-(--text)"
        >
          <X size={20} />
        </button>

        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border-[3px] border-(--border) bg-(--accent) text-white">
          <TelegramIcon size={24} />
        </div>

        <h2 id="continue-modal-title" className="text-2xl font-black text-(--text)">
          {dict.auth.modalTitle}
        </h2>
        <p className="mt-2 text-sm text-(--text-muted)">
          {dict.auth.modalDesc}
        </p>
        <p className="mt-3 rounded-xl border-2 border-(--border) bg-(--bg-muted) p-3 text-xs font-bold text-(--text)">
          {dict.auth.consent}
        </p>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={handleTelegramClick}
            className="btn-primary w-full"
          >
            <TelegramIcon size={20} />
            <span>{dict.auth.telegramBtn}</span>
          </button>

          {!guestNotice ? (
            <button
              type="button"
              onClick={() => setGuestNotice(true)}
              className="btn-ghost w-full text-sm"
            >
              {dict.auth.skipBtn}
            </button>
          ) : (
            <div className="rounded-2xl border-[3px] border-(--border) bg-(--bg-muted) p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-sm font-bold text-(--text)">
                <AlertTriangle size={20} className="shrink-0 text-(--accent) mt-0.5" />
                <p>{dict.auth.guestNotice}</p>
              </div>
              {(!botUsername || botUsername.includes("placeholder")) && (
                <p className="text-xs text-(--text-muted)">
                  {dict.auth.botNotConfigured}
                </p>
              )}
              <button
                type="button"
                disabled={loading}
                onClick={handleGuestContinue}
                className="btn-ghost w-full text-sm"
              >
                <CheckCircle2 size={16} />
                <span>{dict.auth.continueAsGuest}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
