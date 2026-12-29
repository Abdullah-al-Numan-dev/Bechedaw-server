import { Router } from "express";
import { AppError } from "../../errors/AppError.js";
import { verifyToken } from "../../middlewares/auth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { notificationRepository } from "./notification.repository.js";

const router = Router();
router.use(verifyToken);

router.get("/", async (req, res) => {
  const [items, unread] = await Promise.all([
    notificationRepository.findByUser(req.user!.id),
    notificationRepository.countUnread(req.user!.id),
  ]);
  sendResponse(res, { message: "Notifications retrieved", data: { items, unread } });
});

router.patch("/read-all", async (req, res) => {
  await notificationRepository.markAllRead(req.user!.id);
  sendResponse(res, { message: "All notifications marked as read" });
});

router.patch("/:id/read", async (req, res) => {
  const data = await notificationRepository.markRead(String(req.params.id), req.user!.id);
  if (!data) throw new AppError(404, "Notification not found");
  sendResponse(res, { message: "Notification marked as read", data });
});

export default router;