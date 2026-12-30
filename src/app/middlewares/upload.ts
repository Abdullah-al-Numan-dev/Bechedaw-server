import multer from "multer";
import { AppError } from "../errors/AppError.js";

const createUpload = (files: number, sizeInMb: number) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { files, fileSize: sizeInMb * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) cb(null, true);
      else cb(new AppError(400, "Only JPG, PNG or WEBP images are allowed"));
    },
  });

export const imageUpload = createUpload(1, 4);
export const listingUpload = createUpload(4, 1);