import { Router } from "express";
import {
  createLesson,
  deleteLesson,
  deleteMaterial,
  getLessonById,
  getLessonMaterials,
  getLessonsByCourse,
  updateLesson,
  uploadLessonMaterial,
} from "../controllers/lessonController.js";
import { allowRoles, protect } from "../middleware/authMiddleware.js";
import { uploadMaterial } from "../middleware/uploadMiddleware.js";

const router = Router();

router.use(protect);
router.get("/course/:courseId", getLessonsByCourse);
router.post("/", allowRoles("admin", "teacher"), createLesson);
router.delete("/materials/:materialId", allowRoles("admin", "teacher"), deleteMaterial);
router.post(
  "/:lessonId/materials",
  allowRoles("admin", "teacher"),
  uploadMaterial.single("material"),
  uploadLessonMaterial,
);
router.get("/:lessonId/materials", getLessonMaterials);
router.get("/:id", getLessonById);
router.put("/:id", allowRoles("admin", "teacher"), updateLesson);
router.delete("/:id", allowRoles("admin", "teacher"), deleteLesson);

export default router;
