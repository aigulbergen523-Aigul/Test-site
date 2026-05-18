"use client";

import { useEffect, useState } from "react";
import { adminFetch, Group, Subject } from "@/lib/api";

interface ResultRow {
  id: string;
  correctCount: number;
  wrongCount: number;
  percentage: number;
  grade: string;
  finishedAt: string;
  student: { fullName: string; group: { name: string } };
  subject: { name: string };
}

export default function AdminResultsPage() {
  const [results, setResults] = useState<ResultRow[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [groupId, setGroupId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [search, setSearch] = useState("");

  function load() {
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    const params = new URLSearchParams();
    if (groupId) params.set("groupId", groupId);
    if (subjectId) params.set("subjectId", subjectId);
    if (search) params.set("search", search);
    adminFetch<ResultRow[]>(`/api/admin/results?${params}`, token).then(setResults);
  }

  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    Promise.all([
      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/groups`).then((r) => r.json()),
      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/subjects`).then((r) => r.json()),
    ]).then(([g, s]) => {
      setGroups(g);
      setSubjects(s);
    });
    load();
  }, []);

  function exportExcel() {
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    const params = new URLSearchParams();
    if (groupId) params.set("groupId", groupId);
    if (subjectId) params.set("subjectId", subjectId);
    const url = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/admin/results/export?${params}`;
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.blob())
      .then((blob) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "results.xlsx";
        a.click();
      });
  }

  return (
    <div>
      <header className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <h1 className="text-2xl font-bold">Результаты студентов</h1>
        <button
          type="button"
          onClick={exportExcel}
          className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-sm font-medium"
        >
          Экспорт Excel
        </button>
      </header>

      <div className="flex flex-wrap gap-3 mb-4">
        <input
          type="text"
          placeholder="Поиск по ФИО"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-sm"
        />
        <select
          value={groupId}
          onChange={(e) => setGroupId(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-sm"
        >
          <option value="">Все группы</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
        <select
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-sm"
        >
          <option value="">Все предметы</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <button type="button" onClick={load} className="px-4 py-2 rounded-lg border text-sm">
          Применить
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--card)]">
            <tr>
              <th className="text-left p-3">ФИО</th>
              <th className="text-left p-3">Группа</th>
              <th className="text-left p-3">Предмет</th>
              <th className="p-3">%</th>
              <th className="p-3">Оценка</th>
              <th className="p-3">Дата</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.id} className="border-t border-[var(--border)]">
                <td className="p-3">{r.student.fullName}</td>
                <td className="p-3">{r.student.group.name}</td>
                <td className="p-3">{r.subject.name}</td>
                <td className="p-3 text-center">{r.percentage}%</td>
                <td className="p-3 text-center">{r.grade}</td>
                <td className="p-3 text-center text-[var(--muted)]">
                  {new Date(r.finishedAt).toLocaleString("ru-RU")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {results.length === 0 && (
          <p className="p-8 text-center text-[var(--muted)]">Нет результатов</p>
        )}
      </div>
    </div>
  );
}
