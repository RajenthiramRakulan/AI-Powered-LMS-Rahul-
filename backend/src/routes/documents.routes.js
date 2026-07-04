import { Router } from "express";
import { extractDocument } from "../controllers/documents.controller.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { uploadPdf } from "../middleware/upload.js";

const router = Router();
router.use(authenticate);
router.post("/extract", uploadPdf.single("document"), extractDocument);

export default router;
