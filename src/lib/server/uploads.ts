import "server-only";
import { randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "@/lib/server/data-dir";
import { ApiError } from "@/lib/server/security";

// Pictures staff upload in the admin: category banners, sub-category cards
// and product photos. They're saved under uploads in DATA_DIR (.data/uploads
// locally, git-ignored; see data-dir.ts) and served from /uploads/<name>.
// PLACEHOLDER: a server's own disk only suits one server. Move these to
// object storage (S3, R2 or similar) with the database in weeks 3–9; the
// paths saved in the catalogue stay the same shape.

export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
export const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;
export const UPLOAD_NAME = /^[a-z0-9-]{8,80}\.(jpg|png|webp|avif)$/;

export const uploadTypes = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
} as const;
type Ext = keyof typeof uploadTypes;

// The file's own first bytes decide its type, never its name or the
// browser's word. SVG isn't accepted: it can carry scripts.
function sniff(bytes: Uint8Array): Ext | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(4, 8) === "ftyp" && /^avi[fs]$/.test(ascii(8, 12))) return "avif";
  return null;
}

const slugPart = (name: string) =>
  name
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "image";

export async function saveUpload(file: File): Promise<string> {
  if (file.size === 0) throw new ApiError(422, "empty", "That file is empty.", { file: ["Choose a picture"] });
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, "too_large", "Pictures can be up to 6 MB.", { file: ["Use a picture under 6 MB"] });
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = sniff(bytes);
  if (!ext) {
    throw new ApiError(415, "unsupported_type", "Upload a JPG, PNG, WebP or AVIF picture.", { file: ["Use a JPG, PNG, WebP or AVIF picture"] });
  }
  mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = `${slugPart(file.name)}-${randomBytes(5).toString("hex")}.${ext}`;
  writeFileSync(path.join(UPLOAD_DIR, name), bytes);
  return `/uploads/${name}`;
}

export function readUpload(name: string): { body: Buffer; type: string; size: number } | null {
  if (!UPLOAD_NAME.test(name)) return null;
  const file = path.join(UPLOAD_DIR, name);
  try {
    const { size } = statSync(file);
    const ext = name.split(".").pop() as Ext;
    return { body: readFileSync(file), type: uploadTypes[ext], size };
  } catch {
    return null;
  }
}

// A picture path saved on the catalogue must point at a file that exists:
// one of the site's own images or an upload
export function imageExists(src: string): boolean {
  if (src.includes("..")) return false;
  if (src.startsWith("/uploads/")) return readUploadStat(src.slice("/uploads/".length));
  if (!src.startsWith("/images/")) return false;
  try {
    return statSync(path.join(process.cwd(), "public", src)).isFile();
  } catch {
    return false;
  }
}

function readUploadStat(name: string) {
  if (!UPLOAD_NAME.test(name)) return false;
  try {
    return statSync(path.join(UPLOAD_DIR, name)).isFile();
  } catch {
    return false;
  }
}

// Pictures staff can pick instead of uploading: the site's own banners and
// photos, then the latest uploads
export function pictureLibrary(): { src: string; label: string }[] {
  const site = (folder: string, skip: RegExp = /^$/) => {
    try {
      return readdirSync(path.join(process.cwd(), "public", "images", folder))
        .filter((f) => /\.(webp|jpe?g|png|avif)$/.test(f) && !skip.test(f))
        .map((f) => ({ src: `/images/${folder}/${f}`, label: f.replace(/\.[a-z]+$/, "").replace(/-/g, " ") }));
    } catch {
      return [];
    }
  };
  let uploads: { src: string; label: string; at: number }[] = [];
  try {
    uploads = readdirSync(UPLOAD_DIR)
      .filter((f) => UPLOAD_NAME.test(f))
      .map((f) => ({ src: `/uploads/${f}`, label: f.replace(/-[0-9a-f]{10}\.[a-z]+$/, "").replace(/-/g, " "), at: statSync(path.join(UPLOAD_DIR, f)).mtimeMs }))
      .sort((a, b) => b.at - a.at)
      .slice(0, 24);
  } catch {
    uploads = [];
  }
  return [
    ...uploads.map(({ src, label }) => ({ src, label })),
    ...site("banners"),
    ...site("home", /^(avatar|customer|logo)-/),
    ...site("collections"),
  ];
}
