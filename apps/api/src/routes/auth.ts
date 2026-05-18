import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AppError } from "../middleware/error";

export const authRouter = Router();

authRouter.post("/login", async (req, res, next) => {
  try {
    const body = z
      .object({ email: z.string().email(), password: z.string().min(1) })
      .parse(req.body);

    const admin = await prisma.admin.findUnique({ where: { email: body.email } });
    if (!admin || !(await bcrypt.compare(body.password, admin.passwordHash))) {
      throw new AppError(401, "Неверный email или пароль");
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new AppError(500, "JWT_SECRET не настроен");

    const token = jwt.sign({ adminId: admin.id }, secret, { expiresIn: "8h" });
    res.json({ token, email: admin.email });
  } catch (e) {
    next(e);
  }
});
