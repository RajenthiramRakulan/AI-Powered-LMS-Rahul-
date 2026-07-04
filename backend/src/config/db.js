import mysql from "mysql2/promise";
import { env } from "./env.js";

function connectionOptions() {
  if (!env.db.url) {
    return {
      host: env.db.host,
      port: env.db.port,
      database: env.db.name,
      user: env.db.user,
      password: env.db.password,
    };
  }

  const url = new URL(env.db.url);
  if (!["mysql:", "mysql2:"].includes(url.protocol)) {
    throw new Error("DATABASE_URL must use the mysql:// protocol");
  }
  return {
    host: url.hostname,
    port: Number(url.port || 3306),
    database: url.pathname.replace(/^\//, ""),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
  };
}

export const pool = mysql.createPool({
  ...connectionOptions(),
  waitForConnections: true,
  connectionLimit: 10,
  maxIdle: 10,
  idleTimeout: 60_000,
  queueLimit: 0,
  namedPlaceholders: true,
  decimalNumbers: true,
  ...(env.db.ssl
    ? { ssl: { rejectUnauthorized: env.db.sslRejectUnauthorized } }
    : {}),
});

export async function query(sql, params = {}) {
  // mysql2's native prepared statements can reject bound LIMIT/OFFSET values
  // with ER_WRONG_ARGUMENTS on supported MySQL 8 releases. `query` still
  // escapes every named value, while allowing pagination parameters to be
  // rendered as valid integer literals.
  const [rows] = await pool.query(sql, params);
  return rows;
}

export async function checkDatabaseConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}
