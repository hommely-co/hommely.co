// Once a day: delete invitations whose time is up, with every reply, photo and recording. Orders stay (they're the accounts).
import { letterStore } from "../lib/homfetti-letter-store.mjs";
import { day } from "../lib/homfetti-letters.mjs";
import { STORES, inviteOf, wipeInvite } from "../lib/homfetti-invite-store.mjs";
export const config = { schedule: "@daily" };
export default async () => {
  const today = day(Date.now());
  for (const name of STORES) {
    const s = letterStore(name);
    for (const { key } of (await s.list({ prefix: "x/" })).blobs) {
      const [, d, id] = key.split("/"); if (d >= today) continue;
      const v = await inviteOf(s, id); if (v && v.exp < Date.now()) await wipeInvite(s, id);
      await s.delete(key);
    }
  }
};
