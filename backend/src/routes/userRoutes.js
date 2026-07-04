import { Router } from "express";
import {
  createUser,
  deleteUser,
  getUserById,
  getUsers,
  updateUser,
  updateUserStatus,
} from "../controllers/userController.js";
import { allowRoles, protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect, allowRoles("admin"));
router.route("/")
  .get(getUsers)
  .post(createUser);
router.route("/:id")
  .get(getUserById)
  .put(updateUser)
  .delete(deleteUser);
router.patch("/:id/status", updateUserStatus);

export default router;
