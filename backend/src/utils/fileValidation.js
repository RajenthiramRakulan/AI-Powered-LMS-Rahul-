import fs from "node:fs/promises";
import path from "node:path";
import { ApiError } from "./http.js";

function startsWith(buffer, signature) {
  return signature.every((byte, index) => buffer[index] === byte);
}

function isZip(buffer) {
  return startsWith(buffer, [0x50, 0x4b, 0x03, 0x04]) ||
    startsWith(buffer, [0x50, 0x4b, 0x05, 0x06]) ||
    startsWith(buffer, [0x50, 0x4b, 0x07, 0x08]);
}

export async function validateUploadedFile(file) {
  const handle = await fs.open(file.path, "r");
  const sample = Buffer.alloc(4096);
  let bytesRead;
  try {
    ({ bytesRead } = await handle.read(sample, 0, sample.length, 0));
  } finally {
    await handle.close();
  }

  const buffer = sample.subarray(0, bytesRead);
  const extension = path.extname(file.originalname).toLowerCase();
  const valid = {
    ".pdf": () => buffer.subarray(0, 5).toString("ascii") === "%PDF-",
    ".png": () => startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    ".jpg": () => startsWith(buffer, [0xff, 0xd8, 0xff]),
    ".jpeg": () => startsWith(buffer, [0xff, 0xd8, 0xff]),
    ".gif": () => ["GIF87a", "GIF89a"].includes(buffer.subarray(0, 6).toString("ascii")),
    ".webp": () => buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP",
    ".mp4": () => buffer.subarray(4, 8).toString("ascii") === "ftyp",
    ".docx": () => isZip(buffer),
    ".pptx": () => isZip(buffer),
    ".zip": () => isZip(buffer),
    ".txt": () => bytesRead > 0 && !buffer.includes(0),
  }[extension]?.() || false;

  if (!valid) {
    throw new ApiError(415, "File content does not match the selected file type");
  }
}
