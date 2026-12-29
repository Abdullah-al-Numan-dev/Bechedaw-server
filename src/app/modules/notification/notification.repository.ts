import { Notification } from "./notification.model.js";

export interface NewNotification {
  userId: string;
  title: string;
  message: string;
  link?: string;
}

export const notificationRepository = {
  create: (data: NewNotification) => Notification.create(data),
  findByUser: (userId: string) =>
    Notification.find({ userId }).sort({ createdAt: -1 }).limit(30).lean(),
  countUnread: (userId: string) => Notification.countDocuments({ userId, isRead: false }),
  markRead: (id: string, userId: string) =>
    Notification.findOneAndUpdate(
      { _id: id, userId },
      { isRead: true },
      { returnDocument: "after" },
    ).lean(),
  markAllRead: (userId: string) =>
    Notification.updateMany({ userId, isRead: false }, { isRead: true }),
};