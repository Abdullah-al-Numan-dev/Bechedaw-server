import "dotenv/config";
import cors from "cors";
import express from "express";
import router from "./app/routes/index.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL ?? "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.status(200).json({ success: true, message: "Welcome to Bechedaw API" });
});

app.use("/api/v1", router);

export default app;
