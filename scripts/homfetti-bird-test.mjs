// Quick checks for sign-in through Bird: node scripts/homfetti-bird-test.mjs
process.env.HOMFETTI_MEMORY = "1"; process.env.BIRD_API_KEY = ' "bk_eu1_test"\n'; process.env.HOMFETTI_BIRD_DAILY = "4";
import assert from "node:assert/strict";
const { default: api } = await import("../netlify/functions/homfetti.mjs");
let calls = [], next = null; console.error = () => {};
globalThis.fetch = async (u, o) => {
  const b = JSON.parse(o.body); calls.push([u, o.headers.authorization, b]);
  if (next) { const r = next; next = null; return new Response(JSON.stringify(r[1]), { status: r[0] }); }
  if (u.endsWith("/check")) return Response.json(b.code === "424242" ? { success: true } : { success: false, reason: "incorrect_code" });
  return Response.json({ id: "vrf_1", status: "pending" });
};
const post = async (b, ip = "1.1.1.1") => { const r = await api(new Request("http://l/", { method: "POST", body: JSON.stringify(b) }), { ip }); return { s: r.status, ...(await r.json()) }; };
assert.deepEqual(await post({ op: "signinInfo" }), { s: 200, ready: true, from: "Bird Verify" });
assert.equal((await post({ op: "signinCheck", email: "a@b.co", code: "424242" })).s, 400, "no code was asked for");
assert.equal(calls.length, 0);
assert.equal((await post({ op: "signinStart", email: " Ana@B.co " })).sent, true);
assert.equal(calls[0][0], "https://eu1.platform.bird.com/v1/verify/verifications"); assert.equal(calls[0][1], "Bearer bk_eu1_test"); assert.equal(calls[0][2].to.email, "ana@b.co");
assert.equal((await post({ op: "signinStart", email: "ana@b.co" })).s, 429, "half a minute between codes");
assert.match((await post({ op: "signinCheck", email: "ana@b.co", code: "111111" })).error, /isn't right/);
const G = { groupaaaaa: { memberId: "mem12345", key: "a".repeat(24), name: "G", seen: 1 } };
const ok = await post({ op: "signinCheck", email: "ANA@b.co", code: "424 242", groups: G }); assert.equal(ok.s, 200); assert.ok(ok.token && ok.groups.groupaaaaa);
assert.equal((await post({ op: "sync", acct: ok.acct, token: ok.token })).groups.groupaaaaa.name, "G", "signed in");
const n = calls.length; assert.equal((await post({ op: "signinCheck", email: "ana@b.co", code: "424242" })).s, 400, "works once"); assert.equal(calls.length, n);
await post({ op: "signinStart", email: "t@b.co" }); for (let i = 0; i < 5; i++) await post({ op: "signinCheck", email: "t@b.co", code: "111111" });
assert.equal((await post({ op: "signinCheck", email: "t@b.co", code: "424242" })).s, 400, "too many tries");
for (const [st, want] of [[401, 503], [402, 503], [422, 400], [429, 429], [500, 502]]) { process.env.HOMFETTI_BIRD_DAILY = "99"; next = [st, {}]; assert.equal((await post({ op: "signinStart", email: "e" + st + "@b.co" }, "2.2.2.2")).s, want); }
next = [200, { status: "failed" }]; assert.equal((await post({ op: "signinStart", email: "e401@b.co" }, "2.2.2.2")).s, 502, "can ask again after a failure");
await post({ op: "signinStart", email: "x@b.co" }, "3.3.3.3"); next = [404, {}]; assert.match((await post({ op: "signinCheck", email: "x@b.co", code: "424242" })).error, /no longer works/);
process.env.HOMFETTI_BIRD_DAILY = "1"; assert.equal((await post({ op: "signinStart", email: "y@b.co" }, "4.4.4.4")).s, 429, "daily limit");
console.log("homfetti: bird sign-in ok");
