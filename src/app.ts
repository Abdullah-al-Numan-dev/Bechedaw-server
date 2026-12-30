import cors from "cors";
import express from "express";
import { connectDB } from "./app/config/database.js";
import { env } from "./app/config/env.js";
import { errorHandler } from "./app/middlewares/errorHandler.js";
import { notFound } from "./app/middlewares/notFound.js";
import router from "./app/routes/index.js";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./app/lib/auth.js";

const app = express();

app.set("trust proxy", 1);
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.all("/api/auth/*splat", toNodeHandler(auth));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.status(200).json({ success: true, message: "Welcome to Bechedaw API" });
});

app.use(
  "/api/v1",
  async (_req, _res, next) => {
    await connectDB();
    next();
  },
  router,
);

app.use(notFound);
app.use(errorHandler);

export default app;