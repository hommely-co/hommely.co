// Checks for photos, recordings and short videos that arrive in pieces. No storage code here.
//   p0..p7 photos   v0..v15 one recording   f0..f15 one short video   i0 a spoken introduction
import { HttpError } from "./homfetti-core.mjs";

export const MEDIA = { photos: 8, pieces: 16, photoBytes: 1.6e6, pieceBytes: 2.6e6 };
export const AUDIO = ["audio/mp4", "audio/mpeg", "audio/wav", "audio/webm"];
export const VIDEO = ["video/mp4", "video/quicktime", "video/webm"];
export const PIECE = /^(?:p[0-7]|i0|[vf](?:\d|1[0-5]))$/;
const no = (status, en, es) => Object.assign(new HttpError(status, en), { es });

// What a file really is, from its first bytes. The name and type a browser sends can say anything.
export function sniff(b) {
  const s = String.fromCharCode(...b.slice(0, 12));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (s.slice(4, 8) === "ftyp" || ["moov", "wide", "mdat", "free"].includes(s.slice(4, 8))) return "mp4";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "webm";
  if (s.slice(0, 4) === "RIFF" && s.slice(8, 12) === "WAVE") return "wav";
  if (s.slice(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return "mp3";
  return "";
}
const FITS = { p: ["jpeg"], v: ["mp4", "webm", "wav", "mp3"], i: ["mp3"], f: ["mp4", "webm"] };
export function checkPiece(name, bytes) {
  const b = new Uint8Array(bytes), k = String(name || "")[0];
  if (!PIECE.test(name || "")) throw no(400, "That file can't be added.", "Ese archivo no se puede agregar.");
  if (!b.length || b.length > (k === "p" ? MEDIA.photoBytes : MEDIA.pieceBytes)) throw no(413, "That file is too big.", "Ese archivo es demasiado grande.");
  if ((k === "p" || name.slice(1) === "0") && !FITS[k].includes(sniff(b))) throw no(400, k === "p" ? "That photo can't be used. Try another one." : k === "f" ? "That video can't be used. Try another one." : "That recording can't be used. Try another one, or record it here.", k === "p" ? "Esa foto no se puede usar. Prueba con otra." : k === "f" ? "Ese video no se puede usar. Prueba con otro." : "Esa grabación no se puede usar. Prueba con otra, o grábala aquí.");
}
