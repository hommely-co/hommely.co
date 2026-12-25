// Once a day: delete letters (words, photos and videos) whose time is up, and old counters.
import { letterStore, wipe } from "../lib/homfetti-letter-store.mjs";
import { day } from "../lib/homfetti-letters.mjs";
export const config = { schedule: "@daily" };
export default async () => {
  const s = letterStore(), today = day(Date.now());
  for (const { key } of (await s.list({ prefix: "x/" })).blobs) {
    const [, d, id] = key.split("/");
    if (d >= today) continue;
    const l = (await s.getWithMetadata("lt/" + id, { type: "json" }))?.data;
    if (l && l.exp < Date.now()) await wipe(s, id);
    await s.delete(key);
  }
  for (const { key } of (await s.list({ prefix: "n/" })).blobs) if (key.split("/")[1] < today) await s.delete(key);
};
