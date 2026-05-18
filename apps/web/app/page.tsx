"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, Group, Subject } from "@/lib/api";

export default function HomePage() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [fullName, setFullName] = useState("");
  const [groupId, setGroupId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showRules, setShowRules] = useState(false);

  useEffect(() => {
    Promise.all([api.getGroups(), api.getSubjects()])
      .then(([g, s]) => {
        setGroups(g);
        setSubjects(s);
        if (g[0]) setGroupId(g[0].id);
        if (s[0]) setSubjectId(s[0].id);
      })
      .catch(() => setError("Не удалось загрузить данные. Запустите API сервер."));
  }, []);

  const canStart = fullName.trim().length >= 2 && groupId && subjectId;

  async function handleStart() {
    if (!canStart) return;
    setLoading(true);
    setError("");
    try {
      const check = await api.checkTest({ fullName: fullName.trim(), groupId, subjectId });
      if (check.alreadyCompleted) {
        router.push("/blocked");
        return;
      }
      setShowRules(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setLoading(false);
    }
  }

  async function confirmStart() {
    setLoading(true);
    setError("");
    try {
      const data = await api.startTest({ fullName: fullName.trim(), groupId, subjectId });
      sessionStorage.setItem("testSession", JSON.stringify(data));
      router.push("/test");
    } catch (e) {
      const err = e as Error & { code?: string; status?: number };
      if (err.code === "ALREADY_COMPLETED" || err.status === 409) {
        router.push("/blocked");
        return;
      }
      setError(err.message || "Ошибка");
      setShowRules(false);
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]";

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <p className="text-[var(--accent)] font-medium text-sm mb-2">Онлайн-тестирование</p>
        <h1 className="text-2xl font-bold mb-2">Программное обеспечение</h1>
        <p className="text-[var(--muted)]">2 курс</p>
        <div className="inline-flex gap-2 mt-4">
          <span className="px-3 py-1 rounded-full bg-[var(--accent)]/10 text-[var(--accent)] text-sm">20 вопросов</span>
          <span className="px-3 py-1 rounded-full bg-[var(--accent)]/10 text-[var(--accent)] text-sm">30 минут</span>
        </div>
      </div>

      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-sm space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">ФИО</label>
          <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Иванов Иван Иванович" className={inputClass} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Группа</label>
          <select value={groupId} onChange={(e) => setGroupId(e.target.value)} className={inputClass}>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Предмет</label>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={inputClass}>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button type="button" disabled={!canStart || loading} onClick={handleStart} className="w-full py-3.5 rounded-xl bg-[var(--accent)] text-white font-semibold disabled:opacity-50">
          {loading ? "Загрузка..." : "Начать тест"}
        </button>
        <p className="text-xs text-[var(--muted)] text-center">Повторное прохождение недоступно</p>
      </div>

      {showRules && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-[var(--card)] rounded-2xl p-6 max-w-md w-full border border-[var(--border)]">
            <h2 className="text-xl font-bold mb-4">Правила</h2>
            <ul className="text-sm text-[var(--muted)] mb-6 list-disc pl-5 space-y-1">
              <li>20 случайных вопросов</li>
              <li>30 минут</li>
              <li>Автопереход после ответа</li>
            </ul>
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowRules(false)} className="flex-1 py-3 rounded-xl border">Назад</button>
              <button type="button" onClick={confirmStart} disabled={loading} className="flex-1 py-3 rounded-xl bg-[var(--accent)] text-white">Начать</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
