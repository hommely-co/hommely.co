// Quick checks for Homfetti's rules: node scripts/homfetti-test.mjs
import assert from "node:assert/strict";
import { createGroup, joinGroup, act, view, auth, drawNames, setPicture, checkPicture } from "../netlify/lib/homfetti-core.mjs";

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
// The invitation's look: chosen at the start, changed later by the organizer only, and playful for events that never chose
const ev = createGroup({ type: "wedding", name: "Ana & Leo", organizer: "Ana", look: "gold" }), evBoss = ev.group.members[0], evIn = joinGroup(ev.group, { name: "Guest" }).memberId, evGuest = ev.group.members.find((m) => m.id === evIn);
assert.equal(view(ev.group, evGuest).group.look, "gold"); act(ev.group, evBoss, { action: "editGroup", look: "navy" }); act(ev.group, evBoss, { action: "editGroup", look: "nope" }); assert.equal(ev.group.look, "navy"); assert.equal(ev.group.name, "Ana & Leo");
assert.throws(() => act(ev.group, evGuest, { action: "editGroup", look: "black" })); 
// An invitation of their own: cleaned colours, a picture only the organizer can set, and only the one in use is shown
act(ev.group, evBoss, { action: "editGroup", look: "upload" }); assert.equal(ev.group.look, "navy"); // no picture yet
act(ev.group, evBoss, { action: "editGroup", look: "own", own: { top: "Save the date", paper: "url(x)", ink: "#14213d", font: "evil", details: false } });
assert.deepEqual(view(ev.group, evGuest).group.own, { top: "Save the date", paper: "#ffffff", ink: "#14213d", font: "classic", frame: "line", side: "center", details: false });
assert.throws(() => setPicture(ev.group, evGuest, "upload", "p1")); assert.equal(setPicture(ev.group, evBoss, "upload", "p1"), ""); assert.equal(setPicture(ev.group, evBoss, "upload", "p2"), "p1");
assert.equal(view(ev.group, evGuest).group.pic, "p2"); assert.equal(view(ev.group, evGuest).group.own, undefined);
act(ev.group, evBoss, { action: "editGroup", look: "gold" }); assert.equal(view(ev.group, evBoss).group.pic, undefined); act(ev.group, evBoss, { action: "editGroup", look: "upload" }); assert.equal(view(ev.group, evGuest).group.pic, "p2");
assert.throws(() => checkPicture(new Uint8Array([0x3c, 0x73, 0x76, 0x67]))); checkPicture(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]));
assert.equal(createGroup({ type: "other", name: "X", organizer: "Ana", look: "own" }).group.own.paper, "#ffffff");
 delete ev.group.look; assert.equal(view(ev.group, evBoss).group.look, "playful");
const we = createGroup({ type: "white-elephant", name: "Office swap", organizer: "Boss" });
for (const n of ["A", "B", "C"]) joinGroup(we.group, { name: n });
act(we.group, we.group.members[0], { action: "drawOrder" });
assert.equal(we.group.order.ids.length, 4);
act(we.group, we.group.members[1], { action: "about", about: { likes: "tea", sizes: "M" } });
assert.equal(view(we.group, we.group.members[2]).members[1].about.likes, "tea");
console.log("homfetti: white elephant + questionnaire ok");

// Event updates and who brings what
{
  const { group: p, memberId: host } = createGroup({ type: "get-together", name: "Posada", organizer: "Esther" });
  const H = p.members[0];
  const gid = joinGroup(p, { name: "Ana" }).memberId;
  const guest = p.members.find((m) => m.id === gid);
  act(p, H, { action: "postUpdate", kind: "dress", text: "Wear something red!" });
  act(p, H, { action: "postUpdate", kind: "food", text: "Bring a dish to share." });
  assert.throws(() => act(p, guest, { action: "postUpdate", text: "hi" }));
  const gv = view(p, guest);
  assert.equal(gv.updates.length, 2);
  assert.equal(gv.updates[0].kind, "food", "newest first");
  const { bringId } = act(p, H, { action: "addBring", title: "Tamales", qty: 2 });
  act(p, guest, { action: "takeBring", bringId });
  assert.equal(view(p, H).bring[0].takers[0].name, "Ana");
  act(p, guest, { action: "addBring", title: "Ponche" });
  assert.equal(view(p, H).bring[1].takers[0].name, "Ana", "a guest's own offer counts as taken by them");
  act(p, guest, { action: "untakeBring", bringId });
  assert.equal(view(p, H).bring[0].takers.length, 0);
  assert.throws(() => act(p, guest, { action: "deleteBring", bringId }));
  // Old groups made before this feature still work
  delete p.updates; delete p.bring;
  assert.deepEqual(view(p, guest).updates, []);
  act(p, H, { action: "postUpdate", kind: "time", text: "Starts at 7 now" });
  const mom = act(p, H, { action: "addPerson", name: "Mom" });
  assert.ok(mom.key);
  assert.equal(p.members.find((m) => m.id === mom.memberId).kid, false);
  assert.throws(() => act(p, guest, { action: "addPerson", name: "Tío" }));
  console.log("homfetti: updates + bring list + adults ok");
}
