"use client";

import { useEffect, useState } from "react";
import { adminFetch, Subject } from "@/lib/api";

interface Answer {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface Question {
  id: string;
  text: string;
  topic: { id: string; name: string };
  answers: Answer[];
}

interface Topic {
  id: string;
  name: string;
}

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [text, setText] = useState("");
  const [topicId, setTopicId] = useState("");
  const [answers, setAnswers] = useState(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);

  function token() {
    return localStorage.getItem("adminToken") || "";
  }

  function load() {
    if (!subjectId) return;
    adminFetch<Question[]>(`/api/admin/questions?subjectId=${subjectId}`, token()).then(setQuestions);
    adminFetch<Topic[]>(`/api/admin/topics?subjectId=${subjectId}`, token()).then((t) => {
      setTopics(t);
      if (t[0] && !topicId) setTopicId(t[0].id);
    });
  }

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/subjects`)
      .then((r) => r.json())
      .then((s: Subject[]) => {
        setSubjects(s);
        if (s[0]) setSubjectId(s[0].id);
      });
  }, []);

  useEffect(() => {
    if (subjectId) load();
  }, [subjectId]);

  async function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!topicId || !text.trim()) return;
    await adminFetch("/api/admin/questions", token(), {
      method: "POST",
      body: JSON.stringify({
        text,
        topicId,
        subjectId,
        answers: answers.map((t, i) => ({ text: t, isCorrect: i === correctIndex })),
      }),
    });
    setText("");
    setAnswers(["", "", "", ""]);
    setCorrectIndex(0);
    load();
  }

  async function removeQuestion(id: string) {
    if (!confirm("Удалить вопрос?")) return;
    await adminFetch(`/api/admin/questions/${id}`, token(), { method: "DELETE" });
    load();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Вопросы</h1>

      <select
        value={subjectId}
        onChange={(e) => setSubjectId(e.target.value)}
        className="mb-4 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]"
      >
        {subjects.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>

      <form
        onSubmit={addQuestion}
        className="mb-8 p-4 rounded-xl border border-[var(--border)] bg-[var(--card)] space-y-3"
      >
        <h2 className="font-semibold">Добавить вопрос</h2>
        <select
          value={topicId}
          onChange={(e) => setTopicId(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]"
        >
          {topics.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Текст вопроса"
          className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] min-h-[80px]"
          required
        />
        {answers.map((a, i) => (
          <label key={i} className="flex gap-2 items-center">
            <input
              type="radio"
              name="correct"
              checked={correctIndex === i}
              onChange={() => setCorrectIndex(i)}
            />
            <input
              value={a}
              onChange={(e) => {
                const next = [...answers];
                next[i] = e.target.value;
                setAnswers(next);
              }}
              placeholder={`Ответ ${String.fromCharCode(65 + i)}`}
              className="flex-1 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]"
              required
            />
          </label>
        ))}
        <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-sm">
          Добавить
        </button>
      </form>

      <ul className="space-y-3 list-none">
        {questions.slice(0, 50).map((q) => (
          <li key={q.id} className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card)]">
            <p className="text-xs text-[var(--muted)] mb-1">{q.topic.name}</p>
            <p className="font-medium mb-2">{q.text}</p>
            <ul className="text-sm text-[var(--muted)] mb-2 list-disc pl-4">
              {q.answers.map((a) => (
                <li key={a.id} className={a.isCorrect ? "text-green-600 font-medium" : ""}>
                  {a.text}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => removeQuestion(q.id)}
              className="text-red-600 text-sm"
            >
              Удалить
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
