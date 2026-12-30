import { Router } from "express";
import { requireRole, verifyToken } from "../../middlewares/auth.js";
import { validateBody } from "../../middlewares/validate.js";
import { userController } from "./user.controller.js";
import { banSchema, updateProfileSchema } from "./user.validation.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { userService } from "./user.service.js";

const router = Router();

router.use(verifyToken);

router.get("/me", userController.getMe);
router.patch("/me", validateBody(updateProfileSchema), userController.updateMe);

router.use(requireRole("admin"));

router.get("/", userController.list);
router.get("/:id", userController.getOne);
router.patch("/:id/ban", validateBody(banSchema), userController.setBan);
router.patch("/:id/promote", userController.promote);
router.patch("/:id/suspend", async (req, res) => {
  const data = await userService.suspendSeller(String(req.params.id));
  sendResponse(res, { message: "Seller suspended", data });
});

export default router;