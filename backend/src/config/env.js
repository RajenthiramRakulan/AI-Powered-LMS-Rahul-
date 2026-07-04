import "dotenv/config";

const nodeEnv = process.env.NODE_ENV || "development";
const databaseUrl = process.env.DATABASE_URL || process.env.MYSQL_URL || "";
const parsedDatabaseUrl = databaseUrl ? new URL(databaseUrl) : null;
if (parsedDatabaseUrl && !["mysql:", "mysql2:"].includes(parsedDatabaseUrl.protocol)) {
  throw new Error("DATABASE_URL must use the mysql:// protocol");
}
const frontendOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

const required = databaseUrl
  ? ["JWT_SECRET"]
  : ["DB_HOST", "DB_NAME", "DB_USER", "JWT_SECRET"];
const missing = required.filter((key) => !process.env[key]);

if (missing.length && nodeEnv !== "test") {
  console.warn(`Missing environment variables: ${missing.join(", ")}`);
}

if (
  nodeEnv === "production" &&
  (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
) {
  throw new Error("JWT_SECRET must contain at least 32 characters in production");
}

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv,
  trustProxy: Number(process.env.TRUST_PROXY || (nodeEnv === "production" ? 1 : 0)),
  frontendOrigins,
  db: {
    url: databaseUrl,
    host: parsedDatabaseUrl?.hostname || process.env.DB_HOST || "localhost",
    port: Number(parsedDatabaseUrl?.port || process.env.DB_PORT || 3306),
    name: parsedDatabaseUrl?.pathname.replace(/^\//, "") || process.env.DB_NAME || "ai_lms_db",
    user: parsedDatabaseUrl
      ? decodeURIComponent(parsedDatabaseUrl.username)
      : process.env.DB_USER || "root",
    password: parsedDatabaseUrl
      ? decodeURIComponent(parsedDatabaseUrl.password)
      : process.env.DB_PASSWORD || "",
    ssl: process.env.DB_SSL === "true",
    sslRejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
  },
  jwtSecret: process.env.JWT_SECRET || "development-only-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  apiRateLimit: Number(process.env.API_RATE_LIMIT || 500),
  aiRateLimit: Number(process.env.AI_RATE_LIMIT || 40),
};
