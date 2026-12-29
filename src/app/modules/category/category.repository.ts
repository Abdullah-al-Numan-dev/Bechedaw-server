import mongoose, { Types } from "mongoose";
import { Category } from "./category.model.js";
import type { CategoryInput } from "./category.validation.js";

export const categoryRepository = {
  create: (data: CategoryInput) => Category.create(data),
  findActive: () => Category.find({ isActive: true }).sort({ name: 1 }).lean(),
  findAll: () => Category.find().sort({ name: 1 }).lean(),
  findById: (id: string) => Category.findById(id).lean(),
  updateById: (id: string, data: Partial<CategoryInput>) =>
    Category.findByIdAndUpdate(id, data, { returnDocument: "after", runValidators: true }).lean(),
  deleteById: (id: string) => Category.findByIdAndDelete(id),
  countListings: (id: string) =>
    mongoose.connection.collection("listings").countDocuments({ categoryId: new Types.ObjectId(id) }),
};