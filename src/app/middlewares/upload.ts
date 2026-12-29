import multer from "multer";
import { AppError } from "../errors/AppError.js";

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) cb(null, true);
    else cb(new AppError(400, "Only JPG, PNG or WEBP images are allowed"));
  },
});