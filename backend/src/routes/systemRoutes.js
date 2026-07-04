import { Router } from "express";
import {
  getActivityLogs,
  getSystemReports,
  getSystemSettings,
  updateSystemSettings,
} from "../controllers/systemController.js";
import { allowRoles, protect } from "../middleware/authMiddleware.js";

const router = Router();
router.use(protect, allowRoles("super_admin"));
router.get("/reports", getSystemReports);
router.get("/activity-logs", getActivityLogs);
router.get("/settings", getSystemSettings);
router.put("/settings", updateSystemSettings);

export default router;
