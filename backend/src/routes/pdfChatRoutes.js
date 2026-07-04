import { Router } from "express";
import {
  askPdfQuestion,
  deletePdfDocument,
  getPdfDocumentById,
  getPdfDocuments,
  uploadPdfDocument,
} from "../controllers/pdfChatController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadPdf } from "../middleware/upload.js";

const router = Router();

router.use(protect);
router.post("/upload", uploadPdf.single("pdf"), uploadPdfDocument);
router.post("/ask", askPdfQuestion);
router.get("/documents", getPdfDocuments);
router.get("/documents/:id", getPdfDocumentById);
router.delete("/documents/:id", deletePdfDocument);

export default router;
