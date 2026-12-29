import mongoose from "mongoose";
import { AppError } from "../../errors/AppError.js";
import { privateImageUrl, uploadPrivateImage } from "../../lib/cloudinary.js";
import { notificationRepository } from "../notification/notification.repository.js";
import type { AuthUser } from "../user/user.interface.js";
import { userRepository } from "../user/user.repository.js";
import { applicationRepository } from "./sellerApplication.repository.js";
import type { ApplyInput, ListQuery } from "./sellerApplication.validation.js";

export const applicationService = {
  apply: async (user: AuthUser, data: ApplyInput, file?: Express.Multer.File) => {
    if (user.role === "seller" && user.sellerStatus === "approved") {
      throw new AppError(409, "You are already an approved seller");
    }
    const latest = await applicationRepository.findLatestByUser(user.id);
    if (latest?.status === "pending") {
      throw new AppError(409, "Your application is already under review");
    }
    if (!file) throw new AppError(400, "NID or document image is required");

    const image = await uploadPrivateImage(file.buffer);
    const application = await applicationRepository.create({
      ...data,
      userId: user.id,
      nidOrDocument: image.public_id,
      documentFormat: image.format,
    });

    if (user.role === "seller") {
      await userRepository.updateById(user.id, { sellerStatus: "pending" });
    }
    return { id: application._id, status: application.status };
  },

  getMine: (userId: string) => applicationRepository.findLatestByUser(userId),

  list: async (query: ListQuery) => {
    const { items, total } = await applicationRepository.findMany(query);
    const { page, limit } = query;
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  getOne: async (id: string) => {
    const found = await applicationRepository.findById(id);
    if (!found) throw new AppError(404, "Application not found");
    const { nidOrDocument, documentFormat, ...application } = found;
    return { ...application, documentUrl: privateImageUrl(nidOrDocument, documentFormat) };
  },

  review: async (id: string, status: "approved" | "rejected", adminId: string) => {
    await mongoose.connection.transaction(async (session) => {
      const application = await applicationRepository.review(id, status, adminId, session);
      if (!application) throw new AppError(409, "Application not found or already reviewed");

      const userId = String(application.userId);
      const user = await userRepository.findById(userId);
      if (!user) throw new AppError(404, "User not found");

      if (status === "approved") {
        const { businessName, businessDescription } = application;
        await userRepository.updateById(
          userId,
          { role: "seller", sellerStatus: "approved", businessName, businessDescription },
          session,
        );
      } else if (user.role === "seller") {
        await userRepository.updateById(userId, { sellerStatus: "rejected" }, session);
      }
    });

    const application = await applicationRepository.findById(id);
    const applicant = application!.userId as unknown as { _id: mongoose.Types.ObjectId };
    await notificationRepository.create({
      userId: String(applicant._id),
      title: `Seller application ${status}`,
      message:
        status === "approved"
          ? "You can now create listings on Bechedaw."
          : "Your application was not approved. You can apply again.",
    });
  },
};