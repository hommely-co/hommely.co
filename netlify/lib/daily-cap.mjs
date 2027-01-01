// One shared daily total for a paid AI feature, counted safely when many people use it at once.
// take() returns true while there is room today (UTC), false once the total is reached. It throws if it can't count,
// so the caller can refuse rather than spend without a limit.
export const DAILY_TOTAL = 200;
export async function take(store, day, max = DAILY_TOTAL, tries = 12) {
  const key = "total/" + day;
  for (let i = 0; i < tries; i++) {
    const r = await store.getWithMetadata(key);
    const n = r ? Number(r.data) : 0;
    if (!Number.isFinite(n)) throw new Error("daily total unreadable");
    if (n >= max) return false;
    const w = await store.set(key, String(n + 1), r ? { onlyIfMatch: r.etag } : { onlyIfNew: true });
    if (w?.modified) return true;
    await new Promise((ok) => setTimeout(ok, 15 + Math.random() * 60));
  }
  throw new Error("daily total busy");
}
