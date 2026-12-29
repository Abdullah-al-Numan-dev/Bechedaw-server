import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { env } from "../config/env.js";

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

export const uploadPrivateImage = (buffer: Buffer) =>
  new Promise<UploadApiResponse>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        { folder: "bechedaw/documents", type: "authenticated" },
        (error, result) => (result ? resolve(result) : reject(error)),
      )
      .end(buffer);
  });

// Temporary link that expires after 10 minutes
export const privateImageUrl = (publicId: string, format: string) =>
  cloudinary.utils.private_download_url(publicId, format, {
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 600,
  });