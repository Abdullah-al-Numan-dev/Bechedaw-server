import { Router } from "express";

const router = Router();

// Module routes will be registered here
router.get("/health", (_req, res) => {
  res.status(200).json({ success: true, message: "Bechedaw API is healthy" });
});

export default router;
