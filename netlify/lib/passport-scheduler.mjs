// Server-side reminder sending, run on a schedule by netlify/functions/passport-reminders.mjs, so reminders never depend
// on the app being open. Each occurrence is claimed ("sending") in the same write that checks nobody else claimed it,
// then sent with an idempotency key, then marked sent or failed. Failures retry with growing gaps, up to 4 tries.
import { dueOccurrences, markResult, nextDue } from "../../site/passport/lib/model.mjs";
import { store, changeVault, setQueue } from "./passport-store.mjs";
import { sendReminder } from "./passport-notify.mjs";
import * as mail from "./passport-mail.mjs";
import { scanMailbox } from "./passport-api.mjs";

export async function runReminders({ now = Date.now(), site = process.env.URL || "https://hommely.co" } = {}) {
  const s = store(), report = { accounts: 0, sent: 0, failed: 0, retry: 0 };
  for (const { key } of (await s.list({ prefix: "q/" })).blobs) {
    const acct = key.slice(2);
    if (!/^[a-f0-9]{64}$/.test(acct)) continue;
    const q = await s.get(key, { type: "json" }).catch(() => null);
    if (!q?.next || Date.parse(q.next) > now) continue;
    report.accounts++;
    let claimed = [], profile;
    const r1 = await changeVault(acct, (v) => {
      profile = v.profile; claimed = [];
      for (const { r, o } of dueOccurrences(v, now)) { o.status = "sending"; o.lockedAt = new Date(now).toISOString(); claimed.push({ rid: r.id, key: o.key, r: { ...r, occ: undefined }, o: { ...o } }); }
    });
    const results = [];
    for (const c of claimed) {
      const wantsEmail = c.r.channels.includes("email") && profile.emailReminders && profile.notifyEmail;
      if (!wantsEmail) { results.push({ ...c, ok: true, via: "app" }); continue; }
      const res = await sendReminder(profile.notifyEmail, c.r, c.o, site);
      results.push({ ...c, ok: res.ok, err: res.err, via: "email" });
    }
    const r2 = await changeVault(acct, (v) => {
      for (const res of results) {
        const o = v.reminder.find((r) => r.id === res.rid)?.occ?.find((x) => x.key === res.key);
        if (!o || o.status !== "sending") continue; // the date changed meanwhile: the new occurrence stands
        markResult(o, res.ok, res.err, now); o.via = res.via; delete o.lockedAt;
        if (res.ok) report.sent++; else if (o.status === "failed") report.failed++; else report.retry++;
      }
    });
    await setQueue(acct, nextDue(r2.vault));
    void r1;
  }
  return report;
}

// Ongoing email checking, only for accounts that turned it on. New receipts, warranty emails and claim updates
// become suggestions in the Passport inbox; nothing becomes a record until the person reviews it.
export async function runMailImport() {
  const s = store(), report = { accounts: 0, found: 0 };
  for (const { key } of (await s.list({ prefix: "m/" })).blobs) {
    const [, acct, provider] = key.split("/");
    if (!/^[a-f0-9]{64}$/.test(acct || "") || !mail.PROVIDERS[provider] || !mail.configured(provider)) continue;
    report.accounts++;
    try { report.found += (await scanMailbox(acct, provider, 3, { perQuery: 6 })).added; }
    catch (e) { console.error("passport import", provider, e?.code || e?.status || ""); }
  }
  return report;
}
