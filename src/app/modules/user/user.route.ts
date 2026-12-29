import { Router } from "express";
import { requireApprovedSeller, requireRole, verifyToken } from "../../middlewares/auth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { userRepository } from "./user.repository.js";

const router = Router();

router.get("/me", verifyToken, async (req, res) => {
  const user = await userRepository.findById(req.user!.id);
  sendResponse(res, { message: "Profile retrieved", data: user });
});

// Temporary routes to test authorization, to be removed in step 5
router.get("/admin-check", verifyToken, requireRole("admin"), (_req, res) => {
  sendResponse(res, { message: "You are an admin" });
});

router.get("/seller-check", verifyToken, requireApprovedSeller, (_req, res) => {
  sendResponse(res, { message: "You are an approved seller" });
});

export default router;