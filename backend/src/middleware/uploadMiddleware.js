import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { ApiError } from "../utils/http.js";

export const materialsDirectory = fileURLToPath(
  new URL("../uploads/materials/", import.meta.url),
);
export const submissionsDirectory = fileURLToPath(
  new URL("../uploads/submissions/", import.meta.url),
);
fs.mkdirSync(materialsDirectory, { recursive: true });
fs.mkdirSync(submissionsDirectory, { recursive: true });

const allowedFiles = new Map([
  [".pdf", ["application/pdf"]],
  [".docx", ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"]],
  [".pptx", ["application/vnd.openxmlformats-officedocument.presentationml.presentation"]],
  [".jpg", ["image/jpeg"]],
  [".jpeg", ["image/jpeg"]],
  [".png", ["image/png"]],
  [".gif", ["image/gif"]],
  [".webp", ["image/webp"]],
  [".mp4", ["video/mp4"]],
]);

const storage = multer.diskStorage({
  destination: materialsDirectory,
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${randomUUID()}${extension}`);
  },
});

const submissionExtensions = new Map([
  ...allowedFiles,
  [".txt", ["text/plain"]],
  [".zip", ["application/zip", "application/x-zip-compressed"]],
]);

const submissionStorage = multer.diskStorage({
  destination: submissionsDirectory,
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${randomUUID()}${extension}`);
  },
});

export const uploadMaterial = multer({
  storage,
  limits: {
    files: 1,
    fileSize: 100 * 1024 * 1024,
    fields: 10,
  },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedMimeTypes = allowedFiles.get(extension);
    if (!allowedMimeTypes?.includes(file.mimetype)) {
      return callback(new ApiError(
        415,
        "Unsupported file. Upload PDF, DOCX, PPTX, JPG, PNG, GIF, WEBP, or MP4 files",
      ));
    }
    callback(null, true);
  },
});

export const uploadSubmission = multer({
  storage: submissionStorage,
  limits: {
    files: 1,
    fileSize: 50 * 1024 * 1024,
    fields: 10,
  },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedMimeTypes = submissionExtensions.get(extension);
    if (!allowedMimeTypes?.includes(file.mimetype)) {
      return callback(new ApiError(
        415,
        "Unsupported submission file. Upload PDF, DOCX, PPTX, image, MP4, TXT, or ZIP files",
      ));
    }
    callback(null, true);
  },
});
