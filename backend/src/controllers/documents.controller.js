import fs from "node:fs/promises";
import { extractPdfText } from "../services/pdf.service.js";
import { ApiError, asyncHandler } from "../utils/http.js";
import { validateUploadedFile } from "../utils/fileValidation.js";

export const extractDocument = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "A PDF file is required");

  try {
    await validateUploadedFile(req.file);
    const document = await extractPdfText(req.file.path);
    res.status(201).json({
      file: {
        name: req.file.filename,
        original_name: req.file.originalname,
        url: `/uploads/pdf/${req.file.filename}`,
        size: req.file.size,
      },
      pages: document.pages,
      text: document.text,
    });
  } catch (error) {
    await fs.unlink(req.file.path).catch(() => {});
    throw error;
  }
});
