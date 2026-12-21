// Quick checks for Homfetti's rules: node scripts/homfetti-test.mjs
import assert from "node:assert/strict";
import { createGroup, joinGroup, act, view, auth, drawNames } from "../netlify/lib/homfetti-core.mjs";

// Draw: always valid, respects couples
for (let t = 0; t < 300; t++) {
  const people = ["a", "b", "c", "d", "e", "f"];
  const ex = [["a", "b"], ["c", "d"]];
  const p = drawNames(people, ex);
  assert.ok(p);
  assert.deepEqual(new Set(Object.values(p)).size, 6);
  for (const g of people) { assert.notEqual(p[g], g); }
  assert.notEqual(p.a, "b"); assert.notEqual(p.b, "a"); assert.notEqual(p.c, "d"); assert.notEqual(p.d, "c");
}
assert.equal(drawNames(["a", "b", "c"], [["a", "b"], ["b", "c"]]), null);

const { group, memberId: org, key: orgKey } = createGroup({ type: "secret-santa", name: "Family Santa", organizer: "Pilar", budget: 30 });
const ids = { Pilar: org };
for (const n of ["Ana", "Luis", "Sofi"]) ids[n] = joinGroup(group, { name: n }).memberId;
assert.throws(() => joinGroup(group, { name: "ana" }));
const me = (n) => group.members.find((m) => m.id === ids[n]);

// Wishlist + hidden purchase
const { itemId } = act(group, me("Ana"), { action: "addItem", title: "Smeg kettle", price: 120, url: "smeg.com" });
act(group, me("Luis"), { action: "claim", itemId });
const anaView = view(group, me("Ana"));
assert.equal(anaView.items[0].taken, undefined, "owner must not see it was bought");
assert.equal(view(group, me("Sofi")).items[0].taken, 1);
assert.throws(() => act(group, me("Ana"), { action: "claim", itemId }));
// Secret idea added for Ana by Sofi is hidden from Ana
act(group, me("Sofi"), { action: "addItem", ownerId: ids.Ana, title: "Surprise spa day", kind: "experience" });
assert.equal(view(group, me("Ana")).items.length, 1);
assert.equal(view(group, me("Luis")).items.length, 2);

// Kids
const kid = act(group, me("Ana"), { action: "addKid", name: "Tomás", inDraw: true });
act(group, me("Ana"), { action: "addItem", ownerId: kid.memberId, title: "LEGO set" });
assert.throws(() => act(group, me("Luis"), { action: "rsvp", memberId: kid.memberId, rsvp: "no" }));

// Draw with couple rule
assert.throws(() => act(group, me("Ana"), { action: "draw" }));
act(group, me("Pilar"), { action: "setExclusions", exclusions: [[ids.Ana, ids.Luis]] });
act(group, me("Pilar"), { action: "draw" });
const v = view(group, me("Luis"));
assert.equal(Object.keys(v.giftees).length, 1);
assert.notEqual(v.giftees[ids.Luis], ids.Ana);
assert.equal(view(group, me("Pilar")).giftees[ids.Ana], undefined, "organizer can't peek");
// Parent sees own and kid's giftee
assert.equal(Object.keys(view(group, me("Ana")).giftees).length, 2);

// Anonymous question
act(group, me("Luis"), { action: "ask", q: "Favourite colour?" });
const target = group.draw.pairs[ids.Luis];
const tv = view(group, group.members.find((m) => m.id === target));
const q = tv.questions.find((x) => !x.mineAsked);
assert.ok(q); assert.equal(q.asker, null);

// Auth
assert.throws(() => auth(group, ids.Ana, "wrong"));
assert.equal(auth(group, org, orgKey).name, "Pilar");
console.log("homfetti: all checks passed");

// White elephant order + questionnaire
const we = createGroup({ type: "white-elephant", name: "Office swap", organizer: "Boss" });
for (const n of ["A", "B", "C"]) joinGroup(we.group, { name: n });
act(we.group, we.group.members[0], { action: "drawOrder" });
assert.equal(we.group.order.ids.length, 4);
act(we.group, we.group.members[1], { action: "about", about: { likes: "tea", sizes: "M" } });
assert.equal(view(we.group, we.group.members[2]).members[1].about.likes, "tea");
console.log("homfetti: white elephant + questionnaire ok");
