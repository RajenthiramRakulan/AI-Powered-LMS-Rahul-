import { z } from "zod";
import { pool, query } from "../config/db.js";
import { ApiError, asyncHandler, parseId } from "../utils/http.js";

const notificationSchema = z.object({
  title: z.string().trim().min(3).max(180),
  message: z.string().trim().min(3).max(20_000),
  type: z.enum(["course", "assignment", "quiz", "material", "ai", "system"]),
  action_url: z.string().trim().max(500).nullable().optional(),
  user_id: z.coerce.number().int().positive().optional(),
  course_id: z.coerce.number().int().positive().optional(),
  send_to_all: z.boolean().default(false),
}).refine(
  (value) => [Boolean(value.user_id), Boolean(value.course_id), value.send_to_all]
    .filter(Boolean).length === 1,
  {
    message: "Choose exactly one recipient, course, or send_to_all",
    path: ["user_id"],
  },
);

async function courseRecipients(courseId, actor) {
  const [course] = await query(
    "SELECT id, teacher_id FROM courses WHERE id = :courseId LIMIT 1",
    { courseId },
  );
  if (!course) throw new ApiError(404, "Course not found");
  if (actor.role === "teacher" && course.teacher_id !== actor.id) {
    throw new ApiError(403, "Teachers can only notify students in their own courses");
  }
  return query(
    `SELECT DISTINCT u.id
     FROM enrollments e JOIN users u ON u.id = e.student_id
     WHERE e.course_id = :courseId
       AND e.status IN ('active', 'completed')
       AND u.role = 'student' AND u.status = 'active'`,
    { courseId },
  );
}

async function resolveRecipients(data, actor) {
  if (actor.role === "teacher") {
    if (!data.course_id) {
      throw new ApiError(403, "Teachers must send notifications through one of their courses");
    }
    return courseRecipients(data.course_id, actor);
  }
  if (data.send_to_all) {
    return query(
      "SELECT id FROM users WHERE status = 'active' AND id <> :actorId",
      { actorId: actor.id },
    );
  }
  if (data.course_id) return courseRecipients(data.course_id, actor);
  const recipients = await query(
    "SELECT id FROM users WHERE id = :id AND status = 'active' LIMIT 1",
    { id: data.user_id },
  );
  if (!recipients.length) throw new ApiError(422, "The selected recipient is unavailable");
  return recipients;
}

export const createNotification = asyncHandler(async (req, res) => {
  const data = notificationSchema.parse(req.body);
  const recipients = await resolveRecipients(data, req.user);
  if (!recipients.length) throw new ApiError(422, "No active recipients were found");

  const uniqueRecipientIds = [...new Set(recipients.map(({ id }) => Number(id)))];
  const placeholders = uniqueRecipientIds.map(() => "(?, ?, ?, ?, ?, ?, ?)").join(", ");
  const values = uniqueRecipientIds.flatMap((userId) => [
    userId,
    req.user.id,
    data.course_id || null,
    data.title,
    data.message,
    data.type,
    data.action_url || null,
  ]);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      `INSERT INTO notifications
       (user_id, created_by, course_id, title, message, type, action_url)
       VALUES ${placeholders}`,
      values,
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  res.status(201).json({
    message: "Notification created successfully",
    recipient_count: uniqueRecipientIds.length,
  });
});

export const getNotifications = asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
  const offset = (page - 1) * limit;
  const params = {};
  let where = "";
  if (req.user.role !== "super_admin") {
    where = "WHERE n.created_by = :creatorId";
    params.creatorId = req.user.id;
  }
  if (req.query.type) {
    const type = z.enum(["course", "assignment", "quiz", "material", "ai", "system"])
      .parse(req.query.type);
    where += where ? " AND n.type = :type" : "WHERE n.type = :type";
    params.type = type;
  }
  if (req.query.search) {
    where += where
      ? " AND (n.title LIKE :search OR n.message LIKE :search OR recipient.name LIKE :search)"
      : "WHERE (n.title LIKE :search OR n.message LIKE :search OR recipient.name LIKE :search)";
    params.search = `%${String(req.query.search).trim().slice(0, 100)}%`;
  }

  const [count] = await query(
    `SELECT COUNT(*) AS total FROM notifications n
     JOIN users recipient ON recipient.id = n.user_id ${where}`,
    params,
  );
  const notifications = await query(
    `SELECT n.id, n.user_id, n.created_by, n.course_id, n.title, n.message,
       n.type, n.action_url, n.read_at, n.created_at, n.updated_at,
       recipient.name AS recipient_name, recipient.email AS recipient_email,
       creator.name AS creator_name, c.title AS course_title
     FROM notifications n
     JOIN users recipient ON recipient.id = n.user_id
     LEFT JOIN users creator ON creator.id = n.created_by
     LEFT JOIN courses c ON c.id = n.course_id
     ${where} ORDER BY n.created_at DESC LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset },
  );
  res.status(200).json({
    notifications,
    pagination: { page, limit, total: count.total, pages: Math.ceil(count.total / limit) },
  });
});

export const getMyNotifications = asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
  const offset = (page - 1) * limit;
  const unreadOnly = req.query.unread === "true";
  const unreadFilter = unreadOnly ? "AND n.read_at IS NULL" : "";
  const [count] = await query(
    `SELECT COUNT(*) AS total,
       SUM(n.read_at IS NULL) AS unread
     FROM notifications n WHERE n.user_id = :userId ${unreadFilter}`,
    { userId: req.user.id },
  );
  const notifications = await query(
    `SELECT n.id, n.user_id, n.created_by, n.course_id, n.title, n.message,
       n.type, n.action_url, n.read_at, n.created_at, n.updated_at,
       creator.name AS creator_name, c.title AS course_title
     FROM notifications n
     LEFT JOIN users creator ON creator.id = n.created_by
     LEFT JOIN courses c ON c.id = n.course_id
     WHERE n.user_id = :userId ${unreadFilter}
     ORDER BY n.created_at DESC LIMIT :limit OFFSET :offset`,
    { userId: req.user.id, limit, offset },
  );
  res.status(200).json({
    notifications,
    unread_count: Number(count.unread || 0),
    pagination: { page, limit, total: count.total, pages: Math.ceil(count.total / limit) },
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "notification id");
  const [notification] = await query(
    "SELECT id, user_id, read_at FROM notifications WHERE id = :id LIMIT 1",
    { id },
  );
  if (!notification) throw new ApiError(404, "Notification not found");
  if (notification.user_id !== req.user.id) {
    throw new ApiError(403, "You can only mark your own notifications as read");
  }
  if (!notification.read_at) {
    await query(
      "UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE id = :id",
      { id },
    );
  }
  res.status(200).json({ message: "Notification marked as read" });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "notification id");
  const [notification] = await query(
    "SELECT id, created_by FROM notifications WHERE id = :id LIMIT 1",
    { id },
  );
  if (!notification) throw new ApiError(404, "Notification not found");
  if (req.user.role !== "super_admin" && notification.created_by !== req.user.id) {
    throw new ApiError(403, "Administrators can only delete notifications they created");
  }
  await query("DELETE FROM notifications WHERE id = :id", { id });
  res.status(200).json({ message: "Notification deleted successfully" });
});
