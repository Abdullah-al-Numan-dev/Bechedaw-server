import { AppError } from "../../errors/AppError.js";
import type { AuthUser } from "./user.interface.js";
import { userRepository } from "./user.repository.js";
import type { ListUsersQuery, UpdateProfileInput } from "./user.validation.js";

const getById = async (id: string) => {
  const user = await userRepository.findById(id);
  if (!user) throw new AppError(404, "User not found");
  return user;
};

export const userService = {
  getById,

  updateProfile: (authUser: AuthUser, data: UpdateProfileInput) => {
    if (authUser.role !== "seller" && (data.businessName || data.businessDescription)) {
      throw new AppError(403, "Only sellers can update business details");
    }
    return userRepository.updateById(authUser.id, data);
  },

  list: async (query: ListUsersQuery) => {
    const { users, total } = await userRepository.findMany(query);
    const { page, limit } = query;
    return { users, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  setBan: async (id: string, isBanned: boolean) => {
    const user = await getById(id);
    if (user.role === "admin") throw new AppError(403, "An admin cannot be banned");

    const updated = await userRepository.updateById(id, { isBanned });
    if (isBanned) await userRepository.deleteSessions(id);
    return updated;
  },

  promoteToSeller: async (id: string) => {
    const user = await getById(id);
    if (user.role === "admin") throw new AppError(403, "An admin cannot be made a seller");
    if (user.role === "seller" && user.sellerStatus === "approved") {
      throw new AppError(409, "This user is already an approved seller");
    }
    return userRepository.updateById(id, { role: "seller", sellerStatus: "approved" });
  },
  suspendSeller: async (id: string) => {
    const user = await getById(id);
    if (user.role !== "seller" || user.sellerStatus !== "approved") {
      throw new AppError(409, "Only an approved seller can be suspended");
    }
    return userRepository.updateById(id, { sellerStatus: "rejected" });
  },
};