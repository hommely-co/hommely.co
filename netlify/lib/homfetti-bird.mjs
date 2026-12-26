// Sign-in codes sent and checked by Bird Verify. On when BIRD_API_KEY is set in Netlify (a key with only the
// "verify: write" permission). Bird makes the code, emails it from "Bird Verify" and says if it's right; no domain needed.
import { HttpError } from "./homfetti-core.mjs";
const key = () => (process.env.BIRD_API_KEY || "").replace(/[\s"']/g, "");
export const birdOn = () => !!key();
export const birdDay = () => Number(process.env.HOMFETTI_BIRD_DAILY) || 45; // Bird's free plan stops at 50 emails a day

async function call(path, body) {
  const region = /^bk_(us1|eu1)_/.exec(key())?.[1] || "us1";
  let r;
  try {
    r = await fetch(`https://${region}.platform.bird.com/v1/verify/verifications${path}`, {
      method: "POST", headers: { authorization: "Bearer " + key(), "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(9000),
    });
  } catch { throw new HttpError(502, "The email service didn't answer. Please try again."); }
  if (r.ok) return r.json();
  if (r.status === 404 && path === "/check") return { success: false, reason: "expired" };
  console.error("homfetti bird", r.status, (await r.text()).slice(0, 300).replace(/[^\s"@]+@[^\s"]+/g, "(email)"));
  if (r.status === 429) throw new HttpError(429, "Too many codes for now. Please wait a while and try again.");
  if (r.status === 401 || r.status === 403) throw new HttpError(503, "The email key isn't working yet. (For the site owner: check BIRD_API_KEY and its verify permission, code " + r.status + ".)");
  if (r.status === 402) throw new HttpError(503, "Sign-in is paused right now. You can still join and play without it. (For the site owner: check the balance in Bird.)");
  if (r.status === 422 && path !== "/check") throw new HttpError(400, "We couldn't send a code to that email. Check it and try again.");
  throw new HttpError(502, "The email service had a problem. Please try again. (Code " + r.status + ")");
}
export async function birdSend(email) {
  const v = await call("", { to: { email }, options: { code_length: 6, channels: ["email"] } });
  if (v.status === "failed") throw new HttpError(502, "We couldn't send the email. Please try again later.");
}
// "ok", "wrong" or "expired"
export async function birdCheck(email, code) {
  const digits = String(code ?? "").replace(/\D/g, "");
  if (digits.length !== 6) return "wrong";
  const r = await call("/check", { to: { email }, code: digits });
  return r.success === true ? "ok" : r.reason === "incorrect_code" ? "wrong" : "expired";
}
