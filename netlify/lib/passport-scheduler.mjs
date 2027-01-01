// Server-side reminder sending, run on a schedule by netlify/functions/passport-reminders.mjs, so reminders never depend
// on the app being open. Each occurrence is claimed ("sending") in the same write that checks nobody else claimed it,
// then sent with an idempotency key, then marked sent or failed. Failures retry with growing gaps, up to 4 tries.
import { dueOccurrences, markResult, nextDue } from "../../site/passport/lib/model.mjs";
import { findAmount, findOrder, sellerOf } from "../../site/passport/lib/match.mjs";
import { store, changeVault, setQueue } from "./passport-store.mjs";
import { sendReminder } from "./passport-notify.mjs";
import * as mail from "./passport-mail.mjs";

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

// Ongoing receipt importing, only for accounts that turned it on. New receipts become suggestions in the
// Passport inbox; nothing becomes a record until the person reviews it.
export async function runMailImport({ now = Date.now() } = {}) {
  const s = store(), report = { accounts: 0, found: 0 };
  for (const { key } of (await s.list({ prefix: "m/" })).blobs) {
    const [, acct, provider] = key.split("/");
    if (!/^[a-f0-9]{64}$/.test(acct || "") || !mail.PROVIDERS[provider] || !mail.configured(provider)) continue;
    report.accounts++;
    const after = new Date(now - 2 * 864e5).toISOString().slice(0, 10);
    let msgs = [];
    try { msgs = await mail.search(acct, provider, { gmail: "(receipt OR \"order confirmation\" OR invoice OR recibo OR factura OR \"confirmación de pedido\") newer_than:2d", outlook: "\"receipt OR invoice OR order\"", after }, 15); }
    catch (e) { console.error("passport import", provider, e?.code || e?.status || ""); continue; }
    await changeVault(acct, (v) => {
      v.inbox = v.inbox || [];
      for (const m of msgs) {
        if (v.inbox.some((x) => x.messageId === m.id) || v.document.some((d) => d.source?.messageId === m.id)) continue;
        const body = m.subject + "\n" + m.text, seller = sellerOf(m.from);
        if (!/receipt|order|invoice|recibo|pedido|factura/i.test(body)) continue;
        v.inbox.push({ id: Math.random().toString(36).slice(2, 12) + "aa", provider, messageId: m.id, subject: m.subject.slice(0, 200), seller: seller.name || seller.domain, date: m.date.slice(0, 10), amount: findAmount(body), orderNo: findOrder(body), attachment: m.attachments.find((a) => /pdf|image/.test(a.mime || "")) || null, found: new Date(now).toISOString() });
        report.found++;
      }
      v.inbox = v.inbox.slice(-100);
    });
  }
  return report;
}
