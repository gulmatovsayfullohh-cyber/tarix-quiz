"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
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
import type { GameDifficulty, GamePlatform, Lang, Question, Topic, TopicLink } from "@/types";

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
  links: [],
};

const LINK_PLATFORMS: { value: GamePlatform; label: string }[] = [
  { value: "solo", label: "Solo test" },
  { value: "kahoot", label: "Kahoot" },
  { value: "blooket", label: "Blooket" },
  { value: "gimkit", label: "Gimkit" },
  { value: "bamboozle", label: "Bamboozle" },
];
const REGISTERED_PLATFORMS: GamePlatform[] = ["kahoot", "blooket", "gimkit"];

export default function AdminDashboard() {
  const router = useRouter();
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const t = dict.admin;

  const [tab, setTab] = useState<"questions" | "topics">("topics");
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
  const [topicSaving, setTopicSaving] = useState(false);
  const [linkSection, setLinkSection] = useState<"league" | "solo">("league");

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

  const loadData = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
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
    const request = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(request);
  }, [loadData]);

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
    if (!qModal.q.id || qModal.q.id.startsWith("local-")) {
      setError("Adding questions is disabled.");
      return;
    }
    setSaving(true);
    setError("");
    const q = qModal.q;
    try {
      const res = await fetch("/api/admin/questions", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(q),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Save failed");
        return;
      }
      setQModal({ ...qModal, open: false });
      flashSuccess("Saved!");
      await loadData();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const deleteQuestion = async (id: string) => {
    if (!confirm("Delete this question?")) return;
    setError("");
    try {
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
    } catch {
      setError("Network error. Please try again.");
    }
  };

  const saveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (topicSaving) return;
    setTopicSaving(true);
    setError("");
    try {
      const topic = {
        ...tModal.topic,
        links: (tModal.topic.links || []).filter((link) => link.url.trim()),
      };
      const res = await fetch("/api/admin/topics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(topic),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to save topic");
        return;
      }
      setTModal({ open: false, topic: { ...EMPTY_TOPIC } });
      flashSuccess("Topic & links saved!");
      await loadData();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setTopicSaving(false);
    }
  };

  const updateTopicLink = <K extends keyof TopicLink>(
    index: number,
    field: K,
    value: TopicLink[K]
  ) => {
    const links = [...(tModal.topic.links || [])];
    links[index] = { ...links[index], [field]: value };
    setTModal({ ...tModal, topic: { ...tModal.topic, links } });
  };

  const updateTopicPlatform = (index: number, platform: GamePlatform) => {
    const links = [...(tModal.topic.links || [])];
    links[index] = {
      ...links[index],
      platform,
      difficulty: platform === "bamboozle" ? "easy" : links[index].difficulty,
      variant: platform === "bamboozle" ? links[index].variant : 1,
    };
    setTModal({ ...tModal, topic: { ...tModal.topic, links } });
  };

  const addTopicLink = () => {
    setTModal({
      ...tModal,
      topic: {
        ...tModal.topic,
        links: [
          ...(tModal.topic.links || []),
          { platform: linkSection === "solo" ? "solo" : "kahoot", difficulty: "easy", variant: 1, url: "" },
        ],
      },
    });
  };

  const addBamboozleVariants = () => {
    const links = tModal.topic.links || [];
    const missingVariants = [1, 2, 3].filter((variant) =>
      !links.some((link) =>
        link.platform === "bamboozle" && link.variant === variant
      )
    );
    setTModal({
      ...tModal,
      topic: {
        ...tModal.topic,
        links: [
          ...links,
          ...missingVariants.map((variant) => ({
            platform: "bamboozle" as const,
            difficulty: "easy" as const,
            variant,
            url: "",
          })),
        ],
      },
    });
  };

  const removeTopicLink = (index: number) => {
    setTModal({
      ...tModal,
      topic: {
        ...tModal.topic,
        links: (tModal.topic.links || []).filter((_, linkIndex) => linkIndex !== index),
      },
    });
  };

  const deleteTopic = async (id: string) => {
    if (!confirm("Delete this topic?")) return;
    setError("");
    try {
      const res = await fetch("/api/admin/topics", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Delete failed");
        return;
      }
      flashSuccess("Topic deleted!");
      await loadData();
    } catch {
      setError("Network error. Please try again.");
    }
  };

  const handleLogout = async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/session", { method: "DELETE" });
      if (!response.ok) throw new Error("Logout request failed");
      router.push("/admin/login");
      router.refresh();
    } catch {
      setError("Could not sign out. Please try again.");
    }
  };

  return (
    <div className="site-container max-w-6xl w-full space-y-6 self-start">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-(--text)">
            {t.loginTitle}
          </h1>
          <p className="text-xs font-bold text-(--text-muted)">{topics.length} {t.tabTopics}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/users" className="btn-ghost min-h-11 px-3.5 text-xs">Users</Link>
          {tab === "topics" && (
            <button
              type="button"
              onClick={() => setTModal({ open: true, topic: { ...EMPTY_TOPIC } })}
              className="btn-primary min-h-11 px-4 text-xs"
            >
              <Plus size={15} />
              <span>{t.addTopic}</span>
            </button>
          )}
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
          {t.tabQuestions}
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
          {t.tabTopics}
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
                  {LINK_PLATFORMS.map(({ value, label }) => (
                    <span key={value}>
                      {label}: {item.links?.filter((link) => link.platform === value).length || 0}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setTModal({ open: true, topic: { ...item, links: [...(item.links || [])] } })}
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
              <h2 className="text-xl font-black">{t.editQuestion}</h2>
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

            <div className="space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-black">{t.topicLinks}</p>
                  <p className="text-xs font-bold text-(--text-muted)">Liga va Solo test URL’larini alohida kiriting.</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button type="button" aria-pressed={linkSection === "league"} onClick={() => setLinkSection("league")} className={`min-h-11 rounded-xl border-2 border-(--border) px-3 text-sm font-black ${linkSection === "league" ? "bg-(--accent) text-white" : "bg-(--bg) text-(--text)"}`}>Liga URL’lari</button>
                <button type="button" aria-pressed={linkSection === "solo"} onClick={() => setLinkSection("solo")} className={`min-h-11 rounded-xl border-2 border-(--border) px-3 text-sm font-black ${linkSection === "solo" ? "bg-(--accent) text-white" : "bg-(--bg) text-(--text)"}`}>Solo test URL’i</button>
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                {linkSection === "league" && <button type="button" onClick={addBamboozleVariants} className="btn-ghost min-h-10 px-3 text-xs"><Plus size={14} /><span>Bamboozle 1, 2, 3</span></button>}
                <button type="button" onClick={addTopicLink} className="btn-ghost min-h-10 px-3 text-xs"><Plus size={14} /><span>{t.addLink}</span></button>
              </div>

              {(tModal.topic.links || []).map((link, index) => ({ link, index })).filter(({ link }) =>
                linkSection === "solo" ? link.platform === "solo" : link.platform !== "solo"
              ).map(({ link, index }) => (
                <div key={`${link.platform}-${link.difficulty}-${link.variant}-${index}`} className={`grid gap-2 rounded-xl border-2 border-(--border) bg-(--bg-muted) p-3 ${link.platform === "bamboozle" ? "sm:grid-cols-[1fr_88px_2fr_40px]" : link.platform === "solo" ? "sm:grid-cols-[1fr_1fr_2fr_40px]" : "sm:grid-cols-[1fr_1fr_2fr_40px]"}`}>
                  {linkSection === "solo" ? (
                    <div className="flex min-h-11 items-center rounded-xl border-2 border-(--border) bg-(--bg) px-3 text-sm font-black text-(--text)">Solo test</div>
                  ) : (
                    <select
                      aria-label={t.platform}
                      value={link.platform}
                      onChange={(e) => updateTopicPlatform(index, e.target.value as GamePlatform)}
                      className="modern-input"
                    >
                      {LINK_PLATFORMS.filter(({ value }) => REGISTERED_PLATFORMS.includes(value) || value === link.platform).map(({ value, label }) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  )}
                  {link.platform !== "bamboozle" && <select
                    aria-label={t.difficulty}
                    value={link.difficulty}
                    onChange={(e) => updateTopicLink(index, "difficulty", e.target.value as GameDifficulty)}
                    className="modern-input"
                  >
                    <option value="easy">{t.easy}</option>
                    <option value="medium">{t.medium}</option>
                    <option value="hard">{t.hard}</option>
                  </select>}
                  {link.platform === "bamboozle" && <select
                    aria-label={t.variant}
                    value={link.variant}
                    onChange={(e) => updateTopicLink(index, "variant", Number(e.target.value))}
                    className="modern-input"
                  >
                    {[1, 2, 3].map((variant) => (
                      <option key={variant} value={variant}>{variant}</option>
                    ))}
                  </select>}
                  <input
                    type="url"
                    aria-label={t.url}
                    placeholder="https://..."
                    value={link.url}
                    onChange={(e) => updateTopicLink(index, "url", e.target.value)}
                    className="modern-input"
                  />
                  <button
                    type="button"
                    onClick={() => removeTopicLink(index)}
                    aria-label={t.delete}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-(--border) bg-(--bg) text-(--danger)"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTModal({ ...tModal, open: false })}
                className="btn-ghost"
              >
                {t.cancel}
              </button>
              <button type="submit" className="btn-primary" disabled={topicSaving}>
                {topicSaving ? dict.quizFlow.loadingQuestions : t.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
