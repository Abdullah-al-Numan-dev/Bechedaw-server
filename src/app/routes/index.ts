import { Router } from "express";
import mongoose from "mongoose";
import { sendResponse } from "../utils/sendResponse.js";
import userRoutes from "../modules/user/user.route.js";
import notificationRoutes from "../modules/notification/notification.route.js";
import applicationRoutes from "../modules/sellerApplication/sellerApplication.route.js";
import categoryRoutes from "../modules/category/category.route.js"
import listingRoutes from "../modules/listing/listing.route.js";
import wishlistRoutes from "../modules/user/wishlist.route.js";
import orderRoutes from "../modules/order/order.route.js";
import reviewRoutes from "../modules/review/review.route.js";
import analyticsRoutes from "../modules/analytics/analytics.route.js";
import assistantRoutes from "../modules/assistant/assistant.route.js";
import paymentRoutes from "../modules/payment/payment.route.js";

const router = Router();

// Module routes will be registered here
router.get("/health", (_req, res) => {
  sendResponse(res, {
    message: "Bechedaw API is healthy",
    data: { database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" },
  });
});
router.use("/users", userRoutes);
router.use("/notifications", notificationRoutes);
router.use("/seller-applications", applicationRoutes);
router.use("/categories", categoryRoutes);
router.use("/listings", listingRoutes);
router.use("/wishlist", wishlistRoutes);
router.use("/orders", orderRoutes);
router.use("/reviews", reviewRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/assistant", assistantRoutes);
router.use("/payments", paymentRoutes);

export default router;