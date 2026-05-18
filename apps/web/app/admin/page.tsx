"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";

export default function AdminDashboard() {
  const [stats, setStats] = useState({ students: 0, questions: 0, results: 0 });

  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    adminFetch<{ students: number; questions: number; results: number }>(
      "/api/admin/stats",
      token
    ).then(setStats).catch(console.error);
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Обзор</h1>
      <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4 list-none">
        <li className="p-6 rounded-2xl bg-[var(--card)] border border-[var(--border)]">
          <p className="text-3xl font-bold text-[var(--accent)]">{stats.students}</p>
          <p className="text-[var(--muted)] text-sm">Студентов</p>
        </li>
        <li className="p-6 rounded-2xl bg-[var(--card)] border border-[var(--border)]">
          <p className="text-3xl font-bold text-[var(--accent)]">{stats.questions}</p>
          <p className="text-[var(--muted)] text-sm">Вопросов в базе</p>
        </li>
        <li className="p-6 rounded-2xl bg-[var(--card)] border border-[var(--border)]">
          <p className="text-3xl font-bold text-[var(--accent)]">{stats.results}</p>
          <p className="text-[var(--muted)] text-sm">Пройдено тестов</p>
        </li>
      </ul>
    </div>
  );
}
