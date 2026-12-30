/* Together, Anywhere: draws the pictures of a film in the organizer's own browser (so any language and any name looks right),
   plays Homfetti's own tunes, and packs a zip. The server only puts the pictures, the videos and the voices together. */
(function () {
  "use strict";
  var W = 1280, H = 720, BIRDS = {}, PIN = "M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z";
  var LOOK = {
    confetti: { a: "#fff6df", b: "#ffdc8f", ink: "#33242c", hot: "#d64a33", soft: "#7b5cc4", card: "#fffdf6", out: "#33242c" },
    post: { a: "#fbefe2", b: "#efcdb0", ink: "#3a2733", hot: "#b8412d", soft: "#8a5a1c", card: "#fffaf0", out: "#3a2733" },
    stars: { a: "#101b47", b: "#46579f", ink: "#26223d", hot: "#c08410", soft: "#4b3f9e", card: "#fbf8ff", out: "#ffffff" },
    story: { a: "#efe6ff", b: "#cdb8f2", ink: "#33264d", hot: "#55399a", soft: "#7b5cc4", card: "#fffdf7", out: "#33264d" }
  };
  var PAPER = { confetti: ["#f5ba45", "#e8664f", "#7b5cc4"], post: ["#f5ba45", "#e8664f"], story: ["#f5ba45", "#fffdf7"] };
  function canvas(w, hh) { var c = document.createElement("canvas"); c.width = w || W; c.height = hh || H; return c; }
  function seeded(n) { return function () { n = (n * 16807) % 2147483647; return n / 2147483647; }; }
  function round(x, a, b, w, hh, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + hh, r); x.arcTo(a + w, b + hh, a, b + hh, r); x.arcTo(a, b + hh, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function box(x, a, b, w, hh, r, fill, deep) { x.save(); if (deep) { x.shadowColor = "rgba(50,25,20,.34)"; x.shadowBlur = deep; x.shadowOffsetY = deep / 2.4; } x.fillStyle = fill; round(x, a, b, w, hh, r); x.fill(); x.restore(); }
  function star(x, a, b, r, fill) { x.fillStyle = fill; x.beginPath(); for (var i = 0; i < 10; i++) { var q = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * .45 : r; x.lineTo(a + Math.cos(q) * k, b + Math.sin(q) * k); } x.closePath(); x.fill(); }
  function wrap(x, text, max) { // words, or letters for languages that don't use spaces
    var out = [];
    String(text).split("\n").forEach(function (p) {
      var cur = ""; (p.match(/[^\s\u3040-\u30ff\u3400-\u9fff]+|\s+|[\u3040-\u30ff\u3400-\u9fff]/g) || []).forEach(function (w) {
        if (x.measureText(cur + w).width <= max || !cur.trim()) { cur += w; while (x.measureText(cur).width > max && cur.length > 1) { var n = cur.length - 1; while (n > 1 && x.measureText(cur.slice(0, n)).width > max) n--; out.push(cur.slice(0, n)); cur = cur.slice(n); } }
        else { out.push(cur.trim()); cur = w.trim() ? w : ""; }
      }); out.push(cur.trim());
    });
    return out;
  }
  // The biggest letters that fit. Returns the lines and their size.
  function fit(x, text, font, w, hh, big, small, lead) { var s = big, l; for (;;) { x.font = font.replace("$", s); l = wrap(x, text, w); if (l.length * s * lead <= hh || s <= small) break; s -= 2; } var most = Math.max(1, Math.floor(hh / (s * lead))); if (l.length > most) { l = l.slice(0, most); l[most - 1] = l[most - 1].replace(/.{0,2}$/, "...") } return { l: l, s: s, h: l.length * s * lead, f: x.font }; }
  function write(x, f, a, b, lead, fill, align) { x.font = f.f; x.fillStyle = fill; x.textAlign = align || "left"; x.textBaseline = "alphabetic"; f.l.forEach(function (l, i) { x.fillText(l, a, b + f.s * .92 + i * f.s * lead); }); }
  var DISPLAY = "600 $px Fredoka, 'Noto Sans', sans-serif", HAND = "700 $px Caveat, 'Noto Sans', cursive", SERIF = "500 $px Lora, 'Noto Serif', Georgia, serif", BODY = "600 $px 'Instrument Sans', 'Noto Sans', sans-serif";

  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  function ready() {
    var fonts = document.fonts ? ["600 40px Fredoka", "700 40px Caveat", "500 40px Lora", "600 40px 'Instrument Sans'"].map(function (f) { return document.fonts.load(f, "Aañ").catch(function () {}); }) : [];
    return Promise.all(fonts.concat(["pip", "flit", "spark"].map(function (n) { return BIRDS[n] || load("img/" + n + ".svg").then(function (i) { BIRDS[n] = i; }); })));
  }

  // ---- The pieces of the scenery ----
  function back(theme) {
    var c = canvas(), x = c.getContext("2d"), L = LOOK[theme], g = x.createLinearGradient(0, 0, 0, H), r = seeded(77), i; g.addColorStop(0, L.a); g.addColorStop(1, L.b); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (theme === "confetti") { x.save(); x.translate(W / 2, H + 60); for (i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.fillStyle = "rgba(255,255,255,.3)"; x.beginPath(); x.moveTo(0, 0); x.lineTo(1500, -95); x.lineTo(1500, 95); x.fill(); } x.restore(); }
    if (theme === "post") {
      x.fillStyle = "rgba(255,255,255,.35)"; for (i = 0; i < 1400; i++) x.fillRect(r() * W, r() * H, 2, 2);
      x.save(); x.beginPath(); x.rect(0, 0, W, H); x.rect(22, 698, W - 44, -676); x.clip("evenodd"); for (i = -20; i < 90; i++) { x.fillStyle = ["#e8664f", "#fffaf0", "#f5ba45", "#fffaf0"][(i + 40) % 4]; x.beginPath(); x.moveTo(i * 26, 0); x.lineTo(i * 26 + 26, 0); x.lineTo(i * 26 + 26 - H * .6, H); x.lineTo(i * 26 - H * .6, H); x.fill(); } x.restore();
      x.strokeStyle = "rgba(184,65,45,.24)"; x.lineWidth = 4; [54, 72].forEach(function (q) { x.beginPath(); x.arc(1090, 150, q, 0, 7); x.stroke(); }); for (i = 0; i < 4; i++) { x.beginPath(); for (var k = 0; k < 170; k += 4) x.lineTo(840 + k, 112 + i * 24 + Math.sin(k / 13) * 6); x.stroke(); }
    }
    if (theme === "stars") {
      for (i = 0; i < 150; i++) { x.globalAlpha = .3 + r() * .7; x.fillStyle = r() > .8 ? "#ffe9a8" : "#fff"; x.beginPath(); x.arc(r() * W, r() * H * .85, 1 + r() * 2.2, 0, 7); x.fill(); } x.globalAlpha = 1;
      x.fillStyle = "#ffedb5"; x.beginPath(); x.arc(1130, 120, 56, 0, 7); x.fill(); x.fillStyle = "#172456"; x.beginPath(); x.arc(1106, 106, 50, 0, 7); x.fill();
      hills(x, ["#2b3a7a", "#202d63"]);
    }
    if (theme === "story") { x.fillStyle = "rgba(255,255,255,.6)"; [[180, 130, 1], [980, 90, 1.3], [620, 190, .7]].forEach(function (q) { [[0, 0, 46], [52, -18, 58], [112, 2, 44]].forEach(function (p) { x.beginPath(); x.arc(q[0] + p[0] * q[2], q[1] + p[1] * q[2], p[2] * q[2], 0, 7); x.fill(); }); }); hills(x, ["#b79fe6", "#9c80d6"]); }
    return c;
  }
  function hills(x, col) { col.forEach(function (c, n) { x.fillStyle = c; x.beginPath(); x.moveTo(0, H); for (var i = 0; i <= W; i += 20) x.lineTo(i, H - 90 + n * 44 - Math.sin(i / (210 - n * 50) + n * 2) * 34); x.lineTo(W, H); x.fill(); }); }
  function bits(theme) { // twice the same tile, so it can fall for ever
    var c = canvas(W, H * 2), x = c.getContext("2d"), r = seeded(theme.length * 991 + 5), n = theme === "confetti" ? 64 : theme === "story" ? 30 : 34;
    for (var i = 0; i < n; i++) {
      var a = r() * W, b = r() * H, s = 7 + r() * 10, q = r() * 6, col = theme === "stars" ? (r() > .4 ? "#ffe9a8" : "#ffffff") : PAPER[theme][Math.floor(r() * PAPER[theme].length)], round1 = r() > .6;
      [-H, 0, H, H * 2].forEach(function (d) { x.save(); x.globalAlpha = theme === "stars" ? .75 : .85; x.translate(a, b + d); x.rotate(q); if (theme === "stars" || theme === "story") star(x, 0, 0, s, col); else { x.fillStyle = col; if (round1) { x.beginPath(); x.arc(0, 0, s * .55, 0, 7); x.fill(); } else x.fillRect(-s / 2, -s, s, s * 1.8); } x.restore(); });
    }
    return c;
  }
  function crew() { var c = canvas(), x = c.getContext("2d"); [["flit", 392, 506, 176], ["pip", 542, 488, 200], ["spark", 716, 510, 172]].forEach(function (b) { x.save(); x.shadowColor = "rgba(30,10,40,.35)"; x.shadowBlur = 18; x.shadowOffsetY = 9; x.drawImage(BIRDS[b[0]], b[1], b[2], b[3], b[3]); x.restore(); }); return c; }
  function stamp(x, a, b, text, L, n) { // a little paper ticket with a place on it
    x.font = BODY.replace("$", 25); var w = Math.min(300, x.measureText(text).width) + 62; x.save(); x.translate(a + w / 2, b + 24); x.rotate((n % 2 ? 1 : -1) * .035); box(x, -w / 2, -24, w, 48, 10, L.card, 10); x.save(); x.translate(-w / 2 + 14, -13); x.fillStyle = L.hot; x.fill(new Path2D(PIN)); x.restore();
    x.fillStyle = L.ink; x.textAlign = "left"; x.textBaseline = "middle"; x.fillText(text, -w / 2 + 44, 1, w - 58); x.restore(); return w;
  }
  function stamps(x, places, y, L) {
    x.font = BODY.replace("$", 25); var ws = places.map(function (p) { return Math.min(300, x.measureText(p).width) + 62; }), sum = 0, n = 0; while (n < ws.length && sum + ws[n] + 16 < W - 160) sum += ws[n++] + 16;
    var a = (W - sum + 16) / 2; places.slice(0, n).forEach(function (p, i) { a += stamp(x, a, y, p, L, i) + 16; });
  }
  function opening(b, words, places) {
    var c = canvas(), x = c.getContext("2d"), L = LOOK[b.theme], f;
    f = fit(x, words.top, BODY, 1000, 44, 34, 20, 1.2); write(x, f, W / 2, 74, 1.2, L.out, "center");
    f = fit(x, words.title, DISPLAY, 1080, 270, 112, 44, 1.06); write(x, f, W / 2, 118 + (270 - f.h) / 2, 1.06, b.theme === "stars" ? "#ffe9a8" : L.hot, "center");
    if (places.length) stamps(x, places, 416, L); return c;
  }
  function ending(b, words, names) {
    var c = canvas(), x = c.getContext("2d"), L = LOOK[b.theme], f; box(x, 170, 56, 940, 420, 26, L.card, 34);
    f = fit(x, words.last, HAND, 820, 250, 78, 32, 1.08); write(x, f, W / 2, 84 + (250 - f.h) / 2, 1.08, L.ink, "center");
    f = fit(x, names.join("  ·  "), BODY, 820, 84, 30, 17, 1.35); write(x, f, W / 2, 356 + (84 - f.h) / 2, 1.35, L.hot, "center"); return c;
  }
  function tag(x, p, a, b, L, max, center) { // who it is, and where they are
    var name = fit(x, p.by, DISPLAY, max - 60, 52, 42, 24, 1.1), nw = x.measureText(name.l[0]).width, pw = 0; if (p.place) { x.font = BODY.replace("$", 26); pw = Math.min(max - 90, x.measureText(p.place).width) + 36; }
    var w = Math.max(nw, pw) + 56, hh = p.place ? 104 : 72; if (center) a -= w / 2;
    box(x, a, b, w, hh, 20, L.hot, 16); write(x, { l: name.l.slice(0, 1), s: name.s, f: name.f }, a + 28, b + 12 + (48 - name.s) / 2, 1.1, "#fff");
    if (p.place) { x.save(); x.translate(a + 26, b + 60); x.scale(1.05, 1.05); x.fillStyle = "#ffe9ad"; x.fill(new Path2D(PIN)); x.restore(); x.fillStyle = "#fff"; x.font = BODY.replace("$", 26); x.textBaseline = "middle"; x.textAlign = "left"; x.fillText(p.place, a + 60, b + 74, w - 80); }
    return w;
  }
  function wave(x, a, b, w, col) { for (var i = 0; i < 27; i++) { var hh = 14 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * .6)) * 74; box(x, a + i * w / 27, b - hh / 2, w / 27 * .56, hh, 5, col); } }
  function head(x, p, L, a, b) { var s = [p.when && p.when.slice(0, 4), p.title].filter(Boolean).join("  ·  "); if (!s) return 0; var f = fit(x, s, DISPLAY, a[1], 56, 42, 22, 1.1); write(x, { l: f.l.slice(0, 1), s: f.s, f: f.f }, a[0], b, 1.1, L.soft, a[2]); return f.s * 1.3; }
  function still(b, p, pic) { // a photo, words or a voice, as a page from an album
    var c = canvas(), x = c.getContext("2d"), L = LOOK[b.theme], text = p.text || p.sub || "", f, up;
    if (pic) {
      var side = !!text || p.voice, mw = side ? 540 : 860, mh = 520, k = Math.min(mw / pic.naturalWidth, mh / pic.naturalHeight), w = pic.naturalWidth * k, hh = pic.naturalHeight * k, cx = side ? 350 : W / 2, cy = side ? 330 : 312;
      x.save(); x.translate(cx, cy); x.rotate(-.022); box(x, -w / 2 - 16, -hh / 2 - 16, w + 32, hh + 32, 8, "#fff", 34); x.imageSmoothingQuality = "high"; x.drawImage(pic, -w / 2, -hh / 2, w, hh); x.restore();
      if (side) {
        box(x, 672, 74, 540, 476, 22, L.card, 26); up = head(x, p, L, [704, 476], 100);
        if (text) { f = fit(x, text, SERIF, 476, (p.voice ? 300 : 410) - up, 42, 17, 1.4); write(x, f, 704, 104 + up + ((p.voice ? 300 : 410) - up - f.h) / 2, 1.4, L.ink); }
        if (p.voice) wave(x, 712, text ? 484 : 320, 456, L.hot);
      }
      tag(x, p, side ? 942 : W / 2, side ? 574 : 592 - (hh < 420 ? 20 : 0), L, 560, true);
      if (!side && (p.title || p.when)) { box(x, 60, 40, 420, 70, 14, L.card, 14); head(x, p, L, [84, 372], 56); }
    } else {
      box(x, 140, 60, 1000, 486, 28, L.card, 32); up = head(x, p, L, [W / 2, 880, "center"], 92);
      if (text) { f = fit(x, text, text.length < 90 ? HAND : SERIF, 860, (p.voice ? 280 : 400) - up, text.length < 90 ? 92 : 50, 20, 1.36); write(x, f, W / 2, 96 + up + ((p.voice ? 280 : 400) - up - f.h) / 2, 1.36, L.ink, "center"); }
      if (p.voice) wave(x, 360, text ? 452 : 300, 560, L.hot);
      tag(x, p, W / 2, 572, L, 700, true);
    }
    return c;
  }
  function frame(b, p) { // the frame around a video; the server puts the video in the hole
    var c = canvas(), x = c.getContext("2d"), L = LOOK[b.theme], r = p.wide && p.high ? p.wide / p.high : 16 / 9, tall = r < 1.05, q, f, sub = p.sub && p.sub.length <= 130 ? p.sub : "";
    r = Math.max(.5, Math.min(1.9, r));
    if (tall) {
      var hh = 640, w = Math.round(hh * r); q = [Math.round(1180 - w), 40, w, hh]; var room = q[0] - 130;
      box(x, q[0] - 14, q[1] - 14, w + 28, hh + 28, 20, "#fff", 34);
      box(x, 74, 120, room, 400, 26, L.card, 26); var up = head(x, p, L, [108, room - 68], 146), words = sub || p.text; f = fit(x, words || p.by, words ? SERIF : HAND, room - 68, 340 - up, words ? 44 : 110, 18, 1.34); write(x, f, 108, 146 + up + (340 - up - f.h) / 2, 1.34, L.ink);
      tag(x, p, 108, 548, L, room - 40);
    } else {
      var h2 = 552, w2 = Math.round(h2 * r); if (w2 > 1080) { w2 = 1080; h2 = Math.round(w2 / r); } q = [Math.round((W - w2) / 2), 30, w2, h2];
      box(x, q[0] - 14, q[1] - 14, w2 + 28, h2 + 28, 20, "#fff", 34);
      var tw = tag(x, p, q[0] + 6, 602, L, sub || p.title ? 420 : 760); if (sub || p.title || p.when) { var a = q[0] + tw + 28, rw = q[0] + w2 - a; box(x, a, 608, rw, 92, 18, L.card, 14); f = fit(x, sub || [p.when && p.when.slice(0, 4), p.title].filter(Boolean).join("  ·  "), BODY, rw - 40, 74, 32, 17, 1.25); write(x, f, a + 20, 617 + (74 - f.h) / 2, 1.25, L.ink); }
    }
    q = q.map(function (n) { return Math.round(n / 2) * 2; }); x.save(); x.globalCompositeOperation = "destination-out"; round(x, q[0], q[1], q[2], q[3], 10); x.fill(); x.restore();
    return { c: c, box: q };
  }

  // ---- Our own tunes, made here note by note ----
  var N = function (s) { var m = /^([A-G])(#|b)?(\d)$/.exec(s), k = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0); return 440 * Math.pow(2, (k - 9) / 12 + (Number(m[3]) - 4)); };
  var TUNE = {
    party: { bpm: 116, beats: 4, bars: 24, tone: "bell", hat: true, chords: ["C3 E4 G4", "G3 D4 B4", "A3 C4 E4", "F3 A4 C4"], song: ["E5 - G5 E5 C5 - D5 E5", "D5 - B4 D5 G5 - - -", "C5 E5 A5 - G5 E5 C5 -", "A4 C5 F5 E5 D5 - - -", "G5 - E5 G5 C6 - B5 G5", "B5 - G5 D5 G5 - A5 B5", "C6 - A5 E5 A5 - G5 E5", "F5 E5 D5 B4 C5 - - -"] },
    road: { bpm: 96, beats: 4, bars: 20, tone: "guitar", chords: ["G3 B4 D4", "E3 B4 G4", "C3 E4 G4", "D3 A4 F#4"], song: ["B4 - - D5 - - G5 -", "F#5 - E5 - B4 - - -", "C5 - - E5 - G5 - E5", "D5 - - - A4 - - -", "G5 - F#5 G5 B5 - G5 -", "E5 - - D5 B4 - - -", "E5 - D5 C5 - E5 - G5", "F#5 - A5 - D5 - - -"] },
    lull: { bpm: 80, beats: 3, bars: 20, tone: "box", chords: ["F3 A4 C5", "D3 A4 F4", "Bb3 D4 F4", "C3 E4 G4"], song: ["C5 - A4 - F5 -", "E5 - D5 - A4 -", "D5 - F5 - Bb4 -", "C5 - - - G4 -", "A5 - G5 - F5 -", "F5 - E5 - D5 -", "Bb4 - D5 - F5 -", "E5 - - - C5 -"] }
  };
  function wav(b, rate) { var n = b.length, v = new DataView(new ArrayBuffer(44 + n * 2)), i; function s(a, t) { for (var k = 0; k < t.length; k++) v.setUint8(a + k, t.charCodeAt(k)); } s(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, "data"); v.setUint32(40, n * 2, true); for (i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, b[i])) * 32000, true); return new Blob([v.buffer], { type: "audio/wav" }); }
  var made = {};
  function tune(name) {
    var T = TUNE[name]; if (!T) return Promise.reject(new Error("no tune")); if (made[name]) return made[name];
    var rate = 22050, beat = 60 / T.bpm, bar = beat * T.beats, secs = bar * T.bars, ac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil(rate * secs), rate), out = ac.createGain(); out.gain.value = .55; out.connect(ac.destination);
    function ping(f, t, vol, len, kind) {
      (kind === "guitar" ? [[1, 1, "triangle"], [2, .3, "sine"], [3, .12, "sine"]] : kind === "bass" ? [[1, 1, "triangle"]] : kind === "box" ? [[1, 1, "sine"], [3, .18, "sine"], [5.4, .06, "sine"]] : [[1, 1, "sine"], [4, .2, "sine"], [2, .15, "triangle"]]).forEach(function (p) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = p[2]; o.frequency.value = f * p[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * p[1], t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + len / Math.sqrt(p[0])); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05);
      });
    }
    var noise = ac.createBuffer(1, rate * .05, rate), d = noise.getChannelData(0), r = seeded(9); for (var i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    for (var n = 0; n < T.bars; n++) {
      var t0 = n * bar, ch = T.chords[n % 4].split(" ").map(N), song = T.song[n % 8].split(" "), step = bar / song.length, k;
      ping(ch[0] / 2 * (ch[0] < 130 ? 1.0 : 1), t0, .34, beat * 1.8, "bass"); if (T.beats === 4) ping(ch[0] / 2 * 1.5, t0 + beat * 2, .22, beat * 1.4, "bass");
      for (k = 0; k < T.beats * 2; k++) if (T.tone !== "bell" || k % 2) ping(ch[1 + (k % 2 ? 1 : 0) * (k % 4 > 1 ? 0 : 1)] || ch[1], t0 + k * beat / 2, .09, beat * 1.2, T.tone);
      if (n >= 2) song.forEach(function (q, j) { if (q !== "-") ping(N(q), t0 + j * step, .2, beat * (T.tone === "box" ? 2.4 : 1.5), T.tone); });
      if (T.hat && n >= 4) for (k = 0; k < 8; k++) { var s = ac.createBufferSource(), hg = ac.createGain(); s.buffer = noise; hg.gain.value = k % 4 === 2 ? .2 : .06; s.connect(hg); hg.connect(out); s.start(t0 + k * beat / 2); }
    }
    return made[name] = new Promise(function (ok, no) { ac.oncomplete = function (e) { ok(e.renderedBuffer); }; var p = ac.startRendering(); if (p && p.catch) p.catch(no); }).then(function (b) { return wav(b.getChannelData(0), rate); });
  }

  // ---- Everything a film needs. pics(piece): promise of an <img> ----
  function blobOf(c, type) { return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(new Error("no picture")); }, type || "image/png", .9); }); }
  function name(blob) { return blob.arrayBuffer().then(function (a) { return crypto.subtle.digest("SHA-256", a); }).then(function (d) { return [].map.call(new Uint8Array(d), function (n) { return ("0" + n.toString(16)).slice(-2); }).join("").slice(0, 20); }); }
  function places(list) { var seen = {}; return list.map(function (p) { return p.place; }).filter(function (p) { return p && !seen[p] && (seen[p] = 1); }); }
  function names(list) { var seen = {}; return list.map(function (p) { return p.by; }).filter(function (p) { return p && !seen[p] && (seen[p] = 1); }); }
  function film(b, list, words, pics, tick) {
    var files = {}, art = {}, out = [];
    function keep(c, type) { return blobOf(c, type).then(function (z) { return name(z).then(function (k) { files[k] = z; return k; }); }); }
    return ready().then(function () { return Promise.all([keep(back(b.theme), "image/jpeg"), keep(bits(b.theme)), keep(crew()), keep(opening(b, words, places(list))), keep(ending(b, words, names(list))), b.tune && b.tune !== "own" ? tune(b.tune).then(function (z) { return name(z).then(function (k) { files[k] = z; return k; }); }) : ""]); }).then(function (a) {
      art = { bg: a[0], bits: a[1], crew: a[2], open: a[3], end: a[4], tune: a[5] };
      return list.reduce(function (go, p, i) {
        return go.then(function () { return p.photo && !p.video ? pics(p) : null; }).then(function (pic) { if (p.video) { var f = frame(b, p); return keep(f.c).then(function (k) { out.push({ id: p.id, art: k, box: f.box }); }); } return keep(still(b, p, pic)).then(function (k) { out.push({ id: p.id, art: k }); }); }).then(function () { if (tick) tick(i + 1); });
      }, Promise.resolve());
    }).then(function () { return { files: files, art: art, pieces: out }; });
  }
  // The opening as it will look, on a small canvas.
  function peek(c, b, words, list) { c.width = W; c.height = H; return ready().then(function () { var x = c.getContext("2d"); x.drawImage(back(b.theme), 0, 0); x.drawImage(bits(b.theme), 0, -200); x.drawImage(opening(b, words, places(list)), 0, 0); x.drawImage(crew(), 0, 0); }); }

  // ---- A plain zip (nothing is squeezed: videos and photos already are) ----
  var CRC = null;
  function crc(b) { if (!CRC) { CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } } var r = -1; for (var i = 0; i < b.length; i++) r = CRC[(r ^ b[i]) & 255] ^ (r >>> 8); return (r ^ -1) >>> 0; }
  function zip(files, tick) { // files: [name, () => promise of a Blob], one at a time so a phone isn't filled
    var parts = [], list = [], at = 0, enc = new TextEncoder();
    function rec(sig, n, c, size, more) { var v = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)), o = sig === 0x04034b50 ? 4 : 6, now = new Date(); v.setUint32(0, sig, true); if (o === 6) v.setUint16(4, 20, true); v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 6, now.getHours() << 11 | now.getMinutes() << 5, true); v.setUint16(o + 8, (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate(), true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, size, true); v.setUint32(o + 18, size, true); v.setUint16(o + 22, n.length, true); if (more !== undefined) v.setUint32(42, more, true); return v.buffer; }
    return files.reduce(function (go, f, i) {
      return go.then(f[1]).then(function (blob) { return blob.arrayBuffer().then(function (a) { var n = enc.encode(f[0]), c = crc(new Uint8Array(a)); parts.push(rec(0x04034b50, n, c, blob.size), n, blob); list.push(rec(0x02014b50, n, c, blob.size, at), n); at += 30 + n.length + blob.size; if (tick) tick(i + 1); }); });
    }, Promise.resolve()).then(function () { var size = list.reduce(function (s, x) { return s + (x.byteLength || x.length); }, 0), v = new DataView(new ArrayBuffer(22)); v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); return new Blob(parts.concat(list, [v.buffer]), { type: "application/zip" }); });
  }
  window.HomfettiArt = { film: film, peek: peek, tune: tune, zip: zip, load: load };
})();
