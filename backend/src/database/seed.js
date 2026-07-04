import bcrypt from "bcryptjs";
import { query, pool } from "../config/db.js";

const password = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";
if (process.env.NODE_ENV === "production" && !process.env.SEED_ADMIN_PASSWORD) {
  throw new Error("SEED_ADMIN_PASSWORD is required when seeding production");
}
const passwordHash = await bcrypt.hash(password, 12);

try {
  await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES (:name, :email, :passwordHash, 'super_admin')
     ON DUPLICATE KEY UPDATE name = VALUES(name), role = 'super_admin'`,
    { name: "Platform Owner", email: "owner@learnai.local", passwordHash },
  );
  console.log("Seed complete.");
  console.log("Super admin: owner@learnai.local");
  console.log("The password was read from SEED_ADMIN_PASSWORD.");
} finally {
  await pool.end();
}
