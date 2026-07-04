import { asyncHandler } from "../utils/http.js";
import { checkDatabaseConnection } from "../config/db.js";

export const getHealth = asyncHandler(async (_req, res) => {
  await checkDatabaseConnection();
  res.status(200).json({
    status: "ok",
    service: "LearnAI API",
    database: "connected",
    timestamp: new Date().toISOString(),
  });
});
