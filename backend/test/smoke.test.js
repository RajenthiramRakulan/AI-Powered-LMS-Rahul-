import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import jwt from "jsonwebtoken";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-signing";
process.env.FRONTEND_URL = "http://localhost:5173";

const [{ default: app }, { allowRoles }, { generateToken }, { pool }] = await Promise.all([
  import("../app.js"),
  import("../src/middleware/authMiddleware.js"),
  import("../src/utils/generateToken.js"),
  import("../src/config/db.js"),
]);

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await pool.end();
});

async function request(path, options) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = await response.json();
  return { response, body };
}

describe("HTTP application smoke checks", () => {
  test("returns a structured 404 for unknown API routes", async () => {
    const { response, body } = await request("/api/not-a-route");
    assert.equal(response.status, 404);
    assert.match(body.message, /Route GET .* not found/);
  });

  test("rejects protected modules when no token is supplied", async () => {
    for (const path of [
      "/api/users",
      "/api/courses",
      "/api/lessons/course/1",
      "/api/assignments",
      "/api/quizzes",
      "/api/notifications/my",
      "/api/ai/history",
      "/api/pdf-chat/documents",
    ]) {
      const { response, body } = await request(path);
      assert.equal(response.status, 401, path);
      assert.equal(body.message, "Authentication required", path);
    }
  });

  test("rejects invalid bearer tokens before querying MySQL", async () => {
    const { response, body } = await request("/api/users", {
      headers: { Authorization: "Bearer invalid-token" },
    });
    assert.equal(response.status, 401);
    assert.equal(body.message, "Authentication token is invalid");
  });

  test("validates registration input before database access", async () => {
    const { response, body } = await request("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "A", email: "invalid", password: "short" }),
    });
    assert.equal(response.status, 422);
    assert.equal(body.message, "Validation failed");
    assert.ok(Array.isArray(body.errors));
  });

  test("returns CORS headers for the configured frontend", async () => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:5173",
        "Access-Control-Request-Method": "POST",
      },
    });
    assert.equal(response.status, 204);
    assert.equal(
      response.headers.get("access-control-allow-origin"),
      "http://localhost:5173",
    );
  });
});

describe("JWT and role authorization", () => {
  test("generates JWTs with stable issuer, audience, subject, and role claims", () => {
    const token = generateToken({ id: 42, role: "teacher" });
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "learnai-api",
      audience: "learnai-client",
    });
    assert.equal(payload.sub, "42");
    assert.equal(payload.role, "teacher");
  });

  test("allows super administrators through every role gate", () => {
    let nextError;
    allowRoles("student")(
      { user: { role: "super_admin" } },
      {},
      (error) => { nextError = error; },
    );
    assert.equal(nextError, undefined);
  });

  test("allows listed roles and rejects unlisted roles", () => {
    let allowedError;
    allowRoles("admin")(
      { user: { role: "admin" } },
      {},
      (error) => { allowedError = error; },
    );
    assert.equal(allowedError, undefined);

    let deniedError;
    allowRoles("admin")(
      { user: { role: "teacher" } },
      {},
      (error) => { deniedError = error; },
    );
    assert.equal(deniedError.status, 403);
  });
});
