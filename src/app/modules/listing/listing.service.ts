import { AppError } from "../../errors/AppError.js";
import { uploadListingImage } from "../../lib/cloudinary.js";
import { categoryRepository } from "../category/category.repository.js";
import { notificationRepository } from "../notification/notification.repository.js";
import type { AuthUser } from "../user/user.interface.js";
import { listingRepository } from "./listing.repository.js";
import type { ListingInput, ListingUpdateInput, ManageQuery } from "./listing.validation.js";

const checkCategory = async (id: string) => {
  const category = await categoryRepository.findById(id);
  if (!category?.isActive) throw new AppError(400, "This category is not available");
};

const getExisting = async (id: string) => {
  const listing = await listingRepository.findById(id);
  if (!listing) throw new AppError(404, "Listing not found");
  return listing;
};

const getOwned = async (id: string, userId: string) => {
  const listing = await getExisting(id);
  if (String(listing.sellerId) !== userId) throw new AppError(404, "Listing not found");
  return listing;
};

const uploadAll = (files: Express.Multer.File[]) =>
  Promise.all(files.map((file) => uploadListingImage(file.buffer)));

export const listingService = {
  getOwned,

  create: async (sellerId: string, data: ListingInput, files: Express.Multer.File[] = []) => {
    if (!files.length) throw new AppError(400, "Add at least one image");
    await checkCategory(data.categoryId);
    const images = await uploadAll(files);
    return listingRepository.create({ ...data, images, sellerId });
  },

  update: async (
    sellerId: string,
    id: string,
    { keepImages, ...data }: ListingUpdateInput,
    files: Express.Multer.File[] = [],
  ) => {
    const listing = await getOwned(id, sellerId);
    if (listing.status === "sold") throw new AppError(409, "A sold listing cannot be edited");
    // NEW
    if (await listingRepository.isReserved(id)) {
      throw new AppError(409, "A buyer is checking out this item. Try again later.");
    }
    if (data.categoryId) await checkCategory(data.categoryId);

    const kept = keepImages ?? listing.images;
    if (kept.some((url) => !listing.images.includes(url))) {
      throw new AppError(400, "Invalid image list");
    }
    const total = kept.length + files.length;
    if (total < 1 || total > 4) throw new AppError(400, "A listing needs 1 to 4 images");

    const images = [...kept, ...(await uploadAll(files))];
    // Edited listings are reviewed again
    return listingRepository.updateById(id, {
      ...data,
      images,
      status: "pending",
      isFeatured: false,
    });
  },

  remove: async (user: AuthUser, id: string) => {
    if (user.role === "admin") {
      const listing = await getExisting(id);
      await listingRepository.updateById(id, { isDeleted: true });
      await notificationRepository.create({
        userId: String(listing.sellerId),
        title: "Listing removed",
        message: `"${listing.title}" was removed by an admin.`,
      });
      return;
    }
    if (user.sellerStatus !== "approved") {
      throw new AppError(403, "An approved seller account is required");
    }
    await getOwned(id, user.id);
    // NEW
    if (await listingRepository.isReserved(id)) {
      throw new AppError(409, "A buyer is checking out this item. Try again later.");
    }
    await listingRepository.updateById(id, { isDeleted: true });
  },

  list: async (query: ManageQuery, sellerId?: string) => {
    const { items, total } = await listingRepository.findMany(query, sellerId);
    const { page, limit } = query;
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  getPublic: async (id: string) => {
    const listing = await listingRepository.findPublicAndCountView(id);
    if (!listing) throw new AppError(404, "Listing not found");
    return listing;
  },

  review: async (id: string, status: "approved" | "rejected") => {
    const listing = await listingRepository.review(
      id,
      status === "approved" ? "active" : "rejected",
    );
    if (!listing) throw new AppError(409, "Listing not found or already reviewed");

    await notificationRepository.create({
      userId: String(listing.sellerId),
      title: `Listing ${status}`,
      message: `"${listing.title}" was ${status}.`,
    });
    return listing;
  },

  feature: async (id: string, isFeatured: boolean) => {
    const listing = await getExisting(id);
    if (listing.status !== "active") {
      throw new AppError(409, "Only active listings can be featured");
    }
    return listingRepository.updateById(id, { isFeatured });
  },
};