#!/usr/bin/env -S node --input-type=module
import mongoose from "mongoose";
import { hashPassword } from "../src/utils/password.js";
import { env } from "../src/config/env.js";
import Admin from "../src/models/Admin.js";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("❌ MONGODB_URI environment variable is required");
    process.exit(1);
  }

  // Check if admin already exists
  const existingAdmin = await Admin.findOne({ role: "SUPER_ADMIN" }).lean();
  if (existingAdmin) {
    console.log("✅ SUPER_ADMIN already exists — initialization skipped");
    console.log(`   Email: ${existingAdmin.email}`);
    process.exit(0);
  }

  // Get credentials from environment variables
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || "Super Administrator";

  if (!adminEmail || !adminPassword) {
    console.error("❌ ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required");
    console.error(
      "   Set them in your .env file before running: npm run init-admin",
    );
    process.exit(1);
  }

  // Hash password using existing bcrypt utility
  const passwordHash = await hashPassword(adminPassword);

  // Create the SUPER_ADMIN administrator
  try {
    const admin = await Admin.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "SUPER_ADMIN",
      isActive: true,
    });

    console.log("✅ SUPER_ADMIN initialized successfully");
    console.log(`   Name: ${admin.name}`);
    console.log(`   Email: ${admin.email}`);
    console.log(`   Role: ${admin.role}`);
    console.log("\n🔒 Never share these credentials. Store them securely.");
    console.log(
      "   The admin account was created from environment variables —",
    );
    console.log("   never hardcode or log passwords.");
  } catch (err) {
    console.error("❌ Failed to create SUPER_ADMIN:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

main();