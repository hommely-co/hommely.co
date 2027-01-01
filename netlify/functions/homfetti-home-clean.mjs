// Once a day: delete voice collections whose time is up, with every recording, photo and video. Orders stay (they're the accounts).
import { letterStore } from "../lib/homfetti-letter-store.mjs";
import { day } from "../lib/homfetti-letters.mjs";
import { homeOf, wipeHome } from "../lib/homfetti-book-store.mjs";
export const config = { schedule: "@daily" };
export default async () => {
  const today = day(Date.now());
  for (const name of ["homfetti-books", "homfetti-books-preview"]) {
    const s = letterStore(name);
    for (const { key } of (await s.list({ prefix: "xh/" })).blobs) {
      const [, d, id] = key.split("/"); if (d >= today) continue;
      const h = await homeOf(s, id); if (h && h.exp < Date.now()) await wipeHome(s, id);
      await s.delete(key);
    }
  }
};
