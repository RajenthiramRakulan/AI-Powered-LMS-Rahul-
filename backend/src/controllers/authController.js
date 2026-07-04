import bcrypt from "bcryptjs";
import { z } from "zod";
import { query } from "../config/db.js";
import { ApiError, asyncHandler } from "../utils/http.js";
import { generateToken } from "../utils/generateToken.js";

const credentialsSchema = z.object({
  email: z.string().trim().email().max(190).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(100),
});

const registerSchema = credentialsSchema.extend({
  name: z.string().trim().min(2).max(120),
  role: z.enum(["teacher", "student"]).default("student"),
});

const userColumns = `
  id, name, email, role, status, avatar_url, email_verified_at,
  last_login_at, created_at, updated_at
`;

export const register = asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);
  const existing = await query(
    "SELECT id FROM users WHERE email = :email LIMIT 1",
    { email: data.email },
  );
  if (existing.length) throw new ApiError(409, "An account with this email already exists");

  const passwordHash = await bcrypt.hash(data.password, 12);
  const status = data.role === "teacher" ? "inactive" : "active";
  const result = await query(
    `INSERT INTO users (name, email, password_hash, role, status)
     VALUES (:name, :email, :passwordHash, :role, :status)`,
    { name: data.name, email: data.email, passwordHash, role: data.role, status },
  );
  const [user] = await query(
    `SELECT ${userColumns} FROM users WHERE id = :id`,
    { id: result.insertId },
  );

  if (user.status === "inactive") {
    return res.status(201).json({
      message: "Teacher registration submitted. An administrator must activate your account",
      requires_approval: true,
      user,
    });
  }

  return res.status(201).json({
    message: "Registration successful",
    token: generateToken(user),
    user,
  });
});

export const login = asyncHandler(async (req, res) => {
  const data = credentialsSchema.parse(req.body);
  const [account] = await query(
    `SELECT ${userColumns}, password_hash FROM users WHERE email = :email LIMIT 1`,
    { email: data.email },
  );

  const passwordMatches = account
    ? await bcrypt.compare(data.password, account.password_hash)
    : false;
  if (!account || !passwordMatches) {
    throw new ApiError(401, "Email or password is incorrect");
  }
  if (account.status === "inactive") {
    throw new ApiError(403, "This account is inactive. Contact an administrator");
  }
  if (account.status === "blocked") {
    throw new ApiError(403, "This account has been blocked. Contact an administrator");
  }

  await query("UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = :id", {
    id: account.id,
  });
  const { password_hash: _passwordHash, ...user } = account;
  user.last_login_at = new Date();

  res.status(200).json({
    message: "Login successful",
    token: generateToken(user),
    user,
  });
});

export const getProfile = asyncHandler(async (req, res) => {
  const [user] = await query(
    `SELECT ${userColumns} FROM users WHERE id = :id LIMIT 1`,
    { id: req.user.id },
  );
  if (!user) throw new ApiError(404, "User profile not found");
  res.status(200).json({ user });
});
