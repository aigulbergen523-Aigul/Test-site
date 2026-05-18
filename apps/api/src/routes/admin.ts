import { Router } from "express";
import { z } from "zod";
import ExcelJS from "exceljs";
import { prisma } from "../lib/prisma";
import { requireAdmin, AuthRequest } from "../middleware/auth";
import { AppError } from "../middleware/error";

export const adminRouter = Router();
adminRouter.use(requireAdmin);

adminRouter.get("/topics", async (req, res, next) => {
  try {
    const subjectId = req.query.subjectId as string | undefined;
    const topics = await prisma.topic.findMany({
      where: subjectId ? { subjectId } : undefined,
      include: { subject: true, _count: { select: { questions: true } } },
      orderBy: { name: "asc" },
    });
    res.json(topics);
  } catch (e) {
    next(e);
  }
});

adminRouter.post("/topics", async (req, res, next) => {
  try {
    const body = z.object({ name: z.string().min(1), subjectId: z.string() }).parse(req.body);
    const topic = await prisma.topic.create({ data: body });
    res.status(201).json(topic);
  } catch (e) {
    next(e);
  }
});

adminRouter.put("/topics/:id", async (req, res, next) => {
  try {
    const body = z.object({ name: z.string().min(1) }).parse(req.body);
    const topic = await prisma.topic.update({
      where: { id: req.params.id },
      data: { name: body.name },
    });
    res.json(topic);
  } catch (e) {
    next(e);
  }
});

adminRouter.delete("/topics/:id", async (req, res, next) => {
  try {
    await prisma.topic.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

adminRouter.get("/questions", async (req, res, next) => {
  try {
    const subjectId = req.query.subjectId as string | undefined;
    const topicId = req.query.topicId as string | undefined;
    const questions = await prisma.question.findMany({
      where: {
        ...(subjectId && { subjectId }),
        ...(topicId && { topicId }),
      },
      include: { answers: true, topic: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(questions);
  } catch (e) {
    next(e);
  }
});

adminRouter.post("/questions", async (req, res, next) => {
  try {
    const body = z
      .object({
        text: z.string().min(1),
        topicId: z.string(),
        subjectId: z.string(),
        answers: z
          .array(z.object({ text: z.string(), isCorrect: z.boolean() }))
          .length(4),
      })
      .parse(req.body);

    if (body.answers.filter((a) => a.isCorrect).length !== 1) {
      throw new AppError(400, "Должен быть ровно один правильный ответ");
    }

    const question = await prisma.question.create({
      data: {
        text: body.text,
        topicId: body.topicId,
        subjectId: body.subjectId,
        answers: { create: body.answers },
      },
      include: { answers: true, topic: true },
    });
    res.status(201).json(question);
  } catch (e) {
    next(e);
  }
});

adminRouter.put("/questions/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        text: z.string().min(1),
        topicId: z.string(),
        answers: z
          .array(
            z.object({
              id: z.string().optional(),
              text: z.string(),
              isCorrect: z.boolean(),
            })
          )
          .length(4),
      })
      .parse(req.body);

    if (body.answers.filter((a) => a.isCorrect).length !== 1) {
      throw new AppError(400, "Должен быть ровно один правильный ответ");
    }

    await prisma.$transaction(async (tx) => {
      await tx.answer.deleteMany({ where: { questionId: req.params.id } });
      await tx.question.update({
        where: { id: req.params.id },
        data: {
          text: body.text,
          topicId: body.topicId,
          answers: { create: body.answers.map((a) => ({ text: a.text, isCorrect: a.isCorrect })) },
        },
      });
    });

    const question = await prisma.question.findUnique({
      where: { id: req.params.id },
      include: { answers: true, topic: true },
    });
    res.json(question);
  } catch (e) {
    next(e);
  }
});

adminRouter.delete("/questions/:id", async (req, res, next) => {
  try {
    await prisma.question.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

adminRouter.get("/results", async (req, res, next) => {
  try {
    const groupId = req.query.groupId as string | undefined;
    const subjectId = req.query.subjectId as string | undefined;
    const search = (req.query.search as string | undefined)?.trim();

    const results = await prisma.testResult.findMany({
      where: {
        ...(subjectId && { subjectId }),
        ...(groupId && { student: { groupId } }),
        ...(search && {
          student: { fullName: { contains: search, mode: "insensitive" } },
        }),
      },
      include: {
        student: { include: { group: true } },
        subject: true,
      },
      orderBy: { finishedAt: "desc" },
    });
    res.json(results);
  } catch (e) {
    next(e);
  }
});

adminRouter.get("/results/export", async (req, res, next) => {
  try {
    const groupId = req.query.groupId as string | undefined;
    const subjectId = req.query.subjectId as string | undefined;

    const results = await prisma.testResult.findMany({
      where: {
        ...(subjectId && { subjectId }),
        ...(groupId && { student: { groupId } }),
      },
      include: {
        student: { include: { group: true } },
        subject: true,
      },
      orderBy: { finishedAt: "desc" },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Результаты");
    sheet.columns = [
      { header: "ФИО", key: "name", width: 30 },
      { header: "Группа", key: "group", width: 12 },
      { header: "Предмет", key: "subject", width: 35 },
      { header: "Правильно", key: "correct", width: 12 },
      { header: "Ошибки", key: "wrong", width: 10 },
      { header: "%", key: "pct", width: 8 },
      { header: "Оценка", key: "grade", width: 18 },
      { header: "Дата", key: "date", width: 20 },
    ];

    for (const r of results) {
      sheet.addRow({
        name: r.student.fullName,
        group: r.student.group.name,
        subject: r.subject.name,
        correct: r.correctCount,
        wrong: r.wrongCount,
        pct: r.percentage,
        grade: r.grade,
        date: r.finishedAt.toLocaleString("ru-RU"),
      });
    }

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", "attachment; filename=results.xlsx");
    await workbook.xlsx.write(res);
  } catch (e) {
    next(e);
  }
});

adminRouter.get("/stats", async (_req: AuthRequest, res, next) => {
  try {
    const [students, questions, results] = await Promise.all([
      prisma.student.count(),
      prisma.question.count(),
      prisma.testResult.count(),
    ]);
    res.json({ students, questions, results });
  } catch (e) {
    next(e);
  }
});
