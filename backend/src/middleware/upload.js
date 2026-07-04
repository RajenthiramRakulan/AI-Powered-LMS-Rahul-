import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { ApiError } from "../utils/http.js";

export const uploadsDirectory = fileURLToPath(new URL("../uploads/", import.meta.url));
export const pdfUploadsDirectory = fileURLToPath(new URL("../uploads/pdf/", import.meta.url));
fs.mkdirSync(uploadsDirectory, { recursive: true });
fs.mkdirSync(pdfUploadsDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: pdfUploadsDirectory,
  filename: (_req, file, callback) => {
    callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
  },
});

export const uploadPdf = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (file.mimetype !== "application/pdf" || extension !== ".pdf") {
      return callback(new ApiError(415, "Only PDF files are supported"));
    }
    callback(null, true);
  },
});
