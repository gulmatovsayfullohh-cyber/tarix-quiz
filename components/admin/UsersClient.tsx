"use client";

import { useEffect, useState } from "react";

interface UserRow {
  telegram_id: string;
  username: string;
  first_name: string;
  role: "student" | "teacher" | "admin";
  points: number;
  language: string;
  created_at: string;
}

export default function UsersClient() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/users", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to load users");
        setUsers(data.users || []);
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Failed"));
  }, []);

  const updateRole = async (telegramId: string, role: UserRow["role"]) => {
    setError("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ telegramId, role }),
      });
      const data = await response.json();
      if (!response.ok) setError(data.error || "Update failed");
      else setUsers((items) => items.map((item) => item.telegram_id === telegramId ? { ...item, role } : item));
    } catch {
      setError("Network error. Please try again.");
    }
  };

  return (
    <div className="site-container max-w-5xl space-y-5">
      <h1 className="text-3xl">Users</h1>
      {error && <div role="alert" className="brutal-card p-4 text-(--danger)">{error}</div>}
      <div className="brutal-card overflow-x-auto p-4">
        <table className="w-full min-w-[700px] border-collapse text-left">
          <thead><tr>{["Name", "Username", "Telegram ID", "Role", "Points", "Language", "Created"].map((head) => <th key={head} className="border-b-2 border-(--line) p-3">{head}</th>)}</tr></thead>
          <tbody>{users.map((user) => (
            <tr key={user.telegram_id}>
              <td className="border-b border-(--line) p-3 font-black">{user.first_name}</td>
              <td className="border-b border-(--line) p-3">@{user.username || "-"}</td>
              <td className="border-b border-(--line) p-3">{user.telegram_id}</td>
              <td className="border-b border-(--line) p-3"><select className="modern-input min-h-11" value={user.role} onChange={(event) => updateRole(user.telegram_id, event.target.value as UserRow["role"])}><option value="student">Student</option><option value="teacher">Teacher</option><option value="admin">Admin</option></select></td>
              <td className="border-b border-(--line) p-3">{user.points}</td>
              <td className="border-b border-(--line) p-3">{user.language}</td>
              <td className="border-b border-(--line) p-3">{user.created_at ? new Date(user.created_at).toLocaleDateString() : "-"}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
