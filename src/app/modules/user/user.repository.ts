import { User } from "./user.model.js";

export const userRepository = {
  findById: (id: string) => User.findById(id).lean(),
};