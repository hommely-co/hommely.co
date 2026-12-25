// "My voice": letters read by the site owner's own cloned voice (ElevenLabs). Off until both are set in Netlify:
//   ELEVENLABS_API_KEY   and   HOMFETTI_VOICE_CODE, the secret words that let a phone use the voice.
// Optional: ELEVENLABS_VOICE_ID (otherwise the newest cloned voice on the account), HOMFETTI_VOICE_NAME, HOMFETTI_VOICE_MONTHLY.
import { HttpError, hash } from "./homfetti-core.mjs";
const env = (k) => (process.env[k] || "").trim().replace(/^["']|["']$/g, "");
export const ready = () => !!(env("ELEVENLABS_API_KEY") && env("HOMFETTI_VOICE_CODE").length >= 6);
export const voiceName = () => env("HOMFETTI_VOICE_NAME") || "My voice";
export const monthly = () => Number(env("HOMFETTI_VOICE_MONTHLY")) || 28000;
const same = (v) => String(v || "").trim().toLowerCase().replace(/\s+/g, " ");
export const codeOk = (code) => ready() && hash("voice:" + same(code)) === hash("voice:" + same(env("HOMFETTI_VOICE_CODE")));
export const cleanText = (t) => { const s = typeof t === "string" ? t.replace(/\s+/g, " ").trim() : ""; if (!s || s.length > 800) throw new HttpError(400, "That part can't be read aloud."); return s; };

const API = "https://api.elevenlabs.io";
let found = "";
async function call(path, init = {}) {
  let r;
  try { r = await fetch(API + path, { ...init, headers: { "xi-api-key": env("ELEVENLABS_API_KEY"), "content-type": "application/json" } }); }
  catch { throw new HttpError(502, "The voice service didn't answer. Please try again."); }
  if (r.ok) return r;
  const why = (await r.text()).slice(0, 300);
  console.error("homfetti voice", r.status, why);
  if (/quota|credit/i.test(why)) throw new HttpError(503, "The voice has used up this month's reading time.");
  if (r.status === 401 || r.status === 403) throw new HttpError(503, "The voice key isn't working yet. (For the site owner: check ELEVENLABS_API_KEY and its permissions, code " + r.status + ".)");
  throw new HttpError(502, "The voice service had a problem. Please try again. (Code " + r.status + ")");
}
export async function voiceId() {
  if (env("ELEVENLABS_VOICE_ID")) return env("ELEVENLABS_VOICE_ID");
  if (found) return found;
  const j = await (await call("/v2/voices?category=cloned&page_size=10&sort=created_at_unix&sort_direction=desc")).json();
  if (!j.voices?.length) throw new HttpError(503, "There's no cloned voice on the ElevenLabs account yet.");
  return (found = j.voices[0].voice_id);
}
export async function read(text, voice) {
  const r = await call(`/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_64`, {
    method: "POST",
    // Calm and close to the real voice: steady, but not flat.
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.5, similarity_boost: 0.85, style: 0.15, use_speaker_boost: true, speed: 0.95 } }),
  });
  return r.arrayBuffer();
}
