import { z } from "zod";
import { query } from "../config/db.js";
import { asyncHandler } from "../utils/http.js";

export const getSystemReports = asyncHandler(async (_req, res) => {
  const [
    usersByRole,
    usersByStatus,
    coursesByStatus,
    [learning],
    [assessments],
    [ai],
  ] = await Promise.all([
    query("SELECT role, COUNT(*) AS total FROM users GROUP BY role ORDER BY role"),
    query("SELECT status, COUNT(*) AS total FROM users GROUP BY status ORDER BY status"),
    query("SELECT status, COUNT(*) AS total FROM courses GROUP BY status ORDER BY status"),
    query(
      `SELECT COUNT(*) AS enrollments,
       SUM(status = 'completed') AS completed_enrollments,
       COALESCE(AVG(progress_percentage), 0) AS average_progress
       FROM enrollments`,
    ),
    query(
      `SELECT
       (SELECT COUNT(*) FROM assignments) AS assignments,
       (SELECT COUNT(*) FROM submissions) AS submissions,
       (SELECT COUNT(*) FROM quizzes) AS quizzes,
       (SELECT COUNT(*) FROM quiz_attempts) AS quiz_attempts`,
    ),
    query(
      `SELECT COUNT(*) AS requests,
       COUNT(DISTINCT user_id) AS users,
       COALESCE(SUM(prompt_tokens), 0) AS prompt_tokens,
       COALESCE(SUM(completion_tokens), 0) AS completion_tokens
       FROM ai_chat_history`,
    ),
  ]);
  res.status(200).json({
    users_by_role: usersByRole,
    users_by_status: usersByStatus,
    courses_by_status: coursesByStatus,
    learning,
    assessments,
    ai,
  });
});

export const getActivityLogs = asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 25, 1), 100);
  const offset = (page - 1) * limit;
  const conditions = [];
  const params = {};
  if (req.query.action) {
    conditions.push("a.action = :action");
    params.action = String(req.query.action).trim().slice(0, 100);
  }
  if (req.query.search) {
    conditions.push(`(
      a.action LIKE :search OR a.description LIKE :search
      OR u.name LIKE :search OR u.email LIKE :search
    )`);
    params.search = `%${String(req.query.search).trim().slice(0, 100)}%`;
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [count] = await query(
    `SELECT COUNT(*) AS total FROM activity_logs a
     LEFT JOIN users u ON u.id = a.user_id ${where}`,
    params,
  );
  const logs = await query(
    `SELECT a.id, a.user_id, a.action, a.entity_type, a.entity_id,
     a.description, a.metadata, a.ip_address, a.user_agent, a.created_at,
     u.name AS user_name, u.email AS user_email, u.role AS user_role
     FROM activity_logs a LEFT JOIN users u ON u.id = a.user_id
     ${where} ORDER BY a.created_at DESC LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset },
  );
  res.status(200).json({
    logs,
    pagination: { page, limit, total: count.total, pages: Math.ceil(count.total / limit) },
  });
});

export const getSystemSettings = asyncHandler(async (_req, res) => {
  const rows = await query(
    `SELECT setting_key, setting_value, description, is_public, updated_at
     FROM system_settings ORDER BY setting_key`,
  );
  const settings = Object.fromEntries(rows.map((row) => [
    row.setting_key,
    typeof row.setting_value === "string"
      ? JSON.parse(row.setting_value)
      : row.setting_value,
  ]));
  res.status(200).json({ settings, records: rows });
});

export const updateSystemSettings = asyncHandler(async (req, res) => {
  const { settings } = z.object({
    settings: z.record(
      z.string().regex(/^[a-z][a-z0-9_.-]{1,149}$/),
      z.union([z.string(), z.number(), z.boolean(), z.null()]),
    ).refine((value) => Object.keys(value).length > 0, "No settings supplied"),
  }).parse(req.body);

  for (const [key, value] of Object.entries(settings)) {
    await query(
      `INSERT INTO system_settings
       (setting_key, setting_value, updated_by)
       VALUES (:key, CAST(:value AS JSON), :updatedBy)
       ON DUPLICATE KEY UPDATE
       setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
      { key, value: JSON.stringify(value), updatedBy: req.user.id },
    );
  }
  res.status(200).json({ message: "System settings updated successfully", settings });
});
