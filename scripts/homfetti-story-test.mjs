// Quick checks for the story voice (with a test tone instead of the real voice): node scripts/homfetti-story-test.mjs
process.env.HOMFETTI_MEMORY = "1"; process.env.HOMFETTI_STORY_MONTHLY = "400"; process.env.HOMFETTI_STORY_MS = "-1";
import assert from "node:assert/strict";
import { breaths, sounds } from "../netlify/lib/homfetti-story.mjs";
const { default: api } = await import("../netlify/functions/homfetti-story.mjs");
const { default: letters } = await import("../netlify/functions/homfetti-letters.mjs");
const ask = (f) => async (b) => f(new Request("http://l/", { method: "POST", body: JSON.stringify(b) }), { ip: "1" });
const tell = ask(api), post = async (b) => (await ask(letters)(b)).json();
assert.deepEqual(breaths("Hi, Leo! Once upon a time...").map((x) => x.text), ["Hi, Leo!", "Once upon a time."]);
for (const t of ["word ".repeat(150), "x".repeat(700), "a, ".repeat(200)]) for (const p of breaths(t)) assert.ok(p.text.length <= 100, "short breaths");
assert.equal(breaths("... !!").length, 0); assert.equal(breaths("💙 🎁").length, 0);
assert.deepEqual(breaths("Hello, Leo! 💙 It is Grandma! 👨‍👩‍👧").map((x) => x.text), ["Hello, Leo!", "It is Grandma!"], "emojis are not read");
assert.ok((await sounds("I have a letter for you.", "en")).length > 10); assert.ok((await sounds("Tengo una carta", "es")).length > 8);
// Feeling and rests: commas are kept for the voice, paragraphs and key moments get a longer silence, the words stay as written
assert.equal((await sounds("Mom took my hand, and sang.", "en")).filter((n) => n === 3).length, 1, "the comma reaches the voice");
const told = breaths("The first snow\nWe laughed so hard, all of us! Suddenly, the lights went out. I miss you.");
assert.deepEqual(told.map((x) => x.tone), ["", "happy", "wonder", "tender"]); assert.equal(told[0].pause, 1.5); assert.ok(told[1].pause > 1.2 && told[2].pause === 1.05);
// The page asks for a long story in short parts, and no word is lost
const page = (await import("node:fs")).readFileSync(new URL("../site/homfetti/letters.js", import.meta.url), "utf8"), cutOut = (n) => page.slice(page.indexOf("  function " + n + "("), page.indexOf("\n  }\n", page.indexOf("  function " + n + "(")) + 4);
const rests = new Function(cutOut("sentences") + cutOut("rests") + "return rests;")(), same = (x) => x.replace(/\s+/g, "");
for (const t of ["One. Two, three! \"Four?\" said Leo... Five\n\nSix.", "word ".repeat(140), "x".repeat(700), "¡Hola! ¿Cómo estás? 3.5 km, Sr. Díaz. ".repeat(12), "...!!"]) { const o = rests(t); assert.equal(same(o.map((x) => x[0]).join("")), same(t)); for (const x of o) assert.ok(x[0].length <= 232, "short parts"); }
assert.equal(rests("").length, 0); assert.equal(rests("A title\nA line.")[0][1], 1250);
let r = await tell({ op: "speak", lang: "en", text: "One night it snowed. Leo saw a bird!" }); assert.equal(r.status, 202, "keeps going later");
r = await tell({ op: "speak", lang: "en", text: "One night it snowed. Leo saw a bird!" }); assert.equal(r.status, 200); assert.ok((await r.arrayBuffer()).byteLength > 500);
assert.equal((await tell({ op: "speak", text: "..." })).status, 400); assert.equal((await tell({ op: "x" })).status, 400);
assert.equal((await tell({ op: "wake" })).status, 200, "wakes up");
const a = await post({ op: "start" });
assert.equal((await tell({ op: "speak", text: "Hello.", id: a.id, owner: a.key, n: 0 })).status, 404, "only the sender");
assert.equal((await tell({ op: "speak", text: "Hello.", id: a.id, owner: a.owner, n: 0 })).status, 200);
const sealed = { op: "seal", id: a.id, owner: a.owner, template: "chronicle", to: "Leo", from: "Ana", lang: "en", color: "night", reader: "story", said: ["Hello."], pages: [{ text: "Hi" }] };
await post(sealed); const o = await post({ op: "open", id: a.id, key: a.key }); assert.equal(o.letter.reader, "story"); assert.deepEqual(o.letter.said, ["Hello."]);
let last; for (let i = 0; i < 12; i++) last = await tell({ op: "speak", text: "Number " + i + " " + "word ".repeat(12) }); assert.equal(last.status, 429, "monthly limit");
// The premium narrator, when it's set up
process.env.ELEVENLABS_API_KEY = "k"; process.env.HOMFETTI_STORY_VOICE = "voice1"; process.env.HOMFETTI_STORY_DIR = "/none"; const said = [];
globalThis.fetch = async (u, o) => { said.push([String(u), JSON.parse(o.body).text]); return new Response(new Int16Array(2400).fill(900).buffer); };
for (let i = 0; i < 4; i++) { r = await tell({ op: "speak", lang: "en", text: "It snowed, and we laughed. Leo saw a bird." }); if (r.status !== 202) break; }
assert.equal(r.status, 200); assert.deepEqual(said.map((x) => x[1]), ["It snowed, and we laughed.", "Leo saw a bird."]); assert.match(said[0][0], /voice1\?output_format=pcm_24000/);
// Google's warm narrator
delete process.env.ELEVENLABS_API_KEY; process.env.GOOGLE_TTS_KEY = "g"; const asked = [], wav = Buffer.alloc(44 + 4800); wav.write("RIFF", 0); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.write("data", 36); wav.writeUInt32LE(4800, 40); for (let i = 0; i < 2400; i++) wav.writeInt16LE(700, 44 + i * 2);
globalThis.fetch = async (u, o) => { asked.push(JSON.parse(o.body)); return Response.json({ audioContent: wav.toString("base64") }); };
const { tell: one } = await import("../netlify/lib/homfetti-story.mjs"), pcm = await one("Hello.", "en"); assert.equal(pcm.length, 2400); assert.equal(pcm[0], 700); assert.equal(asked[0].voice.name, "en-US-Chirp3-HD-Sulafat");
for (let i = 0; i < 4; i++) { r = await tell({ op: "speak", lang: "es", text: "Nevaba. Leo vio un pájaro." }); if (r.status !== 202) break; }
assert.equal(r.status, 200); assert.equal(asked.at(-1).voice.name, "es-US-Chirp3-HD-Sulafat");
const n0 = asked.length, long = "It snowed all night, and in the morning, before anybody else was awake, we ran outside without our coats, laughing, to build the tallest snowman in the street!";
for (let i = 0; i < 4; i++) { r = await tell({ op: "speak", lang: "en", text: long }); if (r.status !== 202) break; }
assert.equal(asked.length, n0 + 1, "a whole sentence at once"); assert.equal(asked.at(-1).input.text, long); assert.equal(asked.at(-1).audioConfig.speakingRate, 1.02);
console.log("homfetti: story voice ok");
