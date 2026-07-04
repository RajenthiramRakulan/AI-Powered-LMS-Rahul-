import { Router } from "express";
import {
  createAssignment,
  deleteAssignment,
  deleteSubmission,
  getAssignmentById,
  getAssignmentSubmissions,
  getAssignments,
  getCourseAssignments,
  gradeSubmission,
  submitAssignment,
  updateAssignment,
} from "../controllers/assignmentController.js";
import { allowRoles, protect } from "../middleware/authMiddleware.js";
import { uploadSubmission } from "../middleware/uploadMiddleware.js";

const router = Router();

router.use(protect);
router.get("/course/:courseId", getCourseAssignments);
router.get("/", getAssignments);
router.post("/", allowRoles("teacher"), createAssignment);
router.put(
  "/submissions/:submissionId/grade",
  allowRoles("admin", "teacher"),
  gradeSubmission,
);
router.delete(
  "/submissions/:submissionId",
  allowRoles("admin"),
  deleteSubmission,
);
router.post(
  "/:id/submit",
  allowRoles("student"),
  uploadSubmission.single("assignment"),
  submitAssignment,
);
router.get("/:id/submissions", getAssignmentSubmissions);
router.get("/:id", getAssignmentById);
router.put("/:id", allowRoles("admin", "teacher"), updateAssignment);
router.delete("/:id", allowRoles("admin", "teacher"), deleteAssignment);

export default router;
