import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AppError } from "./error";

export interface AuthRequest extends Request {
  adminId?: string;
}

export function requireAdmin(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next(new AppError(401, "Требуется авторизация"));
  }
  const token = header.slice(7);
  const secret = process.env.JWT_SECRET;
  if (!secret) return next(new AppError(500, "JWT_SECRET не настроен"));
  try {
    const payload = jwt.verify(token, secret) as { adminId: string };
    req.adminId = payload.adminId;
    next();
  } catch {
    next(new AppError(401, "Недействительный токен"));
  }
}
