import fs from "node:fs/promises";
import { PDFParse } from "pdf-parse";

export async function extractPdfText(filePath) {
  const data = await fs.readFile(filePath);
  const parser = new PDFParse({ data });

  try {
    const result = await parser.getText();
    return {
      pages: result.total,
      text: result.text.trim(),
    };
  } finally {
    await parser.destroy();
  }
}
