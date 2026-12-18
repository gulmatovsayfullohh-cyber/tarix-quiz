"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Eye, EyeOff, KeyRound, LogIn } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

export default function AdminLoginPage() {
  const router = useRouter();
  const { lang } = useSettingsStore();
  const dict = getDict(lang);

  const [token, setToken] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: token.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="brutal-card w-full max-w-md p-7 sm:p-9 space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-(--text-muted) hover:text-(--text)"
          >
            <ArrowLeft size={14} />
            <span>{dict.admin.backHome}</span>
          </Link>

          <div className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-(--border) bg-(--accent) text-[#111111]">
              <KeyRound size={26} />
            </div>
            <h1 className="text-2xl font-black text-(--text)">
              {dict.admin.loginTitle}
            </h1>
            <p className="text-xs sm:text-sm text-(--text-muted)">
              {dict.admin.loginSubtitle}
            </p>
          </div>

          {error && (
            <div className="rounded-xl border-2 border-(--danger) bg-(--bg-muted) p-3 text-xs font-bold text-(--danger) flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase text-(--text-muted) mb-1.5">
                {dict.admin.tokenLabel}
              </label>
              <div className="relative">
                <input
                  type={show ? "text" : "password"}
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder={dict.admin.tokenPlaceholder}
                  className="modern-input pr-11"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label="Toggle token visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-(--text-muted)"
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              <LogIn size={17} />
              <span>{loading ? dict.admin.checking : dict.admin.loginBtn}</span>
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
