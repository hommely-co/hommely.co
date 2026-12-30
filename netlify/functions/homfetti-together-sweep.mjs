// Every ten minutes on the public site: starts again any video job that nobody is working on (a phone that closed, a copy that died).
import * as S from "../lib/homfetti-together-store.mjs";
export const config = { schedule: "*/10 * * * *" };
export default async (req, context) => {
  const s = S.vault(""), ids = [...new Set((await s.list({ prefix: "q/" })).blobs.map((x) => x.key.split("/")[1]))].slice(0, 20), home = context?.site?.url || process.env.URL || "https://hommely.co";
  for (const id of ids) {
    const b = await S.load(s, id); if (!b) { for (const { key } of (await s.list({ prefix: `q/${id}/` })).blobs) await s.delete(key); continue; }
    for (const j of (await S.idle(s, b)).slice(0, 4)) await fetch(home + "/api/homfetti-together-work", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(j), signal: AbortSignal.timeout(6000) }).catch(() => {});
  }
};
