"use client";

import { useEffect, useState } from "react";
import { useSettingsStore } from "@/lib/settings-store";

export default function PwaRegister() {
  const initLang = useSettingsStore((s) => s.initLang);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    initLang();
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [initLang]);

  return offline ? (
    <div role="status" className="fixed inset-x-0 bottom-4 z-[80] mx-auto w-fit max-w-[calc(100%-32px)] rounded-2xl border-2 border-(--line) bg-(--block) px-4 py-3 text-sm font-black text-(--line) shadow-[4px_4px_0_var(--line)]">
      Offline
    </div>
  ) : null;
}
