/* Homfetti recordings, photos and short videos: record, use a file, have it read, send it in pieces, save it. No screens of its own. */
(function () {
  "use strict";
  var PIECE = 2400000, MAXB = PIECE * 16, STORY = "/api/homfetti-story";
  function fail(k) { var e = new Error(k); e.key = k; return e; } // k: a word the screen turns into a sentence
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function lengthOf(url, tag) { // seconds, or 0 when the browser can't tell
    return new Promise(function (ok, no) {
      var m = document.createElement(tag || "audio"), t = setTimeout(function () { end(0); }, 8000);
      function end(v) { clearTimeout(t); m.onloadedmetadata = m.onerror = null; m.removeAttribute("src"); if (v < 0) no(fail("play")); else ok(v); }
      m.preload = "metadata"; m.onloadedmetadata = function () { end(isFinite(m.duration) ? m.duration : 0); }; m.onerror = function () { end(-1); }; m.src = url;
    });
  }
  // Some phones can't play what others record, so anything unusual becomes plain WAV, which every phone plays.
  function toWav(blob) {
    return blob.arrayBuffer().then(function (b) {
      var C = window.AudioContext || window.webkitAudioContext, ac = new C();
      return new Promise(function (ok, no) { var p = ac.decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); }).then(function (a) { ac.close(); return a; }, function () { ac.close(); throw fail("play"); });
    }).then(function (a) {
      var rate = 22050, off = new OfflineAudioContext(1, Math.max(1, Math.ceil(a.duration * rate)), rate), s = off.createBufferSource();
      s.buffer = a; s.connect(off.destination); s.start();
      return off.startRendering().then(function (r) {
        var f = r.getChannelData(0), v = new DataView(new ArrayBuffer(44 + f.length * 2)), i;
        function put(at, t) { for (var k = 0; k < t.length; k++) v.setUint8(at + k, t.charCodeAt(k)); }
        put(0, "RIFF"); v.setUint32(4, 36 + f.length * 2, true); put(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, "data"); v.setUint32(40, f.length * 2, true);
        for (i = 0; i < f.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, f[i])) * 32767, true);
        return { blob: new Blob([v], { type: "audio/wav" }), type: "audio/wav", secs: a.duration };
      });
    });
  }
  function clip(blob, type, secs) { return { blob: blob, type: type, secs: secs, url: URL.createObjectURL(blob) }; }
  function wavClip(blob) { return toWav(blob).then(function (w) { return clip(w.blob, w.type, w.secs); }); }

  // A recording that already exists: voice notes from WhatsApp, memos, old tapes turned into files.
  function fromFile(file, max) {
    if (file.size > MAXB) return Promise.reject(fail("big"));
    return file.slice(0, 12).arrayBuffer().then(function (b) {
      b = new Uint8Array(b); var s = String.fromCharCode.apply(null, b), type = s.slice(4, 8) === "ftyp" ? "audio/mp4" : s.slice(0, 3) === "ID3" || (b[0] === 255 && (b[1] & 0xe6) === 0xe2) ? "audio/mpeg" : "";
      if (!type) return wavClip(file);
      var c = clip(new Blob([file], { type: type }), type, 0);
      return lengthOf(c.url).then(function (n) { if (!n) return wavClip(file); c.secs = n; return c; }, function () { return wavClip(file); });
    }).then(function (c) { if (c.secs > max + 2) throw fail("long"); if (c.blob.size > MAXB) throw fail("big"); return c; });
  }
  function film(file, max) {
    if (file.size > MAXB) return Promise.reject(fail("bigfilm"));
    var type = /webm/.test(file.type) ? "video/webm" : /quicktime/.test(file.type) ? "video/quicktime" : "video/mp4", c = clip(new Blob([file], { type: type === "video/quicktime" ? "video/mp4" : type }), type, 0);
    return lengthOf(c.url, "video").then(function (n) { if (n > max + 2) throw fail("longfilm"); c.secs = n; return c; });
  }

  // A record button. One at a time. o: { h, max, get, set, words: { rec, again, stop, rem, upto }, fail(key), busy(on) }
  var live = null;
  function clock(n) { return Math.floor(n / 60) + ":" + ("0" + Math.floor(n % 60)).slice(-2); }
  function recorder(o) {
    var h = o.h, box = h("div", { class: "lt-recbox" }), t = h("span", { role: "timer", class: "lt-clock" });
    function draw(focus) {
      var got = o.get(), b = h("button", { type: "button", class: "btn spark lt-rec", onclick: function () {
        if (live) { if (live.box === box) live.r.stop(); return; }
        if (!navigator.mediaDevices || !window.MediaRecorder) return o.fail("norec");
        o.fail(""); b.disabled = true; window.HomfettiLetters.session("play-and-record");
        navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (s) {
          b.disabled = false;
          var type = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/webm", "audio/mp4"].filter(function (z) { return MediaRecorder.isTypeSupported(z); })[0], bits = [], t0 = Date.now();
          var r = new MediaRecorder(s, Object.assign({ audioBitsPerSecond: 64000 }, type ? { mimeType: type } : {})), tick = setInterval(show, 300);
          function show() { var n = (Date.now() - t0) / 1000; t.textContent = clock(n) + " / " + clock(o.max); if ((n >= o.max || !box.isConnected) && r.state !== "inactive") r.stop(); }
          r.ondataavailable = function (e) { if (e.data.size) bits.push(e.data); };
          r.onstop = function () {
            clearInterval(tick); live = null; s.getTracks().forEach(function (z) { z.stop(); }); window.HomfettiLetters.session("playback");
            var secs = (Date.now() - t0) / 1000, z = new Blob(bits, { type: r.mimeType || type || "" }), aac = /mp4a/.test(type) || (/mp4/.test(z.type) && !/opus/.test(z.type) && !/webm/.test(type));
            (z.size ? (aac ? Promise.resolve(clip(new Blob([z], { type: "audio/mp4" }), "audio/mp4", secs)) : wavClip(z)) : Promise.reject(fail("play"))).then(function (c) { c.secs = Math.min(c.secs, o.max); if (box.isConnected) o.set(c); }, function () { o.fail("play"); }).then(function () { if (o.busy) o.busy(false); draw(true); });
          };
          live = { box: box, r: r }; r.start(1000); b.textContent = o.words.stop; b.classList.add("live"); show(); if (o.busy) o.busy(true);
        }, function () { b.disabled = false; o.fail("nomic"); });
      } }, got ? o.words.again : o.words.rec);
      t.textContent = got ? "" : o.words.upto;
      box.replaceChildren(h("div", { class: "row" }, b, t, got ? h("button", { type: "button", class: "btn sm ghost", onclick: function () { if (!live) { o.set(null); draw(true); } } }, o.words.rem) : null));
      if (got) box.append(h("audio", { src: got.url, controls: true }));
      if (focus) b.focus({ preventScroll: true });
    }
    draw(); return box;
  }

  // ---- The narrator ----
  function split(text) { // short parts, so each one can be shown while it's heard
    var out = [];
    (text.replace(/\s+/g, " ").match(/[^.!?…]+[.!?…]*["”»']*\s*/g) || []).forEach(function (s) {
      s = s.trim(); if (!/[^\s.,!?…"”»']/.test(s)) return;
      while (s.length > 220) { var c = s.lastIndexOf(" ", 220); if (c < 60) c = 220; out.push(s.slice(0, c)); s = s.slice(c).trim(); }
      if (out.length && (out[out.length - 1] + s).length < 110) out[out.length - 1] += " " + s; else if (s) out.push(s);
    });
    return out;
  }
  function ask(body) { return fetch(STORY, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); }
  function speak(text, lang, who) {
    var left = 30, slips = 2;
    return (function go() {
      return ask({ op: "speak", lang: lang, who: who, text: text }).then(function (r) {
        if (r.status === 202) { if (left-- > 0) return go(); throw fail("slow"); }
        if (r.status >= 500 && r.status !== 503 && slips-- > 0) return wait(1500).then(go);
        if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw Object.assign(new Error(j.error || "slow"), j.error ? {} : { key: "slow" }); });
        return r.blob();
      });
    })();
  }
  // Words -> one recording, with the moment each sentence starts. The sound is steady at 8,000 bytes a second.
  function narrate(text, lang, who, step) {
    var list = split(text), got = [], n = 0, done = 0;
    function next() { if (n >= list.length) return Promise.resolve(); var k = n++; return speak(list[k], lang, who).then(function (b) { got[k] = b; if (step) step(++done, list.length); return next(); }); }
    return Promise.all([next(), next()]).then(function () {
      var at = 0, caps = got.map(function (b, i) { var c = { t: Math.round(at * 10) / 10, text: list[i] }; at += b.size / 8000; return c; });
      if (!got.length) throw fail("empty");
      return Object.assign(clip(new Blob(got, { type: "audio/mpeg" }), "audio/mpeg", at), { ai: true, caps: caps });
    });
  }
  var awake = 0;
  function wake() { if (Date.now() - awake < 6e5) return; awake = Date.now(); var left = 6; (function go() { ask({ op: "wake" }).then(function (r) { if (r.status === 202 && left-- > 0) go(); }, function () { awake = 0; }); })(); }
  function voices(lang) { return ask({ op: "voices", lang: lang }).then(function (r) { return r.ok ? r.json() : { voices: [] }; }).then(function (r) { return r.voices || []; }, function () { return []; }); }

  // ---- Sending and saving ----
  // files: [[name, blob]]; long ones are named "v" or "f" and go in pieces v0, v1... url(name) gives each address.
  function pieces(name, blob) { var out = []; for (var i = 0; i * PIECE < blob.size; i++) out.push([name + i, blob.slice(i * PIECE, (i + 1) * PIECE)]); return out; }
  function upload(url, headers, files, step) {
    var total = files.reduce(function (n, f) { return n + f[1].size; }, 0) || 1, done = 0;
    function one(f, tries) {
      return fetch(url(f[0]), { method: "PUT", headers: Object.assign({ "content-type": "application/octet-stream" }, headers), body: f[1] }).then(function (r) {
        if (r.ok) return; return r.json().catch(function () { return {}; }).then(function (j) { throw Object.assign(new Error(j.error || "offline"), { status: r.status }); });
      }, function () { throw fail("offline"); }).catch(function (e) { if (tries && !(e.status < 500)) return wait(1500).then(function () { return one(f, tries - 1); }); throw e; });
    }
    return files.reduce(function (p, f) { return p.then(function () { return one(f, 3); }).then(function () { done += f[1].size; if (step) step(Math.round(done / total * 100)); }); }, Promise.resolve());
  }
  var TABLE = null;
  function crc(b) { if (!TABLE) { TABLE = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; TABLE[n] = c >>> 0; } } var r = -1; for (var i = 0; i < b.length; i++) r = TABLE[(r ^ b[i]) & 255] ^ (r >>> 8); return (r ^ -1) >>> 0; }
  function zip(files) { // [[name, blob]] -> one .zip, without squeezing: sound and photos are already small
    var out = [], dir = [], at = 0, enc = new TextEncoder();
    return files.reduce(function (p, f) {
      return p.then(function () { return f[1].arrayBuffer(); }).then(function (b) {
        b = new Uint8Array(b); var name = enc.encode(f[0]), sum = crc(b);
        function head(sig, extra) { var v = new DataView(new ArrayBuffer(extra ? 46 : 30)), o = extra ? 2 : 0; v.setUint32(0, sig, true); if (extra) v.setUint16(4, 20, true); v.setUint16(4 + o, 20, true); v.setUint16(6 + o, 0x800, true); v.setUint16(12 + o, 0x21, true); v.setUint32(14 + o, sum, true); v.setUint32(18 + o, b.length, true); v.setUint32(22 + o, b.length, true); v.setUint16(26 + o, name.length, true); if (extra) v.setUint32(42, at, true); return v; }
        dir.push(head(0x02014b50, true), name); out.push(head(0x04034b50), name, b); at += 30 + name.length + b.length;
      });
    }, Promise.resolve()).then(function () {
      var size = dir.reduce(function (n, d) { return n + d.byteLength; }, 0), v = new DataView(new ArrayBuffer(22));
      v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true);
      return new Blob(out.concat(dir, v), { type: "application/zip" });
    });
  }
  function save(blob, name) { var a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }

  window.HomfettiMedia = { recorder: recorder, recording: function () { return !!live; }, fromFile: fromFile, film: film, narrate: narrate, voices: voices, wake: wake, pieces: pieces, upload: upload, zip: zip, save: save };
})();
