import mongoose from "mongoose";
import { connectDB } from "../config/database.js";
import "../config/env.js";
import { auth } from "../lib/auth.js";
import { userRepository } from "../modules/user/user.repository.js";

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env");

  await connectDB();

  if (!(await userRepository.findByEmail(email))) {
    await auth.api.signUpEmail({ body: { name: "Admin", email, password } });
  }

  const user = await userRepository.findByEmail(email);
  await userRepository.updateById(String(user!._id), { role: "admin", sellerStatus: null });
  console.log(`Admin ready: ${email}`);
};

seedAdmin()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });