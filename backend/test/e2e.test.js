import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

const enabled = process.env.RUN_E2E === "true";

describe("full LMS workflow", { skip: !enabled }, () => {
  let server;
  let baseUrl;
  let pool;
  const password = "Testing123!";
  const suffix = Date.now();
  const state = {};

  before(async () => {
    process.env.NODE_ENV = "test";
    process.env.JWT_SECRET ||= "e2e-test-secret-at-least-32-characters";
    process.env.FRONTEND_URL ||= "http://localhost:5173";
    const [{ default: app }, database] = await Promise.all([
      import("../app.js"),
      import("../src/config/db.js"),
    ]);
    pool = database.pool;
    await database.checkDatabaseConnection();
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        baseUrl = `http://127.0.0.1:${server.address().port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    if (pool) await pool.end();
  });

  async function api(path, {
    method = "GET",
    token,
    json,
    form,
    expected = 200,
  } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (json !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: form || (json !== undefined ? JSON.stringify(json) : undefined),
    });
    const body = await response.json();
    assert.equal(
      response.status,
      expected,
      `${method} ${path}: expected ${expected}, received ${response.status}: ${JSON.stringify(body)}`,
    );
    return body;
  }

  async function login(email) {
    return api("/auth/login", {
      method: "POST",
      json: { email, password },
    });
  }

  function minimalPdf() {
    const content = "BT\n/F1 16 Tf\n72 720 Td\n(LearnAI PDF knowledge belongs to this document.) Tj\nET";
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    ];
    let document = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((object, index) => {
      offsets.push(Buffer.byteLength(document));
      document += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xref = Buffer.byteLength(document);
    document += `xref\n0 ${objects.length + 1}\n`;
    document += "0000000000 65535 f \n";
    offsets.slice(1).forEach((offset) => {
      document += `${String(offset).padStart(10, "0")} 00000 n \n`;
    });
    document += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return Buffer.from(document);
  }

  test("health, registration, login, JWT, and role administration", async () => {
    const health = await api("/health");
    assert.equal(health.status, "ok");

    const owner = await api("/auth/login", {
      method: "POST",
      json: { email: "owner@learnai.local", password: "ChangeMe123!" },
    });
    assert.equal(owner.user.role, "super_admin");
    state.ownerToken = owner.token;

    const adminEmail = `admin-${suffix}@test.local`;
    await api("/users", {
      method: "POST",
      token: owner.token,
      expected: 201,
      json: { name: "E2E Admin", email: adminEmail, password, role: "admin" },
    });
    const admin = await login(adminEmail);
    assert.equal(admin.user.role, "admin");
    state.adminToken = admin.token;

    for (const [key, role] of [
      ["teacher", "teacher"],
      ["otherTeacher", "teacher"],
      ["student", "student"],
    ]) {
      const email = `${key}-${suffix}@test.local`;
      const created = await api("/users", {
        method: "POST",
        token: admin.token,
        expected: 201,
        json: { name: `E2E ${key}`, email, password, role },
      });
      state[`${key}Id`] = created.user.id;
      state[`${key}Email`] = email;
      state[`${key}Token`] = (await login(email)).token;
    }

    await api("/users", {
      method: "POST",
      token: admin.token,
      expected: 422,
      json: {
        name: "Forbidden Admin",
        email: `forbidden-${suffix}@test.local`,
        password,
        role: "admin",
      },
    });
    await api("/users", { token: state.teacherToken, expected: 403 });

    const publicStudent = await api("/auth/register", {
      method: "POST",
      expected: 201,
      json: {
        name: "Public Student",
        email: `registered-student-${suffix}@test.local`,
        password,
        role: "student",
      },
    });
    assert.ok(publicStudent.token);

    const pendingTeacherEmail = `pending-teacher-${suffix}@test.local`;
    const pendingTeacher = await api("/auth/register", {
      method: "POST",
      expected: 201,
      json: {
        name: "Pending Teacher",
        email: pendingTeacherEmail,
        password,
        role: "teacher",
      },
    });
    assert.equal(pendingTeacher.requires_approval, true);
    await api("/auth/login", {
      method: "POST",
      expected: 403,
      json: { email: pendingTeacherEmail, password },
    });
  });

  test("teacher course ownership, student enrollment, lessons, and material upload", async () => {
    const created = await api("/courses", {
      method: "POST",
      token: state.teacherToken,
      expected: 201,
      json: {
        title: `Integration Course ${suffix}`,
        description: "A complete integration course used to verify the LMS workflow.",
        category: "Testing",
        level: "intermediate",
        status: "published",
      },
    });
    state.courseId = created.course.id;

    await api(`/courses/${state.courseId}`, {
      method: "PUT",
      token: state.otherTeacherToken,
      expected: 403,
      json: { title: "Unauthorized update" },
    });
    await api(`/courses/${state.courseId}/enroll`, {
      method: "POST",
      token: state.studentToken,
      expected: 201,
    });

    const lesson = await api("/lessons", {
      method: "POST",
      token: state.teacherToken,
      expected: 201,
      json: {
        course_id: state.courseId,
        title: "Integration lesson",
        content: "This lesson contains enough complete content for integration verification.",
        duration_minutes: 20,
        status: "published",
      },
    });
    state.lessonId = lesson.lesson.id;

    const materialForm = new FormData();
    materialForm.append(
      "material",
      new File([Buffer.from("89504e470d0a1a0a", "hex")], "lesson.png", { type: "image/png" }),
    );
    materialForm.append("title", "Integration image");
    const material = await api(`/lessons/${state.lessonId}/materials`, {
      method: "POST",
      token: state.teacherToken,
      expected: 201,
      form: materialForm,
    });
    assert.match(material.material.download_url, /^\/uploads\/materials\//);

    const lessons = await api(`/lessons/course/${state.courseId}`, {
      token: state.studentToken,
    });
    assert.equal(lessons.lessons.length, 1);
    const materials = await api(`/lessons/${state.lessonId}/materials`, {
      token: state.studentToken,
    });
    assert.equal(materials.materials.length, 1);

    const progress = await api(`/courses/${state.courseId}/lessons/${state.lessonId}/complete`, {
      method: "POST",
      token: state.studentToken,
    });
    assert.equal(progress.progress_percentage, 100);
  });

  test("assignment submission and teacher grading", async () => {
    const assignment = await api("/assignments", {
      method: "POST",
      token: state.teacherToken,
      expected: 201,
      json: {
        course_id: state.courseId,
        lesson_id: state.lessonId,
        title: "Integration assignment",
        description: "Explain the integration lesson using a clear practical example.",
        instructions: "Submit a text document.",
        max_score: 25,
        status: "published",
      },
    });
    state.assignmentId = assignment.assignment.id;

    const submissionForm = new FormData();
    submissionForm.append(
      "assignment",
      new File(["A practical answer for the integration assignment."], "answer.txt", {
        type: "text/plain",
      }),
    );
    submissionForm.append("content", "A practical answer for the integration assignment.");
    const submission = await api(`/assignments/${state.assignmentId}/submit`, {
      method: "POST",
      token: state.studentToken,
      expected: 201,
      form: submissionForm,
    });
    state.submissionId = submission.submission_id;

    const submissions = await api(`/assignments/${state.assignmentId}/submissions`, {
      token: state.teacherToken,
    });
    assert.equal(submissions.submissions.length, 1);

    const graded = await api(`/assignments/submissions/${state.submissionId}/grade`, {
      method: "PUT",
      token: state.teacherToken,
      json: { score: 22, feedback: "Clear and accurate work." },
    });
    assert.equal(Number(graded.submission.score), 22);
  });

  test("quiz attendance calculates score and hides answers before submission", async () => {
    const quiz = await api("/quizzes", {
      method: "POST",
      token: state.teacherToken,
      expected: 201,
      json: {
        course_id: state.courseId,
        lesson_id: state.lessonId,
        title: "Integration quiz",
        description: "Checks the complete integration workflow.",
        pass_percentage: 60,
        max_attempts: 2,
        status: "published",
      },
    });
    state.quizId = quiz.quiz.id;

    await api(`/quizzes/${state.quizId}/questions`, {
      method: "POST",
      token: state.teacherToken,
      expected: 201,
      json: {
        question: "Which option is the correct integration answer?",
        options: ["Incorrect", "Correct", "Also incorrect", "Still incorrect"],
        correct_index: 1,
        explanation: "The second option is intentionally correct.",
        points: 5,
      },
    });

    const questions = await api(`/quizzes/${state.quizId}/questions`, {
      token: state.studentToken,
    });
    assert.equal(questions.questions[0].correct_index, undefined);

    const result = await api(`/quizzes/${state.quizId}/attempt`, {
      method: "POST",
      token: state.studentToken,
      expected: 201,
      json: { answers: [1] },
    });
    assert.equal(Number(result.score), 5);
    assert.equal(Number(result.percentage), 100);
    assert.equal(Boolean(result.passed), true);
  });

  test("admin and teacher notifications reach the student", async () => {
    await api("/notifications", {
      method: "POST",
      token: state.adminToken,
      expected: 201,
      json: {
        title: "Direct integration notice",
        message: "This message verifies direct delivery.",
        type: "system",
        user_id: state.studentId,
      },
    });
    await api("/notifications", {
      method: "POST",
      token: state.teacherToken,
      expected: 201,
      json: {
        title: "Course integration notice",
        message: "This message verifies enrolled course delivery.",
        type: "course",
        course_id: state.courseId,
      },
    });
    const inbox = await api("/notifications/my", { token: state.studentToken });
    assert.ok(inbox.notifications.length >= 2);
    await api(`/notifications/${inbox.notifications[0].id}/read`, {
      method: "PATCH",
      token: state.studentToken,
    });
  });

  test("role dashboards and reporting permissions are enforced", async () => {
    for (const token of [
      state.ownerToken,
      state.adminToken,
      state.teacherToken,
      state.studentToken,
    ]) {
      const dashboard = await api("/dashboard", { token });
      assert.ok(dashboard.stats);
    }

    const systemReport = await api("/system/reports", { token: state.ownerToken });
    assert.ok(Array.isArray(systemReport.users_by_role));
    await api("/system/reports", { token: state.adminToken, expected: 403 });

    const aiReport = await api("/ai/reports", { token: state.adminToken });
    assert.ok(Array.isArray(aiReport.by_feature));
    await api("/ai/reports", { token: state.teacherToken, expected: 403 });

    await api("/courses", {
      method: "POST",
      token: state.studentToken,
      expected: 403,
      json: {
        title: "Forbidden student course",
        description: "Students cannot create their own courses through this endpoint.",
        category: "Testing",
      },
    });
    await api("/ai/chat", {
      method: "POST",
      token: state.teacherToken,
      expected: 403,
      json: { message: "Teachers should not use the student tutor route." },
    });
    await api("/ai/generate-quiz", {
      method: "POST",
      token: state.studentToken,
      expected: 403,
      json: {
        course_id: state.courseId,
        topic: "Forbidden",
        question_count: 1,
      },
    });
  });

  test("AI endpoints fail safely when Gemini is not configured", async () => {
    const cases = [
      ["/ai/chat", state.studentToken, {
        message: "Explain this integration lesson.",
        course_id: state.courseId,
      }],
      ["/ai/summarize", state.studentToken, {
        notes: "These sufficiently long integration notes explain course lessons, assignments, quizzes, and student progress.",
        format: "concise",
      }],
      ["/ai/study-planner", state.studentToken, {
        goal: "Master the integration course",
        weeks: 2,
        hours_per_week: 3,
      }],
      ["/ai/generate-quiz", state.teacherToken, {
        course_id: state.courseId,
        topic: "Integration",
        question_count: 2,
      }],
      ["/ai/assignment-feedback", state.teacherToken, {
        submission_id: state.submissionId,
      }],
    ];
    for (const [path, token, json] of cases) {
      const response = await api(path, {
        method: "POST",
        token,
        json,
        expected: 503,
      });
      assert.match(response.message, /Gemini AI is not configured/);
    }
  });

  test("PDF upload/extraction works and PDF chat fails safely without Gemini", async () => {
    const form = new FormData();
    form.append("pdf", new File([minimalPdf()], "knowledge.pdf", {
      type: "application/pdf",
    }));
    form.append("course_id", String(state.courseId));
    const uploaded = await api("/pdf-chat/upload", {
      method: "POST",
      token: state.studentToken,
      expected: 201,
      form,
    });
    assert.equal(uploaded.document.processing_status, "completed");

    const documents = await api("/pdf-chat/documents", { token: state.studentToken });
    assert.ok(documents.documents.some((item) => item.id === uploaded.document.id));
    await api("/pdf-chat/ask", {
      method: "POST",
      token: state.studentToken,
      expected: 503,
      json: {
        document_id: uploaded.document.id,
        question: "What belongs to this document?",
      },
    });
  });

  test("account status changes invalidate existing JWT access immediately", async () => {
    await api(`/users/${state.studentId}/status`, {
      method: "PATCH",
      token: state.adminToken,
      json: { status: "blocked" },
    });
    await api("/auth/profile", { token: state.studentToken, expected: 403 });
    await api(`/users/${state.studentId}/status`, {
      method: "PATCH",
      token: state.adminToken,
      json: { status: "active" },
    });
    const profile = await api("/auth/profile", { token: state.studentToken });
    assert.equal(profile.user.status, "active");
  });
});
