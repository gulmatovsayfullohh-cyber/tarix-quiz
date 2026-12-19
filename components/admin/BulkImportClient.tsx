"use client";

import { useState } from "react";
import { GRADES, getSubjectsForGrade } from "@/lib/curriculum";
import type { Lang } from "@/types";

interface PreviewRow {
  row: number;
  savol: string;
  variantlar: string[];
  javob: number;
  izoh: string;
  errors: string[];
}

export default function BulkImportClient() {
  const [grade, setGrade] = useState(8);
  const [subject, setSubject] = useState("O'zbekiston tarixi");
  const [topic, setTopic] = useState("");
  const [language, setLanguage] = useState<Lang>("uz");
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (previewOnly: boolean) => {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/questions/bulk${previewOnly ? "?preview=1" : ""}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ grade, subject, topic, language, text }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Import failed");
      setPreview(Array.isArray(data.preview) ? data.preview : []);
      if (!previewOnly) setMessage(`Imported: ${data.imported || 0}; skipped: ${data.skipped || 0}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Import failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="site-container max-w-5xl space-y-5">
      <h1 className="text-3xl">Bulk question import</h1>
      <div className="brutal-card grid gap-3 p-5 md:grid-cols-4">
        <label className="text-sm font-black">Grade
          <select className="modern-input mt-1" value={grade} onChange={(event) => {
            const next = Number(event.target.value);
            setGrade(next);
            setSubject(getSubjectsForGrade(next)[0]);
          }}>{GRADES.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        </label>
        <label className="text-sm font-black">Subject
          <select className="modern-input mt-1" value={subject} onChange={(event) => setSubject(event.target.value)}>
            {getSubjectsForGrade(grade).map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="text-sm font-black">Topic
          <input className="modern-input mt-1" value={topic} onChange={(event) => setTopic(event.target.value)} />
        </label>
        <label className="text-sm font-black">Language
          <select className="modern-input mt-1" value={language} onChange={(event) => setLanguage(event.target.value as Lang)}>
            <option value="uz">UZ</option><option value="ru">RU</option><option value="en">EN</option>
          </select>
        </label>
      </div>
      <div className="brutal-card p-5">
        <label className="text-sm font-black">Questions
          <textarea className="modern-input mt-2 h-auto min-h-56 py-3" value={text} onChange={(event) => setText(event.target.value)} placeholder={"Question?\nA) First\nB) Second\nC) Third\nD) Fourth\nAnswer: B\n\nNext question?"} />
        </label>
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-ghost" disabled={loading} onClick={() => submit(true)}>Preview</button>
          <button type="button" className="btn-primary" disabled={loading} onClick={() => submit(false)}>Import valid rows</button>
        </div>
      </div>
      {message && <div role="status" className="brutal-card p-4 text-sm font-black">{message}</div>}
      {preview.length > 0 && (
        <div className="brutal-card overflow-x-auto p-4">
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead><tr>{["Row", "Question", "Options", "Answer", "Errors"].map((head) => <th key={head} className="border-b-2 border-(--line) p-3">{head}</th>)}</tr></thead>
            <tbody>{preview.map((row) => (
              <tr key={row.row}>
                <td className="border-b border-(--line) p-3">{row.row}</td>
                <td className="border-b border-(--line) p-3">{row.savol}</td>
                <td className="border-b border-(--line) p-3">{row.variantlar.join(" · ")}</td>
                <td className="border-b border-(--line) p-3">{row.javob >= 0 ? ["A","B","C","D"][row.javob] : "-"}</td>
                <td className="border-b border-(--line) p-3 text-(--danger)">{row.errors.join("; ") || "OK"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
