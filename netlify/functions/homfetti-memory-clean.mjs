// Once a day: delete family spaces whose time is up, with every photo, recording and video. Orders stay (they're the accounts).
import { day } from "../lib/homfetti-letters.mjs";
import { memoryStore, spaceOf, wipeSpace } from "../lib/homfetti-memory-store.mjs";
export const config = { schedule: "@daily" };
export default async () => {
  const today = day(Date.now());
  for (const side of ["", "-preview"]) {
    const s = memoryStore(side);
    for (const { key } of (await s.list({ prefix: "x/" })).blobs) {
      const [, d, id] = key.split("/"); if (d >= today) continue;
      const f = await spaceOf(s, id); if (f && f.exp < Date.now()) await wipeSpace(s, id);
      await s.delete(key);
    }
    for (const { key } of (await s.list({ prefix: "n/" })).blobs) if (key.split("/")[1] < today) await s.delete(key);
  }
};
