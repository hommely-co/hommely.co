import { codeFrom, NOOK_IMG } from "./homfetti-account.mjs";
// Reminder emails, sent by the server on schedule (netlify/functions/passport-reminders.mjs), through Resend like Homfetti.
// Each send carries an idempotency key, so a retry after a timeout never sends the same reminder twice.
// The email says what and when, with a link back to the Passport. It never contains documents or policy details.
export const mailKey = () => (process.env.RESEND_API_KEY || process.env.RESEND_API_KEYS || "").replace(/[\s"']/g, "");
export const mailReady = () => !!mailKey() || !!process.env.HOMFETTI_MEMORY;
const FROM = () => codeFrom("passport");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const KIND = {
  en: { warranty: "Warranty ending", renewal: "Insurance renewal", return: "Return deadline", maintenance: "Maintenance due", appointment: "Appointment", claim: "Claim deadline", other: "Reminder" },
  es: { warranty: "Garantía por vencer", renewal: "Renovación del seguro", return: "Plazo de devolución", maintenance: "Mantenimiento pendiente", appointment: "Cita", claim: "Plazo del reclamo", other: "Recordatorio" },
};
export function reminderEmail(r, occ, site) {
  const es = r.lang === "es", k = KIND[es ? "es" : "en"][r.kind] || KIND.en.other;
  const when = occ.lead ? (es ? `en ${occ.lead} día${occ.lead === 1 ? "" : "s"} (${r.date})` : `in ${occ.lead} day${occ.lead === 1 ? "" : "s"} (${r.date})`) : (es ? `hoy (${r.date})` : `today (${r.date})`);
  const link = `${site.replace(/\/+$/, "")}/passport/#/reminders`;
  const src = r.kind === "claim" && r.deadlineSource ? (es ? `Fuente del plazo: ${r.deadlineSource}` : `Deadline source: ${r.deadlineSource}`) : "";
  const subject = `${k}: ${r.title || ""}`.slice(0, 140);
  const lines = [es ? "Hola:" : "Hi,", `${k}: ${r.title} — ${when}.`, src, es ? "Abre tu Home Passport para ver los detalles:" : "Open your Home Passport for the details:", link, "", es ? "Recibes este correo porque activaste recordatorios en Home Passport de Hommely. Puedes cambiarlos o desactivarlos en Recordatorios." : "You get this because you turned on reminders in Hommely's Home Passport. You can change or turn them off under Reminders."].filter((x) => x !== "");
  return { subject, text: lines.join("\n"), html: `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#2b2621;max-width:520px">${NOOK_IMG.replace("margin:0 auto 12px", "margin:0 0 12px")}${lines.map((l) => (l === link ? `<p><a href="${esc(link)}" style="color:#1d3b2f;font-weight:700">${esc(es ? "Abrir Home Passport" : "Open Home Passport")}</a></p>` : `<p>${esc(l)}</p>`)).join("")}</div>` };
}
export const sent = []; // local testing: what would have been sent
export async function sendReminder(to, r, occ, site) {
  const m = reminderEmail(r, occ, site);
  if (process.env.HOMFETTI_MEMORY) { if (process.env.PASSPORT_TEST_FAIL_SEND) return { ok: false, err: "test failure" }; sent.push({ to, key: occ.key, ...m }); return { ok: true }; }
  if (!mailKey()) return { ok: false, err: "email not configured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(10000),
      headers: { authorization: "Bearer " + mailKey(), "content-type": "application/json", "idempotency-key": occ.key.slice(0, 250), "user-agent": "hommely-passport/1.0" },
      body: JSON.stringify({ from: FROM(), to: [to], subject: m.subject, text: m.text, html: m.html }),
    });
    if (res.ok) return { ok: true };
    return { ok: false, err: "email service " + res.status };
  } catch (e) { return { ok: false, err: "email timeout" }; }
}
