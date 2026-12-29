import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(5000),
  CLIENT_URL: z.url().default("http://localhost:3000"),
  DATABASE_URL: z.string().startsWith("mongodb", "DATABASE_URL must be a MongoDB URI"),
});

export const env = envSchema.parse(process.env);