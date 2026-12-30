import { Router } from "express";
import { AppError } from "../../errors/AppError.js";
import { requireRole, verifyToken } from "../../middlewares/auth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { listingRepository } from "../listing/listing.repository.js";
import { userRepository } from "./user.repository.js";

const router = Router();
router.use(verifyToken, requireRole("user", "seller"));

router.get("/", async (req, res) => {
  const user = await userRepository.findById(req.user!.id);
  const data = await listingRepository.findSaved(user?.wishlist ?? []);
  sendResponse(res, { message: "Wishlist retrieved", data });
});

router.post("/:listingId", async (req, res) => {
  const listingId = String(req.params.listingId);
  const listing = await listingRepository.findPublicById(listingId);

  if (!listing) throw new AppError(404, "Listing not found");
  if (String(listing.sellerId) === req.user!.id) {
    throw new AppError(400, "You cannot save your own listing");
  }

  await userRepository.addToWishlist(req.user!.id, listingId);
  sendResponse(res, { message: "Added to wishlist" });
});

router.delete("/:listingId", async (req, res) => {
  await userRepository.removeFromWishlist(req.user!.id, String(req.params.listingId));
  sendResponse(res, { message: "Removed from wishlist" });
});

export default router;