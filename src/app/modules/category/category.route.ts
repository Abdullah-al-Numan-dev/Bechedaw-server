import { Router } from "express";
import { requireRole, verifyToken } from "../../middlewares/auth.js";
import { validateBody } from "../../middlewares/validate.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { categoryRepository } from "./category.repository.js";
import { categoryService } from "./category.service.js";
import { createCategorySchema, updateCategorySchema } from "./category.validation.js";

const router = Router();

// Public
router.get("/", async (_req, res) => {
  const data = await categoryRepository.findActive();
  sendResponse(res, { message: "Categories retrieved", data });
});

// Admin only
router.use(verifyToken, requireRole("admin"));

router.get("/all", async (_req, res) => {
  const data = await categoryRepository.findAll();
  sendResponse(res, { message: "All categories retrieved", data });
});

router.post("/", validateBody(createCategorySchema), async (req, res) => {
  const data = await categoryRepository.create(req.body);
  sendResponse(res, { statusCode: 201, message: "Category created", data });
});

router.patch("/:id", validateBody(updateCategorySchema), async (req, res) => {
  const data = await categoryService.update(String(req.params.id), req.body);
  sendResponse(res, { message: "Category updated", data });
});

router.delete("/:id", async (req, res) => {
  await categoryService.remove(String(req.params.id));
  sendResponse(res, { message: "Category deleted" });
});

export default router;