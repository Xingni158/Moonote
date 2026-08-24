import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const uploadsDir = path.resolve(process.cwd(), "server", "data", "uploads");

function ensureUploadsDir() {
  if (!existsSync(uploadsDir)) {
    mkdirSync(uploadsDir, { recursive: true });
  }
}

function sanitizeFilename(filename: string) {
  const base = filename.replace(/[^\w.-]+/g, "_");
  return base || `image-${Date.now()}.png`;
}

export function getUploadsDir() {
  ensureUploadsDir();
  return uploadsDir;
}

export function saveBase64Image(filename: string, base64: string) {
  ensureUploadsDir();
  const safeName = `${Date.now()}-${sanitizeFilename(filename)}`;
  const filePath = path.join(uploadsDir, safeName);
  const cleanBase64 = base64.replace(/^data:.+;base64,/, "");
  writeFileSync(filePath, Buffer.from(cleanBase64, "base64"));

  return {
    file_id: safeName,
    name: filename,
    url: `/uploads/${safeName}`
  };
}
