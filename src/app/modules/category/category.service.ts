import { AppError } from "../../errors/AppError.js";
import { categoryRepository } from "./category.repository.js";
import type { CategoryInput } from "./category.validation.js";

export const categoryService = {
  update: async (id: string, data: Partial<CategoryInput>) => {
    const category = await categoryRepository.updateById(id, data);
    if (!category) throw new AppError(404, "Category not found");
    return category;
  },

  remove: async (id: string) => {
    if (!(await categoryRepository.findById(id))) {
      throw new AppError(404, "Category not found");
    }
    if ((await categoryRepository.countListings(id)) > 0) {
      throw new AppError(409, "This category has listings. Deactivate it instead.");
    }
    await categoryRepository.deleteById(id);
  },
};