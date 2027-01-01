// Gmail / Outlook sign-in comes back here: GET /api/passport-oauth/callback?code=…&state=…
// The state was made for one signed-in account when they pressed Connect, and works once within 10 minutes.
import { finishAuth } from "../lib/passport-mail.mjs";
import { changeVault } from "../lib/passport-store.mjs";
export const config = { path: "/api/passport-oauth/callback" };
const back = (origin, q) => new Response(null, { status: 303, headers: { location: `${origin}/passport/#/settings?${q}`, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
export default async (req) => {
  const u = new URL(req.url), origin = u.origin;
  if (u.searchParams.get("error")) return back(origin, "email=declined");
  try {
    const r = await finishAuth(u.searchParams.get("state"), u.searchParams.get("code"), origin);
    await changeVault(r.acct, (v) => { v.profile.mail = { ...(v.profile.mail || {}), [r.provider]: { connectedAt: new Date().toISOString(), ongoing: false } }; v.audit = [...(v.audit || []), { at: new Date().toISOString(), op: "emailConnect", kind: r.provider, id: "" }].slice(-300); });
    return back(origin, "email=connected&p=" + r.provider);
  } catch (e) {
    console.error("passport-oauth", e?.status || "", e?.message === "expired" ? "expired" : "failed");
    return back(origin, "email=failed");
  }
};
