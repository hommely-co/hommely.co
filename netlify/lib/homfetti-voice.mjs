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

// One sentence by the premium narrator, as 16-bit sound, 24,000 a second (the story voice adds the pauses).
export async function narrate(text, voice) {
  const r = await call(`/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=pcm_24000`, {
    method: "POST", body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 0.95 } }),
  });
  const b = await r.arrayBuffer(); return new Int16Array(b.slice(0, b.byteLength - (b.byteLength % 2)));
}

// One sentence by Google's warm narrator (Chirp 3 HD), as 16-bit sound, 24,000 a second. HOMFETTI_GOOGLE_VOICE changes who reads.
export const warm = () => (env("GOOGLE_TTS_KEY") ? env("HOMFETTI_GOOGLE_VOICE").replace(/[^A-Za-z]/g, "") || "Sulafat" : "");
export const WARM_MAN = "Algieba";
export async function narrateWarm(text, lang, voice = warm(), speakingRate = 0.95) {
  const languageCode = LOCALE[lang] || LOCALE.en, b = Buffer.from(await google(text, languageCode, voice, { audioEncoding: "LINEAR16", sampleRateHertz: 24000, speakingRate: Math.round(speakingRate * 100) / 100 }));
  let at = b.toString("latin1", 0, 4) === "RIFF" ? 12 : -1, end = b.length; // skip the file header
  while (at >= 0 && at + 8 <= b.length) { const size = b.readUInt32LE(at + 4); if (b.toString("latin1", at, at + 4) === "data") { at += 8; end = Math.min(b.length, at + size); break; } at += 8 + size + (size % 2); }
  if (at < 0) at = 0;
  const n = (end - at) >> 1, out = new Int16Array(Math.max(0, n)); for (let i = 0; i < n; i++) out[i] = b.readInt16LE(at + i * 2);
  return out;
}

// ---- Natural voices for the crew (Google Chirp 3 HD). On when GOOGLE_TTS_KEY is set. ----
// Stays below Google's free million characters a month unless HOMFETTI_GOOGLE_MONTHLY says otherwise.
export const natural = () => !!env("GOOGLE_TTS_KEY");
export const monthlyGoogle = () => Number(env("HOMFETTI_GOOGLE_MONTHLY")) || 900000;
const CREW = {
  pip: ["Sulafat", 0.9],        // warm: the storyteller
  flit: ["Leda", 0.96],         // young and light
  spark: ["Aoede", 1],          // breezy and cheerful
  woman: ["Vindemiatrix", 0.88], // gentle
  man: ["Algieba", 0.9],        // smooth and calm
};
const LOCALE = { en: "en-US", es: "es-US", fr: "fr-CA" };
export const crew = (as) => Object.hasOwn(CREW, String(as));
export const crewKey = (as, lang) => `google|${CREW[as].join("|")}|${LOCALE[lang] || LOCALE.en}`;
export async function readCrew(text, as, lang) {
  const [name, rate] = CREW[as], b = await google(text, LOCALE[lang] || LOCALE.en, name, { audioEncoding: "MP3", speakingRate: rate });
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
}
async function google(text, languageCode, name, audioConfig) {
  let r;
  try {
    r = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", {
      method: "POST", headers: { "x-goog-api-key": env("GOOGLE_TTS_KEY").replace(/\s/g, ""), "content-type": "application/json" },
      body: JSON.stringify({ input: { text }, voice: { languageCode, name: `${languageCode}-Chirp3-HD-${name}` }, audioConfig }),
    });
  } catch { throw new HttpError(502, "The voices didn't answer. Please try again."); }
  if (!r.ok) {
    const why = (await r.text()).slice(0, 400);
    console.error("homfetti google voice", r.status, why);
    if (r.status === 429) throw new HttpError(503, "The voices are very busy. Please try again in a minute.");
    if ([400, 401, 403].includes(r.status)) throw new HttpError(503, "The voices aren't ready yet. (For the site owner: check GOOGLE_TTS_KEY, billing, and that Cloud Text-to-Speech is turned on, code " + r.status + ".)");
    throw new HttpError(502, "The voices had a problem. Please try again. (Code " + r.status + ")");
  }
  const b = Buffer.from((await r.json()).audioContent || "", "base64");
  if (!b.length) throw new HttpError(502, "The voices had a problem. Please try again.");
  return b;
}
