import { z } from "zod";
import { pool, query } from "../config/db.js";
import { ApiError, asyncHandler, parseId } from "../utils/http.js";

const quizSchema = z.object({
  course_id: z.coerce.number().int().positive(),
  lesson_id: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(10_000).nullable().optional(),
  pass_percentage: z.coerce.number().int().min(1).max(100).default(60),
  time_limit_minutes: z.coerce.number().int().min(1).max(1440).nullable().optional(),
  max_attempts: z.coerce.number().int().min(1).max(100).nullable().optional(),
  status: z.enum(["draft", "published", "closed"]).default("draft"),
});

const quizUpdateSchema = z.object({
  lesson_id: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3).max(180).optional(),
  description: z.string().trim().max(10_000).nullable().optional(),
  pass_percentage: z.coerce.number().int().min(1).max(100).optional(),
  time_limit_minutes: z.coerce.number().int().min(1).max(1440).nullable().optional(),
  max_attempts: z.coerce.number().int().min(1).max(100).nullable().optional(),
  status: z.enum(["draft", "published", "closed"]).optional(),
}).refine((value) => Object.keys(value).length > 0, "No changes supplied");

const questionSchema = z.object({
  question: z.string().trim().min(5).max(10_000),
  options: z.array(z.string().trim().min(1).max(2_000)).min(2).max(8),
  correct_index: z.coerce.number().int().min(0),
  explanation: z.string().trim().max(10_000).nullable().optional(),
  points: z.coerce.number().positive().max(10_000).default(1),
  position: z.coerce.number().int().positive().optional(),
}).superRefine((value, context) => {
  if (value.correct_index >= value.options.length) {
    context.addIssue({
      code: "custom",
      path: ["correct_index"],
      message: "Correct answer index must reference one of the supplied options",
    });
  }
});

const questionUpdateSchema = z.object({
  question: z.string().trim().min(5).max(10_000).optional(),
  options: z.array(z.string().trim().min(1).max(2_000)).min(2).max(8).optional(),
  correct_index: z.coerce.number().int().min(0).optional(),
  explanation: z.string().trim().max(10_000).nullable().optional(),
  points: z.coerce.number().positive().max(10_000).optional(),
  position: z.coerce.number().int().positive().optional(),
}).refine((value) => Object.keys(value).length > 0, "No changes supplied");

const quizSelect = `
  q.id, q.course_id, q.lesson_id, q.created_by, q.title, q.description,
  q.pass_percentage, q.time_limit_minutes, q.max_attempts, q.status,
  q.created_at, q.updated_at, c.title AS course_title, c.teacher_id,
  u.name AS teacher_name
`;

async function findQuiz(id) {
  const [quiz] = await query(
    `SELECT ${quizSelect}
     FROM quizzes q
     JOIN courses c ON c.id = q.course_id
     JOIN users u ON u.id = c.teacher_id
     WHERE q.id = :id LIMIT 1`,
    { id },
  );
  if (!quiz) throw new ApiError(404, "Quiz not found");
  return quiz;
}

async function findQuestion(id) {
  const [question] = await query(
    `SELECT qq.*, q.course_id, q.status AS quiz_status, c.teacher_id
     FROM quiz_questions qq
     JOIN quizzes q ON q.id = qq.quiz_id
     JOIN courses c ON c.id = q.course_id
     WHERE qq.id = :id LIMIT 1`,
    { id },
  );
  if (!question) throw new ApiError(404, "Quiz question not found");
  return question;
}

async function assertQuizAccess(quiz, actor, manage = false) {
  if (["super_admin", "admin"].includes(actor.role)) return;
  if (actor.role === "teacher" && quiz.teacher_id === actor.id) return;
  if (!manage && actor.role === "student" && quiz.status === "published") {
    const enrolled = await query(
      `SELECT id FROM enrollments
       WHERE course_id = :courseId AND student_id = :studentId
         AND status IN ('active', 'completed') LIMIT 1`,
      { courseId: quiz.course_id, studentId: actor.id },
    );
    if (enrolled.length) return;
  }
  throw new ApiError(403, manage
    ? "You cannot manage this quiz"
    : "An active course enrollment is required");
}

function assertCanManage(actor, resource) {
  if (["super_admin", "admin"].includes(actor.role)) return;
  if (actor.role === "teacher" && resource.teacher_id === actor.id) return;
  throw new ApiError(403, "You cannot manage this quiz");
}

async function validateLesson(courseId, lessonId) {
  if (!lessonId) return;
  const lessons = await query(
    "SELECT id FROM lessons WHERE id = :lessonId AND course_id = :courseId LIMIT 1",
    { lessonId, courseId },
  );
  if (!lessons.length) throw new ApiError(422, "The selected lesson does not belong to this course");
}

function parseOptions(options) {
  return typeof options === "string" ? JSON.parse(options) : options;
}

function presentQuestion(question, includeAnswers) {
  const result = {
    id: question.id,
    quiz_id: question.quiz_id,
    question: question.question,
    question_type: question.question_type,
    options: parseOptions(question.options),
    points: question.points,
    position: question.position,
    created_at: question.created_at,
    updated_at: question.updated_at,
  };
  if (includeAnswers) {
    result.correct_index = question.correct_index;
    result.explanation = question.explanation;
  }
  return result;
}

export const createQuiz = asyncHandler(async (req, res) => {
  const data = quizSchema.parse(req.body);
  const [course] = await query(
    "SELECT id, teacher_id FROM courses WHERE id = :id LIMIT 1",
    { id: data.course_id },
  );
  if (!course) throw new ApiError(404, "Course not found");
  assertCanManage(req.user, course);
  await validateLesson(data.course_id, data.lesson_id);
  const result = await query(
    `INSERT INTO quizzes
       (course_id, lesson_id, created_by, title, description, pass_percentage,
        time_limit_minutes, max_attempts, status)
     VALUES
       (:courseId, :lessonId, :createdBy, :title, :description, :passPercentage,
        :timeLimit, :maxAttempts, :status)`,
    {
      courseId: data.course_id,
      lessonId: data.lesson_id || null,
      createdBy: req.user.id,
      title: data.title,
      description: data.description || null,
      passPercentage: data.pass_percentage,
      timeLimit: data.time_limit_minutes || null,
      maxAttempts: data.max_attempts || null,
      status: data.status,
    },
  );
  res.status(201).json({
    message: "Quiz created successfully",
    quiz: await findQuiz(result.insertId),
  });
});

export const getQuizzes = asyncHandler(async (req, res) => {
  const conditions = [];
  const params = {};
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
  const offset = (page - 1) * limit;
  if (req.user.role === "teacher") {
    conditions.push("c.teacher_id = :userId");
    params.userId = req.user.id;
  } else if (req.user.role === "student") {
    conditions.push(`q.status = 'published' AND EXISTS(
      SELECT 1 FROM enrollments e WHERE e.course_id = q.course_id
        AND e.student_id = :userId AND e.status IN ('active', 'completed')
    )`);
    params.userId = req.user.id;
  }
  if (req.query.course_id) {
    params.courseId = z.coerce.number().int().positive().parse(req.query.course_id);
    conditions.push("q.course_id = :courseId");
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [count] = await query(
    `SELECT COUNT(*) AS total FROM quizzes q JOIN courses c ON c.id = q.course_id ${where}`,
    params,
  );
  const quizzes = await query(
    `SELECT ${quizSelect}, COUNT(DISTINCT qq.id) AS question_count
     FROM quizzes q
     JOIN courses c ON c.id = q.course_id
     JOIN users u ON u.id = c.teacher_id
     LEFT JOIN quiz_questions qq ON qq.quiz_id = q.id
     ${where} GROUP BY q.id
     ORDER BY q.created_at DESC LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset },
  );
  res.status(200).json({
    quizzes,
    pagination: { page, limit, total: count.total, pages: Math.ceil(count.total / limit) },
  });
});

export const getQuizById = asyncHandler(async (req, res) => {
  const quiz = await findQuiz(parseId(req.params.id, "quiz id"));
  await assertQuizAccess(quiz, req.user);
  const [summary] = await query(
    `SELECT COUNT(*) AS question_count, COALESCE(SUM(points), 0) AS total_points
     FROM quiz_questions WHERE quiz_id = :id`,
    { id: quiz.id },
  );
  res.status(200).json({ quiz: { ...quiz, ...summary } });
});

export const getCourseQuizzes = asyncHandler(async (req, res) => {
  const courseId = parseId(req.params.courseId, "course id");
  const [sample] = await query(
    `SELECT c.id AS course_id, c.teacher_id, 'published' AS status
     FROM courses c WHERE c.id = :courseId`,
    { courseId },
  );
  if (!sample) throw new ApiError(404, "Course not found");
  await assertQuizAccess(sample, req.user);
  const visibility = req.user.role === "student" ? "AND q.status = 'published'" : "";
  const quizzes = await query(
    `SELECT ${quizSelect}, COUNT(qq.id) AS question_count
     FROM quizzes q
     JOIN courses c ON c.id = q.course_id
     JOIN users u ON u.id = c.teacher_id
     LEFT JOIN quiz_questions qq ON qq.quiz_id = q.id
     WHERE q.course_id = :courseId ${visibility}
     GROUP BY q.id ORDER BY q.created_at DESC`,
    { courseId },
  );
  res.status(200).json({ quizzes });
});

export const updateQuiz = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "quiz id");
  const quiz = await findQuiz(id);
  assertCanManage(req.user, quiz);
  const data = quizUpdateSchema.parse(req.body);
  await validateLesson(quiz.course_id, data.lesson_id);
  const fields = Object.keys(data).map((field) => `${field} = :${field}`).join(", ");
  await query(`UPDATE quizzes SET ${fields} WHERE id = :id`, { ...data, id });
  res.status(200).json({ message: "Quiz updated successfully", quiz: await findQuiz(id) });
});

export const deleteQuiz = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, "quiz id");
  const quiz = await findQuiz(id);
  assertCanManage(req.user, quiz);
  await query("DELETE FROM quizzes WHERE id = :id", { id });
  res.status(200).json({ message: "Quiz deleted successfully" });
});

export const addQuestion = asyncHandler(async (req, res) => {
  const quizId = parseId(req.params.id, "quiz id");
  const quiz = await findQuiz(quizId);
  assertCanManage(req.user, quiz);
  const data = questionSchema.parse(req.body);
  let position = data.position;
  if (!position) {
    const [next] = await query(
      "SELECT COALESCE(MAX(position), 0) + 1 AS position FROM quiz_questions WHERE quiz_id = :quizId",
      { quizId },
    );
    position = next.position;
  }
  const result = await query(
    `INSERT INTO quiz_questions
       (quiz_id, question, question_type, options, correct_index, explanation, points, position)
     VALUES
       (:quizId, :question, 'multiple_choice', :options, :correctIndex,
        :explanation, :points, :position)`,
    {
      quizId,
      question: data.question,
      options: JSON.stringify(data.options),
      correctIndex: data.correct_index,
      explanation: data.explanation || null,
      points: data.points,
      position,
    },
  );
  const question = await findQuestion(result.insertId);
  res.status(201).json({
    message: "Question added successfully",
    question: presentQuestion(question, true),
  });
});

export const getQuestions = asyncHandler(async (req, res) => {
  const quiz = await findQuiz(parseId(req.params.id, "quiz id"));
  await assertQuizAccess(quiz, req.user);
  const questions = await query(
    "SELECT * FROM quiz_questions WHERE quiz_id = :quizId ORDER BY position",
    { quizId: quiz.id },
  );
  const includeAnswers = req.user.role !== "student";
  res.status(200).json({
    questions: questions.map((question) => presentQuestion(question, includeAnswers)),
  });
});

export const updateQuestion = asyncHandler(async (req, res) => {
  const id = parseId(req.params.questionId, "question id");
  const question = await findQuestion(id);
  assertCanManage(req.user, question);
  const data = questionUpdateSchema.parse(req.body);
  const nextOptions = data.options || parseOptions(question.options);
  const nextCorrectIndex = data.correct_index ?? question.correct_index;
  if (nextCorrectIndex >= nextOptions.length) {
    throw new ApiError(422, "Correct answer index must reference one of the supplied options");
  }
  const updates = { ...data };
  if (updates.options) updates.options = JSON.stringify(updates.options);
  const fields = Object.keys(updates).map((field) => `${field} = :${field}`).join(", ");
  await query(`UPDATE quiz_questions SET ${fields} WHERE id = :id`, { ...updates, id });
  res.status(200).json({
    message: "Question updated successfully",
    question: presentQuestion(await findQuestion(id), true),
  });
});

export const deleteQuestion = asyncHandler(async (req, res) => {
  const id = parseId(req.params.questionId, "question id");
  const question = await findQuestion(id);
  assertCanManage(req.user, question);
  await query("DELETE FROM quiz_questions WHERE id = :id", { id });
  res.status(200).json({ message: "Question deleted successfully" });
});

const answerSchema = z.union([
  z.array(z.coerce.number().int().min(0)).min(1),
  z.array(z.object({
    question_id: z.coerce.number().int().positive(),
    selected_index: z.coerce.number().int().min(0),
  })).min(1),
]);

export const submitAttempt = asyncHandler(async (req, res) => {
  if (req.user.role !== "student") throw new ApiError(403, "Only students can attend quizzes");
  const quiz = await findQuiz(parseId(req.params.id, "quiz id"));
  await assertQuizAccess(quiz, req.user);
  if (quiz.status !== "published") throw new ApiError(422, "This quiz is not accepting attempts");
  const { answers } = z.object({ answers: answerSchema }).parse(req.body);
  const questions = await query(
    `SELECT id, question, options, correct_index, explanation, points, position
     FROM quiz_questions WHERE quiz_id = :quizId ORDER BY position`,
    { quizId: quiz.id },
  );
  if (!questions.length) throw new ApiError(422, "This quiz has no questions");

  let selectedAnswers;
  if (typeof answers[0] === "number") {
    if (answers.length !== questions.length) throw new ApiError(422, "Answer every question");
    selectedAnswers = new Map(questions.map((question, index) => [question.id, answers[index]]));
  } else {
    selectedAnswers = new Map(answers.map((answer) => [answer.question_id, answer.selected_index]));
    if (selectedAnswers.size !== questions.length || answers.length !== questions.length) {
      throw new ApiError(422, "Submit exactly one answer for every question");
    }
  }

  let earnedPoints = 0;
  let totalPoints = 0;
  const feedback = questions.map((question) => {
    const selectedIndex = selectedAnswers.get(question.id);
    const options = parseOptions(question.options);
    if (selectedIndex === undefined || selectedIndex >= options.length) {
      throw new ApiError(422, `Invalid answer for question ${question.id}`);
    }
    const correct = selectedIndex === question.correct_index;
    const points = Number(question.points);
    totalPoints += points;
    if (correct) earnedPoints += points;
    return {
      question_id: question.id,
      selected_index: selectedIndex,
      correct_index: question.correct_index,
      correct,
      explanation: question.explanation,
      points_earned: correct ? points : 0,
    };
  });
  const percentage = totalPoints ? Math.round((earnedPoints / totalPoints) * 10_000) / 100 : 0;
  const passed = percentage >= quiz.pass_percentage;
  const storedAnswers = feedback.map(({ question_id, selected_index }) => ({
    question_id,
    selected_index,
  }));

  const connection = await pool.getConnection();
  let attemptId;
  let attemptNumber;
  try {
    await connection.beginTransaction();
    // Serialize attempts for this quiz so concurrent submissions cannot receive
    // the same attempt number.
    await connection.execute(
      "SELECT id FROM quizzes WHERE id = ? FOR UPDATE",
      [quiz.id],
    );
    const [attemptRows] = await connection.execute(
      `SELECT COALESCE(MAX(attempt_number), 0) AS attempts
       FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?`,
      [quiz.id, req.user.id],
    );
    attemptNumber = Number(attemptRows[0].attempts) + 1;
    if (quiz.max_attempts && attemptNumber > quiz.max_attempts) {
      throw new ApiError(409, "Maximum quiz attempts reached");
    }
    const [result] = await connection.execute(
      `INSERT INTO quiz_attempts
       (quiz_id, student_id, attempt_number, answers, score, percentage,
        passed, started_at, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [
        quiz.id,
        req.user.id,
        attemptNumber,
        JSON.stringify(storedAnswers),
        earnedPoints,
        percentage,
        passed,
      ],
    );
    attemptId = result.insertId;
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  res.status(201).json({
    attempt_id: attemptId,
    attempt_number: attemptNumber,
    score: earnedPoints,
    total_points: totalPoints,
    percentage,
    passed,
    feedback,
  });
});

export const getQuizAttempts = asyncHandler(async (req, res) => {
  const quiz = await findQuiz(parseId(req.params.id, "quiz id"));
  assertCanManage(req.user, quiz);
  const attempts = await query(
    `SELECT qa.id, qa.quiz_id, qa.student_id, qa.attempt_number, qa.answers,
       qa.score, qa.percentage, qa.passed, qa.started_at, qa.submitted_at,
       u.name AS student_name, u.email AS student_email
     FROM quiz_attempts qa JOIN users u ON u.id = qa.student_id
     WHERE qa.quiz_id = :quizId ORDER BY qa.submitted_at DESC`,
    { quizId: quiz.id },
  );
  res.status(200).json({ attempts });
});

export const getMyAttempts = asyncHandler(async (req, res) => {
  if (req.user.role !== "student") throw new ApiError(403, "Only students have personal attempts");
  const attempts = await query(
    `SELECT qa.id, qa.quiz_id, qa.attempt_number, qa.answers, qa.score,
       qa.percentage, qa.passed, qa.started_at, qa.submitted_at,
       q.title AS quiz_title, q.pass_percentage, c.id AS course_id,
       c.title AS course_title
     FROM quiz_attempts qa
     JOIN quizzes q ON q.id = qa.quiz_id
     JOIN courses c ON c.id = q.course_id
     WHERE qa.student_id = :studentId ORDER BY qa.submitted_at DESC`,
    { studentId: req.user.id },
  );
  res.status(200).json({ attempts });
});
