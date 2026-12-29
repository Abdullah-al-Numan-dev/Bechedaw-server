import { Router } from "express";
import { requireRole, verifyToken } from "../../middlewares/auth.js";
import { imageUpload } from "../../middlewares/upload.js";
import { validateBody } from "../../middlewares/validate.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { applicationService } from "./sellerApplication.service.js";
import { applySchema, listSchema, reviewSchema } from "./sellerApplication.validation.js";

const router = Router();
router.use(verifyToken);

router.post(
  "/",
  requireRole("user", "seller"),
  imageUpload.single("document"),
  validateBody(applySchema),
  async (req, res) => {
    const data = await applicationService.apply(req.user!, req.body, req.file);
    sendResponse(res, { statusCode: 201, message: "Application submitted", data });
  },
);

router.get("/me", async (req, res) => {
  const data = await applicationService.getMine(req.user!.id);
  sendResponse(res, { message: "Application retrieved", data });
});

router.use(requireRole("admin"));

router.get("/", async (req, res) => {
  const { items, meta } = await applicationService.list(listSchema.parse(req.query));
  sendResponse(res, { message: "Applications retrieved", data: items, meta });
});

router.get("/:id", async (req, res) => {
  const data = await applicationService.getOne(String(req.params.id));
  sendResponse(res, { message: "Application retrieved", data });
});

router.patch("/:id/review", validateBody(reviewSchema), async (req, res) => {
  await applicationService.review(String(req.params.id), req.body.status, req.user!.id);
  sendResponse(res, { message: `Application ${req.body.status}` });
});

export default router;