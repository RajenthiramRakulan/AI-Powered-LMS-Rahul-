import { Router } from "express";
import {
  addQuestion,
  createQuiz,
  deleteQuestion,
  deleteQuiz,
  getCourseQuizzes,
  getMyAttempts,
  getQuestions,
  getQuizAttempts,
  getQuizById,
  getQuizzes,
  submitAttempt,
  updateQuestion,
  updateQuiz,
} from "../controllers/quizController.js";
import { allowRoles, protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);
router.get("/my/attempts", allowRoles("student"), getMyAttempts);
router.get("/course/:courseId", getCourseQuizzes);
router.get("/", getQuizzes);
router.post("/", allowRoles("teacher"), createQuiz);
router.put(
  "/questions/:questionId",
  allowRoles("admin", "teacher"),
  updateQuestion,
);
router.delete(
  "/questions/:questionId",
  allowRoles("admin", "teacher"),
  deleteQuestion,
);
router.post("/:id/questions", allowRoles("teacher"), addQuestion);
router.get("/:id/questions", getQuestions);
router.post("/:id/attempt", allowRoles("student"), submitAttempt);
router.get("/:id/attempts", allowRoles("admin", "teacher"), getQuizAttempts);
router.get("/:id", getQuizById);
router.put("/:id", allowRoles("admin", "teacher"), updateQuiz);
router.delete("/:id", allowRoles("admin", "teacher"), deleteQuiz);

export default router;
