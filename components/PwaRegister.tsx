"use client";

import { useEffect } from "react";
import { useSettingsStore } from "@/lib/settings-store";

export default function PwaRegister() {
  const initLang = useSettingsStore((s) => s.initLang);

  useEffect(() => {
    initLang();
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, [initLang]);

  return null;
}
