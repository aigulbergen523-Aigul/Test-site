const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Ошибка запроса") as Error & { code?: string; status?: number };
    err.code = data.code;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export interface Group { id: string; name: string }
export interface Subject { id: string; name: string }

export interface TestAnswer { id: string; text: string }
export interface TestQuestion {
  id: string;
  text: string;
  topicName: string;
  answers: TestAnswer[];
}

export interface StartTestResponse {
  sessionId: string;
  expiresAt: string;
  totalQuestions: number;
  durationMinutes: number;
  questions: TestQuestion[];
}

export interface TestResultResponse {
  correctCount: number;
  wrongCount: number;
  percentage: number;
  grade: string;
  durationSeconds: number;
  fullName: string;
  groupName: string;
  subjectName: string;
  timedOut: boolean;
}

export const api = {
  getGroups: () => request<Group[]>("/api/groups"),
  getSubjects: () => request<Subject[]>("/api/subjects"),
  checkTest: (body: { fullName: string; groupId: string; subjectId: string }) =>
    request<{ alreadyCompleted: boolean }>("/api/tests/check", { method: "POST", body: JSON.stringify(body) }),
  startTest: (body: { fullName: string; groupId: string; subjectId: string }) =>
    request<StartTestResponse>("/api/tests/start", { method: "POST", body: JSON.stringify(body) }),
  submitTest: (body: { sessionId: string; answers: { questionId: string; answerId: string }[] }) =>
    request<TestResultResponse>("/api/tests/submit", { method: "POST", body: JSON.stringify(body) }),
  timeoutTest: (body: { sessionId: string; answers: { questionId: string; answerId: string }[] }) =>
    request<TestResultResponse>("/api/tests/timeout", { method: "POST", body: JSON.stringify(body) }),
  adminLogin: (email: string, password: string) =>
    request<{ token: string; email: string }>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
};

export function adminFetch<T>(path: string, token: string, options?: RequestInit): Promise<T> {
  return request<T>(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...options?.headers,
    },
  });
}
