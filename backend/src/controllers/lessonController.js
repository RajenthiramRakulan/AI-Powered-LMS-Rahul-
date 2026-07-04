import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { pool, query } from "../config/db.js";
import { materialsDirectory } from "../middleware/uploadMiddleware.js";
import { ApiError, asyncHandler, parseId } from "../utils/http.js";
import { validateUploadedFile } from "../utils/fileValidation.js";

const lessonCreateSchema = z.object({
  course_id: z.coerce.number().int().positive(),
  title: z.string().trim().min(3).max(180),
  content: z.string().trim().min(20),
  video_url: z.string().url().max(500).nullable().optional(),
  duration_minutes: z.coerce.number().int().min(0).max(1440).default(0),
  position: z.coerce.number().int().positive().optional(),
  is_preview: z.boolean().default(false),
  status: z.enum(["draft", "published"]).default("published"),
});

const lessonUpdateSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  content: z.string().trim().min(20).optional(),
  video_url: z.string().url().max(500).nullable().optional(),
  duration_minutes: z.coerce.number().int().min(0).max(1440).optional(),
  position: z.coerce.number().int().positive().optional(),
  is_preview: z.boolean().optional(),
  status: z.enum(["draft", "published"]).optional(),
}).refine((value) => Object.keys(value).length > 0, "No changes supplied");

const lessonSelect = `
  l.id, l.course_id, l.title, l.content, l.video_url, l.duration_minutes,
  l.position, l.is_preview, l.status, l.created_at, l.updated_at,
  c.title AS course_title, c.teacher_id
`;

async function findLesson(id) {
  const [lesson] = await query(
    `SELECT ${lessonSelect}
     FROM lessons l JOIN courses c ON c.id = l.course_id
     WHERE l.id = :id LIMIT 1`,
    { id },
  );
  if (!lesson) throw new ApiError(404, "Lesson not found");
  return lesson;
}

async function findMaterial(id) {
  const [material] = await query(
    `SELECT m.*, c.teacher_id, c.title AS course_title
     FROM materials m JOIN courses c ON c.id = m.course_id
     WHERE m.id = :id LIMIT 1`,
    { id },
  );
  if (!material) throw new ApiError(404, "Material not found");
  return material;
}

async function assertCourseAccess(courseId, actor, manage = false) {
  const [course] = await query(
    `SELECT c.id, c.teacher_id, c.status,
       EXISTS(
         SELECT 1 FROM enrollments e
         WHERE e.course_id = c.id AND e.student_id = :userId
           AND e.status IN ('active', 'completed')
       ) AS is_enrolled
     FROM courses c WHERE c.id = :courseId LIMIT 1`,
    { courseId, userId: actor.id },
  );
  if (!course) throw new ApiError(404, "Course not found");
  if (["super_admin", "admin"].includes(actor.role)) return course;
  if (actor.role === "teacher" && course.teacher_id === actor.id) return course;
  if (!manage && actor.role === "student" && course.is_enrolled) return course;
  throw new ApiError(403, manage
    ? "You cannot manage lessons or materials for this course"
    : "An active course enrollment is required");
}

function materialType(mimeType) {
  if (mimeType === "application/pdf") return "pdf";
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  return "document";
}

function storedMaterialPath(filename) {
  return `materials/${filename}`;
}

function absoluteMaterialPath(filePath) {
  return path.join(materialsDirectory, path.basename(filePath));
}

async function removeFile(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(absoluteMaterialPath(filePath));
  } catch (error) {
    if (error.code !== "ENOENT") console.error(`Unable to remove material ${filePath}:`, error);
  }
}

export const getLessonsByCourse = asyncHandler(async (req, res) => {
  const courseId = parseId(req.params.courseId, "course id");
  await assertCourseAccess(courseId, req.user);
  const visibility = req.user.role === "student" ? "AND l.status = 'published'" : "";
  const lessons = await query(
    `SELECT ${lessonSelect}
     FROM lessons l JOIN courses c ON c.id = l.course_id
     WHERE l.course_id = :courseId
       ${visibility}
     ORDER BY l.position`,
    { courseId },
  );
  res.status(200).json({ lessons });
});

export const getLessonById = asyncHandler(async (req, res) => {
  const lesson = await findLesson(parseId(req.params.id, "lesson id"));
  await assertCourseAccess(lesson.course_id, req.user);
  if (req.user.role === "student" && lesson.status !== "published") {
    throw new ApiError(404, "Lesson not found");
  }
  res.status(200).json({ lesson });
});

export const createLesson = asyncHandler(async (req, res) => {
  const data = lessonCreateSchema.parse(req.body);
  await assertCourseAccess(data.course_id, req.user, true);
  let position = data.position;
  if (!position) {
    const [next] = await query(
      "SELECT COALESCE(MAX(position), 0) + 1 AS position FROM lessons WHERE course_id = :courseId",
      { courseId: data.course_id },
    );
    position = next.position;
  }
  const result = await query(
    `INSERT INTO lessons
       (course_id, title, content, video_url, duration_minutes, position, is_preview, status)
     VALUES
       (:courseId, :title, :content, :videoUrl, :duration, :position, :isPreview, :status)`,
    {
      courseId: data.course_id,
      title: data.title,
      content: data.content,
      videoUrl: data.video_url || null,
      duration: data.duration_minutes,
      position,
      isPreview: data.is_preview,
      status: data.status,
    },
  );
  res.status(201).json({
    message: "Lesson created successfully",
    lesson: await findLesson(result.insertId),
  });
});

export const updateLesson = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "lesson id");
  const lesson = await findLesson(id);
  await assertCourseAccess(lesson.course_id, req.user, true);
  const data = lessonUpdateSchema.parse(req.body);
  const updates = { ...data };
  if (updates.video_url === undefined) delete updates.video_url;
  const assignments = Object.keys(updates).map((field) => `${field} = :${field}`).join(", ");
  await query(`UPDATE lessons SET ${assignments} WHERE id = :id`, { ...updates, id });
  res.status(200).json({ message: "Lesson updated successfully", lesson: await findLesson(id) });
});

export const deleteLesson = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "lesson id");
  const lesson = await findLesson(id);
  await assertCourseAccess(lesson.course_id, req.user, true);
  const materials = await query("SELECT file_path FROM materials WHERE lesson_id = :id", { id });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute("DELETE FROM materials WHERE lesson_id = ?", [id]);
    await connection.execute("DELETE FROM lessons WHERE id = ?", [id]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  await Promise.all(materials.map((material) => removeFile(material.file_path)));
  res.status(200).json({ message: "Lesson and its materials deleted successfully" });
});

export const uploadLessonMaterial = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "A material file is required");
  try {
    await validateUploadedFile(req.file);
    const lessonId = parseId(req.params.lessonId, "lesson id");
    const lesson = await findLesson(lessonId);
    await assertCourseAccess(lesson.course_id, req.user, true);
    const data = z.object({
      title: z.string().trim().min(2).max(180).optional(),
      description: z.string().trim().max(5000).nullable().optional(),
      is_downloadable: z.union([z.boolean(), z.enum(["true", "false"])]).optional(),
    }).parse(req.body);
    const downloadable = data.is_downloadable === undefined
      ? true
      : data.is_downloadable === true || data.is_downloadable === "true";
    const result = await query(
      `INSERT INTO materials
        (course_id, lesson_id, uploaded_by, title, description, material_type,
         file_path, mime_type, file_size_bytes, is_downloadable)
       VALUES
        (:courseId, :lessonId, :uploadedBy, :title, :description, :type,
         :filePath, :mimeType, :size, :downloadable)`,
      {
        courseId: lesson.course_id,
        lessonId,
        uploadedBy: req.user.id,
        title: data.title || path.parse(req.file.originalname).name.slice(0, 180),
        description: data.description || null,
        type: materialType(req.file.mimetype),
        filePath: storedMaterialPath(req.file.filename),
        mimeType: req.file.mimetype,
        size: req.file.size,
        downloadable,
      },
    );
    const material = await findMaterial(result.insertId);
    material.download_url = `/uploads/${material.file_path}`;
    res.status(201).json({ message: "Material uploaded successfully", material });
  } catch (error) {
    await removeFile(req.file.path);
    throw error;
  }
});

export const getLessonMaterials = asyncHandler(async (req, res) => {
  const lessonId = parseId(req.params.lessonId, "lesson id");
  const lesson = await findLesson(lessonId);
  await assertCourseAccess(lesson.course_id, req.user);
  if (req.user.role === "student" && lesson.status !== "published") {
    throw new ApiError(404, "Lesson not found");
  }
  const materials = await query(
    `SELECT id, course_id, lesson_id, uploaded_by, title, description,
       material_type, file_path, mime_type, file_size_bytes, is_downloadable,
       created_at, updated_at
     FROM materials WHERE lesson_id = :lessonId ORDER BY created_at`,
    { lessonId },
  );
  res.status(200).json({
    materials: materials.map((material) => ({
      ...material,
      download_url: `/uploads/${material.file_path}`,
    })),
  });
});

export const deleteMaterial = asyncHandler(async (req, res) => {
  const id = parseId(req.params.materialId, "material id");
  const material = await findMaterial(id);
  await assertCourseAccess(material.course_id, req.user, true);
  await query("DELETE FROM materials WHERE id = :id", { id });
  await removeFile(material.file_path);
  res.status(200).json({ message: "Material deleted successfully" });
});
