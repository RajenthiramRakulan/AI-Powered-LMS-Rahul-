import bcrypt from "bcryptjs";
import { z } from "zod";
import { query } from "../config/db.js";
import { ApiError, asyncHandler, parseId } from "../utils/http.js";

const roles = ["super_admin", "admin", "teacher", "student"];
const manageableRoles = ["admin", "teacher", "student"];
const userStatuses = ["active", "inactive", "blocked"];

const userSelect = `
  id, name, email, role, status, avatar_url, email_verified_at,
  last_login_at, created_at, updated_at,
  (status = 'active') AS is_active
`;

function rolesManagedBy(actor) {
  return actor.role === "super_admin" ? roles : ["teacher", "student"];
}

function assertCanManage(actor, target) {
  if (actor.role === "super_admin") return;
  if (actor.role === "admin" && ["teacher", "student"].includes(target.role)) return;
  throw new ApiError(403, "You do not have permission to manage this user");
}

async function findUser(id) {
  const [user] = await query(`SELECT ${userSelect} FROM users WHERE id = :id LIMIT 1`, { id });
  if (!user) throw new ApiError(404, "User not found");
  return user;
}

export const getUsers = asyncHandler(async (req, res) => {
  const filters = [];
  const params = {};
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
  const offset = (page - 1) * limit;

  if (req.user.role === "admin") {
    filters.push("role IN ('teacher', 'student')");
  } else if (req.query.role) {
    const role = z.enum(roles).parse(req.query.role);
    filters.push("role = :role");
    params.role = role;
  }

  if (req.query.status) {
    const status = z.enum(userStatuses).parse(req.query.status);
    filters.push("status = :status");
    params.status = status;
  }
  if (req.query.search) {
    filters.push("(name LIKE :search OR email LIKE :search)");
    params.search = `%${String(req.query.search).trim().slice(0, 100)}%`;
  }

  const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const [countRow] = await query(`SELECT COUNT(*) AS total FROM users ${where}`, params);
  const users = await query(
    `SELECT ${userSelect} FROM users ${where}
     ORDER BY created_at DESC LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset },
  );

  res.status(200).json({
    users,
    pagination: {
      page,
      limit,
      total: countRow.total,
      pages: Math.ceil(countRow.total / limit),
    },
  });
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await findUser(parseId(req.params.id, "user id"));
  assertCanManage(req.user, user);
  res.status(200).json({ user });
});

export const createUser = asyncHandler(async (req, res) => {
  const allowedRoles = req.user.role === "super_admin"
    ? manageableRoles
    : ["teacher", "student"];
  const data = z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(190).transform((value) => value.toLowerCase()),
    password: z.string().min(8).max(100),
    role: z.enum(allowedRoles),
    status: z.enum(userStatuses).default("active"),
    avatar_url: z.string().url().max(500).nullable().optional(),
  }).parse(req.body);

  const existing = await query("SELECT id FROM users WHERE email = :email LIMIT 1", {
    email: data.email,
  });
  if (existing.length) throw new ApiError(409, "A user with this email already exists");

  const passwordHash = await bcrypt.hash(data.password, 12);
  const result = await query(
    `INSERT INTO users (name, email, password_hash, role, status, avatar_url)
     VALUES (:name, :email, :passwordHash, :role, :status, :avatarUrl)`,
    {
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role,
      status: data.status,
      avatarUrl: data.avatar_url || null,
    },
  );
  const user = await findUser(result.insertId);
  res.status(201).json({ message: "User created successfully", user });
});

export const updateUser = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "user id");
  const target = await findUser(id);
  assertCanManage(req.user, target);

  const data = z.object({
    name: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().max(190)
      .transform((value) => value.toLowerCase()).optional(),
    password: z.string().min(8).max(100).optional(),
    role: z.enum(roles).optional(),
    avatar_url: z.string().url().max(500).nullable().optional(),
  }).refine((value) => Object.keys(value).length > 0, "No changes supplied").parse(req.body);

  if (id === req.user.id && data.role && data.role !== target.role) {
    throw new ApiError(422, "You cannot change your own role");
  }
  if (data.role && !rolesManagedBy(req.user).includes(data.role)) {
    throw new ApiError(403, "You cannot assign this role");
  }
  if (data.role === "super_admin" && target.role !== "super_admin") {
    throw new ApiError(403, "New super administrators cannot be created through user management");
  }
  if (req.user.role === "admin" && !["teacher", "student"].includes(data.role || target.role)) {
    throw new ApiError(403, "Administrators can only manage teachers and students");
  }

  const updates = {};
  if (data.name !== undefined) updates.name = data.name;
  if (data.email !== undefined) updates.email = data.email;
  if (data.role !== undefined) updates.role = data.role;
  if (data.avatar_url !== undefined) updates.avatar_url = data.avatar_url;
  if (data.password !== undefined) updates.password_hash = await bcrypt.hash(data.password, 12);

  const assignments = Object.keys(updates).map((field) => `${field} = :${field}`).join(", ");
  await query(`UPDATE users SET ${assignments} WHERE id = :id`, { ...updates, id });
  res.status(200).json({ message: "User updated successfully", user: await findUser(id) });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "user id");
  if (id === req.user.id) throw new ApiError(422, "You cannot delete your own account");

  const target = await findUser(id);
  assertCanManage(req.user, target);
  await query("DELETE FROM users WHERE id = :id", { id });
  res.status(200).json({ message: "User deleted successfully" });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "user id");
  if (id === req.user.id) throw new ApiError(422, "You cannot change your own account status");

  const target = await findUser(id);
  assertCanManage(req.user, target);
  const { status } = z.object({ status: z.enum(userStatuses) }).parse(req.body);

  await query("UPDATE users SET status = :status WHERE id = :id", { id, status });
  res.status(200).json({
    message: status === "blocked" ? "User blocked successfully" : "User status updated successfully",
    user: await findUser(id),
  });
});
