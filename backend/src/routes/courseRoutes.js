import { Router } from "express";
import {
  addCourseLesson,
  completeCourseLesson,
  createCourse,
  deleteCourse,
  enrollInCourse,
  getCourseById,
  getCourses,
  getEnrolledCourses,
  getTeachingCourses,
  updateCourse,
} from "../controllers/courseController.js";
import { allowRoles, protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);
router.get("/my/enrolled", allowRoles("student"), getEnrolledCourses);
router.get("/my/teaching", allowRoles("teacher"), getTeachingCourses);
router.get("/", getCourses);
router.post("/", allowRoles("admin", "teacher"), createCourse);
router.get("/:id", getCourseById);
router.put("/:id", allowRoles("admin", "teacher"), updateCourse);
router.delete("/:id", allowRoles("admin", "teacher"), deleteCourse);
router.post("/:id/enroll", allowRoles("student"), enrollInCourse);

// Backward-compatible lesson routes used by the current frontend.
router.post("/:id/lessons", allowRoles("admin", "teacher"), addCourseLesson);
router.post(
  "/:courseId/lessons/:lessonId/complete",
  allowRoles("student"),
  completeCourseLesson,
);

export default router;
