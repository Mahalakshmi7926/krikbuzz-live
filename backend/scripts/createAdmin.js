
import "dotenv/config";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import User from "../models/User.js";

const createAdmin = async () => {
  try {
    const { ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("Admin environment variables are missing");
    }

    if (ADMIN_PASSWORD.length < 8) {
      throw new Error("Admin password must be at least 8 characters");
    }

    await connectDB();

    const email = ADMIN_EMAIL.trim().toLowerCase();

    let admin = await User.findOne({ email }).select("+password");

    if (admin) {
  admin.role = "admin";
  admin.password = ADMIN_PASSWORD;
  await admin.save();
} else {
      admin = await User.create({
        username: ADMIN_USERNAME.trim(),
        email,
        password: ADMIN_PASSWORD,
        role: "admin"
      });
    }

    console.log("Admin account created/updated successfully.");
    console.log("Admin email:", admin.email);

  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
