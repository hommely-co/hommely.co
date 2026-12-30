// Makes the videos of Together, Anywhere, /api/homfetti-together-work: POST { id, job, sig }. A background function: it answers at
// once and works for up to 15 minutes. It's started by the browser that needs it, and by the sweeper if that browser is gone.
import { randomUUID } from "node:crypto";
import * as S from "../lib/homfetti-together-store.mjs";
import { work } from "../lib/homfetti-film.mjs";
export const config = { path: "/api/homfetti-together-work", method: "POST", background: true };
export default async (req, context) => {
  const body = await req.json().catch(() => ({})), s = S.vault(S.sideOf(context)), b = await S.load(s, body.id);
  if (!b || typeof body.job !== "string" || body.sig !== S.jobSig(b, body.job)) return;
  const end = await work(s, b.id, body.job, randomUUID());
  // A long film goes on in a fresh copy. If this call can't get through, the organizer's page or the sweeper starts it.
  if (end === "more") try { await fetch(new URL(config.path, req.url), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) }); } catch { /* they will */ }
};
