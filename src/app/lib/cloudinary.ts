import { v2 as cloudinary, type UploadApiOptions, type UploadApiResponse } from "cloudinary";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

const upload = (buffer: Buffer, options: UploadApiOptions) =>
  new Promise<UploadApiResponse>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(options, (error, result) =>
        result
          ? resolve(result)
          : reject(new AppError(502, `Image upload failed: ${error?.message}`)),
      )
      .end(buffer);
  });

export const uploadPrivateImage = (buffer: Buffer) =>
  upload(buffer, { folder: "bechedaw/documents", type: "authenticated" });

export const uploadListingImage = async (buffer: Buffer) =>
  (await upload(buffer, { folder: "bechedaw/listings" })).secure_url;

export const privateImageUrl = (publicId: string, format: string) =>
  cloudinary.utils.private_download_url(publicId, format, {
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 600,
  });