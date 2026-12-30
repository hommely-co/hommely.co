// Once a day: delete what has run out (every photo, voice, video and word), files nobody finished sending, and old counters. Daily totals stay.
import * as S from "../lib/homfetti-together-store.mjs";
import { day } from "../lib/homfetti-letters.mjs";
export const config = { schedule: "@daily" };
export default async () => {
  const today = day(Date.now());
  for (const side of ["", "-preview"]) {
    const s = S.vault(side);
    for (const { key } of (await s.list({ prefix: "x/" })).blobs) { const [, d, id] = key.split("/"); if (d >= today) continue; const b = await S.load(s, id); if (b && b.exp < Date.now()) await S.wipe(s, id); await s.delete(key); }
    for (const { key } of (await s.list({ prefix: "n/" })).blobs) if (key.split("/")[1] < today) await s.delete(key);
  }
};
