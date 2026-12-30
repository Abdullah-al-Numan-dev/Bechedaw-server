import { Router } from "express";
import { requireApprovedSeller, requireRole, verifyToken } from "../../middlewares/auth.js";
import { listingUpload } from "../../middlewares/upload.js";
import { validateBody } from "../../middlewares/validate.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { listingRepository } from "./listing.repository.js";
import { listingService } from "./listing.service.js";
import {
  createListingSchema,
  featureSchema,
  manageListingsSchema,
  reviewListingSchema,
  updateListingSchema,
  searchListingsSchema,
} from "./listing.validation.js";

const router = Router();
const seller = [verifyToken, requireApprovedSeller];
const admin = [verifyToken, requireRole("admin")];
const images = listingUpload.array("images", 4);

router.get("/", async (req, res) => {
  const query = searchListingsSchema.parse(req.query);
  const { items, total } = await listingRepository.search(query);
  const { page, limit } = query;
  sendResponse(res, {
    message: "Listings retrieved",
    data: items,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

router.get("/featured", async (_req, res) => {
  const data = await listingRepository.findFeatured();
  sendResponse(res, { message: "Featured listings retrieved", data });
});

router.get("/mine", ...seller, async (req, res) => {
  const query = manageListingsSchema.parse(req.query);
  const { items, meta } = await listingService.list(query, req.user!.id);
  sendResponse(res, { message: "Your listings retrieved", data: items, meta });
});

router.get("/mine/:id", ...seller, async (req, res) => {
  const data = await listingService.getOwned(String(req.params.id), req.user!.id);
  sendResponse(res, { message: "Listing retrieved", data });
});

router.get("/manage", ...admin, async (req, res) => {
  const { items, meta } = await listingService.list(manageListingsSchema.parse(req.query));
  sendResponse(res, { message: "All listings retrieved", data: items, meta });
});

router.post("/", ...seller, images, validateBody(createListingSchema), async (req, res) => {
  const files = req.files as Express.Multer.File[] | undefined;
  const data = await listingService.create(req.user!.id, req.body, files);
  sendResponse(res, { statusCode: 201, message: "Listing submitted for approval", data });
});

router.patch("/:id", ...seller, images, validateBody(updateListingSchema), async (req, res) => {
  const files = req.files as Express.Multer.File[] | undefined;
  const data = await listingService.update(req.user!.id, String(req.params.id), req.body, files);
  sendResponse(res, { message: "Listing updated and sent for approval", data });
});

router.delete("/:id", verifyToken, requireRole("seller", "admin"), async (req, res) => {
  await listingService.remove(req.user!, String(req.params.id));
  sendResponse(res, { message: "Listing deleted" });
});

router.patch("/:id/review", ...admin, validateBody(reviewListingSchema), async (req, res) => {
  const data = await listingService.review(String(req.params.id), req.body.status);
  sendResponse(res, { message: `Listing ${req.body.status}`, data });
});

router.patch("/:id/feature", ...admin, validateBody(featureSchema), async (req, res) => {
  const data = await listingService.feature(String(req.params.id), req.body.isFeatured);
  sendResponse(res, { message: "Featured status updated", data });
});

// Public, kept after "/mine" and "/manage" so they aren't read as an id
router.get("/:id", async (req, res) => {
  const data = await listingService.getPublic(String(req.params.id));
  sendResponse(res, { message: "Listing retrieved", data });
});

export default router;