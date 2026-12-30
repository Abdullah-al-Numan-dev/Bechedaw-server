import { User } from "../user/user.model.js";
import { Listing } from "./listing.model.js";
import type { ListingInput, ManageQuery } from "./listing.validation.js";
import type { Types } from "mongoose";

type ListingUpdate = Partial<ListingInput> & {
    images?: string[];
    status?: "pending" | "active" | "rejected" | "sold";
    isFeatured?: boolean;
    isDeleted?: boolean;
};

// Banned, suspended and unapproved sellers are hidden from the public
const blockedSellerIds = async () => {
    const ids = await User.distinct("_id", {
        $or: [{ isBanned: true }, { sellerStatus: { $in: ["pending", "rejected"] } }],
    });
    return ids as Types.ObjectId[];
};
const publicFilter = async () => ({
    status: "active" as const,
    isDeleted: false,
    sellerId: { $nin: await blockedSellerIds() },
});

export const listingRepository = {
    create: (data: ListingInput & { images: string[]; sellerId: string }) => Listing.create(data),

    findById: (id: string) => Listing.findOne({ _id: id, isDeleted: false }).lean(),

    findFeatured: async () =>
        Listing.find({ ...(await publicFilter()), isFeatured: true })
            .populate("categoryId", "name")
            .sort({ updatedAt: -1 })
            .limit(8)
            .lean(),

    findPublicAndCountView: async (id: string) =>
        Listing.findOneAndUpdate(
            { ...(await publicFilter()), _id: id },
            { $inc: { views: 1 } },
            { returnDocument: "after", timestamps: false },
        )
            .populate("categoryId", "name")
            .populate("sellerId", "name businessName profileImage")
            .lean(),

    findMany: async ({ status, page, limit }: ManageQuery, sellerId?: string) => {
        const filter = {
            isDeleted: false,
            ...(status && { status }),
            ...(sellerId && { sellerId }),
        };
        const [items, total] = await Promise.all([
            Listing.find(filter)
                .populate("categoryId", "name")
                .populate("sellerId", "name businessName")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Listing.countDocuments(filter),
        ]);
        return { items, total };
    },

    updateById: (id: string, data: ListingUpdate) =>
        Listing.findByIdAndUpdate(id, data, { returnDocument: "after", runValidators: true }).lean(),

    review: (id: string, status: "active" | "rejected") =>
        Listing.findOneAndUpdate(
            { _id: id, status: "pending", isDeleted: false },
            { status },
            { returnDocument: "after" },
        ).lean(),
};