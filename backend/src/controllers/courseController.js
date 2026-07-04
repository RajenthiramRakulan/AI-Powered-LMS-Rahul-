import { randomUUID } from "node:crypto";
import { z } from "zod";
import { query } from "../config/db.js";
import { ApiError, asyncHandler, parseId } from "../utils/http.js";

const courseSchema = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().min(20).max(20_000),
  category: z.string().trim().min(2).max(100),
  level: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  thumbnail_url: z.string().url().max(500).nullable().optional(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  teacher_id: z.coerce.number().int().positive().optional(),
});

const courseUpdateSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  description: z.string().trim().min(20).max(20_000).optional(),
  category: z.string().trim().min(2).max(100).optional(),
  level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  thumbnail_url: z.string().url().max(500).nullable().optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  teacher_id: z.coerce.number().int().positive().optional(),
}).refine((value) => Object.keys(value).length > 0, "No changes supplied");

const courseColumns = `
  c.id, c.teacher_id, c.created_by, c.title, c.slug, c.description,
  c.category, c.level, c.thumbnail_url, c.status, c.published_at,
  c.created_at, c.updated_at, u.name AS teacher_name
`;

const makeSlug = (title) => {
  const base = title.toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 170) || "course";
  return `${base}-${randomUUID().slice(0, 8)}`;
};

async function findCourse(id, userId) {
  const [course] = await query(
    `SELECT ${courseColumns},
       EXISTS(
         SELECT 1 FROM enrollments e
         WHERE e.course_id = c.id AND e.student_id = :userId
           AND e.status IN ('active', 'completed')
       ) AS is_enrolled
     FROM courses c
     JOIN users u ON u.id = c.teacher_id
     WHERE c.id = :id LIMIT 1`,
    { id, userId },
  );
  if (!course) throw new ApiError(404, "Course not found");
  return course;
}

function assertCanViewCourse(actor, course) {
  if (["super_admin", "admin"].includes(actor.role)) return;
  if (actor.role === "teacher" && course.teacher_id === actor.id) return;
  if (actor.role === "student" && (course.status === "published" || course.is_enrolled)) return;
  throw new ApiError(403, "You do not have access to this course");
}

function assertCanManageCourse(actor, course) {
  if (["super_admin", "admin"].includes(actor.role)) return;
  if (actor.role === "teacher" && course.teacher_id === actor.id) return;
  throw new ApiError(403, "You cannot manage this course");
}

async function resolveTeacherId(actor, requestedTeacherId) {
  if (actor.role === "teacher") return actor.id;
  const teacherId = requestedTeacherId || actor.id;
  const [owner] = await query(
    `SELECT id FROM users
     WHERE id = :teacherId
       AND role IN ('super_admin', 'admin', 'teacher')
       AND status = 'active' LIMIT 1`,
    { teacherId },
  );
  if (!owner) throw new ApiError(422, "Selected course owner is unavailable");
  return teacherId;
}

export const getCourses = asyncHandler(async (req, res) => {
  const conditions = [];
  const params = {};
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 50, 1), 100);
  const offset = (page - 1) * limit;

  if (req.user.role === "student") {
    conditions.push("c.status = 'published'");
  } else if (req.user.role === "teacher") {
    conditions.push("c.teacher_id = :teacherId");
    params.teacherId = req.user.id;
  }
  if (req.query.search) {
    conditions.push("(c.title LIKE :search OR c.category LIKE :search)");
    params.search = `%${String(req.query.search).trim().slice(0, 100)}%`;
  }
  if (req.query.status && ["super_admin", "admin"].includes(req.user.role)) {
    params.status = z.enum(["draft", "published", "archived"]).parse(req.query.status);
    conditions.push("c.status = :status");
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [countRow] = await query(`SELECT COUNT(*) AS total FROM courses c ${where}`, params);
  const courses = await query(
    `SELECT ${courseColumns},
       COUNT(DISTINCT l.id) AS lesson_count,
       COUNT(DISTINCT e.id) AS student_count
     FROM courses c
     JOIN users u ON u.id = c.teacher_id
     LEFT JOIN lessons l ON l.course_id = c.id
     LEFT JOIN enrollments e ON e.course_id = c.id AND e.status IN ('active', 'completed')
     ${where}
     GROUP BY c.id
     ORDER BY c.created_at DESC
     LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset },
  );

  res.status(200).json({
    courses,
    pagination: { page, limit, total: countRow.total, pages: Math.ceil(countRow.total / limit) },
  });
});

export const getCourseById = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "course id");
  const course = await findCourse(id, req.user.id);
  assertCanViewCourse(req.user, course);

  const onlyPreviews = req.user.role === "student" && !course.is_enrolled;
  const lessons = await query(
    `SELECT l.id, l.course_id, l.title, l.content, l.video_url, l.duration_minutes,
       l.position, l.is_preview, l.status, l.created_at, l.updated_at,
       EXISTS(
         SELECT 1 FROM lesson_progress lp
         WHERE lp.lesson_id = l.id AND lp.student_id = :userId
       ) AS is_completed
     FROM lessons l
     WHERE l.course_id = :id
       ${onlyPreviews ? "AND l.is_preview = 1" : ""}
     ORDER BY l.position`,
    { id, userId: req.user.id },
  );
  res.status(200).json({ course, lessons });
});

export const createCourse = asyncHandler(async (req, res) => {
  const data = courseSchema.parse(req.body);
  const teacherId = await resolveTeacherId(req.user, data.teacher_id);
  const publishedAt = data.status === "published" ? new Date() : null;
  const result = await query(
    `INSERT INTO courses
       (teacher_id, created_by, title, slug, description, category, level,
        thumbnail_url, status, published_at)
     VALUES
       (:teacherId, :createdBy, :title, :slug, :description, :category, :level,
        :thumbnailUrl, :status, :publishedAt)`,
    {
      teacherId,
      createdBy: req.user.id,
      title: data.title,
      slug: makeSlug(data.title),
      description: data.description,
      category: data.category,
      level: data.level,
      thumbnailUrl: data.thumbnail_url || null,
      status: data.status,
      publishedAt,
    },
  );
  const course = await findCourse(result.insertId, req.user.id);
  res.status(201).json({ id: result.insertId, message: "Course created successfully", course });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "course id");
  const course = await findCourse(id, req.user.id);
  assertCanManageCourse(req.user, course);

  const data = courseUpdateSchema.parse(req.body);
  const updates = {};
  for (const field of ["title", "description", "category", "level", "status"]) {
    if (data[field] !== undefined) updates[field] = data[field];
  }
  if (data.thumbnail_url !== undefined) updates.thumbnail_url = data.thumbnail_url;
  if (data.teacher_id !== undefined) {
    if (req.user.role === "teacher") throw new ApiError(403, "Teachers cannot transfer courses");
    updates.teacher_id = await resolveTeacherId(req.user, data.teacher_id);
  }
  if (data.status === "published" && course.status !== "published") {
    updates.published_at = new Date();
  }

  const assignments = Object.keys(updates).map((field) => `${field} = :${field}`).join(", ");
  await query(`UPDATE courses SET ${assignments} WHERE id = :id`, { ...updates, id });
  res.status(200).json({
    message: "Course updated successfully",
    course: await findCourse(id, req.user.id),
  });
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "course id");
  const course = await findCourse(id, req.user.id);
  assertCanManageCourse(req.user, course);
  await query("DELETE FROM courses WHERE id = :id", { id });
  res.status(200).json({ message: "Course deleted successfully" });
});

export const enrollInCourse = asyncHandler(async (req, res) => {
  const courseId = parseId(req.params.id, "course id");
  if (req.user.role !== "student") {
    throw new ApiError(403, "Only student accounts can enroll in courses");
  }
  const course = await findCourse(courseId, req.user.id);
  if (course.status !== "published") throw new ApiError(422, "This course is not open for enrollment");
  if (course.is_enrolled) throw new ApiError(409, "You are already enrolled in this course");

  await query(
    `INSERT INTO enrollments (course_id, student_id, status)
     VALUES (:courseId, :studentId, 'active')`,
    { courseId, studentId: req.user.id },
  );
  res.status(201).json({ message: "Enrollment successful" });
});

export const getEnrolledCourses = asyncHandler(async (req, res) => {
  if (req.user.role !== "student") {
    throw new ApiError(403, "Only student accounts have enrolled courses");
  }
  const courses = await query(
    `SELECT ${courseColumns}, e.status AS enrollment_status,
       e.progress_percentage, e.enrolled_at, e.completed_at,
       COUNT(DISTINCT l.id) AS lesson_count
     FROM enrollments e
     JOIN courses c ON c.id = e.course_id
     JOIN users u ON u.id = c.teacher_id
     LEFT JOIN lessons l ON l.course_id = c.id
     WHERE e.student_id = :studentId
     GROUP BY c.id, e.id
     ORDER BY e.enrolled_at DESC`,
    { studentId: req.user.id },
  );
  res.status(200).json({ courses });
});

export const getTeachingCourses = asyncHandler(async (req, res) => {
  if (req.user.role !== "teacher") {
    throw new ApiError(403, "Only teacher accounts have a teaching list");
  }
  const courses = await query(
    `SELECT ${courseColumns},
       COUNT(DISTINCT e.student_id) AS student_count,
       COUNT(DISTINCT l.id) AS lesson_count
     FROM courses c
     JOIN users u ON u.id = c.teacher_id
     LEFT JOIN enrollments e ON e.course_id = c.id AND e.status IN ('active', 'completed')
     LEFT JOIN lessons l ON l.course_id = c.id
     WHERE c.teacher_id = :teacherId
     GROUP BY c.id
     ORDER BY c.created_at DESC`,
    { teacherId: req.user.id },
  );
  res.status(200).json({ courses });
});

// Existing lesson workflows are retained because they are part of the LMS course experience.
export const addCourseLesson = asyncHandler(async (req, res) => {
  const courseId = parseId(req.params.id, "course id");
  const course = await findCourse(courseId, req.user.id);
  assertCanManageCourse(req.user, course);
  const data = z.object({
    title: z.string().trim().min(3).max(180),
    content: z.string().trim().min(20),
    video_url: z.string().url().max(500).nullable().optional(),
    duration_minutes: z.coerce.number().int().min(0).max(1440).default(0),
    is_preview: z.boolean().default(false),
  }).parse(req.body);
  const [next] = await query(
    "SELECT COALESCE(MAX(position), 0) + 1 AS position FROM lessons WHERE course_id = :courseId",
    { courseId },
  );
  const result = await query(
    `INSERT INTO lessons
       (course_id, title, content, video_url, duration_minutes, position, is_preview, status)
     VALUES
       (:courseId, :title, :content, :videoUrl, :duration, :position, :isPreview, 'published')`,
    {
      courseId,
      title: data.title,
      content: data.content,
      videoUrl: data.video_url || null,
      duration: data.duration_minutes,
      position: next.position,
      isPreview: data.is_preview,
    },
  );
  res.status(201).json({ id: result.insertId, message: "Lesson created successfully" });
});

export const completeCourseLesson = asyncHandler(async (req, res) => {
  const courseId = parseId(req.params.courseId, "course id");
  const lessonId = parseId(req.params.lessonId, "lesson id");
  if (req.user.role !== "student") throw new ApiError(403, "Only students track lesson progress");
  const [valid] = await query(
    `SELECT e.id FROM enrollments e
     JOIN lessons l ON l.course_id = e.course_id
     WHERE e.course_id = :courseId AND e.student_id = :studentId
       AND l.id = :lessonId AND e.status IN ('active', 'completed')`,
    { courseId, lessonId, studentId: req.user.id },
  );
  if (!valid) throw new ApiError(403, "An active enrollment is required");
  await query(
    `INSERT INTO lesson_progress (lesson_id, student_id)
     VALUES (:lessonId, :studentId)
     ON DUPLICATE KEY UPDATE completed_at = completed_at`,
    { lessonId, studentId: req.user.id },
  );
  const [progress] = await query(
    `SELECT COUNT(DISTINCT l.id) AS total,
       COUNT(DISTINCT lp.lesson_id) AS completed
     FROM lessons l
     LEFT JOIN lesson_progress lp
       ON lp.lesson_id = l.id AND lp.student_id = :studentId
     WHERE l.course_id = :courseId`,
    { courseId, studentId: req.user.id },
  );
  const percentage = progress.total ? Math.round((progress.completed / progress.total) * 10_000) / 100 : 0;
  await query(
    `UPDATE enrollments SET progress_percentage = :percentage,
       status = IF(:percentage = 100, 'completed', 'active'),
       completed_at = IF(:percentage = 100, CURRENT_TIMESTAMP, NULL)
     WHERE course_id = :courseId AND student_id = :studentId`,
    { percentage, courseId, studentId: req.user.id },
  );
  res.status(200).json({ message: "Lesson marked complete", progress_percentage: percentage });
});
