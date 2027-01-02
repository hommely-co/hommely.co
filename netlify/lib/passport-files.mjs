// Upload checks: only photos (JPEG, PNG, WebP, HEIC) and PDFs, by their actual bytes rather than their name.
// PDFs with scripts, launch actions or embedded files are refused. Files are never run or rendered on the server.
import { createHash } from "node:crypto";
import { HttpError } from "./passport-store.mjs";

export const MAX_BYTES = 4 * 1024 * 1024; // Netlify functions accept about 6 MB per request; photos are shrunk in the browser first.
export const MAX_FILES_PER_DAY = 300;

export function sniff(b) {
  if (b.length < 12) return "";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (b.subarray(4, 8).toString("latin1") === "ftyp" && /^(heic|heix|hevc|mif1|msf1)$/.test(b.subarray(8, 12).toString("latin1"))) return "image/heic";
  if (b.subarray(0, 1024).toString("latin1").includes("%PDF-")) return "application/pdf";
  return "";
}
const DANGER = /\/(JavaScript|JS|Launch|EmbeddedFile|RichMedia|XFA|OpenAction\s*<<[^>]*\/S\s*\/JavaScript)\b/;
export function checkFile(buf, { declared = "" } = {}) {
  const b = Buffer.from(buf);
  if (!b.length) throw new HttpError(400, "That file is empty.", "FILE_TYPE");
  if (b.length > MAX_BYTES) throw new HttpError(413, "That file is too big. The limit is 4 MB. Try a photo instead of a scan, or split the PDF.", "TOO_BIG");
  const mime = sniff(b);
  if (!mime) throw new HttpError(415, "Only photos (JPEG, PNG, WebP, HEIC) and PDF files can be added.");
  // Phones often mislabel photos (a WebP or HEIC called .jpg). What the bytes say counts, so a photo is still a photo.
  const photos = declared.startsWith("image/") && mime.startsWith("image/");
  if (declared && !photos && declared !== mime && !(declared === "image/jpg" && mime === "image/jpeg") && !(declared === "image/heif" && mime === "image/heic")) throw new HttpError(415, "That file isn't what its name says. Only photos and PDFs can be added.", "FILE_TYPE");
  let pages = 0;
  if (mime === "application/pdf") {
    const s = b.toString("latin1");
    if (DANGER.test(s)) throw new HttpError(415, "This PDF has scripts or embedded files, so it can't be added. Save it again as a plain PDF (Print → Save as PDF) and try again.", "FILE_UNSAFE");
    if (/\/Encrypt\b/.test(s)) throw new HttpError(415, "This PDF is password-protected. Save an unlocked copy and try again.", "FILE_UNSAFE");
    pages = (s.match(/\/Type\s*\/Page\b(?!s)/g) || []).length || 1;
  }
  return { mime, size: b.length, sha: createHash("sha256").update(b).digest("hex"), pages };
}
