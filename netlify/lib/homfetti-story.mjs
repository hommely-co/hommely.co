// "Story time": a storyteller voice that runs inside our own function. No key and no outside voice service.
// Kokoro-82M v1.0 (Apache-2.0) with ONNX Runtime; espeak-ng turns words into sounds. The files are downloaded once
// per running copy from the project's public release, and checked. Slow pace, with real pauses between sentences.
import fs from "node:fs/promises";
import { createWriteStream, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";
import path from "node:path";
import os from "node:os";
import { Worker, isMainThread } from "node:worker_threads";
import { warm, WARM_MAN, narrate, narrateWarm } from "./homfetti-voice.mjs";

export const storyOn = () => process.env.HOMFETTI_STORY !== "off";
export const storyMonthly = () => Number(process.env.HOMFETTI_STORY_MONTHLY) || 120000; // characters; about 30 of Netlify's credits
const HOW = { en: ["en-us", "af_heart", 0.92], es: ["es-419", "ef_dora", 0.92], fr: ["fr-fr", "ff_siwis", 0.92] };
// A second narrator, for whoever prefers it. French has only one.
const MAN = { en: ["en-us", "am_michael", 0.92], es: ["es-419", "em_alex", 0.92] };
const how = (lang, who) => (who === "man" && MAN[lang]) || HOW[lang] || HOW.en;
export const voices = (lang) => (!storyOn() ? [] : narrator() || (!warm() && !MAN[lang]) ? ["woman"] : ["woman", "man"]);
// A premium narrator instead, when the owner sets ELEVENLABS_API_KEY and HOMFETTI_STORY_VOICE (the id of any voice in that account).
export const narrator = () => (process.env.ELEVENLABS_API_KEY ? (process.env.HOMFETTI_STORY_VOICE || "").trim() : "");
export const storyKey = (lang, who) => "story6|" + (narrator() || (warm() && "google-" + (who === "man" ? WARM_MAN : warm()) + "-" + lang) || how(lang, who).join("|"));

// ---- Where to breathe ----
// "One night, ..." -> [{ text, pause }], pause in seconds after that part.
// The outside narrators get whole sentences: they breathe and rise by themselves.
export function breaths(text) {
  const most = narrator() || warm() ? 400 : 96;
  const out = [];
  if (/\n/.test(text)) { // a new paragraph gets a longer rest
    for (const p of text.split(/\n+/)) { const b = breaths(p); if (!b.length) continue; if (out.length) out.at(-1).pause = 1.5; out.push(...b); }
    return out;
  }
  for (const m of text.replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\u{1F1E6}-\u{1F1FF}]/gu, " ").replace(/\s+/g, " ").matchAll(/([^.!?…]+)([.!?…]*["”»')]*)\s*/g)) {
    const body = m[1].trim(), end = m[2]; if (!/[\p{L}\p{N}]/u.test(body)) continue;
    const parts = [], tone = mood(body + end); let rest = body;
    if (out.length && TURN.test(body)) out.at(-1).pause += 0.45; // a little silence before something happens
    for (;;) { // a long sentence is made in two parts, at a comma if there is one
      let cut = -1;
      if (rest.length <= most) break;
      for (const c of rest.matchAll(/[,;:]\s/g)) if (c.index >= 24 && c.index <= 90 && rest.length - c.index > 16) cut = c.index;
      if (cut < 0) { cut = rest.lastIndexOf(" ", 76); if (cut < 30) cut = Math.min(rest.length, 76); }
      const soft = /[,;:]/.test(rest[cut]);
      parts.push({ text: rest.slice(0, cut + (soft ? 1 : 0)).trim(), pause: soft ? 0.3 : 0.06, tone }); rest = rest.slice(cut + 1).trim();
      if (!rest) break;
    }
    if (rest) parts.push({ text: rest + (end.replace(/[^.!?…]/g, "").slice(0, 1) || "."), pause: /\.\.|…/.test(end) ? 1.35 : /!/.test(end) ? 0.85 : 1.05, tone });
    out.push(...parts);
  }
  if (out.length) out.at(-1).pause = 0.35;
  return out;
}

// ---- How to say it ----
// The words themselves say how a sentence feels. Only the pace and the colour of the voice change, never the words.
const TURN = /^(suddenly|and then|but then|then one|one day|that night|at last|finally|de repente|de pronto|y entonces|entonces|un d[ií]a|aquella noche|esa noche|por fin|soudain|tout [àa] coup|et puis|un jour|cette nuit|ce soir-l[àa]|enfin)(?![\p{L}])/iu;
const w = (list) => new RegExp("(?<![\\p{L}])(" + list + ")", "iu");
const TENDER = w("miss(ed|ing)? (you|him|her|them|my|our)|goodbye|farewell|passed away|died|tears?(?![\\p{L}])|cried|lonely|quiet|softly|whisper|lullaby|hugged|held (my|her|his) hand|remember|love|extrañ|adi[óo]s|despedi|muri|falleci|l[áa]grima|llor|silencio|susurr|bajito|despacito|abraz|record|recuerd|te quier|te am|amor|manqu|adieu|mort(?![\\p{L}])|larme|pleur|silence|chuchot|doucement|souvien|souvenir|je t.aim|amour|tendre");
const HAPPY = w("laugh|giggl|danc|cheer|jump|surprise|party|funny|silly|hooray|birthday|sang|singing|excited|happ(y|ily|iest)|delicious|play(ed|ing)|ran |ri[óo](?![\\p{L}])|re[íi]|risa|bail|salt|sorpresa|fiesta|divertid|cumplea|cant|feli[zc]|jug|corr|ri(re|ait|ons|aient)(?![\\p{L}])|dans(é|ait|er|ions)|saut|surprise|f[êe]te|dr[ôo]le|anniversaire|chant|heureu|joyeu|jou(é|ait|er|ions)|cour(u|ait|ions)");
export const mood = (s) => (TURN.test(s) || /\?["”»']*$/.test(s) ? "wonder" : TENDER.test(s) ? "tender" : HAPPY.test(s) || /!["”»']*$/.test(s) ? "happy" : "");
// pace, which second colour joins the voice (0 bright, 1 hushed), how high, how loud
const TONES = { happy: [1.07, 0, 1.05, 1.06], tender: [0.9, 1, 0.965, 0.82], wonder: [0.93, 1, 0.985, 0.88] };
// A little higher or lower without changing the pace: the sentence is made slower or faster by the same amount first.
function lift(x, r) {
  if (r === 1) return x; const out = new Float32Array(Math.floor((x.length - 1) / r));
  for (let i = 0; i < out.length; i++) { const p = i * r, k = Math.floor(p); out[i] = x[k] + (x[k + 1] - x[k]) * (p - k); }
  return out;
}
const COLOURS = { af_heart: [["af_bella", 0.45], ["af_nicole", 0.3]], am_michael: [["am_puck", 0.4], ["am_echo", 0.3]] };

// ---- Words to sounds, in the alphabet the voice learned ----
const ALPHA = new Map([..."$;:,.!?¡¿—…\"«»“” ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzɑɐɒæɓʙβɔɕçɗɖðʤəɘɚɛɜɝɞɟʄɡɠɢʛɦɧħɥʜɨɪʝɭɬɫɮʟɱɯɰŋɳɲɴøɵɸθœɶʘɹɺɾɻʀʁɽʂʃʈʧʉʊʋⱱʌɣɤʍχʎʏʑʐʒʔʡʕʢǀǁǂǃˈˌːˑʼʴʰʱʲʷˠˤ˞↓↑→↗↘'̩'ᵻ"].map((c, i) => [c, i]));
const J = "\u200d", PAIRS = [["a" + J + "ɪ", "I"], ["a" + J + "ʊ", "W"], ["e" + J + "ɪ", "A"], ["o" + J + "ʊ", "O"], ["ə" + J + "ʊ", "Q"], ["ɔ" + J + "ɪ", "Y"], ["d" + J + "ʒ", "ʤ"], ["t" + J + "ʃ", "ʧ"], ["ə" + J + "l", "ᵊl"]];
const EN = [["ʲ", ""], ["ɜːɹ", "ɜɹ"], ["ɜː", "ɜɹ"], ["ɚ", "əɹ"], ["ɪə", "iə"], ["ː", ""], ["ɾ", "T"], ["ʔ", "t"], ["ɐ", "ə"], ["ɬ", "l"], ["r", "ɹ"], ["x", "k"], ["ç", "k"], ["e", "A"], ["̃", ""]];
export async function sounds(text, lang) {
  const { default: Espeak } = await import("espeak-ng");
  // Clause by clause, because the marks inside a sentence are what make the voice rise, fall and rest.
  const some = text.replace(/\s+[-–—]+\s+|—/g, ", ").split(/(?<=[,;:])\s+/).filter((c) => /[\p{L}\p{N}]/u.test(c));
  if (some.length > 1) { const all = []; for (const c of some) { const one = await sounds(c, lang); if (all.length) all.push(16); all.push(...one); } return all.slice(0, 500); }
  const mark = /[,;:.!?…]$/.exec(text)?.[0] || "";
  const m = await Espeak({ arguments: ["--phonout", "o", "-q", "-b=1", "--ipa=3", "-v", how(lang)[0], " " + text.replace(/[<>&|]/g, " ")] });
  let p = m.FS.readFile("o", { encoding: "utf8" }).replace(/\([a-z-]+\)/g, "").replace(/\s+/g, " ").trim();
  p = p.replace(/\u0361/g, J).replace(/dʒ/g, "ʤ").replace(/tʃ/g, "ʧ");
  for (const [a, b] of PAIRS) p = p.replaceAll(a, b);
  if ((HOW[lang] || HOW.en) === HOW.en) for (const [a, b] of EN) p = p.replaceAll(a, b);
  p = p.replaceAll(J, "").replace(/-/g, "") + mark;
  return [...p].map((c) => ALPHA.get(c)).filter((n) => n !== undefined).slice(0, 500);
}

// ---- The voice ----
const BASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/";
const FILES = {
  model: ["kokoro-v1.0.fp16.onnx", "c1610a859f3bdea01107e73e50100685af38fff88f5cd8e5c56df109ec880204"],
  voices: ["voices-v1.0.bin", "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d"],
};
async function file([name, sum]) {
  const to = path.join(process.env.HOMFETTI_STORY_DIR || os.tmpdir(), name);
  if (existsSync(to)) return to;
  const r = await fetch(BASE + name, { signal: AbortSignal.timeout(40000) });
  if (!r.ok) throw new Error("story file " + name + " " + r.status);
  const h = createHash("sha256"), part = to + "." + process.pid + Math.random(), w = createWriteStream(part);
  for await (const c of r.body) { h.update(c); if (!w.write(c)) await new Promise((ok) => w.once("drain", ok)); }
  await new Promise((ok, no) => w.end((e) => (e ? no(e) : ok())));
  if (h.digest("hex") !== sum) { await fs.rm(part, { force: true }); throw new Error("story file " + name + " doesn't match"); }
  await fs.rename(part, to);
  return to;
}
// One voice out of the voices file (a zip of .npy tables).
async function table(name) {
  const f = await fs.open(await file(FILES.voices));
  try {
    const size = (await f.stat()).size, tail = Buffer.alloc(Math.min(size, 65557)); await f.read(tail, 0, tail.length, size - tail.length);
    const e = tail.lastIndexOf(Buffer.from("PK\x05\x06", "latin1")), dir = Buffer.alloc(tail.readUInt32LE(e + 12)); await f.read(dir, 0, dir.length, tail.readUInt32LE(e + 16));
    for (let at = 0; at < dir.length;) {
      const nl = dir.readUInt16LE(at + 28), n = dir.toString("utf8", at + 46, at + 46 + nl);
      if (n === name + ".npy") {
        const start = dir.readUInt32LE(at + 42), head = Buffer.alloc(30); await f.read(head, 0, 30, start);
        let raw = Buffer.alloc(dir.readUInt32LE(at + 20)); await f.read(raw, 0, raw.length, start + 30 + head.readUInt16LE(26) + head.readUInt16LE(28));
        if (dir.readUInt16LE(at + 10) === 8) raw = inflateRawSync(raw);
        const b = raw.subarray(raw[6] === 1 ? 10 + raw.readUInt16LE(8) : 12 + raw.readUInt32LE(8));
        return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
      }
      at += 46 + nl + dir.readUInt16LE(at + 30) + dir.readUInt16LE(at + 32);
    }
  } finally { await f.close(); }
  throw new Error("no voice " + name);
}
let engine = null; const tables = {};
// The engine works in its own thread. Loading it takes all of a small server's attention for many seconds, and on the
// main thread that would also freeze the timer that answers "ask again" before Netlify gives up (504).
const THREAD = `
const { parentPort, workerData: w } = require("node:worker_threads");
const ort = require("node:module").createRequire(w.from)("onnxruntime-node");
let s;
parentPort.on("message", async ({ n, ids, style, speed }) => {
  try {
    const out = (await s.run({
      [s.inputNames[0]]: new ort.Tensor("int64", BigInt64Array.from(ids, BigInt), [1, ids.length]),
      style: new ort.Tensor("float32", style, [1, 256]), speed: new ort.Tensor("float32", [speed], [1]),
    }))[s.outputNames[0]].data;
    parentPort.postMessage({ n, out: Float32Array.from(out) });
  } catch (e) { parentPort.postMessage({ n, error: String(e && e.message || e) }); }
});
// Small memory use matters more than speed here: the function has 1 GB.
ort.InferenceSession.create(w.model, { intraOpNumThreads: 1, interOpNumThreads: 1, enableCpuMemArena: false, enableMemPattern: false })
  .then((x) => { s = x; parentPort.postMessage({ ready: true }); }, (e) => { throw e; });
`;
async function wake() {
  if (!isMainThread) await import("onnxruntime-node"); // never runs here: Netlify packs the engine only if it sees its name in an import
  const model = await file(FILES.model);
  const t = new Worker(THREAD, { eval: true, workerData: { model, from: import.meta.url || path.join(process.cwd(), "x.js") } }), waiting = new Map(); let n = 0;
  await new Promise((ok, no) => {
    const fail = (e) => { engine = null; no(e); for (const w of waiting.values()) w.no(e); waiting.clear(); };
    t.on("error", fail); t.on("exit", (c) => fail(new Error("story voice stopped " + c)));
    t.on("message", (m) => {
      if (m.ready) return ok();
      const w = waiting.get(m.n); waiting.delete(m.n); if (!waiting.size) t.unref(); if (w) m.error ? w.no(new Error(m.error)) : w.ok(m.out);
    });
  });
  t.unref();
  return (ids, style, speed) => new Promise((ok, no) => { waiting.set(++n, { ok, no }); t.ref(); t.postMessage({ n, ids, style, speed }); });
}
// Everything downloaded and loaded, so the first sentence doesn't have to wait.
export async function ready() {
  if ((process.env.HOMFETTI_MEMORY && !process.env.HOMFETTI_STORY_DIR) || narrator() || warm()) return;
  engine ||= wake(); try { await engine; } catch (x) { engine = null; throw x; }
  await tell("Hello.", "en");
}
// One breath of the story as 16-bit sound, 24,000 a second.
export async function tell(text, lang, who, tone, calm) {
  if (process.env.HOMFETTI_MEMORY && !process.env.HOMFETTI_STORY_DIR) return new Int16Array(2400).map((_, i) => Math.sin(i / 9) * 8000); // tests
  if (narrator()) return narrate(text, narrator());
  if (warm()) return narrateWarm(text, lang, who === "man" ? WARM_MAN : warm(), 0.95 * (1 + ((TONES[tone]?.[0] || 1) - 1) * (calm ? 0.5 : 1))); // a wrong key shows its message, instead of quietly mixing two voices
  engine ||= wake(); let e; try { e = await engine; } catch (x) { engine = null; throw x; }
  const [, voice, speed] = how(lang, who), t = (tables[voice] ||= await table(voice)), ids = await sounds(text, lang);
  if (!ids.length) return new Int16Array(0);
  const row = Math.min(ids.length, 509) * 256, style = t.slice(row, row + 256);
  const [fast, extra, high, loud] = (TONES[tone] || [1, 0, 1, 1]).map((v, n) => (n === 1 || !calm ? v : 1 + (v - 1) / 2)); // calm: half of every change
  const [second, share] = (TONES[tone] && COLOURS[voice]?.[extra]) || [];
  if (second) { const o = (tables[second] ||= await table(second)), k = calm ? share / 2 : share; for (let i = 0; i < 256; i++) style[i] = style[i] * (1 - k) + o[row + i] * k; }
  const out = lift(await e([0, ...ids, 0], style, speed * fast / high), high);
  let a = 0, b = out.length; while (a < b && Math.abs(out[a]) < 0.006) a++; while (b > a && Math.abs(out[b - 1]) < 0.006) b--;
  a = Math.max(0, a - 700); b = Math.min(out.length, b + 1600);
  const pcm = new Int16Array(b - a), fade = 500;
  for (let i = 0; i < pcm.length; i++) pcm[i] = Math.max(-1, Math.min(1, out[a + i] * loud * Math.min(1, i / fade, (pcm.length - 1 - i) / fade))) * 32000;
  return pcm;
}
// All the breaths, with their pauses, as one MP3.
export async function mp3(parts) {
  const { Mp3Encoder } = await import("@breezystack/lamejs");
  const n = parts.reduce((s, p) => s + p.pcm.length + Math.round(p.pause * 24000), 0), all = new Int16Array(n);
  let at = 0, top = 1; for (const p of parts) { all.set(p.pcm, at); at += p.pcm.length + Math.round(p.pause * 24000); }
  for (const v of all) top = Math.max(top, Math.abs(v));
  const gain = Math.min(2.5, 27000 / top), enc = new Mp3Encoder(1, 24000, 64), out = [];
  for (let i = 0; i < n; i++) all[i] = all[i] * gain;
  for (let i = 0; i < n; i += 1152) out.push(Buffer.from(enc.encodeBuffer(all.subarray(i, i + 1152))));
  out.push(Buffer.from(enc.flush()));
  const b = Buffer.concat(out); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
}
