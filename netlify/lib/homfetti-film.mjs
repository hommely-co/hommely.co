// Makes videos with ffmpeg, in a background function: prepares each recording once (so it plays on every phone, and without the
// hidden location a phone writes in it), then builds the film part by part. Every finished part is kept, so a copy that dies
// halfway loses at most one part, and changing one message only makes that part again.
import { spawn } from "node:child_process";
import { mkdtemp, rm, open, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as T from "./homfetti-together.mjs";
import * as S from "./homfetti-together-store.mjs";

const ffmpeg = process.env.FFMPEG_BIN || createRequire(import.meta.url)("ffmpeg-static");
const { w: W, h: H } = T.FRAME;
export const BUDGET = 9 * 6e4; // of the 15 minutes a background function has; the rest of the film goes to a fresh copy
// Files come from strangers: only local files and only the formats we name, no access to our keys, and a time limit.
export function run(args, { ms = 5 * 6e4, beat } = {}) {
  return new Promise((ok, no) => {
    const p = spawn(ffmpeg, ["-hide_banner", "-nostdin", "-y", ...args], { env: { PATH: "/usr/bin:/bin" }, stdio: ["ignore", "ignore", "pipe"] });
    let log = "", late = false; const end = setTimeout(() => { late = true; p.kill("SIGKILL"); }, ms), tick = beat ? setInterval(() => beat().catch(() => p.kill("SIGKILL")), 45000) : null;
    p.stderr.on("data", (d) => { log = (log + d).slice(-12000); });
    p.on("error", (e) => { clearTimeout(end); clearInterval(tick); no(e); });
    p.on("close", (code, sig) => { clearTimeout(end); clearInterval(tick); code === 0 || args.length === LOOK ? ok(log) : no(Object.assign(new Error(late ? "too slow" : "ffmpeg " + (code ?? sig)), { log: args.join(" ").slice(0, 900) + "\n" + log.slice(-1500) })); });
  });
}
const LOOK = 6; // "what's in this file" always ends with an error, because it asks for no output
const input = (file, kind) => ["-protocol_whitelist", "file", "-f", kind, "-i", file];
export async function look(file, kind) {
  const log = await run(input(file, kind)), d = /Duration: (\d+):(\d+):([\d.]+)/.exec(log), v = /Stream #\S+.*?Video: (.*)/.exec(log);
  return { secs: d ? d[1] * 3600 + d[2] * 60 + Number(d[3]) : 0, video: !!v && !/attached pic/.test(v[1]), audio: /Stream #\S+.*?Audio: /.test(log), hdr: /arib-std-b67|smpte2084/.test(v?.[1] || "") };
}
async function fetchParts(s, id, names, file, beat) {
  const f = await open(file, "w"); try { let n = 0; for (const name of names) { const b = await s.get(`tm/${id}/${name}`, { type: "arrayBuffer" }); if (!b) throw new Error("missing " + name); await f.write(new Uint8Array(b)); if (beat && ++n % 20 === 0) await beat(); } } finally { await f.close(); }
}
const big = async (s, id, name) => (await S.files(s, id, name + "~")).sort((a, b) => a.split("~")[1] - b.split("~")[1]);
async function store(s, id, name, file) { // from the disk, piece by piece, never the whole file in memory
  const f = await open(file, "r"), size = (await f.stat()).size; let n = 0;
  try { for (let at = 0; at < size; at += S.PIECE) { const b = new Uint8Array(Math.min(S.PIECE, size - at)); await f.read(b, 0, b.length, at); await s.set(`tm/${id}/${name}~${n++}`, b.buffer); } } finally { await f.close(); }
  await S.drop(s, id, (await S.files(s, id, name + "~")).filter((x) => Number(x.split("~")[1]) >= n));
  return size;
}
const kindOfFile = async (file) => { const f = await open(file, "r"), b = new Uint8Array(16); try { await f.read(b, 0, 16, 0); } finally { await f.close(); } return T.kindOf(b); };
const X264 = ["-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", "30", "-g", "60"], AAC = ["-c:a", "aac", "-b:a", "112k", "-ar", "48000", "-ac", "2"];
const EVEN = "loudnorm=I=-17:TP=-2:LRA=11,aresample=48000"; // everyone speaks at the same volume
const sizeIn = (log) => { const m = [...log.matchAll(/Video: h264.*?, (\d{2,5})x(\d{2,5})/g)].pop(); return m ? [Number(m[1]), Number(m[2])] : [0, 0]; };

// ---- One recording ----
export async function prepare(s, id, job, me) {
  const dir = await mkdtemp(join(tmpdir(), "tg-")), beat = () => S.beat(s, id, job, me), t0 = Date.now();
  try {
    const b = await S.load(s, id), song = job === "song", p = song ? null : b?.pieces.find((x) => x.id === job);
    if (!b || (!song && !p)) return await S.endJob(s, id, job, me, "done");
    const raw = join(dir, "raw"), out = join(dir, "out.mp4"), thumb = join(dir, "t.jpg");
    const rawNames = song ? Array.from({ length: b.songRaw }, (_, n) => "songu" + n) : p.video ? Array.from({ length: p.video }, (_, n) => `${p.id}-u${n}`) : [`${p.id}-rawv`];
    await fetchParts(s, id, rawNames, raw, beat);
    const kind = await kindOfFile(raw), has = kind ? await look(raw, kind) : {}, film = !song && !!p.video, max = song ? 600 : film ? T.MAX.clipSecs : 90;
    if (film ? !has.video : !has.audio) { await fail(film ? "no picture in it" : "no sound in it"); return; }
    if (film) {
      const tone = has.hdr ? "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv," : "";
      const pic = `scale=${W}:${W}:force_original_aspect_ratio=decrease:force_divisible_by=2,${tone}fps=30,format=yuv420p,setsar=1`;
      const log = await run([...input(raw, kind), ...(has.audio ? [] : ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]), "-t", String(max), "-map", "0:v:0", "-map", has.audio ? "0:a:0" : "1:a:0", "-vf", pic, ...(has.audio ? ["-af", EVEN] : ["-shortest"]), ...X264, "-crf", "24", "-maxrate", "2200k", "-bufsize", "4400k", ...AAC, "-map_metadata", "-1", "-map_chapters", "-1", "-sn", "-dn", "-movflags", "+faststart", out], { ms: 12 * 6e4, beat });
      const done = await look(out, "mov"), [w, h] = sizeIn(log);
      await run(["-ss", String(Math.min(1, done.secs / 3)), ...input(out, "mov"), "-frames:v", "1", "-vf", "scale=640:640:force_original_aspect_ratio=decrease", "-q:v", "4", "-f", "mjpeg", thumb]);
      const size = await store(s, id, `${p.id}-clip`, out); await s.set(`tm/${id}/${p.id}-thumb`, new Uint8Array(await readFile(thumb)).buffer);
      await save({ secs: done.secs, size, wide: w, high: h });
    } else {
      await run([...input(raw, kind), "-t", String(max), "-map", "0:a:0", "-vn", ...(song ? [] : ["-af", EVEN]), ...AAC, "-map_metadata", "-1", "-movflags", "+faststart", "-f", "mp4", out], { ms: 8 * 6e4, beat });
      const done = await look(out, "mov"), size = await store(s, id, song ? "song" : `${p.id}-voice`, out); await save({ secs: done.secs, size });
    }
    async function save(x) {
      const kept = await S.alter(s, id, (b1) => { const q = song ? b1.song : b1.pieces.find((z) => z.id === job); if (!q) return false; b1.bytes = Math.max(0, b1.bytes - (q.bytes || 0) + x.size); Object.assign(q, { ...x, secs: Math.floor(x.secs * 10) / 10, bytes: x.size, prep: "done" }); return true; });
      await S.drop(s, id, kept ? rawNames : await S.files(s, id, job)); // the original goes: it can hold the place where it was filmed
      await S.endJob(s, id, job, me, "done"); await S.tally(s, { prepared: 1, stored: x.size / 1e6 });
    }
    async function fail(why) { await S.alter(s, id, (b1) => { const q = song ? b1.song : b1.pieces.find((z) => z.id === job); if (q) q.prep = "bad"; if (song) { b1.song = null; if (b1.tune === "own") b1.tune = "party"; } }); await S.drop(s, id, rawNames); await S.endJob(s, id, job, me, "bad", { why }); }
    return true;
  } finally { await rm(dir, { recursive: true, force: true }); await S.tally(s, { seconds: (Date.now() - t0) / 1000 }); }
}

// ---- The film ----
const ease = "(1-pow(1-min(max(t-0.2\\,0)/0.9\\,1)\\,3))"; // glides in and settles
export function segment(q, spec, f) { // the ffmpeg command for one part; f says where the files are
  const d = q.secs.toFixed(2), args = [], g = [], still = (file) => { args.push("-loop", "1", "-framerate", "30", "-t", d, "-protocol_whitelist", "file", "-f", "image2", "-i", file); return args.filter((x) => x === "-i").length - 1; };
  const bg = still(f.bg), bits = still(f.bits), art = still(f.art);
  g.push(`[${bg}:v]scale=${W}:${H},setsar=1,format=yuv420p[a0]`);
  // Confetti falls slowly behind everything: one tall picture that repeats.
  g.push(`[a0][${bits}:v]overlay=x=0:y='mod(t*34+${q.shift || 0}\\,${H})-${H}':eval=frame[a1]`);
  let last = "a1", sound = "";
  if (q.kind === "clip") {
    const [x, y, w, h] = q.box, n = args.filter((z) => z === "-i").length;
    args.push("-ss", String(q.cut[0]), "-t", d, "-protocol_whitelist", "file", "-f", "mov", "-i", f.media);
    g.push(`[${n}:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,setpts=PTS-STARTPTS[v]`, `[a1][v]overlay=${x}:${y}:eof_action=repeat[a2]`, `[a2][${art}:v]overlay=0:0[a3]`);
    last = "a3"; sound = `[${n}:a]asetpts=PTS-STARTPTS,`;
  } else {
    g.push(`[a1][${art}:v]overlay=x=0:y='46*(1-${ease})+3*sin(t*0.9)':eval=frame[a3]`); last = "a3";
    if (q.voice) { const n = args.filter((z) => z === "-i").length; args.push("-ss", String(q.cut[0]), "-t", String(q.cut[1] - q.cut[0]), "-protocol_whitelist", "file", "-f", "mov", "-i", f.media); sound = `[${n}:a]asetpts=PTS-STARTPTS,adelay=700:all=1,`; }
    if (q.top) { const n = still(f.top); g.push(`[a3][${n}:v]overlay=x=0:y='9*sin(t*2.6)':eval=frame[a4]`); last = "a4"; }
  }
  g.push(`[${last}]${q.kind === "open" ? "" : "fade=t=in:d=0.45,"}fade=t=out:st=${Math.max(0, q.secs - .45).toFixed(2)}:d=0.45,format=yuv420p[out]`);
  if (!sound) { const n = args.filter((z) => z === "-i").length; args.push("-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"); sound = `[${n}:a]`; }
  g.push(`${sound}apad,atrim=0:${d},afade=t=in:d=0.08,afade=t=out:st=${Math.max(0, q.secs - .3).toFixed(2)}:d=0.3,aresample=48000[snd]`);
  return [...args, "-filter_complex", g.join(";"), "-map", "[out]", "-map", "[snd]", "-t", d, ...X264, "-crf", "23", "-maxrate", "2400k", "-bufsize", "4800k", ...AAC, "-video_track_timescale", "15360", "-f", "mp4", f.out];
}
export async function film(s, id, me, now = Date.now) {
  const dir = await mkdtemp(join(tmpdir(), "tg-")), t0 = now(), beat = (more) => S.beat(s, id, "film", me, more), at = (n) => join(dir, n);
  try {
    const j = await S.jobOf(s, id, "film"), spec = j.spec, segs = spec.segs, onDisk = new Set();
    const still = async () => { const b = await S.load(s, id); return !!b && b.film?.state === "making" && b.film.v === j.v; };
    const need = async (name, from) => { if (!onDisk.has(name)) { await fetchParts(s, id, from, at(name)); onDisk.add(name); } return at(name); };
    const have = new Set((await S.files(s, id, "seg-")).map((x) => x.split("~")[0].slice(4)));
    for (let i = 0; i < segs.length; i++) {
      const q = segs[i];
      if (!have.has(q.key)) {
        if (now() - t0 > BUDGET) { await S.endJob(s, id, "film", me, "wait", { step: i, tries: 0 }); return "more"; }
        if (!(await still())) { await S.endJob(s, id, "film", me, "done"); return "gone"; }
        const media = q.piece && (q.kind === "clip" || q.voice) ? await need("m" + q.piece, await big(s, id, `${q.piece}-${q.kind === "clip" ? "clip" : "voice"}`)) : "";
        const f = { bg: await need("bg", ["art-" + spec.bg]), bits: await need("bits", ["art-" + spec.bits]), art: await need("a" + q.art, ["art-" + q.art]), top: q.top ? await need("a" + q.top, ["art-" + q.top]) : "", media, out: at("s" + i + ".mp4") };
        await run(segment({ ...q, shift: (i * 170) % H }, spec, f), { ms: 10 * 6e4, beat });
        await store(s, id, "seg-" + q.key, f.out); await rm(f.out); if (media) { await rm(media); onDisk.delete("m" + q.piece); }
        have.add(q.key);
      }
      await beat({ step: i + 1 });
    }
    if (now() - t0 > BUDGET) { await S.endJob(s, id, "film", me, "wait", { tries: 0 }); return "more"; }
    // Join the parts (mp4 parts: this ffmpeg build crashes on the sound of .ts ones). The music steps back whenever someone speaks.
    const list = []; for (let i = 0; i < segs.length; i++) { await fetchParts(s, id, await big(s, id, "seg-" + segs[i].key), at(`p${i}.mp4`)); list.push(`file 'p${i}.mp4'\nduration ${segs[i].secs.toFixed(2)}`); }
    await writeFile(at("list.txt"), list.join("\n")); await beat();
    const whole = at("whole.mp4"), out = spec.tune ? at("film.mp4") : whole, end = ["-map_metadata", "-1", "-movflags", "+faststart"];
    await run(["-protocol_whitelist", "file", "-f", "concat", "-i", at("list.txt"), "-c", "copy", ...end, whole], { ms: 5 * 6e4, beat });
    for (let i = 0; i < segs.length; i++) await rm(at(`p${i}.mp4`));
    if (spec.tune) {
      const tune = await need("tune", spec.tune === "song" ? await big(s, id, "song") : ["art-" + spec.tune]), total = segs.reduce((n, q) => n + q.secs, 0), same = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo";
      await run([...input(whole, "mov"), "-stream_loop", "-1", ...input(tune, await kindOfFile(tune)), "-filter_complex", `[0:a]${same},asplit[v1][v2];[1:a:0]${same},volume=0.42,afade=t=in:d=1.5,afade=t=out:st=${Math.max(0, total - 3).toFixed(2)}:d=3[m];[m][v1]sidechaincompress=threshold=0.02:ratio=10:attack=60:release=900[low];[v2][low]amix=inputs=2:duration=first:normalize=0[snd]`, "-map", "0:v", "-map", "[snd]", "-t", total.toFixed(2), "-c:v", "copy", ...AAC, ...end, out], { ms: 5 * 6e4, beat });
    }
    const done = await look(out, "mov"), size = await store(s, id, "film-" + j.v, out);
    const kept = await S.alter(s, id, (b) => { if (b.film?.state !== "making" || b.film.v !== j.v) return false; b.film = { ...b.film, state: "done", secs: Math.round(done.secs), size, at: Date.now() }; return true; });
    // Old films and parts that no longer belong to it go; the parts of this one stay, so a small change is quick.
    const keep = new Set(segs.map((q) => "seg-" + q.key)); await S.drop(s, id, (await S.files(s, id)).filter((n) => { const base = n.split("~")[0]; return (/^seg-/.test(base) && !keep.has(base)) || (/^film-/.test(base) && (!kept || base !== "film-" + j.v)); }));
    await S.endJob(s, id, "film", me, "done"); if (kept) await S.tally(s, { films: 1, filmed: done.secs, stored: size / 1e6 }); return "done";
  } finally { await rm(dir, { recursive: true, force: true }); await S.tally(s, { seconds: (now() - t0) / 1000 }); }
}
export async function work(s, id, job, me) {
  const j = await S.claim(s, id, job, me); if (!j) return "busy";
  const lost = async (why) => { await S.alter(s, id, (b) => { if (job === "film") { if (b.film?.state === "making") b.film = { ...b.film, state: "bad" }; } else if (job === "song") { b.song = null; if (b.tune === "own") b.tune = "party"; } else { const p = b.pieces.find((x) => x.id === job); if (p) p.prep = "bad"; } }).catch(() => {}); await s.delete(`q/${id}/${job}`); console.error("homfetti film gave up", job === "film" ? "film" : "recording", why || ""); };
  if (j.state === "bad") { await lost(j.why); return "bad"; }
  try { return job === "film" ? await film(s, id, me) : (await prepare(s, id, job, me), "done"); }
  catch (e) {
    if (e.lost) return "lost"; console.error("homfetti film", e.message, e.log || "");
    try { const last = j.tries >= S.TRIES; await S.endJob(s, id, job, me, last ? "bad" : "wait", { why: e.message }); if (last) await lost(e.message); return last ? "bad" : "again"; } catch { return "lost"; }
  }
}
