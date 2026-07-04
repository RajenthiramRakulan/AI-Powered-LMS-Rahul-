import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  assignmentFeedback,
  chatTutor,
  createStudyPlan,
  generateCourseOutline,
  generateQuiz,
  getAiHistory,
  getAiReports,
  summarizeNotes,
} from "../controllers/aiController.js";
import { allowRoles, protect } from "../middleware/authMiddleware.js";
import { env } from "../config/env.js";

const router = Router();

router.use(protect);
router.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.aiRateLimit,
  standardHeaders: "draft-8",
  message: { message: "Too many AI requests. Try again shortly" },
}));

router.post("/chat", allowRoles("student"), chatTutor);
router.post("/summarize", allowRoles("student"), summarizeNotes);
router.post("/generate-quiz", allowRoles("teacher"), generateQuiz);
router.post("/assignment-feedback", allowRoles("teacher"), assignmentFeedback);
router.post("/study-planner", allowRoles("student"), createStudyPlan);

router.get("/history", getAiHistory);
router.get("/reports", allowRoles("admin"), getAiReports);

// Existing frontend compatibility.
router.post("/course-outline", allowRoles("teacher"), generateCourseOutline);

export default router;
