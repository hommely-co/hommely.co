// Once a day: delete books whose time is up (words, photos and voices) and old counters. Orders and daily totals stay.
import { letterStore } from "../lib/homfetti-letter-store.mjs";
import { day } from "../lib/homfetti-letters.mjs";
import { book, wipeBook } from "../lib/homfetti-book-store.mjs";
export const config = { schedule: "@daily" };
export default async () => {
  const today = day(Date.now());
  for (const name of ["homfetti-books", "homfetti-books-preview"]) {
    const s = letterStore(name);
    for (const { key } of (await s.list({ prefix: "x/" })).blobs) { const [, d, id] = key.split("/"); if (d >= today) continue; const b = await book(s, id); if (b && b.exp < Date.now()) await wipeBook(s, id); await s.delete(key); }
    for (const { key } of (await s.list({ prefix: "n/" })).blobs) if (key.split("/")[1] < today) await s.delete(key);
  }
};
