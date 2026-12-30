import { Router } from "express";
import { requireApprovedSeller, requireRole, verifyToken } from "../../middlewares/auth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { analyticsService } from "./analytics.service.js";

const router = Router();
router.use(verifyToken);

router.get("/admin", requireRole("admin"), async (_req, res) => {
  sendResponse(res, { message: "Admin statistics", data: await analyticsService.admin() });
});

router.get("/seller", requireApprovedSeller, async (req, res) => {
  const data = await analyticsService.seller(req.user!.id);
  sendResponse(res, { message: "Seller statistics", data });
});

router.get("/user", requireRole("user", "seller"), async (req, res) => {
  const data = await analyticsService.user(req.user!.id);
  sendResponse(res, { message: "Buyer statistics", data });
});

export default router;