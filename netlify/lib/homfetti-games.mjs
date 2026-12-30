// Homfetti family games: the rules (no storage code here, so they can be tested on their own).
// Each group has one "play" document: the game being played now, plus the family scoreboard.
// Phones poll; whoever asks first after a timer runs out moves the game along (see due/tick).
import { randomBytes } from "node:crypto";
import { HttpError, id } from "./homfetti-core.mjs";
import { QUIZ, LIKELY, WROTE, WORDS, MEMORIES, PAIRS } from "./homfetti-decks.mjs";

const bad = (m) => new HttpError(400, m);
const S = 1000;
const GRACE = 1500; // lets last-second answers arrive before the timer closes the round
export const GAMES = {
  draw: { min: 2, deck: WORDS },
  wrote: { min: 3, deck: WROTE, rounds: 3 },
  likely: { min: 3, deck: LIKELY, rounds: 8 },
  quiz: { min: 2, deck: QUIZ, rounds: 8 },
  said: { min: 3, deck: MEMORIES, rounds: 1 }, // one round of collecting, then one per memory
  that: { min: 2, deck: PAIRS, rounds: 10 },
};
const MAX_PLAYERS = 30;
const NOTES = 3, NOTES_PLAYED = 12; // memories each person can send, and how many get read out
const TIME = { ready: 4, ask: 20, vote: 30, write: 75, guess: 25, pick: 15, draw: 80, gather: 150, choose: 20, reveal: 8 };

const rnd = (n) => randomBytes(4).readUInt32BE(0) % n;
const shuffle = (a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = rnd(i + 1); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const text = (v, max) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");

export const newPlay = () => ({ v: 1, rev: 0, game: null, totals: {}, used: {} });

// Take cards nobody in this group has seen lately.
function pull(d, kind, theme, n) {
  const deck = GAMES[kind].deck[theme];
  const k = kind + ":" + theme;
  let used = d.used[k] || [];
  if (deck.length - used.length < n) used = [];
  const got = shuffle(deck.map((_, i) => i).filter((i) => !used.includes(i))).slice(0, n);
  d.used[k] = used.concat(got);
  return got.map((i) => deck[i]);
}

const give = (g, mid, p) => { if (p) { g.pts[mid] = (g.pts[mid] || 0) + p; g.cur.won[mid] = (g.cur.won[mid] || 0) + p; } };
function phase(g, name, now, secs, delay = 0) {
  g.phase = name; g.turn++; g.touched = now;
  g.opensAt = now + delay * S;
  g.endsAt = g.opensAt + secs * S;
}

// ---- Moving the game along --------------------------------------------------
function nextRound(d, g, now) {
  if (g.round >= g.rounds || g.players.length < 2) return finish(d, g, now);
  g.round++;
  if (g.kind === "quiz") {
    const [q, right, ...wrong] = pull(d, "quiz", g.theme, 1)[0];
    const choices = shuffle([right, ...wrong]);
    g.cur = { q, choices, right: choices.indexOf(right), answers: {}, won: {} };
    phase(g, "ask", now, TIME.ask, TIME.ready);
  } else if (g.kind === "likely") {
    g.cur = { q: pull(d, "likely", g.theme, 1)[0], answers: {}, won: {} };
    phase(g, "vote", now, TIME.vote);
  } else if (g.kind === "wrote") {
    g.cur = { q: pull(d, "wrote", g.theme, 1)[0], texts: {}, queue: [], author: null, answers: {}, won: {} };
    phase(g, "write", now, TIME.write);
  } else if (g.kind === "said") {
    g.cur = { ideas: pull(d, "said", g.theme, 4), notes: {}, ready: [], queue: [], author: null, answers: {}, won: {} };
    phase(g, "gather", now, TIME.gather);
  } else if (g.kind === "that") {
    g.cur = { pair: pull(d, "that", g.theme, 1)[0], answers: {}, won: {} };
    phase(g, "choose", now, TIME.choose);
  } else {
    // The person who has drawn the fewest times goes next.
    const least = Math.min(...g.players.map((p) => g.drew[p] || 0));
    const drawer = g.players.find((p) => (g.drew[p] || 0) === least);
    g.drew[drawer] = least + 1;
    g.cur = { drawer, options: pull(d, "draw", g.theme, 3), word: "", got: [], feed: [], hinted: false, won: {} };
    phase(g, "pick", now, TIME.pick);
  }
}

function finish(d, g, now) {
  g.phase = "done"; g.turn++; g.touched = now; g.opensAt = now; g.endsAt = null;
  const best = Math.max(0, ...g.players.map((p) => g.pts[p] || 0));
  for (const p of g.players) {
    const t = (d.totals[p] ||= { pts: 0, wins: 0, games: 0 });
    t.pts += g.pts[p] || 0; t.games++;
    if (best > 0 && (g.pts[p] || 0) === best && !(g.kind === "that" && g.players.every((x) => (g.pts[x] || 0) === best))) t.wins++;
  }
}

function tally(g) {
  const n = {};
  for (const [by, to] of Object.entries(g.cur.answers)) (n[to] ||= []).push(by);
  const top = Math.max(0, ...Object.values(n).map((x) => x.length));
  g.cur.top = top ? Object.keys(n).filter((k) => n[k].length === top) : [];
}

function startDrawing(g, word, now) {
  g.cur.word = word;
  phase(g, "draw", now, TIME.draw);
  g.cur.hintAt = now + (TIME.draw / 2) * S;
}

function nextAuthor(g, now) {
  g.cur.author = g.cur.queue.shift(); g.cur.answers = {}; g.cur.won = {};
  phase(g, "guess", now, TIME.guess);
}

// Everybody's first memory gets in before anybody's second one.
function shuffleNotes(notes) {
  const by = shuffle(Object.keys(notes)), list = [];
  for (let i = 0; i < NOTES; i++) for (const p of by) if (notes[p][i]) list.push({ by: p, t: notes[p][i] });
  return shuffle(list.slice(0, NOTES_PLAYED));
}
function nextNote(g, now) {
  const n = g.cur.queue.shift();
  g.cur.author = n.by; g.cur.text = n.t; g.cur.answers = {}; g.cur.won = {};
  phase(g, "guess", now, TIME.guess);
}

function advance(d, g, now) {
  const c = g.cur;
  switch (g.phase) {
    case "ask":
      for (const [p, a] of Object.entries(c.answers)) if (a.pick === c.right) give(g, p, 100 + Math.max(0, Math.round(50 * (1 - a.ms / (TIME.ask * S)))));
      return phase(g, "reveal", now, TIME.reveal);
    case "vote":
      tally(g);
      for (const [p, to] of Object.entries(c.answers)) if (c.top.includes(to)) give(g, p, 100);
      for (const p of c.top) if (g.players.includes(p)) give(g, p, 50);
      return phase(g, "reveal", now, TIME.reveal + 2);
    case "write":
      if (Object.keys(c.texts).length < 2) return nextRound(d, g, now);
      c.queue = shuffle(Object.keys(c.texts)).slice(0, 6);
      return nextAuthor(g, now);
    case "guess": {
      for (const [p, a] of Object.entries(c.answers)) if (a === c.author) give(g, p, 100); else give(g, c.author, 25);
      return phase(g, "reveal", now, TIME.reveal);
    }
    case "gather":
      c.authors = Object.keys(c.notes);
      if (c.authors.length < 2) return finish(d, g, now);
      c.queue = shuffleNotes(c.notes); g.rounds = c.queue.length;
      return nextNote(g, now);
    case "choose": {
      // 20 points for each person who picked the same as you.
      const n = [0, 1].map((i) => Object.values(c.answers).filter((a) => a === i).length);
      for (const [p, a] of Object.entries(c.answers)) give(g, p, 20 * (n[a] - 1));
      (g.log ||= []).push(c.answers);
      return phase(g, "reveal", now, TIME.reveal);
    }
    case "pick": return startDrawing(g, c.options[rnd(c.options.length)], now);
    case "draw": return phase(g, "reveal", now, TIME.reveal);
    case "reveal":
      if (g.kind === "wrote" && c.queue.length) return nextAuthor(g, now);
      if (g.kind === "said" && c.queue.length) { g.round++; return nextNote(g, now); }
      return nextRound(d, g, now);
  }
}

// Has everyone who can answer done so?
function everyoneIn(g) {
  const c = g.cur, all = (list, has) => list.length > 0 && list.every(has);
  if (g.phase === "ask" || g.phase === "vote" || g.phase === "choose") return all(g.players, (p) => c.answers[p] !== undefined);
  if (g.phase === "write") return all(g.players, (p) => c.texts[p]);
  if (g.phase === "gather") return all(g.players, (p) => c.ready.includes(p));
  if (g.phase === "guess") return all(g.players.filter((p) => p !== c.author), (p) => c.answers[p] !== undefined);
  if (g.phase === "draw") return all(g.players.filter((p) => p !== c.drawer), (p) => c.got.includes(p));
  return false;
}

const stale = (g, now) => now - g.touched > (g.phase === "lobby" || g.phase === "done" ? 3 * 3600 * S : 10 * 60 * S);
export function due(d, now = Date.now()) {
  const g = d.game;
  if (!g) return false;
  if (stale(g, now)) return true;
  if (g.phase === "draw" && !g.cur.hinted && now >= g.cur.hintAt) return true;
  return !!g.endsAt && now >= g.endsAt + GRACE;
}
export function tick(d, now = Date.now()) {
  if (!due(d, now)) return false;
  const g = d.game;
  if (stale(g, now)) d.game = null; // everyone went to dinner
  else if (now >= g.endsAt + GRACE) advance(d, g, now);
  else g.cur.hinted = true;
  d.rev++;
  return true;
}

// ---- What people do -----------------------------------------------------------
const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^(a|an|the) /, "").replace(/[^a-z0-9]/g, "").replace(/(?<=..)s$/, "");
function oneOff(a, b) { // same word with one letter wrong, missing or extra
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

export function playAct(d, group, me, body, now = Date.now()) {
  const g = d.game, a = body.action;
  const boss = () => { if (!g) throw bad("That game is over."); if (g.hostId !== me.id && !me.admin) throw new HttpError(403, "Only the person who started the game can do that."); };
  let out = {};

  if (a === "open") {
    if (!GAMES[body.kind]) throw bad("Pick a game.");
    if (g && g.phase !== "done" && !stale(g, now)) throw bad("A game is already open. Join in!");
    d.game = {
      id: id(8), kind: body.kind, theme: body.theme === "holiday" ? "holiday" : "mix", hostId: me.id, phase: "lobby", turn: 0,
      round: 0, rounds: 0, players: [me.id], pts: {}, drew: {}, cur: { won: {} }, opensAt: now, endsAt: null, touched: now,
    };
  } else if (a === "join") {
    if (!g || g.phase === "done") throw bad("That game is over. Start a new one!");
    if (!g.players.includes(me.id)) {
      if (g.players.length >= MAX_PLAYERS) throw bad("This game is full.");
      g.players.push(me.id);
      if (g.phase !== "lobby" && g.kind === "draw" && g.rounds < 12) g.rounds++;
    }
    if (g.phase === "lobby") g.touched = now;
  } else if (a === "leave") {
    if (g && g.players.includes(me.id) && g.phase !== "done") {
      g.players = g.players.filter((p) => p !== me.id);
      if (!g.players.length) d.game = null;
      else {
        if (g.hostId === me.id) g.hostId = g.players[0];
        if (g.phase !== "lobby") {
          if (g.players.length < 2) finish(d, g, now);
          else if ((g.phase === "pick" || g.phase === "draw") && g.cur.drawer === me.id) nextRound(d, g, now);
          else if (everyoneIn(g)) advance(d, g, now);
        }
      }
    }
  } else if (a === "theme") {
    boss();
    if (g.phase === "lobby") g.theme = body.theme === "holiday" ? "holiday" : "mix";
  } else if (a === "start") {
    boss();
    if (g.phase !== "lobby") return out;
    const need = GAMES[g.kind].min;
    if (g.players.length < need) throw bad(`You need at least ${need} players on their own phones.`);
    g.players = shuffle(g.players);
    g.rounds = g.kind === "draw" ? Math.min(12, g.players.length * (g.players.length <= 3 ? 2 : 1)) : GAMES[g.kind].rounds;
    nextRound(d, g, now);
  } else if (a === "next") {
    boss();
    if (body.turn === g.turn && !["lobby", "done"].includes(g.phase)) advance(d, g, now);
  } else if (a === "end") {
    boss();
    if (g.phase === "lobby" || g.phase === "done") d.game = null; else finish(d, g, now);
  } else if (["answer", "write", "pick", "guess", "note", "unnote", "ready"].includes(a)) {
    // Too late, or for a round that already closed: ignore quietly, the phone catches up.
    if (!g || body.turn !== g.turn) return out;
    if (!g.players.includes(me.id)) throw bad("Join the game first.");
    const c = g.cur;
    if (a === "answer" && g.phase === "ask") {
      const n = Number(body.pick);
      if (c.answers[me.id] || !Number.isInteger(n) || n < 0 || n >= c.choices.length || now < g.opensAt - 500) return out;
      c.answers[me.id] = { pick: n, ms: Math.max(0, now - g.opensAt) };
    } else if (a === "answer" && g.phase === "vote") {
      if (!candidates(g, group).some((m) => m.id === body.pick)) throw bad("Pick someone.");
      c.answers[me.id] = body.pick;
    } else if (a === "answer" && g.phase === "guess") {
      const authors = g.kind === "said" ? c.authors : Object.keys(c.texts);
      if (me.id === c.author || !authors.includes(body.pick) || body.pick === me.id) return out;
      c.answers[me.id] = body.pick;
    } else if (a === "answer" && g.phase === "choose") {
      if (body.pick !== 0 && body.pick !== 1) throw bad("Pick one of the two.");
      c.answers[me.id] = body.pick;
    } else if (a === "note" && g.phase === "gather") {
      const t = text(body.text, 200), mine = c.notes[me.id] || [];
      if (!t) throw bad("Write something first.");
      if (mine.includes(t)) return out;
      if (mine.length >= NOTES) throw bad(`That's ${NOTES} already. Remove one to add another.`);
      c.notes[me.id] = [...mine, t];
    } else if (a === "unnote" && g.phase === "gather") {
      const left = (c.notes[me.id] || []).filter((t) => t !== body.text);
      if (left.length) c.notes[me.id] = left;
      else { delete c.notes[me.id]; c.ready = c.ready.filter((p) => p !== me.id); }
    } else if (a === "ready" && g.phase === "gather") {
      if (!c.notes[me.id]) throw bad("Send at least one memory first.");
      if (!c.ready.includes(me.id)) c.ready.push(me.id);
    } else if (a === "write" && g.phase === "write") {
      const t = text(body.text, 140);
      if (!t) throw bad("Write something first.");
      c.texts[me.id] = t;
    } else if (a === "pick" && g.phase === "pick" && me.id === c.drawer) {
      const w = c.options[Number(body.pick)];
      if (!w) return out;
      startDrawing(g, w, now);
    } else if (a === "guess" && g.phase === "draw") {
      const t = text(body.text, 40);
      if (!t || me.id === c.drawer || c.got.includes(me.id)) return out;
      const x = plain(t), y = plain(c.word);
      if (x === y) {
        give(g, me.id, Math.max(40, 100 - 20 * c.got.length));
        give(g, c.drawer, 40);
        c.got.push(me.id); c.feed.push({ by: me.id, ok: true });
        out = { hit: true };
      } else {
        c.feed.push({ by: me.id, t });
        if (y.length > 3 && oneOff(x, y)) out = { close: true };
      }
      if (c.feed.length > 40) c.feed.shift();
    } else return out;
    if (everyoneIn(g)) advance(d, g, now);
  } else throw bad("Unknown action.");
  d.rev++;
  return out;
}

// Who can be voted "most likely to": players first, then the rest of the family (little ones without a phone too).
function candidates(g, group) {
  const order = (m) => (g.players.includes(m.id) ? 0 : m.kid ? 1 : 2);
  return group.members.filter((m) => g.players.includes(m.id) || m.rsvp !== "no").sort((a, b) => order(a) - order(b)).slice(0, 30);
}

// This or That: how often two people picked the same, over the whole game.
function agreement(g, name) {
  const pairs = [], ps = g.players;
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const both = (g.log || []).filter((r) => r[ps[i]] !== undefined && r[ps[j]] !== undefined);
    if (both.length) pairs.push({ ids: [ps[i], ps[j]], names: [name(ps[i]), name(ps[j])], n: both.filter((r) => r[ps[i]] === r[ps[j]]).length, of: both.length });
  }
  return pairs.filter((p) => p.n).sort((a, b) => b.n - a.n || a.of - b.of);
}

// ---- What each phone may see ----------------------------------------------------
export function playView(d, group, me, now = Date.now()) {
  const known = new Map(group.members.map((m) => [m.id, m.name]));
  const totals = Object.entries(d.totals).filter(([k]) => known.has(k)).map(([k, t]) => ({ id: k, name: known.get(k), ...t }))
    .sort((a, b) => b.wins - a.wins || b.pts - a.pts);
  const g = d.game;
  const out = { rev: d.rev, now, me: me.id, totals, game: null };
  if (!g) return out;
  const c = g.cur, over = g.phase === "reveal";
  const done = g.phase === "write" ? Object.keys(c.texts) : g.phase === "draw" ? c.got : g.phase === "gather" ? c.ready
    : g.phase === "guess" ? Object.keys(c.answers).filter((p) => p === me.id) // whoever isn't guessing is the author: don't show it
    : Object.keys(c.answers || {});
  const v = {
    id: g.id, kind: g.kind, theme: g.theme, phase: g.phase, turn: g.turn, round: g.round, rounds: g.rounds, opensAt: g.opensAt, endsAt: g.endsAt,
    min: GAMES[g.kind].min, playing: g.players.includes(me.id), boss: g.hostId === me.id || !!me.admin, host: known.get(g.hostId) || "Someone",
    players: g.players.filter((p) => known.has(p)).map((p) => ({ id: p, name: known.get(p), pts: g.pts[p] || 0, in: done.includes(p), won: over ? c.won[p] || 0 : 0 })),
  };
  out.game = v;
  const name = (p) => known.get(p) || "Someone";
  if (g.phase === "done" && g.kind === "that") {
    const all = agreement(g, name), mine = all.find((p) => p.ids.includes(me.id));
    if (all[0]) v.pair = { names: all[0].names, n: all[0].n, of: all[0].of };
    if (mine) v.match = { name: mine.names[mine.ids[0] === me.id ? 1 : 0], n: mine.n, of: mine.of };
  }
  if (g.phase === "lobby" || g.phase === "done") return out;
  if (g.kind === "quiz") {
    v.q = c.q; v.choices = c.choices; v.mine = c.answers[me.id]?.pick ?? null;
    if (over) { v.right = c.right; v.picks = c.choices.map((_, i) => Object.keys(c.answers).filter((p) => c.answers[p].pick === i).map(name)); }
  } else if (g.kind === "likely") {
    v.q = c.q; v.mine = c.answers[me.id] ?? null;
    if (g.phase === "vote") v.people = candidates(g, group).map((m) => ({ id: m.id, name: m.name }));
    else {
      const n = {};
      for (const to of Object.values(c.answers)) n[to] = (n[to] || 0) + 1;
      v.votes = Object.keys(n).map((p) => ({ id: p, name: name(p), n: n[p], top: c.top.includes(p) })).sort((a, b) => b.n - a.n);
    }
  } else if (g.kind === "wrote") {
    v.q = c.q;
    if (g.phase === "write") v.mine = c.texts[me.id] || "";
    else {
      v.text = c.texts[c.author]; v.isMine = c.author === me.id; v.mine = c.answers[me.id] ?? null;
      v.people = Object.keys(c.texts).filter((p) => p !== me.id).map((p) => ({ id: p, name: name(p) })).sort((a, b) => a.name.localeCompare(b.name));
      if (over) { v.author = name(c.author); v.authorId = c.author; v.fooled = Object.values(c.answers).filter((a) => a !== c.author).length; }
    }
  } else if (g.kind === "said") {
    if (g.phase === "gather") { v.ideas = c.ideas; v.mine = c.notes[me.id] || []; v.max = NOTES; v.ready = c.ready.includes(me.id); }
    else {
      v.text = c.text; v.isMine = c.author === me.id; v.mine = c.answers[me.id] ?? null;
      v.people = c.authors.filter((p) => p !== me.id).map((p) => ({ id: p, name: name(p) })).sort((a, b) => a.name.localeCompare(b.name));
      if (over) { v.author = name(c.author); v.right = Object.keys(c.answers).filter((p) => c.answers[p] === c.author).map(name); }
    }
  } else if (g.kind === "that") {
    v.pair = c.pair; v.mine = c.answers[me.id] ?? null;
    if (over) v.sides = [0, 1].map((i) => Object.keys(c.answers).filter((p) => c.answers[p] === i).map(name));
  } else {
    const mine = c.drawer === me.id;
    v.drawer = name(c.drawer); v.isMine = mine;
    if (g.phase === "pick") { if (mine) v.options = c.options; }
    else {
      const got = c.got.includes(me.id);
      v.got = got;
      if (mine || got || over) v.word = c.word;
      v.hint = [...c.word].map((ch, i) => (ch === " " ? " " : c.hinted && i === 0 ? ch.toUpperCase() : "_")).join("");
      v.feed = c.feed.slice(-14).map((f) => ({ name: name(f.by), ok: !!f.ok, t: f.t || "" }));
    }
  }
  return out;
}

// ---- The drawing itself: its own document, written only by the person drawing -----
export const inkKey = (g) => g.id + ":" + g.round;
export const newInk = (key) => ({ key, epoch: 0, strokes: [], size: 0 });
export function inkAct(ink, body) {
  if (body.clear) { ink.strokes = []; ink.size = 0; ink.epoch++; }
  if (body.undo) {
    // Long lines arrive in pieces ("k" = keeps going); undo removes the whole line.
    while (ink.strokes.length) { const s = ink.strokes.pop(); ink.size -= s.p.length; if (!s.k) break; }
    ink.epoch++;
  }
  for (const s of Array.isArray(body.strokes) ? body.strokes.slice(0, 40) : []) {
    if (!s || !Array.isArray(s.p) || s.p.length < 2) continue;
    const p = s.p.slice(0, 1200).map((n) => Math.max(0, Math.min(1000, Math.round(Number(n) || 0))));
    if (p.length % 2) p.pop();
    if (ink.size + p.length > 40000) break;
    ink.strokes.push({ c: Math.max(0, Math.min(7, s.c | 0)), w: Math.max(0, Math.min(2, s.w | 0)), p, ...(s.k ? { k: 1 } : {}) });
    ink.size += p.length;
  }
  return ink;
}
export function inkView(ink, have) {
  const same = have && have.key === ink.key && have.epoch === ink.epoch && Number.isInteger(have.n) && have.n >= 0 && have.n <= ink.strokes.length;
  return { key: ink.key, epoch: ink.epoch, n: ink.strokes.length, reset: !same, strokes: same ? ink.strokes.slice(have.n) : ink.strokes };
}
