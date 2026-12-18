"use client";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Pencil,
  Trash2,
  LogIn,
  X,
  Save,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  BarChart2,
  Search,
  Landmark,
  Globe2,
  KeyRound,
  ShieldCheck,
  ArrowLeft,
  Sparkles,
  HelpCircle,
  Eye,
  EyeOff,
  CloudUpload,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useSettingsStore } from "@/lib/settings-store";
import { ruPlural, uzPlural, t } from "@/lib/translations";
import {
  getFanlar,
  getMavzular,
  LOCAL_QUESTION_OVERRIDES_KEY,
  mergeLocalQuestionOverrides,
  readLocalQuestionOverrides,
} from "@/lib/questions";
import { LOCAL_QUESTIONS } from "@/lib/questionsLocal";
import { AdminQuestionSchema } from "@/lib/question-validation";

interface Question {
  id?: string;
  fan: string;
  mavzu: string;
  savol: string;
  variantlar: string[];
  javob: number;
  izoh: string;
  sinf?: number;
  isLocal?: boolean;
  language?: "uz" | "ru";
  status?: "draft" | "published";
}

const EMPTY_Q: Omit<Question, "id"> = {
  fan: "O'zbekiston tarixi",
  mavzu: "",
  savol: "",
  variantlar: ["", "", "", ""],
  javob: -1,
  izoh: "",
  sinf: 8,
  language: "uz",
  status: "draft",
};

const QUESTION_DRAFT_KEY = "top_history_admin_question_draft";

function normalizeText(value: string) {
  return value
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase()
    .replace(/\s+/g, " ");
}

function areSimilarQuestions(left: string, right: string) {
  const a = normalizeText(left);
  const b = normalizeText(right);
  if (!a || !b) return false;
  if (a === b) return true;
  const grams = (value: string) => new Set(
    Array.from({ length: Math.max(0, value.length - 1) }, (_, index) => value.slice(index, index + 2)),
  );
  const leftGrams = grams(a);
  const rightGrams = grams(b);
  const overlap = [...leftGrams].filter((gram) => rightGrams.has(gram)).length;
  return leftGrams.size + rightGrams.size > 0 &&
    (2 * overlap) / (leftGrams.size + rightGrams.size) >= 0.82;
}

export default function AdminPage() {
  const { lang } = useSettingsStore();
  const strings = t[lang];

  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFanFilter, setSelectedFanFilter] = useState<string>("ALL");
  const [modal, setModal] = useState<{ open: boolean; q: Omit<Question, "id"> & { id?: string } }>({
    open: false,
    q: { ...EMPTY_Q },
  });
  const [deleting, setDeleting] = useState<string | null>(null);
  const [customTopicMode, setCustomTopicMode] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const modalRef = useRef<HTMLDivElement>(null);
  const saveLockRef = useRef(false);
  const saveQuestionRef = useRef<(addNext?: boolean) => Promise<void>>(async () => {});
  const questionInputRef = useRef<HTMLTextAreaElement>(null);
  const idempotencyKeyRef = useRef("");

  const fetchQuestions = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/questions");
      if (res.status === 401) {
        setToken("");
        return;
      }
      const data = await res.json();
      setToken("session");
      if (!res.ok) {
        setError(data.error || (lang === "uz" ? "Savollarni yuklashda xatolik." : "Р С›РЎв‚¬Р С‘Р В±Р С”Р В° Р С—РЎР‚Р С‘ Р В·Р В°Р С–РЎР‚РЎС“Р В·Р С”Р Вµ Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР С•Р Р†."));
        return;
      }
      setError("");
      setQuestions(mergeLocalQuestionOverrides(Array.isArray(data) ? data : []));
    } catch {
      setError(lang === "uz" ? "Savollarni yuklashda xatolik." : "Р С›РЎв‚¬Р С‘Р В±Р С”Р В° Р С—РЎР‚Р С‘ Р В·Р В°Р С–РЎР‚РЎС“Р В·Р С”Р Вµ Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР С•Р Р†.");
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void Promise.resolve().then(fetchQuestions);
  }, [fetchQuestions]);

  const closeModal = useCallback((force = false) => {
    const hasDraft = Boolean(
      modal.q.savol.trim() ||
      modal.q.izoh.trim() ||
      modal.q.variantlar.some((variant) => variant.trim()) ||
      (customTopicMode && modal.q.mavzu.trim())
    );
    if (!force && hasDraft && !window.confirm(lang === "uz" ? "Kiritilgan ma'lumotlar yo'qoladi. Yopilsinmi?" : "Р вЂ™Р Р†Р ВµР Т‘РЎвЂР Р…Р Р…РЎвЂ№Р Вµ Р Т‘Р В°Р Р…Р Р…РЎвЂ№Р Вµ Р В±РЎС“Р Т‘РЎС“РЎвЂљ Р С—Р С•РЎвЂљР ВµРЎР‚РЎРЏР Р…РЎвЂ№. Р вЂ”Р В°Р С”РЎР‚РЎвЂ№РЎвЂљРЎРЉ?")) return;
    setModal({ open: false, q: { ...EMPTY_Q } });
    setCustomTopicMode(false);
    setFieldErrors({});
    setError("");
  }, [customTopicMode, lang, modal.q]);

  useEffect(() => {
    if (!modal.open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modalRef.current?.querySelector<HTMLElement>("input, select, textarea")?.focus();

    const trapFocus = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
        return;
      }
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        void saveQuestionRef.current(true);
        return;
      }
      if (event.key !== "Tab" || !modalRef.current) return;
      const focusable = Array.from(modalRef.current.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]"
      ));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trapFocus);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", trapFocus);
    };
  }, [closeModal, modal.open]);

  useEffect(() => {
    if (!modal.open) return;
    const hasDraft = Boolean(
      modal.q.savol.trim() ||
      modal.q.izoh.trim() ||
      modal.q.variantlar.some((variant) => variant.trim()),
    );
    try {
      if (hasDraft) {
        localStorage.setItem(QUESTION_DRAFT_KEY, JSON.stringify({
          question: modal.q,
          idempotencyKey: idempotencyKeyRef.current,
        }));
      } else {
        localStorage.removeItem(QUESTION_DRAFT_KEY);
      }
    } catch {
      window.dispatchEvent(new Event("admin-question-draft-save-error"));
    }
  }, [lang, modal.open, modal.q]);

  useEffect(() => {
    const reportDraftSaveError = () => {
      setError(lang === "uz"
        ? "Qoralamani qurilmada saqlab bo'lmadi."
        : "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ РЎРѓР С•РЎвЂ¦РЎР‚Р В°Р Р…Р С‘РЎвЂљРЎРЉ РЎвЂЎР ВµРЎР‚Р Р…Р С•Р Р†Р С‘Р С” Р Р…Р В° РЎС“РЎРѓРЎвЂљРЎР‚Р С•Р в„–РЎРѓРЎвЂљР Р†Р Вµ.");
    };
    window.addEventListener("admin-question-draft-save-error", reportDraftSaveError);
    return () => window.removeEventListener("admin-question-draft-save-error", reportDraftSaveError);
  }, [lang]);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!tokenInput.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: tokenInput, lang }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || (lang === "uz" ? "Kirishda xatolik yuz berdi." : "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ Р Р†Р С•Р в„–РЎвЂљР С‘."));
        setToken("");
        return;
      }
      setToken("session");
      setTokenInput("");
      await fetchQuestions();
    } catch {
      setError(lang === "uz" ? "Server bilan aloqa uzildi." : "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ РЎРѓР Р†РЎРЏР В·Р В°РЎвЂљРЎРЉРЎРѓРЎРЏ РЎРѓ РЎРѓР ВµРЎР‚Р Р†Р ВµРЎР‚Р С•Р С.");
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 4000);
  };

  // Seed / Sync to Supabase
  const handleSyncToSupabase = async () => {
    setSyncing(true);
    setError("");
    try {
      const res = await fetch("/api/admin/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (lang === "uz" ? "Sinxronlashda xatolik yuz berdi." : "Р С›РЎв‚¬Р С‘Р В±Р С”Р В° РЎРѓР С‘Р Р…РЎвЂ¦РЎР‚Р С•Р Р…Р С‘Р В·Р В°РЎвЂ Р С‘Р С‘."));
      } else {
        showSuccess(data.message || (lang === "uz" ? "Barcha savollar bazaga yuklandi!" : "Р вЂ™РЎРѓР Вµ Р Р†Р С•Р С—РЎР‚Р С•РЎРѓРЎвЂ№ Р В·Р В°Р С–РЎР‚РЎС“Р В¶Р ВµР Р…РЎвЂ№ Р Р† Р В±Р В°Р В·РЎС“ Р Т‘Р В°Р Р…Р Р…РЎвЂ№РЎвЂ¦!"));
        fetchQuestions();
      }
    } catch {
      setError(lang === "uz" ? "Serverga ulanishda xatolik yuz berdi." : "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ Р С—Р С•Р Т‘Р С”Р В»РЎР‹РЎвЂЎР С‘РЎвЂљРЎРЉРЎРѓРЎРЏ Р С” РЎРѓР ВµРЎР‚Р Р†Р ВµРЎР‚РЎС“.");
    } finally {
      setSyncing(false);
    }
  };

  const saveQuestion = async (addNext = false) => {
    const q = modal.q;
    if (saveLockRef.current) return;
    if (!idempotencyKeyRef.current) idempotencyKeyRef.current = crypto.randomUUID();
    const parsed = AdminQuestionSchema.safeParse({
      ...q,
      fan: q.fan.trim(),
      mavzu: q.mavzu.trim(),
      savol: q.savol,
      variantlar: q.variantlar,
      javob: q.javob,
      izoh: q.izoh,
      sinf: q.sinf || 8,
      language: q.language || lang,
      status: q.status || "draft",
      idempotencyKey: idempotencyKeyRef.current,
    });
    const errors: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path[0];
        const message = lang === "uz" ? "Maydonni tekshiring." : "Р СџРЎР‚Р С•Р Р†Р ВµРЎР‚РЎРЉРЎвЂљР Вµ РЎРЊРЎвЂљР С• Р С—Р С•Р В»Р Вµ.";
        if (path === "variantlar" && issue.message === "Answers must be different.") {
          q.variantlar.forEach((answer, index) => {
            if (q.variantlar.some((other, otherIndex) =>
              otherIndex !== index && normalizeText(other) === normalizeText(answer) && answer.trim(),
            )) errors[`variant${index}`] = lang === "uz" ? "Javoblar takrorlanmasligi kerak." : "Р С›РЎвЂљР Р†Р ВµРЎвЂљРЎвЂ№ Р Р…Р Вµ Р Т‘Р С•Р В»Р В¶Р Р…РЎвЂ№ Р С—Р С•Р Р†РЎвЂљР С•РЎР‚РЎРЏРЎвЂљРЎРЉРЎРѓРЎРЏ.";
          });
        } else if (path === "variantlar" && typeof issue.path[1] === "number") {
          errors[`variant${issue.path[1]}`] = lang === "uz" ? "Javobni to'ldiring (300 belgigacha)." : "Р вЂ”Р В°Р С—Р С•Р В»Р Р…Р С‘РЎвЂљР Вµ Р С•РЎвЂљР Р†Р ВµРЎвЂљ (Р Т‘Р С• 300 РЎРѓР С‘Р СР Р†Р С•Р В»Р С•Р Р†).";
        } else if (path === "savol") {
          errors.savol = q.savol.trim().length < 10
            ? (lang === "uz" ? "Savol kamida 10 ta belgidan iborat bo'lsin." : "Р вЂ™Р С•Р С—РЎР‚Р С•РЎРѓ Р Т‘Р С•Р В»Р В¶Р ВµР Р… РЎРѓР С•Р Т‘Р ВµРЎР‚Р В¶Р В°РЎвЂљРЎРЉ Р Р…Р Вµ Р СР ВµР Р…Р ВµР Вµ 10 РЎРѓР С‘Р СР Р†Р С•Р В»Р С•Р Р†.")
            : (lang === "uz" ? "Savol 2000 belgidan oshmasin." : "Р вЂ™Р С•Р С—РЎР‚Р С•РЎРѓ Р Р…Р Вµ Р Т‘Р С•Р В»Р В¶Р ВµР Р… Р С—РЎР‚Р ВµР Р†РЎвЂ№РЎв‚¬Р В°РЎвЂљРЎРЉ 2000 РЎРѓР С‘Р СР Р†Р С•Р В»Р С•Р Р†.");
        } else if (path === "javob") {
          errors.javob = lang === "uz" ? "To'g'ri javobni belgilang." : "Р вЂ™РЎвЂ№Р В±Р ВµРЎР‚Р С‘РЎвЂљР Вµ Р С—РЎР‚Р В°Р Р†Р С‘Р В»РЎРЉР Р…РЎвЂ№Р в„– Р С•РЎвЂљР Р†Р ВµРЎвЂљ.";
        } else if (path === "mavzu") {
          errors.mavzu = lang === "uz" ? "Mavzuni tanlang yoki kiriting." : "Р вЂ™РЎвЂ№Р В±Р ВµРЎР‚Р С‘РЎвЂљР Вµ Р С‘Р В»Р С‘ Р Р†Р Р†Р ВµР Т‘Р С‘РЎвЂљР Вµ РЎвЂљР ВµР СРЎС“.";
        } else if (path === "fan") {
          errors.fan = lang === "uz" ? "Fanni tanlang." : "Р вЂ™РЎвЂ№Р В±Р ВµРЎР‚Р С‘РЎвЂљР Вµ Р С—РЎР‚Р ВµР Т‘Р СР ВµРЎвЂљ.";
        } else if (path === "izoh") {
          errors.izoh = lang === "uz" ? "Izoh 500 belgidan oshmasin." : "Р СџР С•РЎРЏРЎРѓР Р…Р ВµР Р…Р С‘Р Вµ Р Р…Р Вµ Р Т‘Р С•Р В»Р В¶Р Р…Р С• Р С—РЎР‚Р ВµР Р†РЎвЂ№РЎв‚¬Р В°РЎвЂљРЎРЉ 500 РЎРѓР С‘Р СР Р†Р С•Р В»Р С•Р Р†.";
        } else if (path === "variantlar") {
          errors.variant0 = message;
        }
      }
    }
    setFieldErrors(errors);
    if (!parsed.success || Object.keys(errors).length) {
      setError(lang === "uz" ? "Belgilangan maydonlarni tekshiring." : "Р СџРЎР‚Р С•Р Р†Р ВµРЎР‚РЎРЉРЎвЂљР Вµ Р Р†РЎвЂ№Р Т‘Р ВµР В»Р ВµР Р…Р Р…РЎвЂ№Р Вµ Р С—Р С•Р В»РЎРЏ.");
      return;
    }
    saveLockRef.current = true;

    const payload = {
      ...parsed.data,
      ...(q.id ? { id: q.id } : {}),
    };
    saveQuestionRef.current = saveQuestion;
    setSaving(true);
    setError("");
    const method = q.id && !String(q.id).startsWith("local-") ? "PUT" : "POST";
    try {
      const res = await fetch("/api/admin/questions", {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const responseIssues = Array.isArray(data.issues) ? data.issues : [];
        if (responseIssues.length) {
          const serverErrors: Record<string, string> = {};
          for (const issue of responseIssues) {
            const path = issue.path?.[0];
            if (path === "savol") serverErrors.savol = lang === "uz" ? "Savol kamida 10 ta belgi bo'lsin." : "Р вЂ™Р С•Р С—РЎР‚Р С•РЎРѓ Р Т‘Р С•Р В»Р В¶Р ВµР Р… РЎРѓР С•Р Т‘Р ВµРЎР‚Р В¶Р В°РЎвЂљРЎРЉ Р Р…Р Вµ Р СР ВµР Р…Р ВµР Вµ 10 РЎРѓР С‘Р СР Р†Р С•Р В»Р С•Р Р†.";
            if (path === "javob") serverErrors.javob = lang === "uz" ? "To'g'ri javobni belgilang." : "Р вЂ™РЎвЂ№Р В±Р ВµРЎР‚Р С‘РЎвЂљР Вµ Р С—РЎР‚Р В°Р Р†Р С‘Р В»РЎРЉР Р…РЎвЂ№Р в„– Р С•РЎвЂљР Р†Р ВµРЎвЂљ.";
            if (path === "mavzu") serverErrors.mavzu = lang === "uz" ? "Mavzuni tekshiring." : "Р СџРЎР‚Р С•Р Р†Р ВµРЎР‚РЎРЉРЎвЂљР Вµ РЎвЂљР ВµР СРЎС“.";
            if (path === "variantlar" && typeof issue.path?.[1] === "number") {
              serverErrors[`variant${issue.path[1]}`] = lang === "uz" ? "Javobni tekshiring." : "Р СџРЎР‚Р С•Р Р†Р ВµРЎР‚РЎРЉРЎвЂљР Вµ Р С•РЎвЂљР Р†Р ВµРЎвЂљ.";
            }
          }
          setFieldErrors(serverErrors);
          setError(lang === "uz" ? "Belgilangan maydonlarni tekshiring." : "Р СџРЎР‚Р С•Р Р†Р ВµРЎР‚РЎРЉРЎвЂљР Вµ Р Р†РЎвЂ№Р Т‘Р ВµР В»Р ВµР Р…Р Р…РЎвЂ№Р Вµ Р С—Р С•Р В»РЎРЏ.");
        } else {
          setSaveFailed(true);
          setError(lang === "uz"
            ? "Saqlab bo'lmadi, qayta urinib ko'ring."
            : "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ РЎРѓР С•РЎвЂ¦РЎР‚Р В°Р Р…Р С‘РЎвЂљРЎРЉ, Р Р…Р В°Р В¶Р СР С‘РЎвЂљР Вµ, РЎвЂЎРЎвЂљР С•Р В±РЎвЂ№ Р С—Р С•Р Р†РЎвЂљР С•РЎР‚Р С‘РЎвЂљРЎРЉ.");
        }
        return;
      }
      if (data.question) {
        setQuestions((current) => [
          ...current.filter((question) => question.id !== data.question.id),
          data.question,
        ]);
      }
      if (q.id || !addNext) {
        setModal((current) => ({
          open: false,
          q: {
            ...current.q,
            savol: "",
            variantlar: ["", "", "", ""],
            javob: -1,
            izoh: "",
          },
        }));
      } else {
        setModal((current) => ({
          ...current,
          q: {
            ...current.q,
            savol: "",
            variantlar: ["", "", "", ""],
            javob: -1,
            izoh: "",
          },
        }));
      }
      setCustomTopicMode(false);
      setFieldErrors({});
      idempotencyKeyRef.current = crypto.randomUUID();
      localStorage.removeItem(QUESTION_DRAFT_KEY);
      setSaveFailed(false);
      showSuccess(lang === "uz" ? (q.id ? "Savol yangilandi" : "Savol qo'shildi") : (q.id ? "Р вЂ™Р С•Р С—РЎР‚Р С•РЎРѓ Р С•Р В±Р Р…Р С•Р Р†Р В»РЎвЂР Р…" : "Р вЂ™Р С•Р С—РЎР‚Р С•РЎРѓ Р Т‘Р С•Р В±Р В°Р Р†Р В»Р ВµР Р…"));
      if (addNext && !q.id) requestAnimationFrame(() => questionInputRef.current?.focus());
      void fetchQuestions();
    } catch {
      setSaveFailed(true);
      setError(lang === "uz"
        ? "Saqlab bo'lmadi, qayta urinib ko'ring."
        : "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ РЎРѓР С•РЎвЂ¦РЎР‚Р В°Р Р…Р С‘РЎвЂљРЎРЉ, Р Р…Р В°Р В¶Р СР С‘РЎвЂљР Вµ, РЎвЂЎРЎвЂљР С•Р В±РЎвЂ№ Р С—Р С•Р Р†РЎвЂљР С•РЎР‚Р С‘РЎвЂљРЎРЉ.");
    } finally {
      saveLockRef.current = false;
      setSaving(false);
    }
  };

  const deleteQuestion = async (id: string) => {
    if (!confirm(lang === "uz" ? "Haqiqatan ham bu savolni o'chirmoqchimisiz?" : "Р вЂ™РЎвЂ№ Р Т‘Р ВµР в„–РЎРѓРЎвЂљР Р†Р С‘РЎвЂљР ВµР В»РЎРЉР Р…Р С• РЎвЂ¦Р С•РЎвЂљР С‘РЎвЂљР Вµ РЎС“Р Т‘Р В°Р В»Р С‘РЎвЂљРЎРЉ РЎРЊРЎвЂљР С•РЎвЂљ Р Р†Р С•Р С—РЎР‚Р С•РЎРѓ?")) return;
    setDeleting(id);
    try {
      const localQuestion = questions.find((question) => question.id === id && question.isLocal);
      if (localQuestion) {
        const overrides = readLocalQuestionOverrides().filter((question) => question.id !== id);
        overrides.push({ ...localQuestion, isDeleted: true });
        localStorage.setItem(LOCAL_QUESTION_OVERRIDES_KEY, JSON.stringify(overrides));
        setQuestions((current) => current.filter((question) => question.id !== id));
        showSuccess(lang === "uz" ? "Savol o'chirildi" : "Р вЂ™Р С•Р С—РЎР‚Р С•РЎРѓ РЎС“Р Т‘Р В°Р В»РЎвЂР Р…");
        return;
      }

      const res = await fetch("/api/admin/questions", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        setError(lang === "uz" ? "O'chirishda xatolik yuz berdi." : "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ РЎС“Р Т‘Р В°Р В»Р С‘РЎвЂљРЎРЉ Р Р†Р С•Р С—РЎР‚Р С•РЎРѓ.");
        return;
      }
      showSuccess(lang === "uz" ? "Savol o'chirildi РІСљвЂњ" : "Р вЂ™Р С•Р С—РЎР‚Р С•РЎРѓ РЎС“Р Т‘Р В°Р В»РЎвЂР Р… РІСљвЂњ");
      fetchQuestions();
    } catch {
      setError(lang === "uz" ? "O'chirishda xatolik yuz berdi." : "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ РЎС“Р Т‘Р В°Р В»Р С‘РЎвЂљРЎРЉ Р Р†Р С•Р С—РЎР‚Р С•РЎРѓ.");
    } finally {
      setDeleting(null);
    }
  };

  const openEdit = (q: Question) => {
    setCustomTopicMode(false);
    setFieldErrors({});
    setError("");
    setModal({ open: true, q: { ...q, variantlar: [...q.variantlar] } });
  };

  const openAdd = () => {
    setCustomTopicMode(false);
    setFieldErrors({});
    setError("");
    const firstFan = getFanlar()[0] || EMPTY_Q.fan;
    const firstTopic = getMavzular(firstFan)[0] || "";
    let question = { ...EMPTY_Q, fan: firstFan, mavzu: firstTopic };
    try {
      const saved = localStorage.getItem(QUESTION_DRAFT_KEY);
      if (saved) {
        const draft = JSON.parse(saved) as { question?: Question; idempotencyKey?: string };
        if (draft.question && Array.isArray(draft.question.variantlar) && draft.question.variantlar.length === 4) {
          question = { ...question, ...draft.question };
          idempotencyKeyRef.current = draft.idempotencyKey || crypto.randomUUID();
        }
      } else {
        idempotencyKeyRef.current = crypto.randomUUID();
      }
    } catch {
      setError(lang === "uz"
        ? "Saqlangan qoralamani o'qib bo'lmadi."
        : "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ Р С—РЎР‚Р С•РЎвЂЎР С‘РЎвЂљР В°РЎвЂљРЎРЉ РЎРѓР С•РЎвЂ¦РЎР‚Р В°Р Р…РЎвЂР Р…Р Р…РЎвЂ№Р в„– РЎвЂЎР ВµРЎР‚Р Р…Р С•Р Р†Р С‘Р С”.");
      idempotencyKeyRef.current = crypto.randomUUID();
    }
    setModal({
      open: true,
      q: question,
    });
  };

  // Filterlangan savollar
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchFan = selectedFanFilter === "ALL" || q.fan === selectedFanFilter;
      const matchSearch =
        searchQuery === "" ||
        q.savol.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.mavzu.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.variantlar.some((v) => v.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchFan && matchSearch;
    });
  }, [questions, selectedFanFilter, searchQuery]);

  // Guruhlangan
  const grouped = useMemo(() => {
    const fans = [...new Set(filteredQuestions.map((q) => q.fan))];
    return fans.map((fan) => {
      const fanQuestions = filteredQuestions.filter((q) => q.fan === fan);
      const mavzular = [...new Set(fanQuestions.map((q) => q.mavzu))];
      return {
        fan,
        mavzular: mavzular.map((mavzu) => ({
          mavzu,
          items: fanQuestions.filter((q) => q.mavzu === mavzu),
        })),
      };
    });
  }, [filteredQuestions]);

  const uniqueFans = useMemo(() => [...new Set(questions.map((q) => q.fan))], [questions]);
  const uniqueMavzularCount = useMemo(() => new Set(questions.map((q) => q.mavzu)).size, [questions]);
  const hasLocalQuestions = useMemo(() => questions.some((q) => q.isLocal), [questions]);

  // ==========================================
  // LOGIN SCREEN
  // ==========================================
  if (!token) {
    return (
      <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="liquid-border w-full max-w-md p-8 sm:p-10 bg-white shadow-2xl relative z-10"
          >
            <div className="flex items-center justify-between mb-8">
              <Link
                href="/"
                className="text-xs font-semibold text-slate-500 hover:text-violet-600 flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft size={14} />
                {strings.quiz.home}
              </Link>
              <span className="protected-badge inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border">
                <ShieldCheck size={13} />
                {lang === "uz" ? "Himoyalangan" : "Р вЂ”Р В°РЎвЂ°Р С‘РЎвЂ°Р ВµР Р…Р С•"}
              </span>
            </div>

            <div className="text-center mb-8">
              <div className="relative inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-linear-to-tr from-(--primary) to-(--primary-hover) text-(--primary-contrast) shadow-lg shadow-violet-500/30 mb-4">
                <KeyRound size={26} />
              </div>
              <h1 className="text-2xl font-extrabold text-(--text) tracking-tight mb-2">
                Top History РІР‚Сћ Admin Panel
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto">
                {lang === "uz" ? "Boshqaruv paneliga kirish uchun token kiriting" : "Р вЂ™Р Р†Р ВµР Т‘Р С‘РЎвЂљР Вµ РЎвЂљР С•Р С”Р ВµР Р… Р Т‘Р В»РЎРЏ Р Р†РЎвЂ¦Р С•Р Т‘Р В° Р Р† Р С—Р В°Р Р…Р ВµР В»РЎРЉ РЎС“Р С—РЎР‚Р В°Р Р†Р В»Р ВµР Р…Р С‘РЎРЏ"}
              </p>
            </div>

            {error && (
              <div className="p-3 mb-5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  {strings.editor.token}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder={lang === "uz" ? "Admin tokenini kiriting" : "Р вЂ™Р Р†Р ВµР Т‘Р С‘РЎвЂљР Вµ РЎвЂљР С•Р С”Р ВµР Р… Р В°Р Т‘Р СР С‘Р Р…Р С‘РЎРѓРЎвЂљРЎР‚Р В°РЎвЂљР С•РЎР‚Р В°"}
                    className="modern-input pr-10"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw size={16} className="animate-spin" />
                    {lang === "uz" ? "Tekshirilmoqda..." : "Р СџРЎР‚Р С•Р Р†Р ВµРЎР‚Р С”Р В°..."}
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <LogIn size={16} />
                    {lang === "uz" ? "Tizimga kirish" : "Р вЂ™Р С•Р в„–РЎвЂљР С‘ Р Р† РЎРѓР С‘РЎРѓРЎвЂљР ВµР СРЎС“"}
                  </span>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-[11px] text-(--text-muted)">
              {lang === "uz" ? "Token server konfiguratsiyasida saqlanadi." : "Р СћР С•Р С”Р ВµР Р… РЎвЂ¦РЎР‚Р В°Р Р…Р С‘РЎвЂљРЎРѓРЎРЏ Р Р† Р Р…Р В°РЎРѓРЎвЂљРЎР‚Р С•Р в„–Р С”Р В°РЎвЂ¦ РЎРѓР ВµРЎР‚Р Р†Р ВµРЎР‚Р В°."}
            </p>
          </motion.div>
        </main>
      </div>
    );
  }

  // ==========================================
  // MAIN ADMIN DASHBOARD
  // ==========================================
  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />

      <main className="section-space flex-1">
        <div className="site-container">
          {/* Sync to Supabase Banner (Agar lokal savollar bo'lsa) */}
          {hasLocalQuestions && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500 text-slate-950 font-bold shrink-0">
                  <CloudUpload size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    {lang === "uz" ? "Lokal savollar yuklangan (Supabase bo'sh)" : "Р вЂ”Р В°Р С–РЎР‚РЎС“Р В¶Р ВµР Р…РЎвЂ№ Р В»Р С•Р С”Р В°Р В»РЎРЉР Р…РЎвЂ№Р Вµ Р Р†Р С•Р С—РЎР‚Р С•РЎРѓРЎвЂ№ (Supabase Р С—РЎС“РЎРѓРЎвЂљ)"}
                  </h4>
                  <p className="text-xs text-slate-600">
                    {lang === "uz"
                      ? `Barcha ${LOCAL_QUESTIONS.length} ta savolni Supabase doimiy bazasiga 1 bosishda saqlab qo'yishingiz mumkin.`
                      : `Р вЂ™РЎвЂ№ Р СР С•Р В¶Р ВµРЎвЂљР Вµ РЎРѓР С•РЎвЂ¦РЎР‚Р В°Р Р…Р С‘РЎвЂљРЎРЉ Р Р†РЎРѓР Вµ ${LOCAL_QUESTIONS.length} Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР С•Р Р† Р Р† Р С—Р С•РЎРѓРЎвЂљР С•РЎРЏР Р…Р Р…РЎС“РЎР‹ Р В±Р В°Р В·РЎС“ Supabase Р Р† 1 Р С”Р В»Р С‘Р С”.`}
                  </p>
                </div>
              </div>
              <button
                onClick={handleSyncToSupabase}
                disabled={syncing}
                className="btn-primary btn-sync text-xs whitespace-nowrap"
              >
                {syncing ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    {lang === "uz" ? "Yuklanmoqda..." : "Р вЂ”Р В°Р С–РЎР‚РЎС“Р В·Р С”Р В°..."}
                  </>
                ) : (
                  <>
                    <CloudUpload size={14} />
                    {lang === "uz" ? "Supabase'ga yuklash" : "Р вЂ”Р В°Р С–РЎР‚РЎС“Р В·Р С‘РЎвЂљРЎРЉ Р Р† Supabase"}
                  </>
                )}
              </button>
            </motion.div>
          )}

          {/* Top Header */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                <Link href="/" className="hover:text-violet-600 flex items-center gap-1">
                  <ArrowLeft size={13} /> {strings.quiz.home}
                </Link>
                <span>/</span>
                <span className="text-violet-600">{strings.admin.title}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-(--text) tracking-tight">
                Top History РІР‚Сћ Admin Panel
              </h1>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <Link href="/statistika">
                <button className="btn-ghost">
                  <BarChart2 size={16} className="text-emerald-500" />
                  <span>{strings.nav.stats}</span>
                </button>
              </Link>
              <button onClick={openAdd} className="btn-primary">
                <Plus size={17} />
                <span>{strings.admin.addQuestion}</span>
              </button>
              <button
                onClick={async () => {
                  await fetch("/api/admin/session", { method: "DELETE" });
                  setToken("");
                  setQuestions([]);
                }}
                className="btn-ghost text-rose-500 hover:text-rose-600"
                title="Chiqish"
              >
                {strings.admin.logout}
              </button>
            </div>
          </header>

          {/* Mini Stats Banner */}
          <section className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">
            <div className="glass p-4 rounded-2xl flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-600 shrink-0">
                <HelpCircle size={20} />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">{strings.admin.totalQuestions}</div>
                <div className="text-xl font-extrabold text-(--text) tracking-tight">{lang === "uz" ? uzPlural(questions.length, "savol") : ruPlural(questions.length, "Р Р†Р С•Р С—РЎР‚Р С•РЎРѓ", "Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР В°", "Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР С•Р Р†")}</div>
              </div>
            </div>

            <div className="glass p-4 rounded-2xl flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600 shrink-0">
                <BookOpen size={20} />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">{strings.admin.totalTopics}</div>
                <div className="text-xl font-extrabold text-(--text) tracking-tight">{lang === "uz" ? uzPlural(uniqueMavzularCount, "mavzu") : ruPlural(uniqueMavzularCount, "РЎвЂљР ВµР СР В°", "РЎвЂљР ВµР СРЎвЂ№", "РЎвЂљР ВµР С")}</div>
              </div>
            </div>

            <div className="glass p-4 rounded-2xl col-span-2 sm:col-span-1 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 shrink-0">
                <Sparkles size={20} />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">{strings.admin.totalSubjects}</div>
                <div className="text-xl font-extrabold text-(--text) tracking-tight">{lang === "uz" ? uzPlural(uniqueFans.length || 2, "fan") : ruPlural(uniqueFans.length || 2, "Р С—РЎР‚Р ВµР Т‘Р СР ВµРЎвЂљ", "Р С—РЎР‚Р ВµР Т‘Р СР ВµРЎвЂљР В°", "Р С—РЎР‚Р ВµР Т‘Р СР ВµРЎвЂљР С•Р Р†")}</div>
              </div>
            </div>
          </section>

          {/* Search & Filter Bar */}
          <div className="glass p-3 sm:p-4 rounded-2xl mb-8 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={strings.admin.searchPlaceholder}
                className="modern-input pl-10 pr-8 py-2 text-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setSelectedFanFilter("ALL")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  selectedFanFilter === "ALL"
                    ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                {lang === "uz" ? "Barchasi" : "Р вЂ™РЎРѓР Вµ"} ({questions.length})
              </button>
              {uniqueFans.map((fan) => (
                <button
                  key={fan}
                  onClick={() => setSelectedFanFilter(fan)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    selectedFanFilter === fan
                      ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                      : "text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {fan.includes("O'zbekiston") ? <Landmark size={13} /> : <Globe2 size={13} />}
                  {fan}
                </button>
              ))}
            </div>
          </div>

          {/* Alerts */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-sm flex items-center gap-3"
              >
                <AlertCircle size={18} className="shrink-0" />
                <span className="flex-1 font-medium">{error}</span>
                <button onClick={() => setError("")}><X size={16} /></button>
              </motion.div>
            )}
            {success && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-sm flex items-center gap-3"
              >
                <CheckCircle2 size={18} className="shrink-0" />
                <span className="flex-1 font-bold">{success}</span>
                <button onClick={() => setSuccess("")}><X size={16} /></button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Questions grouped */}
          {loading ? (
            <div className="py-24 text-center">
              <RefreshCw size={28} className="animate-spin text-violet-600 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-500">
                {lang === "uz" ? "Savollar yuklanmoqda..." : "Р вЂ”Р В°Р С–РЎР‚РЎС“Р В·Р С”Р В° Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР С•Р Р†..."}
              </p>
            </div>
          ) : grouped.length === 0 ? (
            <div className="glass p-12 text-center rounded-3xl">
              <div className="w-14 h-14 rounded-2xl bg-violet-500/10 text-violet-600 flex items-center justify-center mx-auto mb-3">
                <Search size={26} />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">
                {strings.admin.emptyState}
              </h3>
              <p className="text-xs text-slate-500 mb-5 max-w-sm mx-auto">
                {strings.admin.emptyStateDesc}
              </p>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                <button onClick={openAdd} className="btn-primary text-xs">
                  <Plus size={15} /> {strings.admin.addQuestion}
                </button>
                <button onClick={handleSyncToSupabase} disabled={syncing} className="btn-ghost text-xs">
                  <CloudUpload size={15} /> {strings.admin.syncLocal}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-10">
              {grouped.map((group) => (
                <div key={group.fan} className="space-y-6">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
                    <div className="p-1.5 rounded-xl bg-violet-500/10 text-violet-600">
                      {group.fan.includes("O'zbekiston") ? <Landmark size={18} /> : <Globe2 size={18} />}
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 tracking-tight">{group.fan}</h2>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 font-bold">
                      {lang === "uz"
                        ? uzPlural(group.mavzular.reduce((acc, m) => acc + m.items.length, 0), "savol")
                        : ruPlural(group.mavzular.reduce((acc, m) => acc + m.items.length, 0), "Р Р†Р С•Р С—РЎР‚Р С•РЎРѓ", "Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР В°", "Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР С•Р Р†")}
                    </span>
                  </div>

                  <div className="space-y-6">
                    {group.mavzular.map((m) => (
                      <div key={m.mavzu} className="space-y-3">
                        <div className="flex items-center justify-between text-xs text-slate-500 pl-1 font-semibold">
                          <span className="flex items-center gap-1.5 text-slate-800">
                            <span className="w-2 h-2 rounded-full bg-violet-600" />
                            {m.mavzu}
                          </span>
                          <span>{m.items.length} {lang === "uz" ? "ta savol" : "Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР С•Р Р†"}</span>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5">
                          {m.items.map((q, idx) => (
                            <div
                              key={q.id || idx}
                              className="glass p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                            >
                              <div className="flex-1 min-w-0 pr-2">
                                <div className="flex items-start gap-3">
                                  <span className="text-xs font-mono font-bold text-slate-400 mt-0.5">#{idx + 1}</span>
                                  <div className="space-y-1">
                                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                                      {q.savol}
                                    </p>
                                    <div className="flex items-center gap-2 flex-wrap text-xs">
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 font-bold">
                                        <CheckCircle2 size={12} />
                                        {["A", "B", "C", "D"][q.javob]}: {q.variantlar[q.javob]}
                                      </span>
                                      {q.izoh && (
                                        <span className="text-slate-500 text-[11px] truncate max-w-sm">
                                          СЂСџвЂ™РЋ {q.izoh}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                <button
                                  onClick={() => openEdit(q)}
                                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                                  title={strings.editor.edit}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  onClick={() => q.id && deleteQuestion(q.id)}
                                  disabled={deleting === q.id}
                                  className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition-colors"
                                  title={strings.editor.delete}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Modal: Tahrirlash / Yangi savol */}
          <AnimatePresence>
            {modal.open && (
              <div
                className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm max-[480px]:p-0"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) closeModal();
                }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  ref={modalRef}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="question-modal-title"
                  className="liquid-border flex max-h-[calc(100dvh-32px)] w-full max-w-xl flex-col overflow-hidden bg-(--bg-elevated) p-0 max-[480px]:h-dvh max-[480px]:max-h-dvh max-[480px]:max-w-none max-[480px]:rounded-none"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-4 border-b border-(--border) bg-(--bg-elevated) px-6 py-4">
                    <div>
                      <h3 id="question-modal-title" className="flex items-center gap-2 text-lg font-bold text-(--text)">
                        {modal.q.id ? <Pencil size={18} className="text-violet-600" /> : <Plus size={18} className="text-violet-600" />}
                        {modal.q.id ? strings.editor.editQuestion : strings.editor.newQuestion}
                      </h3>
                    </div>
                    <button
                      type="button"
                      aria-label={lang === "uz" ? "Modalni yopish" : "Р вЂ”Р В°Р С”РЎР‚РЎвЂ№РЎвЂљРЎРЉ Р С•Р С”Р Р…Р С•"}
                      onClick={() => closeModal()}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-(--border) text-(--text-muted) hover:bg-(--bg-muted)"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
                    {error && (
                      <div role="alert" className="rounded-xl border-2 border-(--danger) bg-red-50 p-3 text-sm font-bold text-red-900">
                        <div className="flex items-center justify-between gap-3">
                          <span>{error}</span>
                          {saveFailed && (
                            <button
                              type="button"
                              onClick={() => void saveQuestion(modal.open)}
                              disabled={saving}
                              className="min-h-11 shrink-0 rounded-lg border-2 border-current px-3 text-xs font-extrabold"
                            >
                              {lang === "uz" ? "Qayta urinish" : "Р СџР С•Р Р†РЎвЂљР С•РЎР‚Р С‘РЎвЂљРЎРЉ"}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          {strings.editor.subject}
                        </label>
                        <select
                          value={modal.q.fan}
                          onChange={(e) => {
                            const fan = e.target.value;
                            const firstTopic = getMavzular(fan)[0] || "";
                            setCustomTopicMode(false);
                            setModal((m) => ({ ...m, q: { ...m.q, fan, mavzu: firstTopic } }));
                          }}
                          className="modern-input"
                        >
                          {getFanlar().map((fan) => (
                            <option key={fan} value={fan}>{fan}</option>
                          ))}
                        </select>
                        {fieldErrors.fan && <p className="field-error">{fieldErrors.fan}</p>}
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          {strings.editor.grade}
                        </label>
                        <select
                          value={modal.q.sinf || 8}
                          onChange={(e) => setModal((m) => ({ ...m, q: { ...m.q, sinf: Number(e.target.value) } }))}
                          className="modern-input"
                        >
                          <option value={8}>{lang === "uz" ? "8-sinf" : "8 Р С”Р В»Р В°РЎРѓРЎРѓ"}</option>
                          <option value={9}>{lang === "uz" ? "9-sinf" : "9 Р С”Р В»Р В°РЎРѓРЎРѓ"}</option>
                          <option value={10}>{lang === "uz" ? "10-sinf" : "10 Р С”Р В»Р В°РЎРѓРЎРѓ"}</option>
                          <option value={11}>{lang === "uz" ? "11-sinf" : "11 Р С”Р В»Р В°РЎРѓРЎРѓ"}</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                          {lang === "uz" ? "Savol tili" : "Р Р‡Р В·РЎвЂ№Р С” Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР В°"}
                        </label>
                        <select
                          value={modal.q.language || lang}
                          onChange={(e) => setModal((current) => ({
                            ...current,
                            q: { ...current.q, language: e.target.value as "uz" | "ru" },
                          }))}
                          className="modern-input"
                        >
                          <option value="uz">O&apos;zbekcha</option>
                          <option value="ru">Р В РЎС“РЎРѓРЎРѓР С”Р С‘Р в„–</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                          {lang === "uz" ? "Holati" : "Р РЋРЎвЂљР В°РЎвЂљРЎС“РЎРѓ"}
                        </label>
                        <select
                          value={modal.q.status || "draft"}
                          onChange={(e) => setModal((current) => ({
                            ...current,
                            q: { ...current.q, status: e.target.value as "draft" | "published" },
                          }))}
                          className="modern-input"
                        >
                          <option value="draft">{lang === "uz" ? "Qoralama" : "Р В§Р ВµРЎР‚Р Р…Р С•Р Р†Р С‘Р С”"}</option>
                          <option value="published">{lang === "uz" ? "Chop etilgan" : "Р С›Р С—РЎС“Р В±Р В»Р С‘Р С”Р С•Р Р†Р В°Р Р…"}</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          {strings.editor.topic}
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const nextMode = !customTopicMode;
                            setCustomTopicMode(nextMode);
                            setModal((current) => ({
                              ...current,
                              q: { ...current.q, mavzu: nextMode ? "" : (getMavzular(current.q.fan)[0] || "") },
                            }));
                            setFieldErrors((current) => ({ ...current, mavzu: "" }));
                          }}
                          className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700"
                        >
                          {customTopicMode ? strings.editor.chooseTopic : strings.editor.addTopic}
                        </button>
                      </div>
                      {customTopicMode ? (
                        <>
                          <input
                            type="text"
                            maxLength={160}
                            value={modal.q.mavzu}
                            onChange={(e) => {
                              setModal((m) => ({ ...m, q: { ...m.q, mavzu: e.target.value } }));
                              setFieldErrors((current) => ({ ...current, mavzu: "" }));
                            }}
                            placeholder={strings.editor.newTopicPlaceholder}
                            className={`modern-input ${fieldErrors.mavzu ? "field-invalid" : ""}`}
                            autoFocus
                          />
                          {fieldErrors.mavzu && <p className="field-error">{fieldErrors.mavzu}</p>}
                        </>
                      ) : (
                        <select
                          value={modal.q.mavzu}
                          onChange={(e) => {
                            setModal((m) => ({ ...m, q: { ...m.q, mavzu: e.target.value } }));
                            setFieldErrors((current) => ({ ...current, mavzu: "" }));
                          }}
                          className={`modern-input ${fieldErrors.mavzu ? "field-invalid" : ""}`}
                        >
                          <option value="">{lang === "uz" ? "Mavzuni tanlang" : "Р вЂ™РЎвЂ№Р В±Р ВµРЎР‚Р С‘РЎвЂљР Вµ РЎвЂљР ВµР СРЎС“"}</option>
                          {[...new Set([
                            ...getMavzular(modal.q.fan),
                            ...questions.filter((q) => q.fan === modal.q.fan).map((q) => q.mavzu),
                          ])].map((topic) => (
                            <option key={topic} value={topic}>{topic}</option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        {strings.editor.question}
                      </label>
                      <textarea
                        rows={3}
                        maxLength={2000}
                        ref={questionInputRef}
                        value={modal.q.savol}
                        onChange={(e) => {
                          setModal((m) => ({ ...m, q: { ...m.q, savol: e.target.value } }));
                          setFieldErrors((current) => ({ ...current, savol: "" }));
                        }}
                        placeholder={lang === "uz" ? "Savol matnini kiriting" : "Р вЂ™Р Р†Р ВµР Т‘Р С‘РЎвЂљР Вµ РЎвЂљР ВµР С”РЎРѓРЎвЂљ Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР В°"}
                        className={`modern-input resize-none ${fieldErrors.savol ? "field-invalid" : ""}`}
                      />
                      {fieldErrors.savol && <p className="field-error">{fieldErrors.savol}</p>}
                      {modal.q.savol.trim() && questions.some((question) =>
                        question.fan === modal.q.fan &&
                        question.mavzu === modal.q.mavzu &&
                        areSimilarQuestions(question.savol, modal.q.savol),
                      ) && (
                        <p role="status" className="mt-2 text-sm font-semibold text-amber-700">
                          {lang === "uz"
                            ? "Shu mavzuda juda o'xshash savol mavjud."
                            : "Р вЂ™ РЎРЊРЎвЂљР С•Р в„– РЎвЂљР ВµР СР Вµ РЎС“Р В¶Р Вµ Р ВµРЎРѓРЎвЂљРЎРЉ Р С•РЎвЂЎР ВµР Р…РЎРЉ Р С—Р С•РЎвЂ¦Р С•Р В¶Р С‘Р в„– Р Р†Р С•Р С—РЎР‚Р С•РЎРѓ."}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        {strings.editor.options}
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {modal.q.variantlar.map((variant, idx) => (
                          <div key={idx} className="flex flex-col items-start gap-1">
                            <span className="text-xs font-mono font-bold text-slate-400">{String.fromCharCode(65 + idx)}.</span>
                            <input
                              type="text"
                              maxLength={300}
                              value={variant}
                              onChange={(e) => {
                                const newVariantlar = [...modal.q.variantlar];
                                newVariantlar[idx] = e.target.value;
                                setModal((m) => ({ ...m, q: { ...m.q, variantlar: newVariantlar } }));
                                setFieldErrors((current) => ({ ...current, [`variant${idx}`]: "" }));
                              }}
                              placeholder={lang === "uz" ? "Variant matnini kiriting" : "Р вЂ™Р Р†Р ВµР Т‘Р С‘РЎвЂљР Вµ РЎвЂљР ВµР С”РЎРѓРЎвЂљ Р Р†Р В°РЎР‚Р С‘Р В°Р Р…РЎвЂљР В°"}
                              className={`modern-input ${fieldErrors[`variant${idx}`] ? "field-invalid" : ""}`}
                            />
                            {fieldErrors[`variant${idx}`] && <p className="field-error">{fieldErrors[`variant${idx}`]}</p>}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        {lang === "uz" ? "To'g'ri javob" : "Р СџРЎР‚Р В°Р Р†Р С‘Р В»РЎРЉР Р…РЎвЂ№Р в„– Р С•РЎвЂљР Р†Р ВµРЎвЂљ"}
                      </label>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {modal.q.variantlar.map((variant, idx) => (
                          <label
                            key={idx}
                            className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 text-sm font-bold ${
                              modal.q.javob === idx
                                ? "border-violet-600 bg-violet-500/10 text-violet-700"
                                : "border-(--border) text-(--text)"
                            }`}
                          >
                            <input
                              type="radio"
                              name="correct-answer"
                              value={idx}
                              checked={modal.q.javob === idx}
                              disabled={!variant.trim()}
                              onChange={() => {
                                setModal((current) => ({ ...current, q: { ...current.q, javob: idx } }));
                                setFieldErrors((current) => ({ ...current, javob: "" }));
                              }}
                              className="h-5 w-5 accent-violet-600"
                            />
                            <span>{String.fromCharCode(65 + idx)}</span>
                          </label>
                        ))}
                      </div>
                      {fieldErrors.javob && <p className="field-error">{fieldErrors.javob}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        {strings.editor.note}
                      </label>
                      <textarea
                        rows={2}
                        maxLength={500}
                        value={modal.q.izoh}
                        onChange={(e) => {
                          setModal((m) => ({ ...m, q: { ...m.q, izoh: e.target.value } }));
                          setFieldErrors((current) => ({ ...current, izoh: "" }));
                        }}
                        placeholder={lang === "uz" ? "Izoh qo'shish" : "Р вЂќР С•Р В±Р В°Р Р†Р С‘РЎвЂљРЎРЉ Р С—РЎР‚Р С‘Р СР ВµРЎвЂЎР В°Р Р…Р С‘Р Вµ"}
                        className={`modern-input resize-none ${fieldErrors.izoh ? "field-invalid" : ""}`}
                      />
                      {fieldErrors.izoh && <p className="field-error">{fieldErrors.izoh}</p>}
                    </div>

                    <div className="rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-(--text-muted)">
                        {lang === "uz" ? "O'quvchi ko'rinishi" : "Р СџРЎР‚Р ВµР Т‘Р С—РЎР‚Р С•РЎРѓР СР С•РЎвЂљРЎР‚ Р Т‘Р В»РЎРЏ РЎС“РЎвЂЎР ВµР Р…Р С‘Р С”Р В°"}
                      </p>
                      <p className="mb-3 font-bold">{modal.q.savol.trim() || (lang === "uz" ? "Savol matni" : "Р СћР ВµР С”РЎРѓРЎвЂљ Р Р†Р С•Р С—РЎР‚Р С•РЎРѓР В°")}</p>
                      <ol className="space-y-1">
                        {modal.q.variantlar.map((answer, index) => (
                          <li key={index} className="rounded-lg px-2 py-1 text-sm">
                            {String.fromCharCode(65 + index)}. {answer.trim() || (lang === "uz" ? "Javob varianti" : "Р вЂ™Р В°РЎР‚Р С‘Р В°Р Р…РЎвЂљ Р С•РЎвЂљР Р†Р ВµРЎвЂљР В°")}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="question-modal-footer sticky bottom-0 z-10 flex shrink-0 flex-col-reverse gap-3 border-t border-(--border) bg-(--bg-elevated) px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
                    <button
                      type="button"
                      onClick={() => void saveQuestion(false)}
                      disabled={saving}
                      className="btn-primary w-full sm:w-auto"
                    >
                      {saving ? (
                        <span className="flex items-center gap-2">
                          <RefreshCw size={16} className="animate-spin" />
                          {lang === "uz" ? "Saqlanmoqda..." : "Р РЋР С•РЎвЂ¦РЎР‚Р В°Р Р…Р ВµР Р…Р С‘Р Вµ..."}
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <Save size={16} />
                          {modal.q.id ? strings.editor.saveChanges : strings.editor.saveQuestion}
                        </span>
                      )}
                    </button>
                    {!modal.q.id && (
                      <button
                        type="button"
                        onClick={() => void saveQuestion(true)}
                        disabled={saving}
                        className="btn-ghost w-full sm:w-auto"
                        title={lang === "uz" ? "Ctrl+Enter" : "Ctrl+Enter"}
                      >
                        {lang === "uz" ? "Saqlash va keyingisini qo'shish" : "Р РЋР С•РЎвЂ¦РЎР‚Р В°Р Р…Р С‘РЎвЂљРЎРЉ Р С‘ Р Т‘Р С•Р В±Р В°Р Р†Р С‘РЎвЂљРЎРЉ РЎРѓР В»Р ВµР Т‘РЎС“РЎР‹РЎвЂ°Р С‘Р в„–"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => closeModal()}
                      disabled={saving}
                      className="btn-ghost w-full sm:w-auto"
                    >
                      <X size={16} />
                      {strings.editor.close}
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
