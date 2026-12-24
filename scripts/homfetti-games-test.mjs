// Quick checks for the family games: node scripts/homfetti-games-test.mjs
import assert from "node:assert/strict";
import { createGroup, joinGroup, act } from "../netlify/lib/homfetti-core.mjs";
import { newPlay, playAct, playView, tick, newInk, inkAct, inkView } from "../netlify/lib/homfetti-games.mjs";
import { QUIZ, LIKELY, WROTE, WORDS } from "../netlify/lib/homfetti-decks.mjs";

for (const row of [...QUIZ.mix, ...QUIZ.holiday]) { assert.equal(row.length, 5, row[0]); assert.equal(new Set(row).size, 5, row[0]); }
for (const d of [LIKELY, WROTE, WORDS]) for (const l of Object.values(d)) assert.equal(new Set(l).size, l.length);

const { group } = createGroup({ type: "family", name: "Us", organizer: "Pilar" });
for (const n of ["Ana", "Luis", "Sofi"]) joinGroup(group, { name: n });
const [P, A, L, So] = group.members;
act(group, P, { action: "addKid", name: "Tomás" });
const all = [P, A, L, So];
let t = 1e12;
const open = (kind, who = all) => {
  const d = newPlay();
  playAct(d, group, who[0], { action: "open", kind }, t);
  for (const m of who.slice(1)) playAct(d, group, m, { action: "join" }, t);
  playAct(d, group, who[0], { action: "start" }, t);
  return d;
};
const see = (d, m) => playView(d, group, m, t).game;
const say = (d, m, b) => playAct(d, group, m, { turn: d.game.turn, ...b }, t);

// Quiz: nobody can see the right answer or others' picks before the reveal
{
  const d = open("quiz");
  t += 5000;
  assert.equal(see(d, A).right, undefined);
  const right = d.game.cur.right;
  say(d, A, { action: "answer", pick: right });
  say(d, A, { action: "answer", pick: (right + 1) % 4 }); // no second tries
  assert.equal(see(d, L).picks, undefined);
  t += 10000; say(d, L, { action: "answer", pick: right });
  say(d, So, { action: "answer", pick: (right + 1) % 4 });
  const turn = d.game.turn;
  t += 30000; assert.ok(tick(d, t)); assert.equal(d.game.phase, "reveal");
  const { pts } = d.game;
  assert.ok(pts[A.id] > pts[L.id] && pts[L.id] >= 100 && !pts[So.id] && !pts[P.id]);
  playAct(d, group, So, { action: "answer", turn, pick: right }, t); assert.ok(!pts[So.id], "late answers don't count");
  for (let i = 0; i < 40 && d.game.phase !== "done"; i++) { t += 40000; tick(d, t); }
  assert.equal(d.game.phase, "done");
  assert.equal(d.totals[A.id].wins, 1); assert.equal(d.totals[L.id].wins, 0);
  assert.throws(() => playAct(d, group, A, { action: "end", }, t));
}
// Most likely: kids without a phone can be voted for; matching the crowd scores
{
  const d = open("likely");
  const kid = group.members[4].id;
  assert.ok(see(d, A).people.some((p) => p.id === kid));
  assert.throws(() => say(d, A, { action: "answer", pick: "nobody" }));
  for (const m of [P, A, L]) say(d, m, { action: "answer", pick: kid });
  assert.equal(see(d, So).votes, undefined);
  say(d, So, { action: "answer", pick: A.id });
  assert.equal(d.game.phase, "reveal", "moves on when everyone voted");
  assert.deepEqual([d.game.pts[P.id], d.game.pts[So.id]], [100, undefined]);
}
// Who wrote that: authors stay secret until the reveal
{
  const d = open("wrote");
  for (const m of all) say(d, m, { action: "write", text: "Answer by someone " + m.id });
  assert.equal(d.game.phase, "guess");
  const author = all.find((m) => m.id === d.game.cur.author), others = all.filter((m) => m !== author);
  const v = see(d, others[0]);
  assert.equal(v.author, undefined); assert.ok(!v.people.some((p) => p.id === others[0].id)); assert.ok(see(d, author).isMine);
  say(d, others[0], { action: "answer", pick: author.id });
  say(d, others[1], { action: "answer", pick: others[0].id });
  say(d, others[2], { action: "answer", pick: others[0].id });
  assert.equal(d.game.phase, "reveal");
  assert.equal(d.game.pts[others[0].id], 100); assert.equal(d.game.pts[author.id], 50);
}
// Draw it: only the artist sees the word, guesses are forgiving, scores fall in order
{
  const d = open("draw", [P, A, L]);
  const artist = all.find((m) => m.id === d.game.cur.drawer), [x, y] = [P, A, L].filter((m) => m !== artist);
  assert.equal(see(d, x).options, undefined);
  d.game.cur.options[1] = "piñata";
  say(d, x, { action: "pick", pick: 1 }); assert.equal(d.game.phase, "pick");
  say(d, artist, { action: "pick", pick: 1 });
  assert.equal(see(d, x).word, undefined); assert.equal(see(d, x).hint, "______"); assert.equal(see(d, artist).word, "piñata");
  assert.deepEqual(say(d, x, { action: "guess", text: "pinatta" }), { close: true });
  t += 41000; tick(d, t); assert.equal(see(d, x).hint, "P_____");
  assert.deepEqual(say(d, x, { action: "guess", text: " Pinatas " }), { hit: true });
  assert.equal(see(d, y).word, undefined); assert.ok(!JSON.stringify(see(d, y)).toLowerCase().includes("pinatas"));
  say(d, y, { action: "guess", text: "a piñata" });
  assert.equal(d.game.phase, "reveal");
  assert.deepEqual([d.game.pts[x.id], d.game.pts[y.id], d.game.pts[artist.id]], [100, 80, 80]);
  assert.equal(d.game.rounds, 6);
  // the host leaves: someone else takes over; last one standing ends the game
  playAct(d, group, P, { action: "leave" }, t); assert.notEqual(d.game.hostId, P.id);
  playAct(d, group, A, { action: "leave" }, t); assert.equal(d.game.phase, "done");
}
// Not enough people, forgotten games
{
  const d = newPlay();
  playAct(d, group, P, { action: "open", kind: "wrote" }, t);
  assert.throws(() => playAct(d, group, P, { action: "start" }, t));
  assert.throws(() => playAct(d, group, A, { action: "open", kind: "quiz" }, t));
  t += 4 * 3600e3; assert.ok(tick(d, t)); assert.equal(d.game, null);
}
// The drawing: only new strokes travel, undo removes a whole line
{
  const ink = newInk("a:1");
  inkAct(ink, { strokes: [{ c: 1, w: 0, p: [1, 2, 3, 4] }, { c: 1, w: 0, p: [5, 6], k: 1 }, { c: 99, w: 9, p: [-5, 5000, 7] }] });
  assert.deepEqual(ink.strokes[2], { c: 7, w: 2, p: [0, 1000] });
  const v = inkView(ink, { key: "a:1", epoch: 0, n: 2 }); assert.equal(v.reset, false); assert.equal(v.strokes.length, 1);
  inkAct(ink, { undo: 1 }); inkAct(ink, { undo: 1 });
  assert.equal(ink.strokes.length, 0); assert.equal(ink.size, 0); assert.ok(inkView(ink, { key: "a:1", epoch: 0, n: 2 }).reset);
}
console.log("homfetti: family games ok");
