/* Homfetti, A Voice from Home: a private collection of voices for one person, and the simplest screen to hear it.
   listen(): the listening screen, also used by other Homfetti pages. The rest: the organizer's page and the relatives' form. */
(function () {
  "use strict";
  var API = "/api/homfetti-home", STORE = "homfetti:homes", SAID = "homfetti:homesaid", EARS = "homfetti:listen", UI = "homfetti:ui", X = null, M = window.HomfettiMedia, open = null, again = function () {};
  function h() { return X.h.apply(null, arguments); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, q) { return o && o[q] !== undefined ? o[q] : ""; }); }

  // ---------- Listening ----------
  // Rules here: nothing moves or flashes, nothing plays by itself, one press does one thing, and buttons never change places.
  var L = {
    en: { tag: "en", hello: "For {to}", one: "This is a message from {by}.", rel: "This is a message from {by}, {rel}.", from: "From {by}", play: "Play", pause: "Pause", again: "Play again", next: "Next", back: "Before", fave: "Favourite", tools: "Sound and words", close: "Close", done: "Done", all: "All messages", count: "Message {n} of {t}", wait: "One moment...", end: "That was the message from {by}. You can play it again.", endN: "That was the message from {by}. Press Next whenever you like.", stuck: "The sound didn't arrive. Press Play to try again.", tap: "Press Play once more.", vol: "Volume", softer: "Quieter", louder: "Louder", level: "Volume {n} of 5", phone: "On this phone, use the volume buttons on its side.", speed: "Speed", s: ["Slower", "Normal", "Faster"], words: "Words on the screen", music: "Soft music", on: "On", off: "Off", only: "Only my favourites", pickT: "Choose a message", favT: "Your favourites", photo: "Photo {n} of {t}", photoB: "Next photo", video: "Video from {by}" },
    es: { tag: "es", hello: "Para {to}", one: "Este es un mensaje de {by}.", rel: "Este es un mensaje de {by}, {rel}.", from: "De {by}", play: "Escuchar", pause: "Pausa", again: "Escuchar otra vez", next: "Siguiente", back: "Anterior", fave: "Favorito", tools: "Sonido y palabras", close: "Cerrar", done: "Listo", all: "Todos los mensajes", count: "Mensaje {n} de {t}", wait: "Un momento...", end: "Ese fue el mensaje de {by}. Puedes escucharlo otra vez.", endN: "Ese fue el mensaje de {by}. Presiona Siguiente cuando quieras.", stuck: "El sonido no llegó. Presiona Escuchar para intentarlo otra vez.", tap: "Presiona Escuchar una vez más.", vol: "Volumen", softer: "Más bajo", louder: "Más alto", level: "Volumen {n} de 5", phone: "En este teléfono, usa los botones de volumen del costado.", speed: "Velocidad", s: ["Más despacio", "Normal", "Más rápido"], words: "Palabras en la pantalla", music: "Música suave", on: "Sí", off: "No", only: "Solo mis favoritos", pickT: "Elige un mensaje", favT: "Tus favoritos", photo: "Foto {n} de {t}", photoB: "Foto siguiente", video: "Video de {by}" },
    fr: { tag: "fr", hello: "Pour {to}", one: "Voici un message de {by}.", rel: "Voici un message de {by}, {rel}.", from: "De {by}", play: "Écouter", pause: "Pause", again: "Réécouter", next: "Suivant", back: "Précédent", fave: "Favori", tools: "Son et mots", close: "Fermer", done: "Terminé", all: "Tous les messages", count: "Message {n} sur {t}", wait: "Un moment...", end: "C'était le message de {by}. Vous pouvez le réécouter.", endN: "C'était le message de {by}. Appuyez sur Suivant quand vous voulez.", stuck: "Le son n'est pas arrivé. Appuyez sur Écouter pour réessayer.", tap: "Appuyez encore une fois sur Écouter.", vol: "Volume", softer: "Moins fort", louder: "Plus fort", level: "Volume {n} sur 5", phone: "Sur ce téléphone, utilisez les boutons de volume sur le côté.", speed: "Vitesse", s: ["Plus lentement", "Normale", "Plus vite"], words: "Mots à l'écran", music: "Musique douce", on: "Oui", off: "Non", only: "Seulement mes favoris", pickT: "Choisissez un message", favT: "Vos favoris", photo: "Photo {n} sur {t}", photoB: "Photo suivante", video: "Vidéo de {by}" }
  };
  function introOf(m, lang) { return fill((L[lang] || L.en)[m.rel ? "rel" : "one"], m); }
  var HUSH = "data:audio/wav;base64,UklGRkQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
  function close() { if (open) { var o = open; open = null; o(); } }
  // home: { to, from, lang, intro, flow, wall, faves: [id], msgs: [{ id, by, rel, title, text, lang, photos: n, alts: [], voice: { type, secs, ai, caps: [{ t, text }] }, film, intro, music }] }
  // media(msg, name) -> promise of an address, for "voice", "film", "intro", "p0"...   opts: { onopen, onfave(id, on), onclose, plain, start }
  function listen(home, media, opts, x) {
    if (x) X = x; close(); window.HomfettiLetters.close(); opts = opts || {};
    var z = L[home.lang] || L.en, set = Object.assign({ vol: 4, rate: 1, words: true, music: true }, store(EARS)), faves = (home.faves || []).slice(), only = false, list = home.msgs, at = 0, m = null, steps = [], step = 0, playing = false, turn = 0, begun = false, ready = false, before = document.activeElement, ac = null, tuned = false, fade = 0, slow = 0, rest = 0, shown = -1, fixed = false;
    if (opts.start) list.forEach(function (q, i) { if (q.id === opts.start) at = i; });
    var a = h("audio", { preload: "auto" }), film = h("video", { playsinline: true, "webkit-playsinline": true, preload: "auto", class: "vh-film" }); film.hidden = true; film.controls = false;
    film.volume = .5; var loud = film.volume === .5; // iPhones only change volume with their side buttons
    function b(cls, text, fn, more) { return h("button", Object.assign({ type: "button", class: cls, onclick: fn }, more), text); }
    function icon(d) { var s = h("span", { "aria-hidden": "true", class: "vh-i" }); s.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>'; return s; }
    var I = { play: "M7 3.5v17l14-8.5z", pause: "M6 4h4v16H6zM14 4h4v16h-4z", heart: "M12 21S3 14.5 3 8.8A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 9 2.2C21 14.500 12 21 12 21z" };
    var name = h("h1", { tabindex: "-1" }), who = h("p", { class: "vh-who" }), pic = h("figure", { class: "vh-pic" }), words = h("p", { class: "vh-words" }), note = h("p", { class: "vh-note", role: "status" }), face = h("b"), sign = h("span", { "aria-hidden": "true", class: "vh-i" });
    var big = b("vh-play", [sign, face], function () { if (playing) pause(); else start(); });
    var bAgain = b("", z.again, function () { step = 0; ready = false; halt(); start(); }), bBack = b("", z.back, function () { move(-1); }), bNext = b("", z.next, function () { move(1); });
    var bFave = b("vh-fave", "", function () { var on = faves.indexOf(m.id) < 0; faves = faves.filter(function (f) { return f !== m.id; }); if (on) faves.push(m.id); hearts(); if (opts.onfave) opts.onfave(m.id, on); });
    var bTools = b("", z.tools, function () { tools(true); }), bAll = b("", z.all, function () { pause(); wall(); }), bPhoto = b("vh-more", z.photoB, function () { fixed = true; photo((shown + 1) % m.photos); });
    var mid = h("div", { class: "vh-mid" }), row = h("div", { class: "vh-row" }), row2 = h("div", { class: "vh-row" }), bar = h("div", { class: "vh-bar" }, big, row, row2), top = h("div", { class: "vh-top" });
    var root = h("div", { class: "vh", role: "dialog", "aria-modal": "true", lang: z.tag, "aria-label": fill(z.hello, home) }, top, mid, bar);
    function tunes() { return only ? list.filter(function (q) { return faves.indexOf(q.id) >= 0; }) : list; }
    function hearts() { var on = faves.indexOf(m.id) >= 0; bFave.setAttribute("aria-pressed", String(on)); bFave.replaceChildren(icon(I.heart), z.fave + (on ? " ✓" : "")); }
    function label() { face.textContent = playing ? z.pause : z.play; sign.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + (playing ? I.pause : I.play) + '"/></svg>'; }
    function level() { return [.12, .3, .5, .75, 1][set.vol - 1]; }
    function sound() { if (loud && !fade) a.volume = film.volume = level(); a.playbackRate = film.playbackRate = set.rate; }
    function rise() { clearInterval(fade); fade = 0; if (!loud) return; var n = 1; a.volume = film.volume = level() * .1; fade = setInterval(function () { n++; a.volume = film.volume = Math.min(1, level() * n / 10); if (n >= 10) { clearInterval(fade); fade = 0; } }, 60); } // never a sudden loud sound
    function tune(on) {
      if (!ac || !window.HomfettiCards || on === tuned) return; tuned = on;
      window.HomfettiCards.music(ac, on ? "film" : "", .012 + level() * .05);
    }
    function halt() { clearTimeout(slow); clearTimeout(rest); clearInterval(fade); fade = 0; a.pause(); film.pause(); tune(false); }
    function pause() { if (playing) turn++; playing = false; halt(); label(); }
    function say(t) { note.textContent = t || ""; }
    function start() {
      if (!begun) { // inside the press, so the phone allows sound from now on
        begun = true; window.HomfettiLetters.session("playback");
        try { if (!a.src) { a.src = HUSH; var p = a.play(); if (p) p.catch(function () {}); ready = false; } if (m.film) film.load(); } catch (e) {}
        try { var C = window.AudioContext || window.webkitAudioContext; if (list.some(function (q) { return q.music; }) && C) ac = new C(); } catch (e) {}
        if (opts.onopen) opts.onopen();
      }
      if (ac && ac.state !== "running") ac.resume();
      if (step >= steps.length) { step = 0; ready = false; }
      playing = true; turn++; say(""); label(); go();
    }
    function go() { // one part after another: the introduction, the voice, the video
      var me = turn, what = steps[step], el = what === "film" ? film : a;
      if (!what) return ended();
      film.hidden = what !== "film"; pic.hidden = what === "film" || !m.photos;
      function fail(e) { if (me !== turn) return; if (what === "intro") return next(); ready = false; pause(); say(z[e && e.name === "NotAllowedError" ? "tap" : "stuck"]); }
      function next() { if (me !== turn) return; el.onended = el.onerror = null; step++; ready = false; rest = setTimeout(function () { if (me === turn) go(); }, 600); }
      function run() { say(""); el.onended = next; el.onerror = fail; sound(); rise(); tune(m.music && set.music && what === "voice"); var p = el.play(); if (p) p.catch(function (e) { if (e && e.name !== "AbortError") fail(e); }); caption(); }
      if (ready) return run(); // after a pause, from the same place
      slow = setTimeout(function () { if (me === turn) say(z.wait); }, 800);
      var mine = m;
      media(m, what).then(function (u) { clearTimeout(slow); if (me !== turn || mine !== m) return; el.src = u; ready = true; run(); }, function () { clearTimeout(slow); fail(); });
    }
    function ended() {
      playing = false; turn++; halt(); step = 0; ready = false; label(); film.hidden = true; pic.hidden = !m.photos;
      var t = tunes(), more = t.length > 1 && at < t.length - 1;
      say(fill(z[more ? "endN" : "end"], m)); caption();
      if (home.flow && more) { var me = turn; say(""); rest = setTimeout(function () { if (me !== turn) return; show(at + 1); start(); }, 2500); }
    }
    function caption() {
      var c = m.voice && m.voice.caps || [], t = m.text || (c.length ? c[0].text : "");
      if (steps[step] === "intro") t = playing ? introOf(m, home.lang) : t;
      else if (steps[step] === "voice" && c.length && (playing || a.currentTime > 0 && ready)) { t = c[0].text; c.forEach(function (q) { if (q.t <= a.currentTime + .15) t = q.text; }); }
      words.hidden = !set.words || !t || steps[step] === "film" && playing && !m.text;
      if (words.textContent !== t) { words.textContent = t; if (playing && !words.hidden) { var q = words.getBoundingClientRect(), r = mid.getBoundingClientRect(); if (q.bottom > r.bottom || q.top < r.top) mid.scrollTop += Math.min(q.bottom - r.bottom, q.top - r.top); } } // the sentence being read is always in sight
      if (m.photos > 1 && !fixed && playing && steps[step] === "voice") { var len = isFinite(a.duration) && a.duration || m.voice.secs || 1; photo(Math.min(m.photos - 1, Math.floor(a.currentTime / Math.max(5, len / m.photos)))); }
    }
    a.addEventListener("timeupdate", function () { if (playing) caption(); });
    function photo(n) {
      if (n === shown) return; shown = n; var mine = m, alt = m.alts && m.alts[n] || "", i = h("img", { alt: alt || fill(z.photo, { n: n + 1, t: m.photos }) });
      media(m, "p" + n).then(function (u) { if (m !== mine || shown !== n) return; i.src = u; pic.replaceChildren(i); if (alt) pic.append(h("figcaption", { text: alt, "aria-hidden": "true" })); }, function () {});
    }
    function show(n) { // one message, before it plays
      var t = tunes(); if (!t.length) { only = false; t = list; } at = Math.max(0, Math.min(n, t.length - 1)); turn++; playing = false; halt(); m = t[at]; step = 0; ready = false; shown = -1; fixed = false;
      steps = [home.intro !== false && m.intro ? "intro" : "", m.voice ? "voice" : "", m.film ? "film" : ""].filter(Boolean);
      name.textContent = fill(z.from, m); who.textContent = [m.rel, m.title].filter(Boolean).join(" · "); who.hidden = !who.textContent; film.hidden = true; film.setAttribute("aria-label", fill(z.video, m)); words.lang = m.lang || z.tag;
      pic.replaceChildren(); pic.hidden = !m.photos; if (m.photos) photo(0); bPhoto.hidden = m.photos < 2; say(""); a.removeAttribute("src"); if (begun) a.src = HUSH;
      top.replaceChildren(h("div", null, name, who), b("vh-close", z.close, shut));
      mid.className = "vh-mid"; mid.replaceChildren(pic, film, words, note, bPhoto); mid.scrollTop = 0;
      row.replaceChildren.apply(row, t.length > 1 ? [bBack, bAgain, bNext] : [bAgain]); bBack.disabled = at === 0; bNext.disabled = at === t.length - 1;
      row2.replaceChildren.apply(row2, [opts.plain ? null : bFave, home.wall && list.length > 1 ? bAll : null, bTools].filter(Boolean));
      if (t.length > 1) mid.append(h("p", { class: "vh-count", text: fill(z.count, { n: at + 1, t: t.length }) }));
      bar.hidden = false; hearts(); label(); caption(); media(m, steps[0]).catch(function () {}); // ready before Play is pressed
    }
    function move(d) { show(at + d); if (document.activeElement === document.body || document.activeElement.disabled) big.focus({ preventScroll: true }); say(introOf(m, home.lang)); }
    function wall() { // choose by picture
      turn++; playing = false; halt(); bar.hidden = true; m = null;
      function tile(q) { var pc = h("span", { class: "vh-face", "aria-hidden": "true" }, q.by.slice(0, 1).toUpperCase()); if (q.photos) media(q, "p0").then(function (u) { pc.replaceChildren(h("img", { src: u, alt: "" })); }, function () {}); return b("vh-tile", [pc, h("b", { text: q.by }), q.title || q.rel ? h("span", { text: q.title || q.rel }) : null], function () { only = false; show(list.indexOf(q)); start(); big.focus({ preventScroll: true }); }); }
      var f = list.filter(function (q) { return faves.indexOf(q.id) >= 0; });
      name.textContent = z.pickT; who.textContent = fill(z.hello, home); who.hidden = false;
      top.replaceChildren(h("div", null, name, who), b("vh-close", z.close, shut)); mid.className = "vh-mid vh-wall";
      mid.replaceChildren.apply(mid, (f.length && !opts.plain ? [h("h2", { text: z.favT }), h("div", { class: "vh-tiles" }, f.map(tile)), h("h2", { text: z.all })] : []).concat(h("div", { class: "vh-tiles" }, list.map(tile)))); mid.scrollTop = 0; name.focus({ preventScroll: true });
    }
    var sheet = null;
    function tools(on) {
      if (sheet) { sheet.remove(); sheet = null; [top, mid, bar].forEach(function (q) { q.inert = false; }); if (!on) return bTools.focus({ preventScroll: true }); }
      if (!on) return;
      function keep() { store(EARS, set); }
      function choice(text, opts2, get, put) { return h("div", { class: "vh-set", role: "group", "aria-label": text }, h("h2", { text: text }), h("div", { class: "vh-row" }, opts2.map(function (o) { return b("", o[1], function (e) { put(o[0]); keep(); [].forEach.call(e.currentTarget.parentNode.children, function (c) { c.setAttribute("aria-pressed", String(c === e.currentTarget)); }); }, { "aria-pressed": String(get() === o[0]) }); }))); }
      var lv = h("p", { class: "vh-level", role: "status" }), dots = h("span", { class: "vh-dots", "aria-hidden": "true" }), dn, up;
      function vol(d) { set.vol = Math.max(1, Math.min(5, set.vol + d)); keep(); sound(); if (tuned) { tune(false); tune(true); } draw(); }
      function draw() { lv.textContent = fill(z.level, { n: set.vol }); dots.replaceChildren.apply(dots, [1, 2, 3, 4, 5].map(function (n) { return h("i", { class: n <= set.vol ? "on" : null }); })); }
      var yn = [[true, z.on], [false, z.off]], head = h("h1", { tabindex: "-1", text: z.tools });
      sheet = h("div", { class: "vh-sheet", role: "dialog", "aria-modal": "true", "aria-label": z.tools }, h("div", { class: "vh-top" }, head, b("vh-close", z.done, function () { tools(false); })), h("div", { class: "vh-sets" },
        h("div", { class: "vh-set", role: "group", "aria-label": z.vol }, h("h2", { text: z.vol }), loud ? [h("div", { class: "vh-row" }, dn = b("", z.softer, function () { vol(-1); }), up = b("", z.louder, function () { vol(1); })), dots, lv] : h("p", { text: z.phone })),
        choice(z.speed, [[.8, z.s[0]], [1, z.s[1]], [1.2, z.s[2]]], function () { return set.rate; }, function (v) { set.rate = v; sound(); }),
        choice(z.words, yn, function () { return set.words; }, function (v) { set.words = v; caption(); }),
        list.some(function (q) { return q.music; }) ? choice(z.music, yn, function () { return set.music; }, function (v) { set.music = v; if (playing) tune(v && m.music && steps[step] === "voice"); }) : null,
        !opts.plain && list.length > 1 && faves.length ? choice(z.only, yn, function () { return only; }, function (v) { var id = m.id; only = v; var n = tunes().map(function (q) { return q.id; }).indexOf(id); show(n < 0 ? 0 : n); }) : null));
      draw(); [top, mid, bar].forEach(function (q) { q.inert = true; }); root.append(sheet); head.focus({ preventScroll: true });
    }
    function shut() { close(); if (opts.onclose) opts.onclose(); }
    function keys(e) {
      if (e.key === "Escape") { e.preventDefault(); if (sheet) tools(false); else shut(); return; }
      if (e.key !== "Tab") return; var f = [].filter.call((sheet || root).querySelectorAll("button:not([disabled])"), function (q) { return q.offsetParent; }), i = f.indexOf(document.activeElement); // Tab stays on this screen
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
    function away() { if (document.hidden && playing && steps[step] === "film") pause(); }
    document.addEventListener("keydown", keys); document.addEventListener("visibilitychange", away);
    var behind = [].filter.call(document.body.children, function (q) { return !q.inert && !/SCRIPT|STYLE/.test(q.tagName); }); behind.forEach(function (q) { q.inert = true; });
    open = function () { turn++; playing = false; halt(); if (ac) { var c = ac; setTimeout(function () { c.close(); }, 1000); } a.removeAttribute("src"); film.removeAttribute("src"); document.removeEventListener("keydown", keys); document.removeEventListener("visibilitychange", away); behind.forEach(function (q) { q.inert = false; }); root.remove(); document.documentElement.classList.remove("lt-lock"); if (before && before.isConnected) before.focus({ preventScroll: true }); };
    document.documentElement.classList.add("lt-lock"); document.body.append(root);
    if (home.wall && list.length > 1 && !opts.start) wall(); else { show(at); big.focus({ preventScroll: true }); }
  }

  // ---------- Words for the family's pages ----------
  var T = {
    en: {
      name: "A Voice from Home", other: "Español", busy: "One moment...", wrong: "Something went wrong. Please try again.", gone: "No longer available",
      lead: "Bring the voices of family and friends to someone you love. They open one link, press one large button, and listen.", easy: "No app, no password and nothing to type. They can play each message as often as they like, and someone they trust can press Play for them.",
      start: "Start a collection", example: "Hear how it works", quick: "Or send one simple letter", quickT: "A single letter, ready in a couple of minutes.", q: [["voice", "Record my voice", "Up to 3 minutes."], ["album", "Photos with my voice", "Familiar photos, and you telling what each one is."], ["classic", "Write it, and have it read", "Your words, read slowly by the storyteller."]],
      how: [["Make it", "Say who it's for and add your own voice, or write and choose a narrator."], ["Invite the family, if you like", "Today, next month or never. Children abroad, grandchildren, friends: each adds a message from their own phone. You say yes before it's heard."], ["Share one link", "You can keep adding messages. Their screen stays exactly the same."]],
      care: "It's a way to keep in touch, not a medical service. Please don't write health details here.", mine: "My collections", forT: "For {to}", n1: "1 message", nN: "{n} messages", wait1: "1 waiting for your yes", waitN: "{n} waiting for your yes", live: "Link is on", draft: "Not shared yet", heard: "Opened", openIt: "Open", remove: "Remove",
      newT: "Start a collection", to: "Who is it for?", toP: "The name they like to be called", from: "Who is it from?", fromP: "For example: Ana, or the whole family", lang: "Language of their screen", agree: "They'd like to receive this, or a person who may legally decide for them agrees.", create: "Create it", alone: "You can start on your own. Nobody is invited until you send them a link, and you can do that any day.",
      msgs: "1. The messages", none: "No messages yet. Add yours first.", add: "Add my message", refresh: "Check for new messages", yes: "Let them hear it", hide: "Hide it", isOn: "They can hear it", isWait: "Waiting for your yes", isOff: "Hidden", play: "Listen", up: "Move up", down: "Move down", save: "Save a copy", dropQ: "Remove for good?", ai: "Read by an AI narrator", own: "Own voice", bits: { p: "photos", f: "video", m: "music" },
      inv: "Invite family and friends", invO: "Optional, whenever you like", invT: "They add a message from their own phone. Only you and {to} can hear it, and nothing is heard before you say yes.", invM: "We're gathering voices for {to}. Add a message here, in your own voice (it takes two minutes):", copyL: "Or copy the link", isShut: "This link is off. Nobody can use it.", shut: "Turn this link off", openL: "Turn it on", renew: "Make a new link", renewQ: "The old one will stop working. Sure?",
      how2: "2. How it plays", intro: "Say who's speaking first", introT: "For example: “This is a message from Ana, your granddaughter.” Nobody has to remember.", flow: "Play all the messages in a row", flowT: "If it's off, it stops calmly after each one.", wall: "Choose a message by its picture", saved: "Saved", names: "Change the names or the language", saveB: "Save",
      give: "3. Share it with {to}", tryIt: "Try it as {to}", noMsg: "Add a message first. Then you can share it.", ready: "Everything is ready.", turnOn: "Turn on {to}'s link", liveT: "Send this link to {to}, or open it on their phone or tablet and add it to the home screen. It never asks for money, a password or an account.", liveM: "{to}, {from} left you some messages to listen to. Open this and press Play:", rest: "Pause {to}'s link", help: "A link for someone who helps", helpT: "For a caregiver or relative who presses Play for {to}. Share it only if {to} agrees, or if that person may legally decide for them. You can turn it off at any time.", opened: "Opened for the first time on {d}.", notYet: "Not opened yet.",
      plans: "Plans", have: "Your plan: {plan}", need: "This collection needs {plan}, or a bigger one.", bigger: "Make it bigger", off: "Paid plans open soon. Everything you made is saved.", pay: "Continue to payment", payN: "One payment, no subscription. You pay on Stripe's secure page. {to} never pays to listen.", payN2: "One payment, no subscription. The person listening never pays.", paid: "Payment received. Thank you!", paidW: "We're waiting for the payment to be confirmed. This page checks by itself.", paidF: "The payment didn't go through, and nothing was unlocked. You can try again.",
      P: { free: "Free", letter: "Premium audio letter", family: "Family voice collection", memory: "Interactive family memories" }, D: { free: "1 message of up to 1 minute. Kept 90 days.", letter: "1 message of up to 5 minutes, with 8 photos, a short video and soft music. Kept 1 year.", family: "Up to 20 messages from everyone, with photos, 5 videos and music. Kept 2 years.", memory: "Up to 60 messages, 15 videos, and choosing a message by its picture. Kept 3 years." }, forPlan: "Goes with {plan}",
      keep: "Keep, move or delete", until: "Kept until {d}.", zip: "Download everything", zipping: "Getting everything ready: {n}%", priv: "Copy my private link", privT: "It opens this page on another phone. Don't share it: whoever has it can change everything.", copied: "Copied!", del: "Delete this collection", delQ: "Delete it for everyone?", deleted: "The collection was deleted.", receipts: "Purchases", st: { paid: "Paid", refunded: "Refunded", disputed: "Under review" },
      addT: "A message for {to}", addS: "{from} is gathering voices for {to}. Add yours: a hello, a story, a song.", by: "Your name", rel: "Who are you to {to}? (optional)", relP: "For example: your granddaughter", relL: "Write this one in {l}, the language of {to}'s screen.", ti: "Name of this message (optional)", tiP: "For example: Happy birthday", way: "How do you want to do it?", W: { rec: "Record my voice", file: "Use a recording I have", text: "Write it, and have it read", film: "Only a video" },
      tip: "Speak slowly, say who you are, and tell them one thing about your day.", rec: "Start recording", stop: "Stop", again: "Record again", rem: "Remove", upto: "Up to {n} minutes", file: "Choose a recording", fileT: "A voice note or an audio file of up to 5 minutes. Only use a recording of yourself, or of someone who gave you permission.", read: "The words, if you'd like them on the screen (optional)", text: "Your words", textP: "Dear grandma, today we...", tlang: "Language of the words", nar: "Narrator", N: { woman: "A woman's voice", man: "A man's voice" }, narT: "It's an AI narrator, not your voice. {to}'s family can see that.", hear: "Listen first", making: "The narrator is reading: {n} of {t}",
      extra: "Add photos, a video or music (optional)", photos: "Add photos", alt: "Who or what is in it?", film: "Add a short video", filmT: "Up to a minute and a half.", music: "Soft music behind the voice", musicT: "Made by Homfetti, so there's nothing to license. They can turn it off.", introMe: "Start by saying who I am: “{s}”", ok: "It's my own voice, or I have that person's permission. People in the photos or video agree, and a parent agrees for children.", kind: "Please leave out health details. Avoid questions like “Do you remember me?”: just say who you are.", send: "Add my message", sending: "Sending: {n}%", errOk: "Please confirm the permission first.", errBy: "Write your name first.", errWay: { rec: "Record your message first.", file: "Choose a recording first.", text: "Write your words first.", film: "Choose a video first." },
      done: "Your message is with {from}!", doneT: "They'll listen first, and then {to} can hear it.", doneMe: "Your message is in.", more: "Add another message", undo: "Take my message back", yours: "Messages you added from this phone", undone: "Your message was deleted.", backTo: "Back to the collection",
      shutT: "That's all for now", shutB: "You can come back with the same link whenever you like.", openAgain: "Listen again", noOpen: "This can't be opened right now", noOpenB: "Please ask the person who sent it to you. You didn't do anything wrong.",
      E: { play: "That file can't be used. Try another one.", big: "That recording is too big. The limit is 38 MB.", long: "That recording is too long. The limit is 5 minutes.", bigfilm: "That video is too big. Try a shorter one, up to 38 MB.", longfilm: "That video is too long. The limit is a minute and a half.", norec: "This browser can't record. Open hommely.co/homfetti in Safari or Chrome.", nomic: "Homfetti needs your permission to use the microphone. Allow it and try again.", slow: "The narrator is taking too long. Try again.", offline: "You seem to be offline. Check your connection and try again.", empty: "Write your words first." }
    },
    es: {
      name: "Una voz desde casa", other: "English", busy: "Un momento...", wrong: "Algo salió mal. Inténtalo otra vez.", gone: "Ya no está disponible",
      lead: "Lleva las voces de la familia y los amigos a alguien que quieres. Abre un enlace, presiona un botón grande y escucha.", easy: "Sin aplicación, sin contraseña y sin escribir nada. Puede escuchar cada mensaje las veces que quiera, y alguien de confianza puede presionar el botón por esa persona.",
      start: "Empezar una colección", example: "Escuchar cómo funciona", quick: "O manda una sola carta", quickT: "Una carta sencilla, lista en un par de minutos. Esta parte está en inglés.", q: [["voice", "Grabar mi voz", "Hasta 3 minutos."], ["album", "Fotos con mi voz", "Fotos conocidas, y tú contando qué es cada una."], ["classic", "Escribirla y que la lean", "Tus palabras, leídas despacio por la narradora."]],
      how: [["Prepárala", "Di para quién es y agrega tu voz, o escribe y elige quién lo lee."], ["Invita a la familia, si quieres", "Hoy, el mes que viene o nunca. Hijos en otro país, nietos, amigos: cada uno agrega un mensaje desde su teléfono. Tú das el sí antes de que se escuche."], ["Comparte un enlace", "Puedes seguir agregando mensajes. La pantalla de esa persona no cambia."]],
      care: "Es una forma de estar cerca, no un servicio médico. Por favor, no escribas aquí datos de salud.", mine: "Mis colecciones", forT: "Para {to}", n1: "1 mensaje", nN: "{n} mensajes", wait1: "1 espera tu sí", waitN: "{n} esperan tu sí", live: "Enlace activo", draft: "Sin compartir", heard: "Ya se abrió", openIt: "Abrir", remove: "Quitar",
      newT: "Empezar una colección", to: "¿Para quién es?", toP: "Como le gusta que le digan", from: "¿De parte de quién?", fromP: "Por ejemplo: Ana, o toda la familia", lang: "Idioma de su pantalla", agree: "Esa persona quiere recibirlo, o está de acuerdo alguien que puede decidir legalmente por ella.", create: "Crearla", alone: "Puedes empezar por tu cuenta. Nadie recibe una invitación hasta que tú mandes un enlace, y puedes hacerlo cualquier día.",
      msgs: "1. Los mensajes", none: "Todavía no hay mensajes. Agrega el tuyo primero.", add: "Agregar mi mensaje", refresh: "Ver si hay mensajes nuevos", yes: "Que lo escuche", hide: "Ocultarlo", isOn: "Ya lo puede escuchar", isWait: "Espera tu sí", isOff: "Oculto", play: "Escuchar", up: "Subir", down: "Bajar", save: "Guardar una copia", dropQ: "¿Quitar para siempre?", ai: "Leído por una voz de IA", own: "Voz propia", bits: { p: "fotos", f: "video", m: "música" },
      inv: "Invita a la familia y a los amigos", invO: "Opcional, cuando quieras", invT: "Agregan un mensaje desde su teléfono. Solo tú y {to} pueden escucharlo, y nada se escucha antes de tu sí.", invM: "Estamos juntando voces para {to}. Agrega un mensaje aquí, con tu propia voz (toma dos minutos):", copyL: "O copia el enlace", isShut: "Este enlace está apagado. Nadie puede usarlo.", shut: "Apagar este enlace", openL: "Encenderlo", renew: "Hacer un enlace nuevo", renewQ: "El anterior dejará de funcionar. ¿Seguro?",
      how2: "2. Cómo suena", intro: "Decir primero quién habla", introT: "Por ejemplo: «Este es un mensaje de Ana, tu nieta». Nadie tiene que acordarse.", flow: "Poner todos los mensajes seguidos", flowT: "Si está apagado, se detiene con calma después de cada uno.", wall: "Elegir un mensaje por su foto", saved: "Guardado", names: "Cambiar los nombres o el idioma", saveB: "Guardar",
      give: "3. Compártela con {to}", tryIt: "Probarla como {to}", noMsg: "Agrega un mensaje primero. Después podrás compartirla.", ready: "Todo está listo.", turnOn: "Encender el enlace de {to}", liveT: "Manda este enlace a {to}, o ábrelo en su teléfono o tableta y agrégalo a la pantalla de inicio. Nunca pide dinero, contraseña ni cuenta.", liveM: "{to}, {from} te dejó unos mensajes para escuchar. Abre esto y presiona Escuchar:", rest: "Pausar el enlace de {to}", help: "Un enlace para quien ayuda", helpT: "Para quien cuida a {to} o un familiar que presiona el botón. Compártelo solo si {to} está de acuerdo, o si esa persona puede decidir legalmente. Puedes apagarlo cuando quieras.", opened: "Se abrió por primera vez el {d}.", notYet: "Todavía no se abre.",
      plans: "Planes", have: "Tu plan: {plan}", need: "Esta colección necesita {plan}, o un plan más grande.", bigger: "Hacerla más grande", off: "Los planes de pago abren pronto. Todo lo que hiciste está guardado.", pay: "Continuar al pago", payN: "Un solo pago, sin suscripción. Pagas en la página segura de Stripe. {to} nunca paga por escuchar.", payN2: "Un solo pago, sin suscripción. Quien escucha nunca paga.", paid: "Pago recibido. ¡Gracias!", paidW: "Esperamos la confirmación del pago. Esta página revisa sola.", paidF: "El pago no se completó y no se activó nada. Puedes intentarlo otra vez.",
      P: { free: "Gratis", letter: "Carta de voz premium", family: "Colección de voces de la familia", memory: "Recuerdos interactivos de la familia" }, D: { free: "1 mensaje de hasta 1 minuto. Se guarda 90 días.", letter: "1 mensaje de hasta 5 minutos, con 8 fotos, un video corto y música suave. Se guarda 1 año.", family: "Hasta 20 mensajes de todos, con fotos, 5 videos y música. Se guarda 2 años.", memory: "Hasta 60 mensajes, 15 videos, y elegir un mensaje por su foto. Se guarda 3 años." }, forPlan: "Va con {plan}",
      keep: "Guardar, mover o borrar", until: "Se guarda hasta el {d}.", zip: "Descargar todo", zipping: "Preparando todo: {n}%", priv: "Copiar mi enlace privado", privT: "Abre esta página en otro teléfono. No lo compartas: quien lo tenga puede cambiar todo.", copied: "¡Copiado!", del: "Borrar esta colección", delQ: "¿Borrarla para todos?", deleted: "La colección se borró.", receipts: "Compras", st: { paid: "Pagado", refunded: "Reembolsado", disputed: "En revisión" },
      addT: "Un mensaje para {to}", addS: "{from} está juntando voces para {to}. Agrega la tuya: un saludo, una historia, una canción.", by: "Tu nombre", rel: "¿Qué eres de {to}? (opcional)", relP: "Por ejemplo: tu nieta", relL: "Escribe esto en {l}, el idioma de la pantalla de {to}.", ti: "Nombre de este mensaje (opcional)", tiP: "Por ejemplo: Feliz cumpleaños", way: "¿Cómo quieres hacerlo?", W: { rec: "Grabar mi voz", file: "Usar una grabación que tengo", text: "Escribirlo y que lo lean", film: "Solo un video" },
      tip: "Habla despacio, di quién eres y cuéntale algo de tu día.", rec: "Empezar a grabar", stop: "Parar", again: "Grabar otra vez", rem: "Quitar", upto: "Hasta {n} minutos", file: "Elegir una grabación", fileT: "Una nota de voz o un audio de hasta 5 minutos. Usa solo una grabación tuya, o de alguien que te dio permiso.", read: "Las palabras, si quieres que se vean en la pantalla (opcional)", text: "Tus palabras", textP: "Querida abuela, hoy...", tlang: "Idioma de las palabras", nar: "Quién lo lee", N: { woman: "Voz de mujer", man: "Voz de hombre" }, narT: "Es una voz de IA, no la tuya. La familia de {to} puede verlo.", hear: "Escuchar antes", making: "Leyendo tus palabras: {n} de {t}",
      extra: "Agregar fotos, un video o música (opcional)", photos: "Agregar fotos", alt: "¿Quién o qué sale?", film: "Agregar un video corto", filmT: "Hasta un minuto y medio.", music: "Música suave detrás de la voz", musicT: "La hace Homfetti, así que no necesita licencia. Quien escucha puede apagarla.", introMe: "Empezar diciendo quién soy: «{s}»", ok: "Es mi propia voz, o tengo el permiso de esa persona. Quienes salen en las fotos o el video están de acuerdo, y por los niños, uno de sus padres.", kind: "Por favor, no cuentes datos de salud. Evita preguntas como «¿Te acuerdas de mí?»: mejor di quién eres.", send: "Agregar mi mensaje", sending: "Enviando: {n}%", errOk: "Primero confirma el permiso.", errBy: "Primero escribe tu nombre.", errWay: { rec: "Primero graba tu mensaje.", file: "Primero elige una grabación.", text: "Primero escribe tus palabras.", film: "Primero elige un video." },
      done: "¡Tu mensaje ya le llegó a {from}!", doneT: "Primero lo escuchan ellos, y después {to} podrá oírlo.", doneMe: "Tu mensaje ya está.", more: "Agregar otro mensaje", undo: "Retirar mi mensaje", yours: "Mensajes que agregaste desde este teléfono", undone: "Tu mensaje se borró.", backTo: "Volver a la colección",
      shutT: "Eso es todo por ahora", shutB: "Puedes volver con el mismo enlace cuando quieras.", openAgain: "Escuchar otra vez", noOpen: "Esto no se puede abrir ahora", noOpenB: "Pregúntale a quien te lo envió. No hiciste nada mal.",
      E: { play: "Ese archivo no se puede usar. Prueba con otro.", big: "Esa grabación es muy pesada. El límite es 38 MB.", long: "Esa grabación es muy larga. El límite es 5 minutos.", bigfilm: "Ese video es muy pesado. Prueba con uno más corto, de hasta 38 MB.", longfilm: "Ese video es muy largo. El límite es un minuto y medio.", norec: "Este navegador no puede grabar. Abre hommely.co/homfetti en Safari o Chrome.", nomic: "Homfetti necesita tu permiso para usar el micrófono. Permítelo e inténtalo otra vez.", slow: "La lectura está tardando mucho. Inténtalo otra vez.", offline: "Parece que no hay conexión. Revísala e inténtalo otra vez.", empty: "Primero escribe tus palabras." }
    }
  };
  T.fr = { relP: "Par exemple : votre petite-fille", shutT: "C'est tout pour le moment", shutB: "Vous pouvez revenir avec le même lien quand vous voulez.", openAgain: "Réécouter", noOpen: "Ceci ne peut pas s'ouvrir maintenant", noOpenB: "Demandez à la personne qui vous l'a envoyé. Vous n'avez rien fait de mal.", busy: "Un moment..." };
  function ui() { var u = store(UI); return u === "es" || u === "en" ? u : /^es/.test(navigator.language || "") ? "es" : "en"; }
  function t(k, o, lang) { var s = T[lang || ui()][k]; return typeof s === "string" ? fill(s, o) : s; }
  function oops(e) { return e.key ? t("E")[e.key] || t("wrong") : e.message || t("wrong"); }
  function btn(cls, text, fn, more) { return h("button", Object.assign({ type: "button", class: "btn " + cls, onclick: fn }, more), text); }
  function link(cls, text, href) { return h("a", { class: "btn " + cls, href: href }, text); }
  function answer(r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw Object.assign(new Error(j.error || t("wrong")), { status: r.status }); return j; }); }
  function api(body) { return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({ ui: ui() }, body)) }).then(answer, function () { throw new Error(t("E").offline); }); }
  function where(id, msg, part) { return API + "?ui=" + ui() + "&id=" + id + "&msg=" + msg + "&part=" + part; }
  function money(n, cur) { try { return cur.toUpperCase() + " " + new Intl.NumberFormat("en", { style: "currency", currency: cur.toUpperCase(), currencyDisplay: "narrowSymbol", minimumFractionDigits: n % 100 ? 2 : 0, maximumFractionDigits: n % 100 ? 2 : 0 }).format(n / 100); } catch (e) { return cur.toUpperCase() + " " + (n / 100).toFixed(2); } }
  function dayOf(ms) { return new Date(ms).toLocaleDateString(ui(), { year: "numeric", month: "long", day: "numeric" }); }
  function mineAll() { return store(STORE) || {}; }
  function keep(id, x) { var m = mineAll(); if (x) m[id] = x; else delete m[id]; store(STORE, m); }
  function top(kids, wide) { return h("div", { class: "wrap pad stack bk vf" + (wide ? "" : " narrow"), lang: ui() }, h("div", { class: "row end" }, btn("xs ghost", t("other"), function () { store(UI, ui() === "es" ? "en" : "es"); again(); }, { lang: ui() === "es" ? "en" : "es" })), kids); }
  function page(name, draw) { again = draw; X.title(name); draw(); }
  function wait() { X.render(h("div", { class: "spin" }, X.img("flit"), h("p", { role: "status", text: t("busy") }))); }
  function sorry(e) { page(t("name"), function () { X.render(top([h("h1", { text: t("name") }), X.say("flit", e.message), h("div", { class: "row" }, link("spark", t("name"), "#/voice-from-home"))])); }); }
  function chips(label, opts, get, set) {
    var box = h("div", { class: "typepick", role: "group", "aria-label": label });
    Object.keys(opts).forEach(function (k) { box.append(h("button", { type: "button", class: "chip", "data-k": k, "aria-pressed": String(get() === k), onclick: function () { set(k); [].forEach.call(box.children, function (c) { c.setAttribute("aria-pressed", String(c.getAttribute("data-k") === k)); }); } }, opts[k])); });
    return h("div", { class: "stack", style: "gap:8px" }, h("b", { text: label }), box);
  }
  function input(d, key, label, attrs, tag) { var i = h(tag || "input", Object.assign({ oninput: function (e) { d[key] = e.target.value; } }, attrs)); i.value = d[key] || ""; return h("label", null, label, i); }
  function tick(id, on, title, more, fn) { return h("label", { class: "check vf-tick" }, h("input", { type: "checkbox", id: id, checked: on || null, onchange: function (e) { fn(e.target.checked, e.target); } }), h("span", null, h("b", { text: title }), more ? h("small", { text: more }) : null)); }
  function sure(b, ask, fn) { b.addEventListener("click", function () { if (b.dataset.sure) return fn(b); var was = b.textContent; b.dataset.sure = "1"; b.textContent = ask; setTimeout(function () { delete b.dataset.sure; if (b.isConnected && !b.disabled) b.textContent = was; }, 5000); }); return b; }
  function pair(v) { var m = /^([a-z0-9]{12})\.([a-z0-9]{16,40})$/.exec(v || ""); return m ? { id: m[1], key: m[2] } : null; }

  // Fetches a message's files, one time each. Only one video is kept, so an old phone doesn't run out of memory.
  function loader(id, key) {
    var got = {}, film = "";
    function bytes(m, name) {
      var p = name === "voice" || name === "film" ? m[name] : null, list = []; if (p) for (var i = 0; i < p.parts; i++) list.push(name[0] + i); else list.push(name === "intro" ? "i0" : name);
      return Promise.all(list.map(function (k) { return fetch(where(id, m.id, k), { headers: { "x-home-key": key } }).then(function (r) { return r.ok ? r.blob() : answer(r); }); })).then(function (b) { return new Blob(b, { type: p ? (p.type === "video/quicktime" ? "video/mp4" : p.type) : name === "intro" ? "audio/mpeg" : "image/jpeg" }); });
    }
    function media(m, name) {
      var k = m.id + name; if (got[k]) return got[k];
      if (name === "film") { if (film && got[film]) { got[film].then(URL.revokeObjectURL, function () {}); delete got[film]; } film = k; }
      got[k] = bytes(m, name).then(function (b) { return URL.createObjectURL(b); }); got[k].catch(function () { delete got[k]; }); return got[k];
    }
    media.bytes = bytes; return media;
  }

  // ---------- The door ----------
  function front() {
    page(t("name"), function () {
      var m = mineAll(), ids = Object.keys(m).sort(function (a, b) { return m[b].at - m[a].at; }), list = h("div", { class: "stack" }), offers = h("div", { class: "stack" });
      function quick(q) { return h("a", { class: "btn ghost", href: "#/letter/" + q[0], onclick: function () { X.easy = window.HomfettiLetters.simple = true; } }, q[1]); }
      X.render(top([h("h1", { text: t("name") }), h("p", { class: "lead", text: t("lead") }), h("p", { text: t("easy") }), h("div", { class: "row" }, link("spark", t("start"), "#/home/new"), btn("ghost", t("example"), example)), list,
        h("ol", { class: "bk-how" }, t("how").map(function (q) { return h("li", null, h("b", { text: q[0] }), h("span", { text: q[1] })); })), offers,
        h("section", { class: "card stack" }, h("h2", { text: t("quick") }), h("p", { text: t("quickT") }), h("div", { class: "row" }, t("q").map(quick))), h("p", { class: "small muted", text: t("care") }), ids.length ? X.signinHint() : null], true));
      api({ op: "plans" }).then(function (c) { offers.replaceChildren(h("h2", { text: t("plans") }), h("ul", { class: "vf-plans" }, Object.keys(c.plans).map(function (k) { return h("li", null, h("b", { text: t("P")[k] }), h("strong", { text: k === "free" ? money(0, c.currency) : money(c.prices[c.currency][k], c.currency) }), h("span", { text: t("D")[k] })); })), h("p", { class: "small muted", text: t("payN2") }), c.mode === "off" ? h("p", { class: "bk-soon", text: t("off") }) : ""); }, function () {});
      if (!ids.length) return;
      function rows(st) {
        list.replaceChildren(h("h2", { text: t("mine") }), h("ul", { class: "people" }, ids.map(function (id) {
          var q = st && st[id], gone = q && q.gone, s = !st ? t("busy") : !q || gone ? t("gone") : [q.msgs === 1 ? t("n1") : t("nN", { n: q.msgs }), q.wait ? t(q.wait === 1 ? "wait1" : "waitN", { n: q.wait }) : "", t(q.live ? q.opened ? "heard" : "live" : "draft")].filter(Boolean).join(" · ");
          return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: t("forT", { to: q && q.to || m[id].to }) }), h("div", { class: "small muted", text: s })), gone ? btn("sm ghost", t("remove"), function () { keep(id); X.homeGone(id); front(); }) : link("sm", t("openIt"), "#/home/" + id));
        })));
      }
      rows(); api({ op: "mine", homes: ids.slice(0, 40).map(function (id) { return { id: id, owner: m[id].owner }; }) }).then(function (r) { rows(r.homes); }, function () {});
    });
  }
  function example() { // read by the narrator right now, with made-up people
    var es = ui() === "es", say = es ? ["Hola, abuela Rosa. Soy Ana, tu nieta. Hoy hicimos pan de queso con tu receta.", "La cocina huele a tu casa. Te mando un abrazo grande."] : ["Hello, Grandma Rosa. It's Ana, your granddaughter. Today we baked bread with your recipe.", "The kitchen smells like your house. I'm sending you a big hug."], made = null;
    var m = { id: "x", by: "Ana", rel: es ? "tu nieta" : "your granddaughter", title: "", text: "", lang: ui(), photos: 1, alts: [""], voice: { secs: 12, caps: [{ t: 0, text: say[0] }, { t: 6, text: say[1] }] } };
    listen({ to: "Rosa", from: "Ana", lang: ui(), msgs: [m] }, function (q, name) {
      if (name === "p0") return Promise.resolve("img/spark.svg");
      return made = made || M.narrate(say.join(" "), ui(), "woman").then(function (c) { m.voice.caps = c.caps; return c.url; }, function (e) { made = null; throw e; });
    }, { plain: true });
  }

  function names(d, submit, text, err) {
    return [input(d, "to", t("to"), { id: "vf-to", maxlength: 40, required: true, placeholder: t("toP"), autocomplete: "off" }), input(d, "from", t("from"), { id: "vf-from", maxlength: 60, required: true, placeholder: t("fromP") }), chips(t("lang"), { en: "English", es: "Español", fr: "Français" }, function () { return d.lang; }, function (k) { d.lang = k; }), submit, err, h("div", { class: "row" }, h("button", { class: "btn spark", type: "submit" }, text))];
  }
  function create() {
    var d = { to: "", from: "", lang: ui() };
    page(t("newT"), function () {
      var err = h("p", { class: "err", role: "alert" });
      X.render(top([h("h1", { text: t("newT") }), h("form", { class: "card stack", onsubmit: function (e) {
        e.preventDefault(); err.textContent = ""; var b = e.target.querySelector("[type=submit]"); b.disabled = true;
        api(Object.assign({ op: "create" }, d)).then(function (r) { keep(r.id, { owner: r.owner, to: d.to, at: Date.now() }); X.letterSent(); X.go("#/home/" + r.id); }, function (x) { err.textContent = x.message; b.disabled = false; });
      } }, names(d, h("p", { class: "small muted", text: t("alone") }), t("create"), err)), h("p", { class: "small muted", text: t("care") })]));
    });
  }

  // ---------- The organizer's page ----------
  function manage(code, rest) {
    var two = pair(code), id = two ? two.id : code, saved = mineAll()[id], owner = two ? two.key : saved && saved.owner, r = null, b = null, media = loader(id, owner), paid = rest[0] === "paid" ? rest[1] : "", state = "", inviting = null, agreed = false;
    if (!owner) return sorry(new Error(t("gone")));
    wait();
    function call(body) { return api(Object.assign({ id: id, owner: owner }, body)).then(function (x) { r = x; b = x.home; return x; }); }
    (paid ? call({ op: "confirm", order: paid }) : call({ op: "manage" })).then(function () {
      if (!saved) { keep(id, { owner: owner, to: b.to, at: b.at }); X.letterSent(); }
      if (two) return X.go("#/home/" + id); // the secret leaves the address bar
      if (rest[0] === "add") return form({ owner: owner, home: b });
      if (paid) { state = r.order.status; if (state === "pending") poll(0); }
      page(t("forT", b), draw); if (paid) { var g = document.getElementById("vf-give"); if (g) g.scrollIntoView(); }
    }, sorry);
    var here = location.hash;
    function poll(n) { setTimeout(function () { if (location.hash !== here || n > 20) return; call({ op: "confirm", order: paid }).then(function () { state = r.order.status; draw(); if (state === "pending") poll(n + 1); }, function () { poll(n + 1); }); }, 3000 + n * 500); }
    function act(body, where) { return call(body).then(function () { draw(); if (where) { var q = document.getElementById(where); if (q) q.focus({ preventScroll: true }); } }, function (e) { X.toast(e.message); draw(); if (e.status === 402) { var g = document.getElementById("vf-plan"); if (g) { g.open = true; g.scrollIntoView({ block: "center" }); } } }); }
    function draw() { var y = window.scrollY; X.render(top([h("h1", { text: t("forT", b) }), paid && state ? h("p", { class: state === "paid" ? "bk-soon" : "bk-test", role: "status", text: t(state === "paid" ? "paid" : state === "pending" ? "paidW" : "paidF") }) : null, messages(), invite(), playing(), give(), keepIt()])); window.scrollTo(0, y); }
    function whole(only) { return Object.assign({}, b, { faves: [], msgs: only ? [only] : b.msgs.filter(function (m) { return m.on; }) }); }
    function kinds(m) { return [m.voice ? m.voice.ai ? t("ai") : t("own") : "", m.photos ? m.photos + " " + t("bits").p : "", m.film ? t("bits").f : "", m.music ? t("bits").m : ""].filter(Boolean).join(" · "); }
    function messages() {
      return h("section", { class: "card stack" }, h("h2", { text: t("msgs") }), b.msgs.length ? h("ol", { class: "bk-pages vf-msgs" }, b.msgs.map(function (m, i) {
        var label = m.by + (m.title ? ": " + m.title : ""), th = m.photos ? h("img", { class: "bk-th", alt: "" }) : null; if (th) media(m, "p0").then(function (u) { th.src = u; }, function () {});
        function swap(d) { var l = b.msgs.map(function (q) { return q.id; }); l.splice(i, 1); l.splice(i + d, 0, m.id); act({ op: "order", msgs: l }, "vf-" + (d < 0 ? "up" : "dn") + m.id); }
        return h("li", null, th, h("div", null, h("b", { text: label }), h("div", { class: "small muted", text: [m.rel, kinds(m)].filter(Boolean).join(" · ") }), h("span", { class: "bk-tag" + (m.on ? " vf-on" : ""), text: t(m.on ? "isOn" : m.mine ? "isOff" : "isWait") })),
          h("div", { class: "row" }, btn("sm " + (m.on ? "ghost" : "teal"), t(m.on ? "hide" : "yes"), function () { act({ op: "allow", msg: m.id, on: !m.on }, "vf-on" + m.id); }, { id: "vf-on" + m.id, "aria-label": t(m.on ? "hide" : "yes") + ", " + label }), btn("sm flit", t("play"), function () { listen(whole(m), media, { plain: true }); }, { "aria-label": t("play") + ", " + label }),
            i ? btn("sm ghost", t("up"), function () { swap(-1); }, { id: "vf-up" + m.id, "aria-label": t("up") + ", " + label }) : null, i < b.msgs.length - 1 ? btn("sm ghost", t("down"), function () { swap(1); }, { id: "vf-dn" + m.id, "aria-label": t("down") + ", " + label }) : null,
            btn("sm ghost", t("save"), function (e) { download([m], e.currentTarget); }, { "aria-label": t("save") + ", " + label }), sure(btn("sm danger", t("remove"), null, { "aria-label": t("remove") + ", " + label }), t("dropQ"), function () { act({ op: "drop", msg: m.id }); })));
      })) : h("p", { text: t("none") }), h("div", { class: "row" }, link("spark", t("add"), "#/home/" + id + "/add"), btn("sm ghost", t("refresh"), function () { act({ op: "manage" }); })));
    }
    function shared(kind, route, text) {
      var l = b.links[kind], url = X.base() + route + id + "." + l.key;
      return [l.on ? [X.sendButtons(t("name"), text + " " + url), h("label", null, t("copyL"), h("input", { id: "vf-l-" + kind, readonly: true, value: url, onclick: function (e) { e.target.select(); } }))] : h("p", { text: t("isShut") }),
        h("div", { class: "row" }, btn("sm ghost", t(l.on ? "shut" : "openL"), function () { act({ op: "link", what: kind, on: !l.on }, "vf-s-" + kind); }, { id: "vf-s-" + kind }), l.on ? sure(btn("sm ghost", t("renew")), t("renewQ"), function () { act({ op: "link", what: kind, renew: true }, "vf-s-" + kind); }) : null)];
    }
    function invite() { // folded until the organizer wants it, or until a relative has sent something
      if (inviting === null) inviting = b.msgs.some(function (m) { return !m.mine; });
      return h("details", { class: "card vf-inv", open: inviting || null, ontoggle: function (e) { inviting = e.currentTarget.open; } }, h("summary", null, h("h2", { text: t("inv") }), h("span", { class: "small muted", text: t("invO") })), h("div", { class: "stack" }, h("p", { text: t("invT", b) }), shared("invite", "#/join/", t("invM", b))));
    }
    function edit(more) { return Object.assign({ op: "edit", to: b.to, from: b.from, lang: b.lang, intro: b.intro, flow: b.flow, wall: b.wall }, more); }
    function playing() {
      var d = { to: b.to, from: b.from, lang: b.lang }, err = h("p", { class: "err", role: "alert" });
      function sw(k) { return function (v) { var q = {}; q[k] = v; act(edit(q), "vf-" + k); }; }
      return h("section", { class: "card stack" }, h("h2", { text: t("how2") }), tick("vf-intro", b.intro, t("intro"), t("introT"), sw("intro")), tick("vf-flow", b.flow, t("flow"), t("flowT"), sw("flow")), tick("vf-wall", b.wall, t("wall"), t("forPlan", { plan: t("P").memory }), sw("wall")),
        h("details", { class: "bk-x" }, h("summary", null, h("b", { text: t("names") })), h("form", { class: "stack", onsubmit: function (e) { e.preventDefault(); err.textContent = ""; call(edit(d)).then(function () { X.toast(t("saved")); draw(); }, function (x) { err.textContent = x.message; }); } }, names(d, null, t("saveB"), err))));
    }
    function give() {
      var on = b.msgs.some(function (m) { return m.on; }), box = h("section", { class: "card stack", id: "vf-give" }, h("h2", { text: t("give", b) }));
      if (!on) { box.append(h("p", { text: t("noMsg") })); return box; }
      box.append(h("div", { class: "row" }, btn("flit", t("tryIt", b), function () { listen(whole(), media, { plain: true }); })));
      if (b.plan !== "free") box.append(h("p", null, h("b", { text: t("have", { plan: t("P")[b.plan] }) })));
      if (!b.fits) { box.append(h("p", { text: t("need", { plan: t("P")[b.needs || "memory"] }) }), plans(b.needs || "memory")); return box; }
      if (!b.live) box.append(h("p", { text: t("ready") }), b.agreed ? "" : tick("vf-agree", agreed, t("agree"), "", function (v) { agreed = v; }), h("div", { class: "row" }, btn("spark", t("turnOn", b), function () { act({ op: "live", on: true, agreed: agreed }); })));
      else box.append.apply(box, [h("p", { text: t("liveT", b) })].concat(shared("listen", "#/listen/", t("liveM", b)).flat(), h("p", { class: "small muted", text: b.opened ? t("opened", { d: dayOf(b.opened) }) : t("notYet") }),
        h("details", { class: "bk-x", open: b.links.helper.on || null }, h("summary", null, h("b", { text: t("help") })), h("div", { class: "stack" }, h("p", { text: t("helpT", b) }), shared("helper", "#/listen/", t("liveM", b)))), h("div", { class: "row" }, btn("sm ghost", t("rest", b), function () { act({ op: "live", on: false }); }))));
      if (b.plan !== "memory") box.append(h("details", { class: "bk-x", id: "vf-plan" }, h("summary", null, h("b", { text: t("bigger") })), h("div", { class: "stack" }, plans())));
      return box;
    }
    function plans(from) {
      var box = h("div", { class: "stack" });
      api({ op: "plans" }).then(function (c) {
        var all = Object.keys(c.plans), list = all.slice(from ? all.indexOf(from) : all.indexOf(b.plan) + 1), pick = list[0], good = r.orders.filter(function (o) { return o.status === "paid"; }), cur = good.length ? good[0].currency : c.currency, had = good.reduce(function (s, o) { return s + o.amount; }, 0), err = h("p", { class: "err", role: "alert" }), go;
        function cost(k) { return money(Math.max(0, c.prices[cur][k] - had), cur); }
        var opts = h("div", { class: "bk-pick", role: "group", "aria-label": t("plans") }, list.map(function (k) { return h("button", { type: "button", "aria-pressed": String(k === pick), onclick: function (e) { pick = k; [].forEach.call(opts.children, function (q) { q.setAttribute("aria-pressed", String(q === e.currentTarget)); }); if (go) go.textContent = t("pay") + " · " + cost(k); } }, h("b", { text: t("P")[k] }), h("span", { text: t("D")[k] }), h("strong", { text: cost(k) })); }));
        box.replaceChildren(opts, c.mode === "off" ? h("p", { class: "bk-soon", text: t("off") }) : h("div", { class: "row" }, go = btn("spark", t("pay") + " · " + cost(pick), function () { err.textContent = ""; go.disabled = true; api({ op: "checkout", id: id, owner: owner, plan: pick, currency: cur }).then(function (q) { location.href = q.url; if (q.url.indexOf("#/pay/") > 0) go.disabled = false; }, function (e) { go.disabled = false; err.textContent = e.message; }); })), err, h("p", { class: "small muted", text: t("payN", b) }));
      }, function (e) { box.replaceChildren(h("p", { class: "err", text: e.message })); });
      return box;
    }
    function download(list, button) {
      var was = button.textContent, files = [], n = 0, jobs = [], es = ui() === "es"; button.disabled = true;
      function clean(s) { return s.replace(/[^\p{L}\p{N} ._-]+/gu, " ").trim().slice(0, 60); }
      list.forEach(function (m, i) {
        var dir = ("0" + (i + 1)).slice(-2) + " " + clean(m.by + (m.title ? " - " + m.title : "")) + "/", ext = { "audio/mpeg": "mp3", "audio/wav": "wav", "audio/webm": "webm", "audio/mp4": "m4a" };
        if (m.voice) jobs.push([m, "voice", dir + (es ? "voz." : "voice.") + ext[m.voice.type]]); if (m.film) jobs.push([m, "film", dir + "video." + (m.film.type === "video/webm" ? "webm" : m.film.type === "video/quicktime" ? "mov" : "mp4")]);
        for (var k = 0; k < m.photos; k++) jobs.push([m, "p" + k, dir + (es ? "foto-" : "photo-") + (k + 1) + ".jpg"]);
        var words = [introOf(m, b.lang), m.title, m.text || (m.voice && m.voice.caps || []).map(function (c) { return c.text; }).join(" "), (m.alts || []).map(function (a, k) { return a ? (es ? "Foto " : "Photo ") + (k + 1) + ": " + a : ""; }).filter(Boolean).join("\n")].filter(Boolean).join("\n\n"); files.push([dir + (es ? "palabras.txt" : "words.txt"), new Blob([words])]);
      });
      jobs.reduce(function (p, j) { return p.then(function () { return media.bytes(j[0], j[1]); }).then(function (f) { files.push([j[2], f]); button.textContent = t("zipping", { n: Math.round(++n / jobs.length * 100) }); }); }, Promise.resolve())
        .then(function () { return M.zip(files); }).then(function (z) { M.save(z, clean(t("name") + " - " + b.to) + ".zip"); }).catch(function (e) { X.toast(oops(e)); }).then(function () { button.disabled = false; button.textContent = was; });
    }
    function keepIt() {
      return h("section", { class: "card stack" }, h("h2", { text: t("keep") }), h("p", { text: t("until", { d: dayOf(b.exp) }) }), r.orders.length ? h("div", { class: "stack" }, h("b", { text: t("receipts") }), h("ul", { class: "people" }, r.orders.map(function (o) { return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: t("P")[o.plan] || o.plan }), h("div", { class: "small muted", text: [t("st")[o.status] || o.status, money(o.amount, o.currency), o.paidAt || o.at ? dayOf(o.paidAt || o.at) : ""].filter(Boolean).join(" · ") }))); }))) : null,
        h("div", { class: "row" }, b.msgs.length ? btn("sm teal", t("zip"), function (e) { download(b.msgs, e.currentTarget); }) : null, btn("sm ghost", t("priv"), function () { X.copy(X.base() + "#/home/" + id + "." + owner, t("copied")); })), h("p", { class: "small muted", text: t("privT") }),
        h("div", { class: "row" }, sure(btn("sm danger", t("del")), t("delQ"), function (q) { q.disabled = true; api({ op: "delete", id: id, owner: owner }).then(function () { keep(id); X.homeGone(id); X.toast(t("deleted")); X.go("#/voice-from-home"); }, function (e) { q.disabled = false; X.toast(e.message); }); })));
    }
  }

  // ---------- Adding a message: the organizer, or a relative with the invitation ----------
  function join(code) {
    var k = pair(code); if (!k) return sorry(new Error(t("gone"))); wait();
    api({ op: "invited", id: k.id, invite: k.key }).then(function (r) { form({ invite: k.key, home: r.home }); }, sorry);
  }
  function form(o) {
    var b = o.home, d = { by: "", rel: "", title: "", text: "", lang: b.lang, who: "woman", way: "rec", intro: true, music: false, ok: false, photos: [], film: null, rec: null, file: null, read: null }, off = false;
    M.wake();
    page(t("addT", b), draw);
    function urls(c) { if (c && c.url) URL.revokeObjectURL(c.url); }
    function draw() {
      var err = h("p", { class: "err", role: "alert", tabindex: "-1" }), slot = h("div", { class: "stack" }), shots = h("div", { class: "stack" }), clip = h("div", { class: "stack" }), send, stat = h("p", { role: "status", class: "small" }), introT = h("span");
      function fail(e) { err.textContent = typeof e === "string" ? (e ? t("E")[e] || e : "") : oops(e); if (err.textContent) err.scrollIntoView({ block: "center" }); }
      function me() { introT.textContent = t("introMe", { s: introOf({ by: d.by.trim() || "…", rel: d.rel.trim() }, b.lang) }); }
      function picker(id, text, accept, many, fn) { var i = h("input", { type: "file", id: id, accept: accept, multiple: many || null, class: "sr", onchange: function () { var l = [].slice.call(i.files); i.value = ""; fail(""); if (l.length) fn(l); } }); return h("label", { class: "btn teal vf-file" }, text, i); }
      function way() {
        var w = d.way;
        if (w === "rec") slot.replaceChildren(h("p", { text: t("tip") }), M.recorder({ h: X.h, max: 300, get: function () { return d.rec; }, set: function (c) { urls(d.rec); d.rec = c; }, fail: fail, busy: function (v) { off = v; if (send) send.disabled = v; }, words: { rec: t("rec"), stop: t("stop"), again: t("again"), rem: t("rem"), upto: t("upto", { n: 5 }) } }), said());
        else if (w === "file") { var got = h("div", { class: "stack" }), pick = picker("vf-file", t("file"), "audio/*,.m4a,.mp3,.wav,.ogg,.opus,.webm,.aac", false, function (l) { got.replaceChildren(h("p", { role: "status", text: t("busy") })); M.fromFile(l[0], 300).then(function (c) { urls(d.file); d.file = c; show(); }, function (e) { show(); fail(e); }); }), show = function () { got.replaceChildren(d.file ? h("audio", { src: d.file.url, controls: true }) : ""); }; show(); slot.replaceChildren(h("p", { text: t("fileT") }), h("div", { class: "row" }, pick), got, said()); }
        else if (w === "text") {
          var nar = h("div"), hear = h("div", { class: "stack" }), lang = h("select", { id: "vf-lang", onchange: function (e) { d.lang = e.target.value; d.read = null; hear.replaceChildren(); voices(); } }, [["en", "English"], ["es", "Español"], ["fr", "Français"]].map(function (q) { return h("option", { value: q[0] }, q[1]); })); lang.value = d.lang;
          var voices = function () { nar.replaceChildren(); M.voices(d.lang).then(function (v) { var opt = {}; v.forEach(function (q) { var k = q.id || q; if (t("N")[k]) opt[k] = t("N")[k]; }); if (!opt[d.who]) d.who = "woman"; if (Object.keys(opt).length > 1) nar.replaceChildren(chips(t("nar"), opt, function () { return d.who; }, function (k) { d.who = k; d.read = null; hear.replaceChildren(); })); }); };
          var words = input(d, "text", t("text"), { id: "vf-text", maxlength: 3000, rows: 7, placeholder: t("textP") }, "textarea"); words.addEventListener("input", function () { d.read = null; hear.replaceChildren(); });
          slot.replaceChildren(words, h("label", null, t("tlang"), lang), nar, h("p", { class: "small muted", text: t("narT", b) }), h("div", { class: "row" }, btn("sm teal", t("hear"), function (e) { var q = e.currentTarget; fail(""); q.disabled = true; read(function (n, m) { stat2.textContent = t("making", { n: n, t: m }); }).then(function (c) { stat2.textContent = ""; hear.replaceChildren(h("audio", { src: c.url, controls: true })); }, function (x) { stat2.textContent = ""; fail(x); }).then(function () { q.disabled = false; }); })), hear); var stat2 = h("p", { role: "status", class: "small" }); hear.before(stat2); voices();
        } else slot.replaceChildren();
        clipBox();
      }
      function said() { return input(d, "text", t("read"), { id: "vf-text", maxlength: 3000, rows: 3 }, "textarea"); }
      function read(step) { if (!d.text.trim()) return Promise.reject(Object.assign(new Error(), { key: "empty" })); if (d.read) return Promise.resolve(d.read); return M.narrate(d.text, d.lang, d.who, step).then(function (c) { if (c.secs > 302) throw Object.assign(new Error(), { key: "long" }); d.read = c; return c; }); }
      function photos() {
        shots.replaceChildren(d.photos.length < 8 ? h("div", { class: "row" }, picker("vf-photos", t("photos"), "image/*", true, function (l) { l.slice(0, 8 - d.photos.length).reduce(function (p, f) { return p.then(function () { return window.HomfettiLetters.shrink(f); }).then(function (z) { d.photos.push({ blob: z, url: URL.createObjectURL(z), alt: "" }); }); }, Promise.resolve()).catch(function () { fail("play"); }).then(photos); })) : "",
          d.photos.length ? h("ul", { class: "vf-shots" }, d.photos.map(function (p, i) { return h("li", null, h("img", { src: p.url, alt: "" }), h("label", null, t("alt"), h("input", { value: p.alt, maxlength: 140, oninput: function (e) { p.alt = e.target.value; } })), btn("sm ghost", t("rem"), function () { urls(p); d.photos.splice(i, 1); photos(); }, { "aria-label": t("rem") + ", " + (i + 1) })); })) : "");
      }
      function clipBox() {
        var box = h("div", { class: "stack" }, h("p", { class: "small muted", text: t("filmT") }), h("div", { class: "row" }, picker("vf-film", t("film"), "video/*", false, function (l) { M.film(l[0], 90).then(function (c) { urls(d.film); d.film = c; clipBox(); }, fail); }), d.film ? btn("sm ghost", t("rem"), function () { urls(d.film); d.film = null; clipBox(); }) : null), d.film ? h("video", { src: d.film.url, controls: true, playsinline: true, class: "vf-clip" }) : null);
        if (d.way === "film") { slot.replaceChildren(box, said()); clip.replaceChildren(); } else clip.replaceChildren(box);
      }
      function go(e) {
        e.preventDefault(); if (off) return; fail("");
        var w = d.way, has = w === "text" ? d.text.trim() : w === "film" ? d.film : d[w];
        if (!d.by.trim()) return fail(t("errBy")); if (!has) return fail(t("errWay")[w]); if (!d.ok) return fail(t("errOk"));
        send.disabled = true; stat.textContent = t("busy");
        var made = null, voice = null, intro = null;
        (w === "text" ? read(function (n, m) { stat.textContent = t("making", { n: n, t: m }); }) : Promise.resolve(w === "film" ? null : d[w])).then(function (c) {
          voice = c; return d.intro ? M.narrate(introOf({ by: d.by.trim(), rel: d.rel.trim() }, b.lang), b.lang, "woman").then(function (i) { intro = i; }, function () {}) : null; // without the introduction, the name is still on the screen
        }).then(function () {
          var files = [].concat(voice ? M.pieces("v", voice.blob) : [], d.film ? M.pieces("f", d.film.blob) : [], d.photos.map(function (p, i) { return ["p" + i, p.blob]; }), intro ? [["i0", intro.blob]] : []);
          function part(c, k) { return c ? { type: c.type, secs: Math.ceil(c.secs), parts: M.pieces(k, c.blob).length } : null; }
          return api({ op: "add", id: b.id, owner: o.owner, invite: o.invite, by: d.by, rel: d.rel, title: d.title, text: d.text, lang: d.lang, voice: voice ? Object.assign(part(voice, "v"), { ai: !!voice.ai, caps: voice.caps || [] }) : null, film: part(d.film, "f"), photos: d.photos.length, alts: d.photos.map(function (p) { return p.alt; }), intro: !!intro, music: d.music, agreed: d.ok }).then(function (r) {
            made = r; stat.textContent = t("sending", { n: 0 }); return M.upload(function (n) { return where(b.id, r.msg, n); }, { "x-home-key": r.secret }, files, function (n) { stat.textContent = t("sending", { n: n }); });
          }).then(function () { return api({ op: "done", id: b.id, msg: made.msg, secret: made.secret }); });
        }).then(function () { thanks(made); }, function (x) { send.disabled = false; stat.textContent = ""; fail(x); if (made) api({ op: "undo", id: b.id, msg: made.msg, secret: made.secret }).catch(function () {}); });
      }
      X.render(top([h("h1", { text: t("addT", b) }), o.owner ? null : h("p", { class: "lead", text: t("addS", b) }), h("form", { class: "card stack", novalidate: true, onsubmit: go },
        h("div", { class: "vf-two" }, input(d, "by", t("by"), { id: "vf-by", maxlength: 40, autocomplete: "name" }), h("div", { class: "stack", style: "gap:4px" }, input(d, "rel", t("rel", b), { id: "vf-rel", maxlength: 60, placeholder: t("relP", null, b.lang) }), b.lang === ui() ? null : h("p", { class: "small muted", text: t("relL", { to: b.to, l: { en: ui() === "es" ? "inglés" : "English", es: "Spanish", fr: ui() === "es" ? "francés" : "French" }[b.lang] }) }))), chips(t("way"), t("W"), function () { return d.way; }, function (k) { if (off) return; d.way = k; way(); }), slot,
        h("details", { class: "bk-x", open: d.photos.length || d.film || d.music || null }, h("summary", null, h("b", { text: t("extra") })), h("div", { class: "stack" }, input(d, "title", t("ti"), { id: "vf-title", maxlength: 60, placeholder: t("tiP") }), shots, clip, tick("vf-music", d.music, t("music"), t("musicT"), function (v) { d.music = v; }))),
        h("label", { class: "check vf-tick" }, h("input", { type: "checkbox", id: "vf-hi", checked: d.intro || null, onchange: function (e) { d.intro = e.target.checked; } }), introT), tick("vf-ok", d.ok, t("ok"), "", function (v) { d.ok = v; }), h("p", { class: "small muted", text: t("kind") }), err, stat, h("div", { class: "row" }, send = h("button", { type: "submit", class: "btn spark" }, t("send")), o.owner ? link("ghost", t("backTo"), "#/home/" + b.id) : null)), took()]));
      ["vf-by", "vf-rel"].forEach(function (q) { document.getElementById(q).addEventListener("input", me); }); me(); way(); photos(); clipBox();
    }
    function thanks(made) {
      var all = store(SAID) || {}; (all[b.id] = all[b.id] || []).push({ msg: made.msg, secret: made.secret, by: d.title || d.by, at: Date.now() }); store(SAID, all); urls(d.rec); urls(d.file); urls(d.read); urls(d.film); d.photos.forEach(urls); if (o.owner) return X.go("#/home/" + b.id);
      page(t("addT", b), function () {
        X.render(top([h("h1", { text: t("done", b) }), X.say("flit", t("doneT", b)), h("div", { class: "row" }, btn("spark", t("more"), function () { form(o); }), link("ghost", t("name"), "#/voice-from-home")), took()]));
      });
      window.scrollTo(0, 0);
    }
    function took() { // whoever recorded a message can take it back, also days later
      var all = store(SAID) || {}, l = all[b.id] || []; if (o.owner || !l.length) return null;
      return h("section", { class: "card stack" }, h("h2", { text: t("yours") }), h("ul", { class: "people" }, l.map(function (q) {
        return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: q.by }), h("div", { class: "small muted", text: dayOf(q.at) })), sure(btn("sm ghost", t("undo")), t("dropQ"), function (g) {
          g.disabled = true; api({ op: "undo", id: b.id, msg: q.msg, secret: q.secret }).catch(function (e) { if (e.status !== 404) throw e; }).then(function () { all[b.id] = l.filter(function (z) { return z !== q; }); store(SAID, all); X.toast(t("undone")); again(); }, function (e) { g.disabled = false; X.toast(e.message); });
        }));
      })));
    }
  }

  // ---------- The person it's for, or whoever helps them ----------
  function receive(code) {
    var k = pair(code), z = ui(); wait();
    function rest(home, again1) { var g = home && T[home.lang] ? home.lang : z; X.title(t("name", null, g === "fr" ? "en" : g)); X.render(h("div", { class: "wrap pad narrow vf-rest", lang: g }, h("h1", { text: t(home ? "shutT" : "noOpen", null, g) }), h("p", { text: t(home ? "shutB" : "noOpenB", null, g) }), h("button", { type: "button", class: "vf-big", onclick: again1 }, t("openAgain", null, g)))); }
    function load() {
      wait(); (k ? api({ op: "open", id: k.id, key: k.key }) : Promise.reject(new Error())).then(function (r) {
        var media = loader(k.id, k.key), seen = false; X.title(fill((L[r.home.lang] || L.en).hello, r.home)); rest(r.home, load);
        listen(r.home, media, { onopen: function () { if (!seen) { seen = true; api({ op: "opened", id: k.id, key: k.key }).catch(function () {}); } }, onfave: function (id, on) { api({ op: "fave", id: k.id, key: k.key, msg: id, on: on }).catch(function () {}); } });
      }, function () { rest(null, load); });
    }
    load();
  }

  // On the listener's link there is no menu and no footer, only what they came for.
  function bare() { document.documentElement.classList.toggle("vh-only", /^#\/listen\//.test(location.hash)); }
  window.addEventListener("hashchange", bare); bare();

  window.HomfettiHome = {
    listen: listen, close: close, loader: loader,
    mine: mineAll,
    take: function (all, sentUp) {
      if (!all) return false; var now = mineAll(), out = {}, k; for (k in all) out[k] = all[k]; for (k in now) if (!all[k] && !sentUp[k]) out[k] = now[k];
      var changed = Object.keys(out).sort().join() !== Object.keys(now).sort().join(); if (changed) store(STORE, out); return changed;
    },
    route: function (p, x) {
      X = x;
      if (p[0] === "join") return join(p[1]);
      if (p[0] === "listen") return receive(p[1]);
      if (p[0] === "home" && p[1] === "new") return create();
      if (p[0] === "home" && p[1]) return manage(p[1], p.slice(2));
      front();
    }
  };
})();
