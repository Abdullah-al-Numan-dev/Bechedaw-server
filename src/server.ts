import app from "./app.js";
import { connectDB } from "./app/config/database.js";
import { env } from "./app/config/env.js";

const startServer = async () => {
  try {
    await connectDB();
    console.log("Database connected");

    app.listen(env.PORT, () => {
      console.log(`Bechedaw server running on http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();