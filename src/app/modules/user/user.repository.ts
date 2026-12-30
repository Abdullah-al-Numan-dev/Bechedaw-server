import mongoose, { Types, type ClientSession } from "mongoose";
import type { Role, SellerStatus } from "./user.interface.js";
import { User } from "./user.model.js";
import type { ListUsersQuery, UpdateProfileInput } from "./user.validation.js";
import { escapeRegex } from "../../utils/escapeRegex.js";


type UserUpdate = UpdateProfileInput & {
  role?: Role;
  sellerStatus?: SellerStatus | null;
  isBanned?: boolean;
};

interface UserFilter {
  role?: Role;
  sellerStatus?: SellerStatus;
  $or?: ({ name: RegExp } | { email: RegExp })[];
}


export const userRepository = {
  findById: (id: string) => User.findById(id).lean(),

  findByEmail: (email: string) => User.findOne({ email: email.toLowerCase() }).lean(),

  findIdsBySearch: async (search: string) => {
    const pattern = new RegExp(escapeRegex(search), "i");
    const ids = await User.distinct("_id", { $or: [{ name: pattern }, { email: pattern }] });
    return ids as Types.ObjectId[];
  },

  addToWishlist: (userId: string, listingId: string) =>
    User.updateOne({ _id: userId }, { $addToSet: { wishlist: listingId } }),

  removeFromWishlist: (userId: string, listingId: string) =>
    User.updateOne({ _id: userId }, { $pull: { wishlist: listingId } }),

  updateById: (id: string, data: UserUpdate, session?: ClientSession) =>
    User.findByIdAndUpdate(id, data, {
      returnDocument: "after",
      runValidators: true,
      session,
    }).lean(),

  findMany: async ({ search, role, sellerStatus, page, limit }: ListUsersQuery) => {
    const filter: UserFilter = {};
    if (role) filter.role = role;
    if (sellerStatus) filter.sellerStatus = sellerStatus;
    if (search) {
      const pattern = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: pattern }, { email: pattern }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return { users, total };
  },

  // Sessions belong to BetterAuth, so they are removed directly from its collection
  deleteSessions: (userId: string) =>
    mongoose.connection.collection("session").deleteMany({ userId: new Types.ObjectId(userId) }),
};