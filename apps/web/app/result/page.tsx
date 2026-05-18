"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TestResultResponse } from "@/lib/api";

export default function ResultPage() {
  const [result, setResult] = useState<TestResultResponse | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("testResult");
    if (!raw) {
      window.location.href = "/";
      return;
    }
    setResult(JSON.parse(raw) as TestResultResponse);
    sessionStorage.removeItem("testResult");
  }, []);

  if (!result) {
    return <p className="max-w-lg mx-auto p-8 text-center">Загрузка...</p>;
  }

  const mins = Math.floor(result.durationSeconds / 60);
  const secs = result.durationSeconds % 60;
  const gradeColor =
    result.grade === "Отлично"
      ? "text-green-600"
      : result.grade === "Хорошо"
        ? "text-blue-600"
        : result.grade === "Удовлетворительно"
          ? "text-amber-600"
          : "text-red-600";

  return (
    <article className="max-w-lg mx-auto px-4 py-12 animate-fade-in">
      {result.timedOut && (
        <p className="mb-4 p-3 rounded-xl bg-amber-500/10 text-amber-700 text-sm text-center">
          Время вышло! Тест завершён автоматически.
        </p>
      )}
      <header className="text-center mb-8">
        <p className="text-5xl font-bold text-[var(--accent)] mb-2">{result.percentage}%</p>
        <p className={`text-xl font-semibold ${gradeColor}`}>{result.grade}</p>
      </header>

      <section className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 space-y-4">
        <ul className="grid grid-cols-2 gap-4 text-center list-none">
          <li className="p-4 rounded-xl bg-green-500/10">
            <p className="text-2xl font-bold text-green-600">{result.correctCount}</p>
            <p className="text-sm text-[var(--muted)]">Правильно</p>
          </li>
          <li className="p-4 rounded-xl bg-red-500/10">
            <p className="text-2xl font-bold text-red-600">{result.wrongCount}</p>
            <p className="text-sm text-[var(--muted)]">Ошибки</p>
          </li>
        </ul>

        <hr className="border-[var(--border)]" />

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-[var(--muted)]">ФИО</dt>
            <dd className="font-medium">{result.fullName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--muted)]">Группа</dt>
            <dd>{result.groupName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--muted)]">Предмет</dt>
            <dd className="text-right max-w-[60%]">{result.subjectName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--muted)]">Время</dt>
            <dd>
              {mins}:{secs.toString().padStart(2, "0")} / 30:00
            </dd>
          </div>
        </dl>

        <aside className="text-xs text-[var(--muted)] pt-2 border-t border-[var(--border)]">
          <p>90–100% — Отлично | 75–89% — Хорошо</p>
          <p>50–74% — Удовлетворительно | &lt;50% — Неудовлетворительно</p>
        </aside>

        <Link
          href="/"
          className="block w-full py-3.5 rounded-xl bg-[var(--accent)] text-white text-center font-semibold"
        >
          На главную
        </Link>
      </section>
    </article>
  );
}
