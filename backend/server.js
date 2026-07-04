import app from "./app.js";
import { env } from "./src/config/env.js";
import { checkDatabaseConnection, pool } from "./src/config/db.js";

function startupErrorMessage(error) {
  if (error.code === "ER_ACCESS_DENIED_ERROR") {
    return "MySQL rejected the configured DB_USER or DB_PASSWORD. Check backend/.env.";
  }
  if (error.code === "ER_BAD_DB_ERROR") {
    return `MySQL database "${env.db.name}" does not exist. Run npm run db:migrate.`;
  }
  if (["ECONNREFUSED", "ENOTFOUND"].includes(error.code)) {
    return `MySQL is unavailable at ${env.db.host}:${env.db.port}. Start MySQL and check backend/.env.`;
  }
  return error.message;
}

async function startServer() {
  try {
    await checkDatabaseConnection();
    const server = app.listen(env.port, () => {
      console.log(`LearnAI API listening on http://localhost:${env.port}`);
    });

    const shutdown = (signal) => {
      console.log(`${signal} received. Shutting down gracefully.`);
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("Unable to start LearnAI API:", startupErrorMessage(error));
    await pool.end();
    process.exit(1);
  }
}

startServer();
