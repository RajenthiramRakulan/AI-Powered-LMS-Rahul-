import fs from "node:fs/promises";
import mysql from "mysql2/promise";
import { env } from "../config/env.js";

const connection = await mysql.createConnection({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  ...(env.db.url ? { database: env.db.name } : {}),
  ...(env.db.ssl
    ? { ssl: { rejectUnauthorized: env.db.sslRejectUnauthorized } }
    : {}),
  multipleStatements: true,
});

try {
  if (!env.db.url) {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${env.db.name}\`
      CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await connection.changeUser({ database: env.db.name });
  }
  const schemaFile = await fs.readFile(new URL("../../database.sql", import.meta.url), "utf8");
  // Managed MySQL providers create the database and often deny CREATE DATABASE.
  // Execute only table/data statements against the selected environment database.
  const schema = schemaFile
    .replace(/CREATE DATABASE IF NOT EXISTS ai_lms_db[\s\S]*?;/i, "")
    .replace(/USE ai_lms_db\s*;/i, "");
  await connection.query(schema);
  console.log(`Database "${env.db.name}" migrated successfully.`);
} finally {
  await connection.end();
}
