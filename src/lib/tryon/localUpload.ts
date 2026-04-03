import fs from "fs";
import path from "path";

/**
 * Local dev storage helper.
 * Writes files to /public/uploads so they are accessible via URL.
 *
 * NOTE: On serverless hosts (e.g. Vercel) local FS is ephemeral.
 * For production switch to R2/S3/Cloudinary.
 */
export async function saveToPublicUploads(opts: {
  file: File;
  folder: string; // e.g. "tryon/input"
  filenamePrefix?: string;
}): Promise<{ publicPath: string; absolutePath: string }> {
  const { file, folder, filenamePrefix } = opts;

  // Use Uint8Array to keep TS happy across DOM + Node typings.
  const bytes = new Uint8Array(await file.arrayBuffer());

  const safeFolder = folder.replace(/^\/+/, "").replace(/\.\./g, "");
  const uploadsRoot = path.join(process.cwd(), "public", "uploads", safeFolder);
  fs.mkdirSync(uploadsRoot, { recursive: true });

  const ext = (() => {
    const t = (file.type || "").toLowerCase();
    if (t.includes("png")) return ".png";
    if (t.includes("webp")) return ".webp";
    if (t.includes("jpeg") || t.includes("jpg")) return ".jpg";
    return ".bin";
  })();

  const base = `${filenamePrefix || "file"}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const filename = `${base}${ext}`;
  const abs = path.join(uploadsRoot, filename);
  fs.writeFileSync(abs, bytes);

  // Normalize Windows backslashes in the URL path.
  const publicPath = `/uploads/${safeFolder}/${filename}`.replace(/\\/g, "/");
  return { publicPath, absolutePath: abs };
}
