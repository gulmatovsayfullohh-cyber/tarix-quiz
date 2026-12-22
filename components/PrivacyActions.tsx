"use client";

import { useState } from "react";
import { AUTH_ENABLED } from "@/lib/feature-flags";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

export default function PrivacyActions() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const [status, setStatus] = useState("");
  if (!AUTH_ENABLED) return null;

  const deleteData = async () => {
    setStatus(dict.auth.deletingData);
    try {
      const response = await fetch("/api/auth/telegram", { method: "DELETE" });
      setStatus(response.ok ? dict.auth.dataDeleted : dict.auth.dataDeleteFailed);
    } catch {
      setStatus(dict.auth.dataDeleteFailed);
    }
  };

  return (
    <button
      type="button"
      onClick={deleteData}
      className="btn-primary"
      disabled={status === dict.auth.deletingData}
    >
      {status || dict.auth.deleteData}
    </button>
  );
}
