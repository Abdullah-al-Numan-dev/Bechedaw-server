import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.coerce.number().default(5000),
    CLIENT_URL: z.url().default("http://localhost:3000"),
    DATABASE_URL: z.string().startsWith("mongodb", "DATABASE_URL must be a MongoDB URI"),
    BETTER_AUTH_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
    CLOUDINARY_CLOUD_NAME: z.string().min(1),
    CLOUDINARY_API_KEY: z.string().min(1),
    CLOUDINARY_API_SECRET: z.string().min(1),
    GEMINI_API_KEY: z.string().min(1),
    GEMINI_MODEL: z.string().default("gemini-3.5-flash-lite"),
    SERVER_URL: z.url(),
    SSL_STORE_ID: z.string().min(1),
    SSL_STORE_PASSWORD: z.string().min(1),
    SSL_BASE_URL: z.url().default("https://sandbox.sslcommerz.com"),
});

export const env = envSchema.parse(process.env);