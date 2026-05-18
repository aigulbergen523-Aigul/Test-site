"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, StartTestResponse, TestQuestion } from "@/lib/api";

function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export default function TestPage() {
  const router = useRouter();
  const [session, setSession] = useState<StartTestResponse | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  const [submitting, setSubmitting] = useState(false);
  const finishedRef = useRef(false);

  const finish = useCallback(
    async (timedOut = false, answersOverride?: Record<string, string>) => {
      if (!session || submitting || finishedRef.current) return;
      finishedRef.current = true;
      setSubmitting(true);
      const finalAnswers = answersOverride ?? answers;
      const payload = {
        sessionId: session.sessionId,
        answers: Object.entries(finalAnswers).map(([questionId, answerId]) => ({
          questionId,
          answerId,
        })),
      };
      try {
        const result = timedOut
          ? await api.timeoutTest(payload)
          : await api.submitTest(payload);
        sessionStorage.setItem("testResult", JSON.stringify(result));
        sessionStorage.removeItem("testSession");
        router.push("/result");
      } catch {
        alert("Ошибка сохранения результата");
        finishedRef.current = false;
        setSubmitting(false);
      }
    },
    [session, answers, submitting, router]
  );

  useEffect(() => {
    const raw = sessionStorage.getItem("testSession");
    if (!raw) {
      router.replace("/");
      return;
    }
    const data = JSON.parse(raw) as StartTestResponse;
    setSession(data);
    const end = new Date(data.expiresAt).getTime();
    const tick = () => {
      const left = Math.max(0, Math.floor((end - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) finish(true);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [router, finish]);

  if (!session) {
    return <p className="max-w-2xl mx-auto p-8 text-center text-[var(--muted)]">Загрузка теста...</p>;
  }

  const total = session.totalQuestions;
  const q: TestQuestion = session.questions[index];
  const progress = ((index + 1) / total) * 100;
  const warning = secondsLeft <= 300;

  function selectAnswer(answerId: string) {
    if (submitting || answers[q.id]) return;
    const next = { ...answers, [q.id]: answerId };
    setAnswers(next);
    setTimeout(() => {
      if (index + 1 >= total) finish(false, next);
      else setIndex((i) => i + 1);
    }, 400);
  }

  return (
    <article className="max-w-3xl mx-auto px-4 py-6">
      <section className="sticky top-[73px] z-40 bg-[var(--bg)]/95 backdrop-blur pb-4 mb-6">
        <header className="flex justify-between items-center mb-2">
          <span className="font-medium">Вопрос {index + 1} из {total}</span>
          <span className={`font-mono font-semibold ${warning ? "timer-warning" : ""}`}>
            {formatTime(secondsLeft)}
          </span>
        </header>
        <div className="h-2 rounded-full bg-[var(--border)] overflow-hidden">
          <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${progress}%` }} />
        </div>
        {warning && <p className="text-sm text-red-600 mt-1">Осталось мало времени!</p>}
      </section>

      <section key={q.id} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 animate-fade-in">
        <p className="text-sm text-[var(--accent)] mb-2">Тема: {q.topicName}</p>
        <h2 className="text-xl font-semibold mb-6">{q.text}</h2>
        <ul className="space-y-3 list-none">
          {q.answers.map((a, i) => {
            const selected = answers[q.id] === a.id;
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => selectAnswer(a.id)}
                  disabled={!!answers[q.id] || submitting}
                  className={`w-full text-left px-4 py-4 rounded-xl border flex gap-3 ${
                    selected ? "border-[var(--accent)] bg-[var(--accent)]/10" : "border-[var(--border)]"
                  }`}
                >
                  <span className="font-semibold text-[var(--muted)]">{String.fromCharCode(65 + i)}.</span>
                  <span>{a.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </article>
  );
}
