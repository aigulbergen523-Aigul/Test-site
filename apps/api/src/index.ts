import "dotenv/config";
import express from "express";
import cors from "cors";
import { publicRouter } from "./routes/public";
import { adminRouter } from "./routes/admin";
import { authRouter } from "./routes/auth";
import { errorHandler } from "./middleware/error";

const app = express();
const PORT = Number(process.env.API_PORT) || 4000;

app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:3000" }));
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api", publicRouter);
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`API http://localhost:${PORT}`);
});
