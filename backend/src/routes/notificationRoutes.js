import { Router } from "express";
import {
  createNotification,
  deleteNotification,
  getMyNotifications,
  getNotifications,
  markNotificationRead,
} from "../controllers/notificationController.js";
import { allowRoles, protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);
router.get("/my", getMyNotifications);
router.get("/", allowRoles("admin", "teacher"), getNotifications);
router.post("/", allowRoles("admin", "teacher"), createNotification);
router.patch("/:id/read", allowRoles("student"), markNotificationRead);
router.delete("/:id", allowRoles("admin"), deleteNotification);

export default router;
