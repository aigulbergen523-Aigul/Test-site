import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AppError } from "../middleware/error";
import { calcGrade, shuffle } from "../utils/grade";

export const publicRouter = Router();

const TEST_COUNT = 20;
const TEST_MINUTES = 30;

publicRouter.get("/groups", async (_req, res, next) => {
  try {
    const groups = await prisma.group.findMany({ orderBy: { name: "asc" } });
    res.json(groups);
  } catch (e) {
    next(e);
  }
});

publicRouter.get("/subjects", async (_req, res, next) => {
  try {
    const subjects = await prisma.subject.findMany({ orderBy: { name: "asc" } });
    res.json(subjects);
  } catch (e) {
    next(e);
  }
});

publicRouter.post("/tests/check", async (req, res, next) => {
  try {
    const body = z
      .object({
        fullName: z.string().min(2),
        groupId: z.string(),
        subjectId: z.string(),
      })
      .parse(req.body);

    const student = await prisma.student.findUnique({
      where: { fullName_groupId: { fullName: body.fullName.trim(), groupId: body.groupId } },
    });
    if (!student) return res.json({ alreadyCompleted: false });

    const existing = await prisma.testResult.findUnique({
      where: { studentId_subjectId: { studentId: student.id, subjectId: body.subjectId } },
    });
    res.json({ alreadyCompleted: !!existing });
  } catch (e) {
    next(e);
  }
});

publicRouter.post("/tests/start", async (req, res, next) => {
  try {
    const body = z
      .object({
        fullName: z.string().min(2),
        groupId: z.string(),
        subjectId: z.string(),
      })
      .parse(req.body);

    const fullName = body.fullName.trim();

    let student = await prisma.student.findUnique({
      where: { fullName_groupId: { fullName, groupId: body.groupId } },
    });
    if (!student) {
      student = await prisma.student.create({
        data: { fullName, groupId: body.groupId },
      });
    }

    const existing = await prisma.testResult.findUnique({
      where: { studentId_subjectId: { studentId: student.id, subjectId: body.subjectId } },
    });
    if (existing) {
      throw new AppError(409, "Вы уже проходили этот тест", "ALREADY_COMPLETED");
    }

    const allQuestions = await prisma.question.findMany({
      where: { subjectId: body.subjectId },
      include: { answers: true, topic: true },
    });

    if (allQuestions.length < TEST_COUNT) {
      throw new AppError(400, `Недостаточно вопросов в базе (нужно ${TEST_COUNT})`);
    }

    const selected = shuffle(allQuestions).slice(0, TEST_COUNT);
    const expiresAt = new Date(Date.now() + TEST_MINUTES * 60 * 1000);

    const session = await prisma.testSession.create({
      data: {
        studentId: student.id,
        subjectId: body.subjectId,
        questionIds: selected.map((q) => q.id),
        expiresAt,
      },
    });

    const questions = selected.map((q) => ({
      id: q.id,
      text: q.text,
      topicName: q.topic.name,
      answers: shuffle(
        q.answers.map((a) => ({ id: a.id, text: a.text }))
      ),
    }));

    res.json({
      sessionId: session.id,
      expiresAt: session.expiresAt.toISOString(),
      totalQuestions: TEST_COUNT,
      durationMinutes: TEST_MINUTES,
      student: { fullName: student.fullName, groupId: student.groupId },
      questions,
    });
  } catch (e) {
    next(e);
  }
});

async function finishTest(
  sessionId: string,
  answers: { questionId: string; answerId: string }[],
  timedOut = false
) {
  const session = await prisma.testSession.findUnique({
    where: { id: sessionId },
    include: { student: { include: { group: true } }, subject: true },
  });

  if (!session) throw new AppError(404, "Сессия не найдена");
  if (session.isCompleted) throw new AppError(400, "Тест уже завершён");

  const existing = await prisma.testResult.findUnique({
    where: {
      studentId_subjectId: { studentId: session.studentId, subjectId: session.subjectId },
    },
  });
  if (existing) throw new AppError(409, "Вы уже проходили этот тест", "ALREADY_COMPLETED");

  const questionIds = session.questionIds as string[];
  const questions = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    include: { answers: true },
  });

  const answerMap = new Map(answers.map((a) => [a.questionId, a.answerId]));
  let correctCount = 0;
  const detailRows: {
    questionId: string;
    selectedAnswerId: string;
    isCorrect: boolean;
  }[] = [];

  for (const q of questions) {
    const selectedId = answerMap.get(q.id);
    const correct = q.answers.find((a) => a.isCorrect);
    const isCorrect = !!selectedId && selectedId === correct?.id;
    if (isCorrect) correctCount++;
    if (selectedId) {
      detailRows.push({
        questionId: q.id,
        selectedAnswerId: selectedId,
        isCorrect,
      });
    }
  }

  const total = questionIds.length;
  const wrongCount = total - correctCount;
  const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const grade = calcGrade(percentage);
  const finishedAt = new Date();
  const startedAt = session.createdAt;
  const durationSeconds = Math.floor((finishedAt.getTime() - startedAt.getTime()) / 1000);

  const result = await prisma.$transaction(async (tx) => {
    await tx.testSession.update({
      where: { id: sessionId },
      data: { isCompleted: true },
    });

    return tx.testResult.create({
      data: {
        studentId: session.studentId,
        subjectId: session.subjectId,
        correctCount,
        wrongCount,
        percentage,
        grade,
        startedAt,
        finishedAt,
        durationSeconds,
        answers: { create: detailRows },
      },
    });
  });

  return {
    result,
    student: session.student,
    subject: session.subject,
    timedOut,
  };
}

publicRouter.post("/tests/submit", async (req, res, next) => {
  try {
    const body = z
      .object({
        sessionId: z.string(),
        answers: z.array(
          z.object({ questionId: z.string(), answerId: z.string() })
        ),
      })
      .parse(req.body);

    const session = await prisma.testSession.findUnique({ where: { id: body.sessionId } });
    if (!session) throw new AppError(404, "Сессия не найдена");
    if (new Date() > session.expiresAt) {
      throw new AppError(400, "Время теста истекло", "TIMEOUT");
    }

    const data = await finishTest(body.sessionId, body.answers);
    const group = await prisma.group.findUnique({ where: { id: data.student.groupId } });

    res.json({
      correctCount: data.result.correctCount,
      wrongCount: data.result.wrongCount,
      percentage: data.result.percentage,
      grade: data.result.grade,
      durationSeconds: data.result.durationSeconds,
      fullName: data.student.fullName,
      groupName: group?.name ?? "",
      subjectName: data.subject.name,
      timedOut: false,
    });
  } catch (e) {
    next(e);
  }
});

publicRouter.post("/tests/timeout", async (req, res, next) => {
  try {
    const body = z
      .object({
        sessionId: z.string(),
        answers: z.array(
          z.object({ questionId: z.string(), answerId: z.string() })
        ),
      })
      .parse(req.body);

    const data = await finishTest(body.sessionId, body.answers, true);
    const group = await prisma.group.findUnique({ where: { id: data.student.groupId } });

    res.json({
      correctCount: data.result.correctCount,
      wrongCount: data.result.wrongCount,
      percentage: data.result.percentage,
      grade: data.result.grade,
      durationSeconds: data.result.durationSeconds,
      fullName: data.student.fullName,
      groupName: group?.name ?? "",
      subjectName: data.subject.name,
      timedOut: true,
    });
  } catch (e) {
    next(e);
  }
});
