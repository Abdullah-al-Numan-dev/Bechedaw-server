import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "./env.js";

// Some local networks refuse Node's SRV lookups, so use public DNS in development
if (env.NODE_ENV === "development") {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

// Reused across requests so serverless functions don't open many connections
let connection: Promise<typeof mongoose> | null = null;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return;

  connection ??= mongoose
    .connect(env.DATABASE_URL, { serverSelectionTimeoutMS: 10000 })
    .catch((error) => {
      connection = null;
      throw error;
    });

  await connection;
};