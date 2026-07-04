import { Router } from "express";
import { query } from "../config/db.js";
import { protect } from "../middleware/authMiddleware.js";
import { asyncHandler } from "../utils/http.js";

const router = Router();
router.use(protect);

router.get("/", asyncHandler(async (req, res) => {
  if (req.user.role === "super_admin") {
    const [[userStats], [courseStats], [aiUsage], activityLogs, courses] = await Promise.all([
      query(
        `SELECT SUM(role = 'admin') AS admins, SUM(role = 'teacher') AS teachers,
         SUM(role = 'student') AS students, COUNT(*) AS total_users
         FROM users`,
      ),
      query("SELECT COUNT(*) AS courses FROM courses"),
      query(
        `SELECT COUNT(*) AS requests,
         COALESCE(SUM(prompt_tokens + completion_tokens), 0) AS total_tokens,
         COUNT(DISTINCT user_id) AS active_ai_users
         FROM ai_chat_history
         WHERE created_at >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 30 DAY)`,
      ),
      query(
        `SELECT a.id, a.action, a.entity_type, a.entity_id, a.description,
         a.created_at, u.name AS user_name, u.role AS user_role
         FROM activity_logs a LEFT JOIN users u ON u.id = a.user_id
         ORDER BY a.created_at DESC LIMIT 8`,
      ),
      query(
        `SELECT c.id, c.title, c.status, c.category, u.name AS teacher_name,
         COUNT(DISTINCT e.student_id) AS student_count
         FROM courses c JOIN users u ON u.id = c.teacher_id
         LEFT JOIN enrollments e ON e.course_id = c.id
         GROUP BY c.id ORDER BY c.created_at DESC LIMIT 6`,
      ),
    ]);
    return res.json({
      stats: { ...userStats, ...courseStats },
      ai_usage: aiUsage,
      activity_logs: activityLogs,
      courses,
    });
  }

  if (req.user.role === "admin") {
    const [[stats], notifications, courses] = await Promise.all([
      query(
        `SELECT
         (SELECT COUNT(*) FROM users WHERE role = 'teacher') AS teachers,
         (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
         (SELECT COUNT(*) FROM users WHERE status = 'active') AS active_users,
         (SELECT COUNT(*) FROM courses) AS courses`,
      ),
      query(
        `SELECT n.id, n.title, n.message, n.type, n.created_at,
         recipient.name AS recipient_name
         FROM notifications n JOIN users recipient ON recipient.id = n.user_id
         WHERE n.created_by = :id OR n.user_id = :id
         ORDER BY n.created_at DESC LIMIT 6`,
        { id: req.user.id },
      ),
      query(
        `SELECT c.id, c.title, c.status, c.category, u.name AS teacher_name,
         COUNT(DISTINCT e.student_id) AS student_count
         FROM courses c JOIN users u ON u.id = c.teacher_id
         LEFT JOIN enrollments e ON e.course_id = c.id
         GROUP BY c.id ORDER BY c.created_at DESC LIMIT 6`,
      ),
    ]);
    return res.json({ stats, notifications, courses });
  }

  if (req.user.role === "teacher") {
    const [[stats], courses, submissions] = await Promise.all([
      query(
        `SELECT
         (SELECT COUNT(*) FROM courses WHERE teacher_id = :id) AS courses,
         (SELECT COUNT(DISTINCT e.student_id) FROM enrollments e
          JOIN courses c ON c.id = e.course_id WHERE c.teacher_id = :id) AS students,
         (SELECT COUNT(*) FROM assignments a JOIN courses c ON c.id = a.course_id
          WHERE c.teacher_id = :id) AS assignments,
         (SELECT COUNT(*) FROM submissions s JOIN assignments a ON a.id = s.assignment_id
          JOIN courses c ON c.id = a.course_id WHERE c.teacher_id = :id) AS submissions,
         (SELECT COUNT(*) FROM quizzes q JOIN courses c ON c.id = q.course_id
          WHERE c.teacher_id = :id) AS quizzes`,
        { id: req.user.id },
      ),
      query(
        `SELECT c.id, c.title, c.status, c.category,
         COUNT(DISTINCT e.student_id) AS student_count,
         COUNT(DISTINCT l.id) AS lesson_count
         FROM courses c
         LEFT JOIN enrollments e ON e.course_id = c.id
         LEFT JOIN lessons l ON l.course_id = c.id
         WHERE c.teacher_id = :id GROUP BY c.id
         ORDER BY c.created_at DESC LIMIT 6`,
        { id: req.user.id },
      ),
      query(
        `SELECT s.id, s.status, s.score, s.submitted_at, a.title AS assignment_title,
         u.name AS student_name
         FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         JOIN courses c ON c.id = a.course_id
         JOIN users u ON u.id = s.student_id
         WHERE c.teacher_id = :id ORDER BY s.submitted_at DESC LIMIT 6`,
        { id: req.user.id },
      ),
    ]);
    return res.json({ stats, courses, submissions });
  }

  const [[stats], courses, pendingAssignments, attempts] = await Promise.all([
    query(
      `SELECT
       COUNT(DISTINCT e.course_id) AS enrolled_courses,
       SUM(e.status = 'completed') AS completed_courses,
       COALESCE(AVG(e.progress_percentage), 0) AS average_progress,
       (SELECT COUNT(*) FROM quiz_attempts WHERE student_id = :id) AS quiz_attempts,
       (SELECT COUNT(*) FROM assignments a
        JOIN enrollments en ON en.course_id = a.course_id
        LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = :id
        WHERE en.student_id = :id AND en.status IN ('active', 'completed')
          AND a.status = 'published' AND s.id IS NULL) AS pending_assignments
       FROM enrollments e WHERE e.student_id = :id`,
      { id: req.user.id },
    ),
    query(
      `SELECT c.id, c.title, c.category, c.thumbnail_url,
       e.progress_percentage, e.status AS enrollment_status,
       COUNT(DISTINCT l.id) AS total_lessons,
       COUNT(DISTINCT lp.lesson_id) AS completed_lessons
       FROM enrollments e JOIN courses c ON c.id = e.course_id
       LEFT JOIN lessons l ON l.course_id = c.id
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.student_id = e.student_id
       WHERE e.student_id = :id GROUP BY c.id, e.id
       ORDER BY e.enrolled_at DESC LIMIT 6`,
      { id: req.user.id },
    ),
    query(
      `SELECT a.id, a.title, a.due_at, c.title AS course_title
       FROM assignments a
       JOIN courses c ON c.id = a.course_id
       JOIN enrollments e ON e.course_id = c.id
       LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = :id
       WHERE e.student_id = :id AND e.status IN ('active', 'completed')
         AND a.status = 'published' AND s.id IS NULL
       ORDER BY a.due_at IS NULL, a.due_at LIMIT 6`,
      { id: req.user.id },
    ),
    query(
      `SELECT qa.id, qa.percentage, qa.passed, qa.submitted_at,
       q.title AS quiz_title, c.title AS course_title
       FROM quiz_attempts qa JOIN quizzes q ON q.id = qa.quiz_id
       JOIN courses c ON c.id = q.course_id
       WHERE qa.student_id = :id ORDER BY qa.submitted_at DESC LIMIT 6`,
      { id: req.user.id },
    ),
  ]);
  return res.json({
    stats,
    courses,
    pending_assignments: pendingAssignments,
    attempts,
  });
}));

export default router;
