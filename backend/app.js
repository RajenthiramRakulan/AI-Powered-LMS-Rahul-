import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { env } from "./src/config/env.js";
import { uploadsDirectory } from "./src/middleware/upload.js";
import { errorHandler, notFound } from "./src/middleware/errors.js";
import healthRoutes from "./src/routes/health.routes.js";
import authRoutes from "./src/routes/authRoutes.js";
import userRoutes from "./src/routes/userRoutes.js";
import courseRoutes from "./src/routes/courseRoutes.js";
import lessonRoutes from "./src/routes/lessonRoutes.js";
import assignmentRoutes from "./src/routes/assignmentRoutes.js";
import notificationRoutes from "./src/routes/notificationRoutes.js";
import pdfChatRoutes from "./src/routes/pdfChatRoutes.js";
import systemRoutes from "./src/routes/systemRoutes.js";
import quizRoutes from "./src/routes/quizRoutes.js";
import dashboardRoutes from "./src/routes/dashboard.routes.js";
import documentsRoutes from "./src/routes/documents.routes.js";
import aiRoutes from "./src/routes/aiRoutes.js";
import { activityLogger, requestContext } from "./src/middleware/requestContext.js";

const app = express();

app.disable("x-powered-by");
if (env.trustProxy) app.set("trust proxy", env.trustProxy);
app.use(requestContext);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.frontendOrigins.includes(origin.replace(/\/$/, ""))) {
      return callback(null, true);
    }
    const error = new Error("This origin is not allowed by CORS");
    error.status = 403;
    return callback(error);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Authorization", "Content-Type", "X-Request-ID"],
  exposedHeaders: ["X-Request-ID"],
}));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(morgan(env.nodeEnv === "production" ? "combined" : "dev"));
app.use("/uploads", express.static(uploadsDirectory));

app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.apiRateLimit,
  standardHeaders: "draft-8",
}));
app.use("/api", activityLogger);
app.use("/api/health", healthRoutes);
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 50 }), authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/pdf-chat", pdfChatRoutes);
app.use("/api/system", systemRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/documents", documentsRoutes);
app.use("/api/ai", aiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
