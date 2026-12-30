import type { ClientSession, Types } from "mongoose";
import { escapeRegex } from "../../utils/escapeRegex.js";
import { User } from "../user/user.model.js";
import { Listing } from "./listing.model.js";
import type { ListingInput, ManageQuery, SearchQuery } from "./listing.validation.js";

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
const sortOptions: Record<SearchQuery["sort"], Record<string, 1 | -1>> = {
    newest: { createdAt: -1, _id: -1 },
    price_asc: { price: 1, _id: -1 },
    price_desc: { price: -1, _id: -1 },
    popular: { views: -1, _id: -1 },
};

const contains = (text: string) => new RegExp(escapeRegex(text), "i");

export const listingRepository = {
    create: (data: ListingInput & { images: string[]; sellerId: string }) => Listing.create(data),

    findById: (id: string) => Listing.findOne({ _id: id, isDeleted: false }).lean(),

    findPublicById: async (id: string) =>
        Listing.findOne({ ...(await publicFilter()), _id: id }).lean(),

    // Sold items stay visible so the buyer knows what happened to them
    findSaved: async (ids: Types.ObjectId[]) =>
        Listing.find({
            ...(await publicFilter()),
            _id: { $in: ids },
            status: { $in: ["active", "sold"] as const },
        })
            .populate("categoryId", "name")
            .sort({ createdAt: -1 })
            .lean(),

    markSold: (id: Types.ObjectId, orderId: Types.ObjectId, session: ClientSession) =>
        Listing.updateOne(
            {
                _id: id,
                status: "active",
                isDeleted: false,
                $or: [
                    { reservedFor: orderId },
                    { reservedUntil: { $exists: false } },
                    { reservedUntil: { $lt: new Date() } },
                ],
            },
            { status: "sold", isFeatured: false, $unset: { reservedFor: 1, reservedUntil: 1 } },
            { session },
        ),

    relist: (id: Types.ObjectId, session: ClientSession) =>
        Listing.updateOne({ _id: id, status: "sold" }, { status: "active" }, { session }),

    search: async (query: SearchQuery) => {
        const { search, category, minPrice, maxPrice, condition, location, sort, page, limit } = query;

        const price = {
            ...(minPrice !== undefined && { $gte: minPrice }),
            ...(maxPrice !== undefined && { $lte: maxPrice }),
        };

        const filter = {
            ...(await publicFilter()),
            ...(search && { $or: [{ title: contains(search) }, { description: contains(search) }] }),
            ...(category && { categoryId: category }),
            ...(condition && { condition }),
            ...(location && { location: contains(location) }),
            ...(Object.keys(price).length > 0 && { price }),
        };

        const [items, total] = await Promise.all([
            Listing.find(filter)
                .populate("categoryId", "name")
                .sort(sortOptions[sort])
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Listing.countDocuments(filter),
        ]);

        return { items, total };
    },

    reserve: async (id: string, orderId: Types.ObjectId, session: ClientSession) =>
        Listing.findOneAndUpdate(
            {
                ...(await publicFilter()),
                _id: id,
                $or: [
                    { reservedUntil: { $exists: false } },
                    { reservedUntil: { $lt: new Date() } },
                    { reservedFor: orderId },
                ],
            },
            { reservedFor: orderId, reservedUntil: new Date(Date.now() + 30 * 60 * 1000) },
            { returnDocument: "after", session, timestamps: false },
        ).lean(),

    release: (orderId: Types.ObjectId, session: ClientSession) =>
        Listing.updateOne(
            { reservedFor: orderId },
            { $unset: { reservedFor: 1, reservedUntil: 1 } },
            { session, timestamps: false },
        ),

    isReserved: (id: string) => Listing.exists({ _id: id, reservedUntil: { $gt: new Date() } }),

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

    findMany: async (query: ManageQuery, ownerId?: string) => {
        const { search, category, status, sort, page, limit } = query;
        // A seller's own ID always wins over the query string
        const sellerId = ownerId ?? query.sellerId;

        const filter = {
            isDeleted: false,
            ...(status && { status }),
            ...(sellerId && { sellerId }),
            ...(category && { categoryId: category }),
            ...(search && { $or: [{ title: contains(search) }, { description: contains(search) }] }),
        };

        const [items, total] = await Promise.all([
            Listing.find(filter)
                .populate("categoryId", "name")
                .populate("sellerId", "name businessName")
                .sort(sortOptions[sort])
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