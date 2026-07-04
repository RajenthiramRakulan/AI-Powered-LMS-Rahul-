import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { pool, query } from "../config/db.js";
import { submissionsDirectory } from "../middleware/uploadMiddleware.js";
import { ApiError, asyncHandler, parseId } from "../utils/http.js";
import { validateUploadedFile } from "../utils/fileValidation.js";

const assignmentSchema = z.object({
  course_id: z.coerce.number().int().positive(),
  lesson_id: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().min(10).max(30_000),
  instructions: z.string().trim().max(30_000).nullable().optional(),
  max_score: z.coerce.number().positive().max(1_000_000).default(100),
  due_at: z.coerce.date().nullable().optional(),
  status: z.enum(["draft", "published", "closed"]).default("draft"),
});

const assignmentUpdateSchema = z.object({
  lesson_id: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3).max(180).optional(),
  description: z.string().trim().min(10).max(30_000).optional(),
  instructions: z.string().trim().max(30_000).nullable().optional(),
  max_score: z.coerce.number().positive().max(1_000_000).optional(),
  due_at: z.coerce.date().nullable().optional(),
  status: z.enum(["draft", "published", "closed"]).optional(),
}).refine((value) => Object.keys(value).length > 0, "No changes supplied");

const assignmentSelect = `
  a.id, a.course_id, a.lesson_id, a.created_by, a.title, a.description,
  a.instructions, a.attachment_path, a.max_score, a.due_at, a.status,
  a.created_at, a.updated_at, c.title AS course_title, c.teacher_id,
  u.name AS teacher_name
`;

async function findAssignment(id) {
  const [assignment] = await query(
    `SELECT ${assignmentSelect}
     FROM assignments a
     JOIN courses c ON c.id = a.course_id
     JOIN users u ON u.id = c.teacher_id
     WHERE a.id = :id LIMIT 1`,
    { id },
  );
  if (!assignment) throw new ApiError(404, "Assignment not found");
  return assignment;
}

async function findSubmission(id) {
  const [submission] = await query(
    `SELECT s.*, a.course_id, a.max_score, a.title AS assignment_title,
       c.teacher_id
     FROM submissions s
     JOIN assignments a ON a.id = s.assignment_id
     JOIN courses c ON c.id = a.course_id
     WHERE s.id = :id LIMIT 1`,
    { id },
  );
  if (!submission) throw new ApiError(404, "Submission not found");
  return submission;
}

async function assertCourseAccess(courseId, actor, manage = false) {
  const [course] = await query(
    `SELECT c.id, c.teacher_id,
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
    ? "You cannot manage assignments for this course"
    : "An active course enrollment is required");
}

async function validateLesson(courseId, lessonId) {
  if (!lessonId) return;
  const [lesson] = await query(
    "SELECT id FROM lessons WHERE id = :lessonId AND course_id = :courseId LIMIT 1",
    { lessonId, courseId },
  );
  if (!lesson) throw new ApiError(422, "The selected lesson does not belong to this course");
}

function absoluteSubmissionPath(filePath) {
  return path.join(submissionsDirectory, path.basename(filePath));
}

async function removeSubmissionFile(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(absoluteSubmissionPath(filePath));
  } catch (error) {
    if (error.code !== "ENOENT") console.error(`Unable to remove submission ${filePath}:`, error);
  }
}

function assertCanManage(actor, assignment) {
  if (["super_admin", "admin"].includes(actor.role)) return;
  if (actor.role === "teacher" && assignment.teacher_id === actor.id) return;
  throw new ApiError(403, "You cannot manage this assignment");
}

export const createAssignment = asyncHandler(async (req, res) => {
  const data = assignmentSchema.parse(req.body);
  await assertCourseAccess(data.course_id, req.user, true);
  await validateLesson(data.course_id, data.lesson_id);
  const result = await query(
    `INSERT INTO assignments
       (course_id, lesson_id, created_by, title, description, instructions,
        max_score, due_at, status)
     VALUES
       (:courseId, :lessonId, :createdBy, :title, :description, :instructions,
        :maxScore, :dueAt, :status)`,
    {
      courseId: data.course_id,
      lessonId: data.lesson_id || null,
      createdBy: req.user.id,
      title: data.title,
      description: data.description,
      instructions: data.instructions || null,
      maxScore: data.max_score,
      dueAt: data.due_at || null,
      status: data.status,
    },
  );
  res.status(201).json({
    message: "Assignment created successfully",
    assignment: await findAssignment(result.insertId),
  });
});

export const getAssignments = asyncHandler(async (req, res) => {
  const conditions = [];
  const params = {};
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
  const offset = (page - 1) * limit;

  if (req.user.role === "student") {
    conditions.push(`a.status = 'published' AND EXISTS(
      SELECT 1 FROM enrollments e
      WHERE e.course_id = a.course_id AND e.student_id = :userId
        AND e.status IN ('active', 'completed')
    )`);
    params.userId = req.user.id;
  } else if (req.user.role === "teacher") {
    conditions.push("c.teacher_id = :userId");
    params.userId = req.user.id;
  }
  if (req.query.course_id) {
    params.courseId = z.coerce.number().int().positive().parse(req.query.course_id);
    conditions.push("a.course_id = :courseId");
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [count] = await query(
    `SELECT COUNT(*) AS total FROM assignments a
     JOIN courses c ON c.id = a.course_id ${where}`,
    params,
  );
  const assignments = await query(
    `SELECT ${assignmentSelect}
     FROM assignments a
     JOIN courses c ON c.id = a.course_id
     JOIN users u ON u.id = c.teacher_id
     ${where} ORDER BY a.due_at IS NULL, a.due_at, a.created_at DESC
     LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset },
  );
  res.status(200).json({
    assignments,
    pagination: { page, limit, total: count.total, pages: Math.ceil(count.total / limit) },
  });
});

export const getAssignmentById = asyncHandler(async (req, res) => {
  const assignment = await findAssignment(parseId(req.params.id, "assignment id"));
  await assertCourseAccess(assignment.course_id, req.user);
  if (req.user.role === "student" && assignment.status !== "published") {
    throw new ApiError(404, "Assignment not found");
  }
  let submission = null;
  if (req.user.role === "student") {
    [submission] = await query(
      `SELECT id, assignment_id, student_id, content, file_path, score, feedback,
       status, submitted_at, graded_at, created_at, updated_at
       FROM submissions WHERE assignment_id = :assignmentId AND student_id = :studentId`,
      { assignmentId: assignment.id, studentId: req.user.id },
    );
    if (submission?.file_path) submission.file_url = `/uploads/${submission.file_path}`;
  }
  res.status(200).json({ assignment, submission });
});

export const getCourseAssignments = asyncHandler(async (req, res) => {
  const courseId = parseId(req.params.courseId, "course id");
  await assertCourseAccess(courseId, req.user);
  const visibility = req.user.role === "student" ? "AND a.status = 'published'" : "";
  const assignments = await query(
    `SELECT ${assignmentSelect}
     FROM assignments a
     JOIN courses c ON c.id = a.course_id
     JOIN users u ON u.id = c.teacher_id
     WHERE a.course_id = :courseId ${visibility}
     ORDER BY a.due_at IS NULL, a.due_at, a.created_at DESC`,
    { courseId },
  );
  res.status(200).json({ assignments });
});

export const updateAssignment = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "assignment id");
  const assignment = await findAssignment(id);
  assertCanManage(req.user, assignment);
  const data = assignmentUpdateSchema.parse(req.body);
  await validateLesson(assignment.course_id, data.lesson_id);
  const updates = { ...data };
  const fields = Object.keys(updates).map((field) => `${field} = :${field}`).join(", ");
  await query(`UPDATE assignments SET ${fields} WHERE id = :id`, { ...updates, id });
  res.status(200).json({
    message: "Assignment updated successfully",
    assignment: await findAssignment(id),
  });
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "assignment id");
  const assignment = await findAssignment(id);
  assertCanManage(req.user, assignment);
  const files = await query(
    "SELECT file_path FROM submissions WHERE assignment_id = :id AND file_path IS NOT NULL",
    { id },
  );
  await query("DELETE FROM assignments WHERE id = :id", { id });
  await Promise.all(files.map((file) => removeSubmissionFile(file.file_path)));
  res.status(200).json({ message: "Assignment and submissions deleted successfully" });
});

export const submitAssignment = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "An assignment file is required");
  try {
    await validateUploadedFile(req.file);
    if (req.user.role !== "student") {
      throw new ApiError(403, "Only students can submit assignments");
    }
    const assignment = await findAssignment(parseId(req.params.id, "assignment id"));
    await assertCourseAccess(assignment.course_id, req.user);
    if (assignment.status !== "published") {
      throw new ApiError(422, "This assignment is not accepting submissions");
    }
    const { content } = z.object({
      content: z.string().trim().max(30_000).nullable().optional(),
    }).parse(req.body);
    const [previous] = await query(
      `SELECT id, file_path FROM submissions
       WHERE assignment_id = :assignmentId AND student_id = :studentId`,
      { assignmentId: assignment.id, studentId: req.user.id },
    );
    const submissionStatus = assignment.due_at && new Date() > new Date(assignment.due_at)
      ? "late"
      : "submitted";
    const filePath = `submissions/${req.file.filename}`;
    const result = await query(
      `INSERT INTO submissions
         (assignment_id, student_id, content, file_path, status, submitted_at)
       VALUES
         (:assignmentId, :studentId, :content, :filePath, :status, CURRENT_TIMESTAMP)
       ON DUPLICATE KEY UPDATE
         id = LAST_INSERT_ID(id), content = VALUES(content), file_path = VALUES(file_path),
         status = VALUES(status), submitted_at = CURRENT_TIMESTAMP,
         score = NULL, feedback = NULL, graded_by = NULL, graded_at = NULL`,
      {
        assignmentId: assignment.id,
        studentId: req.user.id,
        content: content || null,
        filePath,
        status: submissionStatus,
      },
    );
    if (previous?.file_path) await removeSubmissionFile(previous.file_path);
    res.status(previous ? 200 : 201).json({
      message: previous ? "Assignment resubmitted successfully" : "Assignment submitted successfully",
      submission_id: result.insertId,
      file_url: `/uploads/${filePath}`,
      status: submissionStatus,
    });
  } catch (error) {
    await removeSubmissionFile(req.file.path);
    throw error;
  }
});

export const getAssignmentSubmissions = asyncHandler(async (req, res) => {
  const assignment = await findAssignment(parseId(req.params.id, "assignment id"));
  await assertCourseAccess(assignment.course_id, req.user);
  if (req.user.role === "student") {
    const submissions = await query(
      `SELECT id, assignment_id, student_id, content, file_path, score, feedback,
       status, submitted_at, graded_at, created_at, updated_at
       FROM submissions WHERE assignment_id = :assignmentId AND student_id = :studentId`,
      { assignmentId: assignment.id, studentId: req.user.id },
    );
    return res.status(200).json({
      submissions: submissions.map((item) => ({
        ...item,
        file_url: item.file_path ? `/uploads/${item.file_path}` : null,
      })),
    });
  }
  assertCanManage(req.user, assignment);
  const submissions = await query(
    `SELECT s.id, s.assignment_id, s.student_id, s.content, s.file_path,
       s.score, s.feedback, s.status, s.submitted_at, s.graded_at,
       s.created_at, s.updated_at, u.name AS student_name, u.email AS student_email
     FROM submissions s JOIN users u ON u.id = s.student_id
     WHERE s.assignment_id = :assignmentId ORDER BY s.submitted_at DESC`,
    { assignmentId: assignment.id },
  );
  res.status(200).json({
    submissions: submissions.map((item) => ({
      ...item,
      file_url: item.file_path ? `/uploads/${item.file_path}` : null,
    })),
  });
});

export const gradeSubmission = asyncHandler(async (req, res) => {
  const id = parseId(req.params.submissionId, "submission id");
  const submission = await findSubmission(id);
  assertCanManage(req.user, submission);
  const data = z.object({
    score: z.coerce.number().min(0),
    feedback: z.string().trim().max(10_000).nullable().optional(),
  }).parse(req.body);
  if (data.score > submission.max_score) {
    throw new ApiError(422, `Score cannot exceed the maximum of ${submission.max_score}`);
  }
  await query(
    `UPDATE submissions SET score = :score, feedback = :feedback,
       status = 'graded', graded_by = :gradedBy, graded_at = CURRENT_TIMESTAMP
     WHERE id = :id`,
    {
      id,
      score: data.score,
      feedback: data.feedback || null,
      gradedBy: req.user.id,
    },
  );
  res.status(200).json({
    message: "Submission graded successfully",
    submission: await findSubmission(id),
  });
});

export const deleteSubmission = asyncHandler(async (req, res) => {
  const id = parseId(req.params.submissionId, "submission id");
  const submission = await findSubmission(id);
  if (!["super_admin", "admin"].includes(req.user.role)) {
    throw new ApiError(403, "Only administrators can delete submissions");
  }
  await query("DELETE FROM submissions WHERE id = :id", { id });
  await removeSubmissionFile(submission.file_path);
  res.status(200).json({ message: "Submission deleted successfully" });
});
