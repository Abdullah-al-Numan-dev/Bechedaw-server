import { Router } from "express";
import mongoose from "mongoose";
import { sendResponse } from "../utils/sendResponse.js";

const router = Router();

// Module routes will be registered here
router.get("/health", (_req, res) => {
  sendResponse(res, {
    message: "Bechedaw API is healthy",
    data: { database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" },
  });
});

export default router;