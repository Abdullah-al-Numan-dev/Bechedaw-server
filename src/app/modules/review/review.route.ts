import { Router } from "express";
import { AppError } from "../../errors/AppError.js";
import { requireRole, verifyToken } from "../../middlewares/auth.js";
import { validateBody } from "../../middlewares/validate.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { reviewRepository } from "./review.repository.js";
import { reviewService } from "./review.service.js";
import { createReviewSchema, listReviewsSchema, sellerParamSchema } from "./review.validation.js";

const router = Router();

// Public: testimonials and seller ratings
router.get("/latest", async (_req, res) => {
  const data = await reviewRepository.findLatest();
  sendResponse(res, { message: "Latest reviews retrieved", data });
});

router.get("/seller/:sellerId", async (req, res) => {
  const { sellerId } = sellerParamSchema.parse(req.params);
  const [summary, reviews] = await Promise.all([
    reviewRepository.sellerSummary(sellerId),
    reviewRepository.findBySeller(sellerId),
  ]);
  sendResponse(res, { message: "Seller reviews retrieved", data: { summary, reviews } });
});

router.use(verifyToken);

router.post("/", requireRole("user", "seller"), validateBody(createReviewSchema), async (req, res) => {
  const data = await reviewService.create(req.user!.id, req.body);
  sendResponse(res, { statusCode: 201, message: "Review submitted", data });
});

router.get("/my", requireRole("user", "seller"), async (req, res) => {
  const data = await reviewRepository.findByReviewer(req.user!.id);
  sendResponse(res, { message: "Your reviews retrieved", data });
});

router.get("/", requireRole("admin"), async (req, res) => {
  const { page, limit } = listReviewsSchema.parse(req.query);
  const { items, total } = await reviewRepository.findMany(page, limit);
  sendResponse(res, {
    message: "All reviews retrieved",
    data: items,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  const deleted = await reviewRepository.deleteById(String(req.params.id));
  if (!deleted) throw new AppError(404, "Review not found");
  sendResponse(res, { message: "Review removed" });
});

export default router;