import { Router } from "express";
import { requireRole, verifyToken } from "../../middlewares/auth.js";
import { validateBody } from "../../middlewares/validate.js";
import { userController } from "./user.controller.js";
import { banSchema, updateProfileSchema } from "./user.validation.js";

const router = Router();

router.use(verifyToken);

router.get("/me", userController.getMe);
router.patch("/me", validateBody(updateProfileSchema), userController.updateMe);

router.use(requireRole("admin"));

router.get("/", userController.list);
router.get("/:id", userController.getOne);
router.patch("/:id/ban", validateBody(banSchema), userController.setBan);
router.patch("/:id/promote", userController.promote);

export default router;