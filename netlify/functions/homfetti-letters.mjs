// Homfetti letters API, /api/homfetti-letters
//   POST { op: start | seal | open | opened | react | status | delete }   PUT one photo or video piece   GET one back
// Netlify Blobs store "homfetti-letters": "lt/<id>" the letter, "lm/<id>/<part>" its media, "x/<day>/<id>" when to clean up.
import { HttpError, hash } from "../lib/homfetti-core.mjs";
import * as L from "../lib/homfetti-letters.mjs";
import * as V from "../lib/homfetti-voice.mjs";
import { storyOn } from "../lib/homfetti-story.mjs";
import { letterStore, names, wipe, read, change, count } from "../lib/homfetti-letter-store.mjs";

export const config = { path: "/api/homfetti-letters" };

const HEAD = { "cache-control": "no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEAD, "content-type": "application/json; charset=utf-8" } });

// The secret words, with few tries, so nobody can guess their way to someone's voice.
async function unlock(s, code, ip) {
  if (!V.ready()) throw new HttpError(503, "This voice isn't ready yet.");
  if (V.codeOk(code)) return;
  const d = L.day(Date.now());
  await change(s, `n/${d}/code/${hash("code:" + d + ip).slice(0, 24)}`, () => ({ n: 0 }), (c) => { if (++c.n > 8) throw new HttpError(429, "Too many tries. Please try again tomorrow."); });
  throw new HttpError(403, "Those aren't the right secret words.");
}

// Homfetti sends the letter's link itself, from homfettiletter@hommely.co, so it never depends on the sender's own email app.
// The recipient's address is used for this one email and never stored. Works once hommely.co is verified in Resend.
const FROM = () => process.env.HOMFETTI_LETTERS_FROM || "Homfetti <homfettiletter@hommely.co>";
const mailKey = () => (process.env.RESEND_API_KEY || process.env.RESEND_API_KEYS || "").replace(/[\s"']/g, "");
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const MAILW = {
  en: { s: "{from} sent you a letter on Homfetti", h: "A letter for you, {to}", p: "{from} made something special for you. Tap the envelope to open it.", b: "Open my letter", f: "You got this email because {from} typed your address into Homfetti. We don't keep it." },
  es: { s: "{from} te envió una carta en Homfetti", h: "Una carta para ti, {to}", p: "{from} preparó algo especial para ti. Toca el sobre para abrirla.", b: "Abrir mi carta", f: "Recibiste este correo porque {from} escribió tu dirección en Homfetti. No la guardamos." },
  fr: { s: "{from} t'a envoyé une lettre sur Homfetti", h: "Une lettre pour toi, {to}", p: "{from} a préparé quelque chose de spécial pour toi. Touche l'enveloppe pour l'ouvrir.", b: "Ouvrir ma lettre", f: "Tu reçois ce courriel parce que {from} a écrit ton adresse dans Homfetti. Nous ne la gardons pas." },
};
export function letterEmail(l, url) {
  const w = MAILW[l.lang] || MAILW.en, f = (t) => t.replace(/\{from\}/g, l.from).replace(/\{to\}/g, l.to);
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;background:#fffaf0;border-radius:16px;color:#2b2621"><p style="font-size:40px;margin:0;text-align:center">💌</p><h1 style="font-size:24px;text-align:center;margin:8px 0">${esc(f(w.h))}</h1><p style="font-size:16px;text-align:center">${esc(f(w.p))}</p><p style="text-align:center;margin:24px 0"><a href="${esc(url)}" style="background:#53379a;color:#fff;padding:14px 26px;border-radius:999px;text-decoration:none;font-weight:bold;font-size:16px">${esc(w.b)}</a></p><p style="font-size:13px;text-align:center;word-break:break-all"><a href="${esc(url)}" style="color:#53379a">${esc(url)}</a></p><p style="font-size:12px;color:#7a7068;text-align:center;margin-top:24px">${esc(f(w.f))}<br>Homfetti by Hommely · hommely.co</p></div>`;
  return { subject: f(w.s), html, text: `${f(w.h)}\n\n${f(w.p)}\n\n${w.b}: ${url}\n\n${f(w.f)}` };
}
export const okEmail = (v) => typeof v === "string" && v.length <= 200 && /^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(v.trim());
async function mailLetter(s, body, ip, origin) {
  const l = await read(s, body.id); L.canOwn(l, body.owner); L.canOpen(l, body.key);
  if (!okEmail(body.email)) throw new HttpError(400, "Please check the email address.");
  if (!mailKey() && !process.env.HOMFETTI_MEMORY) throw new HttpError(503, "Email sending isn't set up yet. Copy the link and send it yourself for now.");
  const d = L.day(Date.now());
  await change(s, `n/${d}/mail/${body.id}`, () => ({ n: 0 }), (c) => { if (++c.n > 5) throw new HttpError(429, "This letter has been emailed enough times today."); });
  await change(s, `n/${d}/mailip/${hash("mail:" + d + ip).slice(0, 24)}`, () => ({ n: 0 }), (c) => { if (++c.n > 20) throw new HttpError(429, "Too many emails today. Please try again tomorrow."); });
  await change(s, `n/${d}/mailall`, () => ({ n: 0 }), (c) => { if (++c.n > 400) throw new HttpError(429, "Homfetti has sent a lot of emails today. Please copy the link instead."); });
  const url = `${origin}/homfetti/#/l/${body.id}.${body.key}`, m = letterEmail(l, url);
  if (process.env.HOMFETTI_MEMORY) { console.log("letter email", url); return { ok: true }; }
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + mailKey(), "content-type": "application/json", "user-agent": "homfetti/1.0" },
    body: JSON.stringify({ from: FROM(), to: [body.email.trim()], subject: m.subject, html: m.html, text: m.text }) });
  if (!r.ok) {
    const why = (await r.text()).slice(0, 300); console.error("homfetti letter email", r.status, why);
    if (r.status === 403 || /domain|verify/i.test(why)) throw new HttpError(503, "Homfetti can't send emails yet (the hommely.co address is still being set up). Copy the link and send it yourself for now.");
    throw new HttpError(502, "We couldn't send the email. Please copy the link instead. (Code " + r.status + ")");
  }
  return { ok: true };
}

async function post(s, body, ip, origin) {
  switch (body.op) {
    case "start": {
      const now = Date.now(), d = L.day(now);
      await count(s, `n/${d}/ip/${hash("letters:" + d + ip).slice(0, 24)}`, L.LIMIT.perIpDay);
      await count(s, `n/${d}/all`, L.LIMIT.allDay);
      const { letter, key, owner } = L.newLetter(now);
      await s.setJSON("lt/" + letter.id, letter, { onlyIfNew: true });
      await s.setJSON(`x/${L.day(letter.exp + 864e5)}/${letter.id}`, 1);
      return { id: letter.id, key, owner };
    }
    case "voiceInfo": return { ready: V.ready(), name: V.ready() ? V.voiceName() : "", natural: V.natural(), story: storyOn() };
    case "voiceUnlock": { await unlock(s, body.code, ip); return { ok: true, name: V.voiceName() }; }
    case "speak": {
      // One line at a time. With id and owner it goes into the letter; without them it comes back to listen to first.
      const mine = body.as === "me", now = Date.now(), month = L.day(now).slice(0, 7);
      if (mine) await unlock(s, body.code, ip);
      else if (!V.natural() || !V.crew(body.as)) throw new HttpError(503, "This voice isn't ready yet.");
      let l = null;
      if (body.id) { l = await read(s, body.id); L.canOwn(l, body.owner); }
      await count(s, `n/${L.day(now)}/say/${body.id && L.isId(body.id) ? body.id : hash("say:" + L.day(now) + ip).slice(0, 24)}`, body.id ? 130 : 300);
      const text = V.cleanText(body.text), voice = mine ? await V.voiceId() : V.crewKey(body.as, body.lang), key = "tv/" + hash(voice + "|" + text);
      let mp3 = await s.get(key, { type: "arrayBuffer" });
      if (!mp3) {
        await change(s, (mine ? "nv/" : "nv/google/") + month, () => ({ n: 0 }), (c) => { if (c.n + text.length > (mine ? V.monthly() : V.monthlyGoogle())) throw new HttpError(429, "The voice has reached this month's limit."); c.n += text.length; });
        mp3 = mine ? await V.read(text, voice) : await V.readCrew(text, body.as, body.lang);
        await s.set(key, mp3); await s.setJSON(`y/${L.day(now + 3 * 864e5)}/${key.slice(3)}`, 1);
      }
      if (!body.id) return new Response(mp3, { headers: { ...HEAD, "content-type": "application/octet-stream" } });
      if (l.state !== "draft" || !Number.isInteger(body.n) || body.n < 0 || body.n > 98) throw new HttpError(400, "That part can't be added.");
      await s.set(`lm/${body.id}/a${body.n}`, mp3);
      return { ok: true };
    }
    case "seal": {
      L.canOwn(await read(s, body.id), body.owner);
      const have = await names(s, body.id);
      const exp = await change(s, "lt/" + body.id, null, (l) => L.seal(l, body, have).exp);
      await s.setJSON(`x/${L.day(exp + 864e5)}/${body.id}`, 1);
      return { ok: true, exp };
    }
    case "open": { const l = await read(s, body.id); L.canOpen(l, body.key); return { letter: L.letterView(l) }; }
    case "opened": {
      const l = await read(s, body.id); L.canOpen(l, body.key);
      if (!l.opened) await change(s, "lt/" + body.id, null, (x) => { x.opened ||= Date.now(); });
      return { ok: true };
    }
    case "react": {
      if (!L.REACTIONS.includes(body.kind)) throw new HttpError(400, "Pick one.");
      L.canOpen(await read(s, body.id), body.key);
      await change(s, "lt/" + body.id, null, (x) => { x.reaction = body.kind; x.opened ||= Date.now(); });
      return { ok: true };
    }
    case "status": {
      const out = {};
      for (const q of (Array.isArray(body.letters) ? body.letters : []).slice(0, 40)) {
        const l = await read(s, q?.id);
        if (L.isId(q?.id)) out[q.id] = l && l.oh === hash(q.owner) && l.exp > Date.now() ? { opened: l.opened, reaction: l.reaction || null } : { gone: true };
      }
      return { letters: out };
    }
    case "mail": return mailLetter(s, body, ip, origin);
    case "delete": { L.canOwn(await read(s, body.id), body.owner); await wipe(s, body.id); return { ok: true }; }
    default: throw new HttpError(400, "Unknown request.");
  }
}

export default async (req, context) => {
  const s = letterStore();
  try {
    if (req.method === "POST") {
      const t = await req.text();
      if (t.length > 60000) throw new HttpError(413, "That's too much text.");
      let body; try { body = JSON.parse(t || "{}"); } catch { throw new HttpError(400, "Bad request."); }
      const origin = (context?.deploy?.context === "production" && process.env.URL ? process.env.URL : new URL(req.url).origin).replace(/\/$/, "");
      const out = await post(s, body, context?.ip || "local", origin);
      return out instanceof Response ? out : json(200, out);
    }
    const u = new URL(req.url), lid = u.searchParams.get("id"), part = u.searchParams.get("part"), secret = req.headers.get("x-letter-key") || "";
    const l = await read(s, lid);
    if (req.method === "PUT") {
      L.canOwn(l, secret);
      if (l.state !== "draft") throw new HttpError(400, "This letter is already sealed.");
      if (Number(req.headers.get("content-length") || 0) > L.LIMIT.partBytes) throw new HttpError(413, "That file is too big.");
      const buf = await req.arrayBuffer();
      L.checkPart(part, buf);
      await s.set(`lm/${lid}/${part}`, buf);
      return json(200, { ok: true });
    }
    if (req.method === "GET") {
      L.canOpen(l, secret);
      const buf = L.READABLE.test(part || "") ? await s.get(`lm/${lid}/${part}`, { type: "arrayBuffer" }) : null;
      if (!buf) throw new HttpError(404, "That piece of the letter is missing.");
      // Never as an image or video page: only the letter screen puts the pieces together.
      return new Response(buf, { headers: { ...HEAD, "content-type": "application/octet-stream" } });
    }
    return json(405, { error: "Not allowed." });
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.message });
    console.error("homfetti-letters", e);
    return json(500, { error: "Something went wrong on our side. Please try again." });
  }
};
