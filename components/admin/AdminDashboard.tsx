"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CloudUpload,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { GRADES, getSubjectsForGrade } from "@/lib/curriculum";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import type { Lang, Question, Topic } from "@/types";

const EMPTY_Q: Question = {
  fan: "O'zbekiston tarixi",
  mavzu: "",
  savol: "",
  variantlar: ["", "", "", ""],
  javob: 0,
  izoh: "",
  sinf: 8,
  lang: "uz",
};

const EMPTY_TOPIC: Topic = {
  grade: 8,
  subject: "O'zbekiston tarixi",
  title: "",
  kahoot_url: "",
  blooket_url: "",
  gimkit_url: "",
  bamboozle_url: "",
};

export default function AdminDashboard() {
  const router = useRouter();
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const t = dict.admin;

  const [tab, setTab] = useState<"questions" | "topics">("questions");
  const [dbConfigured, setDbConfigured] = useState(true);
  const [missingEnv, setMissingEnv] = useState<string[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState<number | "ALL">("ALL");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const QUESTION_DRAFT_KEY = "top_history_admin_question_draft";

  const [qModal, setQModal] = useState<{ open: boolean; q: Question }>({
    open: false,
    q: { ...EMPTY_Q, variantlar: ["", "", "", ""] },
  });

  const [tModal, setTModal] = useState<{ open: boolean; topic: Topic }>({
    open: false,
    topic: { ...EMPTY_TOPIC },
  });

  const flashSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 4000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [qRes, tRes] = await Promise.all([
        fetch("/api/admin/questions", { cache: "no-store" }),
        fetch("/api/admin/topics", { cache: "no-store" }),
      ]);
      if (qRes.status === 401 || tRes.status === 401) {
        router.push("/admin/login");
        return;
      }
      const qData = await qRes.json();
      const tData = await tRes.json();
      setDbConfigured(Boolean(qData.dbConfigured));
      setMissingEnv(Array.isArray(qData.missingEnv) ? qData.missingEnv : []);
      setQuestions(Array.isArray(qData.questions) ? qData.questions : []);
      setTopics(Array.isArray(tData.topics) ? tData.topics : []);
    } catch {
      setError("Failed to load admin data.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!qModal.open) return;
    try {
      localStorage.setItem(QUESTION_DRAFT_KEY, JSON.stringify(qModal.q));
    } catch {}
  }, [qModal.open, qModal.q]);

  useEffect(() => {
    if (!qModal.open) {
      try {
        const raw = localStorage.getItem(QUESTION_DRAFT_KEY);
        if (raw) {
          const draft = JSON.parse(raw) as Question;
          if (draft?.savol || draft?.variantlar?.some((option) => option)) {
            setQModal({ open: false, q: { ...draft, variantlar: [...(draft.variantlar || ["", "", "", ""])] } });
          }
        }
      } catch {}
    }
  }, []);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (gradeFilter !== "ALL" && (q.sinf || 8) !== gradeFilter) return false;
      if (!search.trim()) return true;
      const needle = search.toLowerCase();
      return (
        q.savol.toLowerCase().includes(needle) ||
        q.mavzu.toLowerCase().includes(needle) ||
        q.fan.toLowerCase().includes(needle)
      );
    });
  }, [questions, gradeFilter, search]);

  const duplicateQuestion = useMemo(() => {
    const question = qModal.q.savol.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
    if (question.length < 10) return null;
    return questions.find((item) =>
      item.mavzu === qModal.q.mavzu &&
      item.savol.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ") === question
    ) || null;
  }, [qModal.q, questions]);

  const saveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    const q = qModal.q;
    const method = q.id && !q.id.startsWith("local-") ? "PUT" : "POST";
    const idempotencyKey = crypto.randomUUID();
    const res = await fetch("/api/admin/questions", {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...q, idempotencyKey }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Save failed");
      setSaving(false);
      return;
    }
    setQModal({
      open: true,
      q: {
        ...qModal.q,
        savol: "",
        variantlar: ["", "", "", ""],
        javob: 0,
        izoh: "",
      },
    });
    flashSuccess("Saved!");
    setSaving(false);
    try { localStorage.removeItem(QUESTION_DRAFT_KEY); } catch {}
    await loadData();
  };

  const deleteQuestion = async (id: string) => {
    if (!confirm("Delete this question?")) return;
    const res = await fetch("/api/admin/questions", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Delete failed");
      return;
    }
    flashSuccess("Deleted!");
    await loadData();
  };

  const saveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admin/topics", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(tModal.topic),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Failed to save topic");
      return;
    }
    setTModal({ open: false, topic: { ...EMPTY_TOPIC } });
    flashSuccess("Topic & links saved!");
    await loadData();
  };

  const deleteTopic = async (id: string) => {
    if (!confirm("Delete this topic?")) return;
    const res = await fetch("/api/admin/topics", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      flashSuccess("Topic deleted!");
      await loadData();
    }
  };

  const handleSeed = async () => {
    setError("");
    const res = await fetch("/api/admin/seed", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Seed failed");
      return;
    }
    flashSuccess(data.message || "Imported!");
    await loadData();
  };

  const handleLogout = async () => {
    await fetch("/api/admin/session", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="site-container max-w-6xl w-full space-y-6 self-start">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-(--text)">
            {t.loginTitle}
          </h1>
          <p className="text-xs font-bold text-(--text-muted)">
            {questions.length} {dict.quizFlow.questionsWord} • {topics.length} {t.tabTopics}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a href="/admin/bulk" className="btn-ghost min-h-11 px-3.5 text-xs">Bulk import</a>
          <a href="/admin/users" className="btn-ghost min-h-11 px-3.5 text-xs">Users</a>
          <button type="button" onClick={handleSeed} className="btn-ghost min-h-11 px-3.5 text-xs">
            <CloudUpload size={15} />
            <span>{t.syncLocal}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              tab === "questions"
                ? setQModal({
                    open: true,
                    q: { ...EMPTY_Q, variantlar: ["", "", "", ""] },
                  })
                : setTModal({ open: true, topic: { ...EMPTY_TOPIC } })
            }
            className="btn-primary min-h-11 px-4 text-xs"
          >
            <Plus size={15} />
            <span>{tab === "questions" ? t.addQuestion : t.addTopic}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-ghost min-h-11 px-3.5 text-xs text-(--danger)"
          >
            <LogOut size={15} />
            <span>{t.logout}</span>
          </button>
        </div>
      </div>

      {!dbConfigured && (
        <div className="rounded-2xl border-[3px] border-(--border) bg-(--accent) p-4 text-xs sm:text-sm font-black text-white flex items-center gap-3">
          <AlertTriangle size={20} className="shrink-0" />
          <div>
            <p>{t.dbNotConfigured}</p>
            {missingEnv.length > 0 && (
              <p className="mt-1 break-words font-bold">
                {missingEnv.join(", ")}
              </p>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border-2 border-(--danger) bg-(--bg-muted) p-3.5 text-sm font-bold text-(--danger)">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-2xl border-2 border-(--success) bg-(--bg-muted) p-3.5 text-sm font-bold text-(--success)">
          {success}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("questions")}
          className={`min-h-11 rounded-xl border-[2.5px] border-(--border) px-5 text-sm font-black ${
            tab === "questions"
              ? "bg-(--accent) text-white"
              : "bg-(--bg-elevated) text-(--text)"
          }`}
        >
          {t.tabQuestions} ({questions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("topics")}
          className={`min-h-11 rounded-xl border-[2.5px] border-(--border) px-5 text-sm font-black ${
            tab === "topics"
              ? "bg-(--accent) text-white"
              : "bg-(--bg-elevated) text-(--text)"
          }`}
        >
          {t.tabTopics} ({topics.length})
        </button>
      </div>

      {loading ? (
        <div className="brutal-card p-10 text-center font-extrabold">
          {dict.quizFlow.loadingQuestions}
        </div>
      ) : tab === "questions" ? (
        <div className="space-y-4">
          {/* Search & Grade filter */}
          <div className="brutal-card p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-(--text-muted)" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="modern-input pl-10"
              />
            </div>
            <select
              value={gradeFilter}
              onChange={(e) =>
                setGradeFilter(e.target.value === "ALL" ? "ALL" : Number(e.target.value))
              }
              className="modern-input sm:w-40"
            >
              <option value="ALL">{t.allGrades}</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g} {dict.quizFlow.gradeLabel}
                </option>
              ))}
            </select>
          </div>

          {/* Questions List */}
          <div className="space-y-2.5">
            {filteredQuestions.map((q) => (
              <div
                key={q.id || q.savol}
                className="brutal-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-black">
                    <span className="rounded-md bg-(--accent) px-2 py-0.5 text-white">
                      {q.sinf || 8} {dict.quizFlow.gradeLabel}
                    </span>
                    <span className="rounded-md bg-(--bg-muted) px-2 py-0.5 text-(--text)">
                      {q.fan}
                    </span>
                    <span className="rounded-md bg-(--bg-muted) px-2 py-0.5 text-(--text-muted)">
                      {q.mavzu}
                    </span>
                  </div>
                  <p className="font-extrabold text-sm text-(--text)">{q.savol}</p>
                  <p className="text-xs font-bold text-(--success)">
                    ✓ {["A", "B", "C", "D"][q.javob]}: {q.variantlar[q.javob]}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setQModal({
                        open: true,
                        q: { ...q, variantlar: [...q.variantlar] },
                      })
                    }
                    aria-label={t.edit}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-(--border) bg-(--bg-muted)"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => q.id && deleteQuestion(q.id)}
                    aria-label={t.delete}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-(--border) bg-(--bg-muted) text-(--danger)"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* TOPICS & LINKS TAB */
        <div className="grid gap-3">
          {topics.map((item) => (
            <div
              key={`${item.grade}-${item.subject}-${item.title}`}
              className="brutal-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap gap-1.5 text-[11px] font-black">
                  <span className="rounded-md bg-(--accent) px-2 py-0.5 text-white">
                    {item.grade} {dict.quizFlow.gradeLabel}
                  </span>
                  <span className="rounded-md bg-(--bg-muted) px-2 py-0.5">
                    {item.subject}
                  </span>
                </div>
                <h3 className="font-black text-sm sm:text-base">{item.title}</h3>
                <div className="flex flex-wrap gap-2 text-xs font-bold text-(--text-muted)">
                  <span>Kahoot: {item.kahoot_url ? "✓" : "—"}</span>
                  <span>Blooket: {item.blooket_url ? "✓" : "—"}</span>
                  <span>Gimkit: {item.gimkit_url ? "✓" : "—"}</span>
                  <span>Bamboozle: {item.bamboozle_url ? "✓" : "—"}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setTModal({ open: true, topic: { ...item } })}
                  className="btn-ghost min-h-11 px-3.5 text-xs"
                >
                  <Pencil size={14} />
                  <span>{t.edit}</span>
                </button>
                {item.id && (
                  <button
                    type="button"
                    onClick={() => deleteTopic(item.id!)}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-(--border) bg-(--bg-muted) text-(--danger)"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* QUESTION MODAL */}
      {qModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <form
            onSubmit={saveQuestion}
            className="brutal-card w-full max-w-xl p-6 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black">
                {qModal.q.id ? t.editQuestion : t.addQuestion}
              </h2>
              <button
                type="button"
                onClick={() => setQModal({ ...qModal, open: false })}
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-(--border)"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-black mb-1">{t.grade}</label>
                <select
                  value={qModal.q.sinf || 8}
                  onChange={(e) => {
                    const nextGrade = Number(e.target.value);
                    const validSubjs = getSubjectsForGrade(nextGrade);
                    setQModal({
                      ...qModal,
                      q: {
                        ...qModal.q,
                        sinf: nextGrade,
                        fan: validSubjs.includes(qModal.q.fan)
                          ? qModal.q.fan
                          : validSubjs[0],
                      },
                    });
                  }}
                  className="modern-input"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-black mb-1">{t.subject}</label>
                <select
                  value={qModal.q.fan}
                  onChange={(e) =>
                    setQModal({ ...qModal, q: { ...qModal.q, fan: e.target.value } })
                  }
                  className="modern-input"
                >
                  {getSubjectsForGrade(qModal.q.sinf || 8).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-black mb-1">{t.language}</label>
                <select
                  value={qModal.q.lang || "uz"}
                  onChange={(e) =>
                    setQModal({
                      ...qModal,
                      q: { ...qModal.q, lang: e.target.value as Lang },
                    })
                  }
                  className="modern-input"
                >
                  <option value="uz">UZ</option>
                  <option value="ru">RU</option>
                  <option value="en">EN</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-black mb-1">{t.topic}</label>
              <input
                type="text"
                required
                value={qModal.q.mavzu}
                onChange={(e) =>
                  setQModal({ ...qModal, q: { ...qModal.q, mavzu: e.target.value } })
                }
                className="modern-input"
              />
            </div>

            <div>
              <label className="block text-xs font-black mb-1">{t.questionText}</label>
              <textarea
                rows={2}
                required
                value={qModal.q.savol}
                onChange={(e) =>
                  setQModal({ ...qModal, q: { ...qModal.q, savol: e.target.value } })
                }
                className="modern-input py-2.5 h-auto"
              />
              {duplicateQuestion && (
                <p role="status" className="mt-2 text-xs font-black text-(--danger)">
                  Near-duplicate question found in this topic.
                </p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct_idx"
                    checked={qModal.q.javob === idx}
                    onChange={() =>
                      setQModal({ ...qModal, q: { ...qModal.q, javob: idx } })
                    }
                    aria-label={`Correct option ${["A", "B", "C", "D"][idx]}`}
                    className="h-5 w-5 accent-(--accent)"
                  />
                  <input
                    type="text"
                    required
                    placeholder={`Option ${["A", "B", "C", "D"][idx]}`}
                    value={qModal.q.variantlar[idx] || ""}
                    onChange={(e) => {
                      const next = [...qModal.q.variantlar];
                      next[idx] = e.target.value;
                      setQModal({
                        ...qModal,
                        q: { ...qModal.q, variantlar: next },
                      });
                    }}
                    className="modern-input min-h-11"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-black mb-1">{t.explanation}</label>
              <input
                type="text"
                value={qModal.q.izoh}
                onChange={(e) =>
                  setQModal({ ...qModal, q: { ...qModal.q, izoh: e.target.value } })
                }
                className="modern-input"
              />
            </div>

            <div className="rounded-2xl border-2 border-(--line) bg-(--rhombus) p-4">
              <p className="text-xs font-black uppercase tracking-wider text-(--text-muted)">Student preview</p>
              <p className="mt-2 font-black">{qModal.q.savol || "Question preview"}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {qModal.q.variantlar.map((option, index) => (
                  <div key={index} className={`rounded-xl border-2 border-(--line) p-3 text-sm font-bold ${qModal.q.javob === index ? "bg-(--start)" : "bg-white"}`}>
                    {["A", "B", "C", "D"][index]}: {option || "—"}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQModal({ ...qModal, open: false })}
                className="btn-ghost"
              >
                {t.cancel}
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Yuklanmoqda..." : t.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TOPIC & LINKS MODAL */}
      {tModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <form
            onSubmit={saveTopic}
            className="brutal-card w-full max-w-lg p-6 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black">{t.addTopic}</h2>
              <button
                type="button"
                onClick={() => setTModal({ ...tModal, open: false })}
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-(--border)"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-black mb-1">{t.grade}</label>
                <select
                  value={tModal.topic.grade}
                  onChange={(e) => {
                    const nextG = Number(e.target.value);
                    const valid = getSubjectsForGrade(nextG);
                    setTModal({
                      ...tModal,
                      topic: {
                        ...tModal.topic,
                        grade: nextG,
                        subject: valid.includes(tModal.topic.subject)
                          ? tModal.topic.subject
                          : valid[0],
                      },
                    });
                  }}
                  className="modern-input"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-black mb-1">{t.subject}</label>
                <select
                  value={tModal.topic.subject}
                  onChange={(e) =>
                    setTModal({
                      ...tModal,
                      topic: { ...tModal.topic, subject: e.target.value },
                    })
                  }
                  className="modern-input"
                >
                  {getSubjectsForGrade(tModal.topic.grade).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-black mb-1">{t.topic}</label>
              <input
                type="text"
                required
                value={tModal.topic.title}
                onChange={(e) =>
                  setTModal({
                    ...tModal,
                    topic: { ...tModal.topic, title: e.target.value },
                  })
                }
                className="modern-input"
              />
            </div>

            {(
              [
                ["kahoot_url", "Kahoot URL"],
                ["blooket_url", "Blooket URL"],
                ["gimkit_url", "Gimkit URL"],
                ["bamboozle_url", "Bamboozle URL"],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs font-black mb-1">{label}</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={tModal.topic[field] || ""}
                  onChange={(e) =>
                    setTModal({
                      ...tModal,
                      topic: { ...tModal.topic, [field]: e.target.value },
                    })
                  }
                  className="modern-input"
                />
              </div>
            ))}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTModal({ ...tModal, open: false })}
                className="btn-ghost"
              >
                {t.cancel}
              </button>
              <button type="submit" className="btn-primary">
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
