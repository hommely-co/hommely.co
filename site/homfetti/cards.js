/* Homfetti animated cards: small painted scenes that come to life with soft music, drawn here in SVG.
   Melodies are old enough to belong to everyone: Silent Night (Gruber, 1818), Brahms' Lullaby (1868), Eine kleine Nachtmusik (Mozart, 1787) and Für Elise (Beethoven, 1810). */
(function () {
  "use strict";
  // ---------- Music box ----------
  var N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function hz(n) { var m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * Math.pow(2, (N[m[1]] + (m[2] ? 1 : 0) + (+m[3] + 1) * 12 - 69) / 12); }
  var CH = { C: ["C3", "G3", "E4"], G: ["G2", "D3", "B3"], F: ["F2", "C3", "A3"], a: ["A2", "E3", "C4"], e: ["E3", "B3", "G4"], D: ["D3", "A3", "F#4"], E: ["E3", "G#3", "B3"] };
  var TUNES = {
    // For invitations: Ode to Joy (Beethoven, 1824), Happy Birthday (Hill, 1893) and the Canon in its simplest form (Pachelbel, about 1690).
    party: { beat: .36, bar: 4, notes: "E4 1 E4 1 F4 1 G4 1 G4 1 F4 1 E4 1 D4 1 C4 1 C4 1 D4 1 E4 1 E4 1.5 D4 .5 D4 2 E4 1 E4 1 F4 1 G4 1 G4 1 F4 1 E4 1 D4 1 C4 1 C4 1 D4 1 E4 1 D4 1.5 C4 .5 C4 2", chords: "C G C G C G C C" },
    birthday: { beat: .52, bar: 3, lead: 1, notes: "G4 .75 G4 .25 A4 1 G4 1 C5 1 B4 2 G4 .75 G4 .25 A4 1 G4 1 D5 1 C5 2 G4 .75 G4 .25 G5 1 E5 1 C5 1 B4 1 A4 1 F5 .75 F5 .25 E5 1 C5 1 D5 1 C5 2", chords: "C G G C C F C C" },
    canon: { beat: .5, bar: 4, notes: "E5 4 D5 4 C5 4 B4 4 A4 4 G4 4 A4 4 B4 4 C5 2 E5 2 B4 2 D5 2 A4 2 C5 2 G4 2 B4 2 F4 2 A4 2 E4 2 G4 2 F4 2 A4 2 G4 2 B4 2", chords: "C G a e F C F G C G a e F C F G" },
    winter: { beat: .56, bar: 3, notes: "G4 1.5 A4 .5 G4 1 E4 3 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 B4 3 C5 2 C5 1 G4 3 A4 2 A4 1 C5 1.5 B4 .5 A4 1 G4 1.5 A4 .5 G4 1 E4 3 A4 2 A4 1 C5 1.5 B4 .5 A4 1 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 F5 1.5 D5 .5 B4 1 C5 3 E5 3 C5 1.5 G4 .5 E4 1 G4 1.5 F4 .5 D4 1 C4 6", chords: "C C C C G G C C F F C C F F C C G G C C C G C C" },
    mozart: { beat: .3, bar: 4, notes: "G4 1 D4 .5 G4 1 D4 .5 G4 .5 D4 .5 G4 .5 B4 .5 D5 2 C5 1 A4 .5 C5 1 A4 .5 C5 .5 A4 .5 F#4 .5 A4 .5 D4 2 G4 1 G4 .5 B4 .5 A4 .5 G4 .5 G4 .5 F#4 .5 F#4 1 A4 .5 C5 .5 F#4 .5 A4 .5 G4 1 G4 .5 B4 .5 A4 .5 G4 .5 G4 2", chords: "G G D D G D D G" },
    elise: { beat: .38, bar: 3, notes: "E5 .5 D#5 .5 E5 .5 D#5 .5 E5 .5 B4 .5 D5 .5 C5 .5 A4 1.5 C4 .5 E4 .5 A4 .5 B4 1.5 E4 .5 G#4 .5 B4 .5 C5 1.5 E4 .5 E5 .5 D#5 .5 E5 .5 D#5 .5 E5 .5 B4 .5 D5 .5 C5 .5 A4 1.5 C4 .5 E4 .5 A4 .5 B4 1.5 E4 .5 C5 .5 B4 .5 A4 3", chords: "a a E a a a E a" },
    // Happy ones, with bass, drums and claps: The Wheels on the Bus (traditional), When the Saints Go Marching In (traditional),
    // Oh! Susanna (Foster, 1848), and "Happy beat", written for Homfetti.
    bus: { band: true, beat: .27, bar: 4, lead: 1, notes: "C4 1 F4 1.5 F4 .5 F4 1 F4 1 A4 1 C5 1 A4 1 F4 2 G4 1 E4 1 C4 2 C5 1 A4 1 F4 2 C4 1 F4 1.5 F4 .5 F4 1 F4 1 A4 1 C5 1 A4 1 F4 2 G4 2 C4 2 F4 3", chords: "F F C F F F C F" },
    saints: { band: true, beat: .24, bar: 4, notes: "C4 1 E4 1 F4 1 G4 5 C4 1 E4 1 F4 1 G4 5 C4 1 E4 1 F4 1 G4 2 E4 2 C4 2 E4 2 D4 6 E4 1 E4 1 D4 2 C4 3 C4 1 E4 2 G4 2 G4 1 F4 4 E4 1 F4 1 G4 2 E4 2 C4 2 D4 2 C4 6", chords: "C C C C C C G G C C F F C G C C" },
    susanna: { band: true, beat: .26, bar: 4, notes: "C4 .5 D4 .5 E4 1 G4 1 G4 1.5 A4 .5 G4 1 E4 1 C4 1.5 D4 .5 E4 1 E4 1 D4 1 C4 1 D4 3 C4 .5 D4 .5 E4 1 G4 1 G4 1.5 A4 .5 G4 1 E4 1 C4 1.5 D4 .5 E4 1 E4 1 D4 1 D4 1 C4 4", chords: "C C C G C C G C" },
    // Hommely's own signature tune.
    hommely: { band: true, beat: .26, bar: 4, notes: "E4 .5 G4 .5 C5 1 E5 .5 D5 .5 C5 1 A4 .5 C5 .5 F5 1 E5 .5 D5 .5 C5 1 D5 .5 E5 .5 F5 .5 E5 .5 D5 .5 C5 .5 B4 .5 G4 .5 C5 1 G4 .5 E4 .5 C5 2 E4 .5 G4 .5 C5 1 E5 .5 D5 .5 C5 1 A4 .5 C5 .5 F5 1 E5 .5 F5 .5 G5 1 A5 .5 G5 .5 F5 .5 E5 .5 D5 .5 E5 .5 D5 .5 B4 .5 C5 4", chords: "C F G C C F G C" },
    // Two more written for Homfetti (not the 1952 "Bunny Hop" song): a jumpy one and a skipping one.
    bunny: { band: true, beat: .24, bar: 4, notes: "C5 .5 G4 .5 E4 .5 G4 .5 C5 .5 D5 .5 E5 1 D5 .5 C5 .5 A4 .5 C5 .5 G4 2 A4 .5 G4 .5 F4 .5 A4 .5 G4 .5 E4 .5 C4 1 D4 .5 E4 .5 F4 .5 D4 .5 G4 2 C5 .5 G4 .5 E4 .5 G4 .5 C5 .5 D5 .5 E5 1 F5 .5 E5 .5 D5 .5 B4 .5 C5 2", chords: "C F F G C C" },
    hop: { band: true, beat: .26, bar: 4, notes: "E4 .75 G4 .25 C5 .75 G4 .25 E4 .75 G4 .25 C5 1 B4 .75 A4 .25 G4 .75 F4 .25 E4 2 F4 .75 A4 .25 D5 .75 A4 .25 F4 .75 A4 .25 D5 1 C5 .75 B4 .25 A4 .75 B4 .25 C5 2", chords: "C G F C" },
    happy: { band: true, beat: .25, bar: 4, notes: "G4 .5 E4 .5 G4 .5 C5 1.5 B4 .5 A4 .5 G4 1 E4 .5 F4 .5 G4 .5 A4 .5 G4 1 E4 .5 D4 .5 C4 1 D4 .5 E4 .5 F4 .5 A4 1.5 G4 .5 F4 .5 E4 1 C4 .5 D4 .5 E4 .5 G4 .5 F4 1 D4 .5 B4 .5 C5 3", chords: "C C F C F C G C" },
    garden: { beat: .5, bar: 3, lead: 1, notes: "E4 .5 E4 .5 G4 2 E4 .5 E4 .5 G4 2 E4 .5 G4 .5 C5 1 B4 1 A4 1 A4 1 G4 1 D4 .5 E4 .5 F4 1 D4 1 D4 .5 E4 .5 F4 2 D4 .5 F4 .5 B4 .5 A4 .5 G4 1 B4 1 C5 2 C4 .5 C4 .5 C5 2 A4 .5 F4 .5 G4 2 E4 .5 C4 .5 F4 1 G4 1 A4 1 G4 2 C4 .5 C4 .5 C5 2 A4 .5 F4 .5 G4 2 E4 .5 C4 .5 F4 1 E4 1 D4 1 C4 2", chords: "C C C C G G G C F C F C F C G C" }
  };
  var playing = null;
  // Soft film music: slow, warm chords that breathe under the voice.
  function film(ac, quiet) {
    var out = ac.createGain(), low = ac.createBiquadFilter(), me = { out: out, t: 0 }, n = 0, C = [[130.81, 196, 261.63, 329.63], [110, 164.81, 261.63, 329.63], [87.31, 174.61, 220, 349.23], [98, 146.83, 246.94, 293.66]];
    low.type = "lowpass"; low.frequency.value = 900; out.gain.value = 0; out.gain.setTargetAtTime(quiet || .3, ac.currentTime, 1.2); low.connect(out); out.connect(ac.destination); playing = me;
    var next = ac.currentTime + .05;
    (function feed() {
      if (playing !== me) return;
      while (next < ac.currentTime + 2) {
        C[n++ % 4].forEach(function (f, i) { [-3, 3].forEach(function (d) {
          var o = ac.createOscillator(), g = ac.createGain(); o.type = i ? "triangle" : "sine"; o.frequency.value = f; o.detune.value = d;
          g.gain.setValueAtTime(0, next); g.gain.linearRampToValueAtTime(.12 / (1 + i * .35), next + 2.6); g.gain.setValueAtTime(.12 / (1 + i * .35), next + 5); g.gain.linearRampToValueAtTime(0, next + 8.6);
          o.connect(g); g.connect(low); o.start(next); o.stop(next + 8.7);
        }); });
        next += 6;
      }
      me.t = setTimeout(feed, 500);
    })();
  }
  var FILES = { ride: "/homfetti/music/happy-little-ride.mp3" }, decoded = {}; // songs recorded as files, owned by Hommely
  function song(ac, name, quiet) {
    var me = { out: ac.createGain(), t: 0, src: null }; me.out.gain.value = (quiet || .5) * 1.4; me.out.connect(ac.destination); playing = me;
    (decoded[name] || (decoded[name] = fetch(FILES[name]).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { ac.decodeAudioData(b, ok, no); }); })))
      .then(function (buf) { if (playing !== me) return; var src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(me.out); src.start(); me.src = src; })
      .catch(function () { decoded[name] = null; });
  }
  function music(ac, name, quiet) {
    if (playing) { var old = playing; playing = null; clearTimeout(old.t); if (old.src) { try { old.src.stop(ac.currentTime + 1); } catch (e) {} } try { old.out.gain.setTargetAtTime(0, ac.currentTime, .15); } catch (e) {} setTimeout(function () { try { old.out.disconnect(); } catch (e) {} }, 900); }
    if (name === "film" && ac) return film(ac, quiet);
    if (FILES[name] && ac) return song(ac, name, quiet);
    var T = TUNES[name]; if (!T || !ac) return;
    var out = ac.createGain(), echo = ac.createDelay(1), back = ac.createGain(), me = { out: out, t: 0 };
    out.gain.value = quiet || .5; echo.delayTime.value = .31; back.gain.value = .26;
    out.connect(ac.destination); out.connect(echo); echo.connect(back); back.connect(echo); back.connect(ac.destination);
    function ping(f, t, vol, len) {
      [[1, 1, "sine"], [2, .22, "sine"], [4.01, .07, "sine"]].forEach(function (p) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = p[2]; o.frequency.value = f * p[0];
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * p[1], t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len / p[0]);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05);
      });
    }
    // Everything as [time in beats, frequency, volume, length], then handed to the phone a little ahead of time.
    var noise = null;
    function hit(kind, t) { // drums made from scratch: nothing to download or license
      if (kind === "k") { var o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + .12); g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g); g.connect(out); o.start(t); o.stop(t + .2); return; }
      if (!noise) { noise = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      var src = ac.createBufferSource(), f = ac.createBiquadFilter(), gg = ac.createGain(); src.buffer = noise;
      f.type = kind === "h" ? "highpass" : "bandpass"; f.frequency.value = kind === "h" ? 6000 : 1300;
      gg.gain.setValueAtTime(kind === "h" ? .025 : .13, t); gg.gain.exponentialRampToValueAtTime(.001, t + (kind === "h" ? .05 : .1));
      src.connect(f); f.connect(gg); gg.connect(out); src.start(t); src.stop(t + .2);
    }
    // Warm, natural sounds: a plucked string (Karplus-Strong) for ukulele and guitar, a soft bell on top, a round bass.
    var strings = {};
    function string(fq) {
      var key = Math.round(fq); if (strings[key]) return strings[key];
      var sr = ac.sampleRate, len = Math.floor(sr * 1.4), b = ac.createBuffer(1, len, sr), y = b.getChannelData(0), N = Math.max(2, Math.round(sr / fq)), i;
      for (i = 0; i < N; i++) y[i] = (Math.random() * 2 - 1) * .6;
      for (i = 1; i < N; i++) y[i] = (y[i] + y[i - 1]) * .5; // a softer pick
      for (i = N; i < len; i++) y[i] = .4985 * (y[i - N] + y[i - N + 1 < i ? i - N + 1 : i - N]);
      return (strings[key] = b);
    }
    function pluck(fq, t, vol, dest) {
      var src = ac.createBufferSource(), g = ac.createGain(), lp = ac.createBiquadFilter(); src.buffer = string(fq);
      lp.type = "lowpass"; lp.frequency.value = 3200; g.gain.value = vol;
      src.connect(lp); lp.connect(g); g.connect(dest || out); src.start(t); src.stop(t + 1.4);
    }
    function bell(fq, t, vol) { var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = fq; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + .7); o.connect(g); g.connect(out); o.start(t); o.stop(t + .75); }
    function bass(fq, t, len) { var o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); o.frequency.value = fq; o2.frequency.value = fq * 2; lp.type = "lowpass"; lp.frequency.value = 500; var g2 = ac.createGain(); g2.gain.value = .25; o2.connect(g2); g2.connect(lp); o.connect(lp); lp.connect(g); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.45, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + Math.max(.35, len)); g.connect(out); o.start(t); o2.start(t); o.stop(t + len + .1); o2.stop(t + len + .1); }
    function strum(chord, t, vol) { chord.forEach(function (n, k) { pluck(hz(n) * (k ? 2 : 4), t + k * .012, vol); }); }
    function lead(fq, t, vol, len) { pluck(fq * 2, t, vol * 1.7); bell(fq * 4, t, vol * .12); }
    var ev = [], at = 0, L = T.notes.split(" ");
    for (var i = 0; i < L.length; i += 2) { ev.push([at, hz(L[i]) * (T.band ? 1 : 2), .17, Math.max(1.3, L[i + 1] * T.beat * 1.6)]); at += +L[i + 1]; }
    if (T.band) T.chords.split(" ").forEach(function (c, b) { for (var k = 0; k < T.bar; k++) { var tb = (T.lead || 0) + b * T.bar + k; if (k % 2 === 0) ev.push([tb, hz(CH[c][0]), 0, T.beat * 1.8, "b"], [tb, 0, 0, 0, "k"]); else ev.push([tb, 0, 0, 0, "s"]); ev.push([tb, 0, .16, 0, "u", c], [tb + .5, 0, .08, 0, "u", c], [tb, 0, 0, 0, "h"], [tb + .5, 0, 0, 0, "h"]); } });
    else T.chords.split(" ").forEach(function (c, b) { for (var k = 0; k < 3; k++) ev.push([(T.lead || 0) + b * T.bar + k, hz(CH[c][k]) * 2, .06, 1.5]); });
    ev.sort(function (a, b) { return a[0] - b[0]; });
    var total = at + T.bar - (T.lead || 0), n = 0, t0 = ac.currentTime + .25, loop = 0;
    playing = me;
    (function feed() {
      if (playing !== me) return;
      while (true) { var e = ev[n], t = t0 + (loop * total + e[0]) * T.beat; if (t > ac.currentTime + 1.2) break; if (t > ac.currentTime - .05) { var tt = Math.max(t, ac.currentTime); if (e[4] === "b") bass(e[1], tt, e[3]); else if (e[4] === "u") strum(CH[e[5]], tt, e[2]); else if (e[4]) hit(e[4], tt); else if (T.band) lead(e[1], tt, e[2] * 1.6, e[3] * T.beat); else ping(e[1], tt, e[2], e[3]); } if (++n >= ev.length) { n = 0; loop++; } }
      me.t = setTimeout(feed, 350);
    })();
  }

  // ---------- Scenes ----------
  function r(a, b) { return a + Math.random() * (b - a); }
  function star5(x, y, s) { var p = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? s * .45 : s; p.push((x + Math.cos(a) * q).toFixed(1) + "," + (y + Math.sin(a) * q).toFixed(1)); } return p.join(" "); }
  function pine(x, y, s, c) { return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><path fill="' + c + '" d="M0-60 17-34H9L25-12H13L32 12H-32L-13-12H-25L-9-34H-17z"/><path fill="#fff" opacity=".85" d="M0-60 9-46Q3-49 0-44-4-50-9-46zM-22-14Q-10-18 0-13 12-19 22-14L25-12H-25zM-28 9Q-12 4 0 9 14 3 28 9L32 12H-32z"/><rect x="-4" y="12" width="8" height="9" fill="#4a3325"/></g>'; }
  function house(x, y, w, h, wall, roof, d, extra) {
    var win = "", cols = w > 60 ? 2 : 1;
    for (var i = 0; i < cols; i++) win += '<g class="cd-win" style="--d:' + (d + i * .7) + 's" transform="translate(' + (cols === 1 ? w * .56 : w * (.12 + i * .56)) + " " + h * .3 + ')"><rect width="' + w * .28 + '" height="' + h * .3 + '" rx="2" fill="#2b2f52"/><rect class="lit" width="' + w * .28 + '" height="' + h * .3 + '" rx="2" fill="#ffd873"/><path d="M' + w * .14 + " 0V" + h * .3 + "M0 " + h * .15 + "H" + w * .28 + '" stroke="#5b3a2a" stroke-width="2"/></g>';
    return '<g transform="translate(' + x + " " + y + ')">' + (extra || "") + '<rect width="' + w + '" height="' + h + '" fill="' + wall + '"/><path d="M0 0H' + w + "V" + h + "H" + w * .72 + "V0z" + '" fill="#000" opacity=".13"/><path d="M-9 3 ' + w / 2 + " " + -h * .62 + " " + (w + 9) + ' 3z" fill="' + roof + '"/><path d="M-11 5 ' + w / 2 + " " + -h * .68 + " " + (w + 11) + " 5Q" + (w + 2) + " 1 " + w * .86 + " -7L" + w / 2 + " " + -h * .46 + " " + w * .14 + ' -7Q-3 1-11 5z" fill="#f4f7ff"/><rect x="' + (cols === 1 ? w * .14 : w * .43) + '" y="' + h * .52 + '" width="' + w * .2 + '" height="' + h * .48 + '" rx="' + w * .06 + '" fill="#7a2f2a"/>' + win + "</g>";
  }
  var SCENE = {
    winter: function () {
      var s = "", i, balls = [[-20, 116, "#e8443a"], [18, 104, "#f7c531"], [-6, 86, "#5aa7ff"], [-34, 150, "#f7c531"], [2, 140, "#e8443a"], [34, 148, "#7bd0a0"], [-12, 60, "#f7c531"], [12, 46, "#e8443a"], [-48, 186, "#5aa7ff"], [-16, 178, "#7bd0a0"], [20, 184, "#f7c531"], [50, 188, "#e8443a"]];
      s += '<defs><linearGradient id="cw1" x2="0" y2="1"><stop stop-color="#0d1740"/><stop offset=".6" stop-color="#34468f"/><stop offset="1" stop-color="#8b86c4"/></linearGradient><radialGradient id="cw2"><stop stop-color="#fff6d6"/><stop offset=".35" stop-color="#fff1c4" stop-opacity=".5"/><stop offset="1" stop-color="#fff1c4" stop-opacity="0"/></radialGradient><linearGradient id="cw3" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#b9c8ee"/></linearGradient><linearGradient id="cw4" x2="1" y2="0"><stop stop-color="#2c7a55"/><stop offset="1" stop-color="#134231"/></linearGradient></defs><rect width="400" height="640" fill="url(#cw1)"/>';
      for (i = 0; i < 46; i++) s += '<circle class="cd-tw" style="--d:' + r(0, 4).toFixed(1) + 's" cx="' + r(4, 396).toFixed(0) + '" cy="' + r(4, 250).toFixed(0) + '" r="' + r(.7, 2).toFixed(1) + '" fill="#fff"/>';
      s += '<g class="cd-moon"><circle cx="92" cy="104" r="96" fill="url(#cw2)"/><circle cx="92" cy="104" r="30" fill="#fff8df"/><circle cx="82" cy="98" r="6" fill="#eee0b8"/><circle cx="100" cy="114" r="4" fill="#eee0b8"/></g>';
      s += '<path d="M0 330Q70 262 150 306T300 286 400 318V640H0z" fill="#6675b8"/><path d="M0 366Q90 318 190 352T400 338V640H0z" fill="#9dabde"/>';
      s += pine(24, 356, .7, "#35598a") + pine(58, 348, .55, "#35598a") + pine(368, 340, .7, "#35598a") + pine(338, 344, .5, "#35598a") + pine(196, 346, .5, "#35598a");
      s += '<path d="M0 420Q110 376 220 404T400 392V640H0z" fill="#d3ddf7"/>';
      s += house(22, 372, 74, 54, "#c9705a", "#7c3a3a", 6) + house(118, 352, 52, 62, "#e3b173", "#7a4a34", 7.6) + '<g transform="translate(192 318)"><rect width="46" height="84" fill="#d9cdb8"/><path d="M34 0H46V84H34z" fill="#000" opacity=".13"/><path d="M-5 2 23-58 51 2z" fill="#5a4668"/><path d="M-7 4 23-62 53 4Q38-4 23-34 8-4-7 4z" fill="#f4f7ff"/><path d="M23-82V-60M16-75H30" stroke="#ffd873" stroke-width="3"/><g class="cd-bell"><path d="M15 26Q15 12 23 12T31 26L34 30H12z" fill="#ffd873"/><circle cx="23" cy="32" r="3" fill="#c98f1c"/></g><g class="cd-win" style="--d:8.8s"><path d="M15 84V60Q23 46 31 60V84z" fill="#2b2f52"/><path class="lit" d="M15 84V60Q23 46 31 60V84z" fill="#ffd873"/></g></g>' + house(256, 380, 62, 48, "#7f9cc7", "#40547f", 9.6);
      s += '<path d="M0 494Q120 432 240 470T400 446V640H0z" fill="url(#cw3)"/>' + pine(36, 508, 1.15, "#2a6b57");
      s += '<g transform="translate(312 316)" class="cd-tree"><rect x="-10" y="212" width="20" height="26" fill="#5a3b28"/><path d="M0 6 34 66H20L50 122H32L74 184Q0 214-74 184L-32 122H-50L-20 66H-34z" transform="translate(0 20)" fill="url(#cw4)"/><path d="M-20 86Q0 98 20 86M-32 142Q0 160 32 142" fill="none" stroke="#0c2f23" stroke-width="4" opacity=".5"/><path d="M-30 84-20 86Q-8 78 0 84 10 77 20 86L34 86 24 70Q10 74 0 68-12 75-24 70zM-46 138Q-30 128-16 136 0 128 14 136 30 128 48 138L38 118Q0 132-38 118z" fill="#fff" opacity=".9"/>' + balls.map(function (b, k) { return '<g class="cd-ball" style="--d:' + (11 + k * .45) + 's"><circle cx="' + b[0] + '" cy="' + b[1] + '" r="13" fill="' + b[2] + '" opacity=".35"/><circle cx="' + b[0] + '" cy="' + b[1] + '" r="6.5" fill="' + b[2] + '"/><circle cx="' + (b[0] - 2) + '" cy="' + (b[1] - 2) + '" r="2" fill="#fff"/></g>'; }).join("") + '<g class="cd-top"><circle cy="22" r="42" fill="url(#cw2)"/><polygon points="' + star5(0, 22, 20) + '" fill="#ffd34d" stroke="#fff3c0" stroke-width="2"/></g><g transform="translate(-60 208)"><rect width="34" height="28" fill="#d8453b"/><path d="M14 0h7v28h-7zM0 10H34v6H0z" fill="#ffe08a"/><path d="M17 0Q4-14 6-2M18 0Q32-14 29-2" fill="none" stroke="#ffe08a" stroke-width="4"/></g><g transform="translate(24 214)"><rect width="42" height="22" fill="#4c7fd0"/><path d="M18 0h7v22h-7z" fill="#fff"/></g></g>';
      s += '<path d="M0 590Q140 548 270 572T400 560V640H0z" fill="#fff"/>';
      for (i = 0; i < 54; i++) s += '<circle class="cd-snow" style="--d:-' + r(0, 14).toFixed(1) + "s;--t:" + r(8, 15).toFixed(1) + "s;--x:" + r(-40, 40).toFixed(0) + 'px" cx="' + r(0, 400).toFixed(0) + '" cy="-8" r="' + r(1.2, 4.2).toFixed(1) + '" fill="#fff" opacity="' + r(.6, 1).toFixed(2) + '"/>';
      return s;
    },
    birthday: function () {
      var s = "", i, C = ["#e8443a", "#f5ba45", "#2a9d8f", "#7b5cc4", "#ef7fa8", "#5aa7ff"];
      s += '<defs><linearGradient id="cb1" x2="0" y2="1"><stop stop-color="#ffe7c7"/><stop offset=".72" stop-color="#ffd2b0"/><stop offset=".721" stop-color="#e2a877"/><stop offset="1" stop-color="#c98a5a"/></linearGradient><radialGradient id="cb2"><stop stop-color="#fff3b8"/><stop offset="1" stop-color="#fff3b8" stop-opacity="0"/></radialGradient></defs><rect width="400" height="640" fill="url(#cb1)"/>';
      for (i = 0; i < 2; i++) { var y0 = 40 + i * 46, pts = ""; for (var k = 0; k < 11; k++) { var x = k * 40, yy = y0 + Math.sin(k / 10 * Math.PI) * 30; pts += '<path d="M' + x + " " + yy + "l32 2-15 26z" + '" fill="' + C[(k + i) % 6] + '"/>'; } s += '<path d="M0 ' + y0 + "Q200 " + (y0 + 64) + " 400 " + y0 + '" fill="none" stroke="#a87a54" stroke-width="2"/>' + pts; }
      [[56, 230, 0], [102, 196, 1], [300, 206, 2], [348, 240, 3], [150, 250, 4], [252, 236, 5], [26, 300, 2], [376, 310, 0]].forEach(function (b, k) { s += '<g class="cd-bal" style="--d:' + (3 + k * .6) + 's"><path d="M' + b[0] + " " + (b[1] + 34) + "q-8 40 4 90" + '" stroke="#a87a54" fill="none" stroke-width="1.5"/><ellipse cx="' + b[0] + '" cy="' + b[1] + '" rx="26" ry="32" fill="' + C[b[2]] + '"/><ellipse cx="' + (b[0] - 9) + '" cy="' + (b[1] - 12) + '" rx="6" ry="9" fill="#fff" opacity=".45"/><path d="M' + (b[0] - 4) + " " + (b[1] + 31) + "h8l-4 6z" + '" fill="' + C[b[2]] + '"/></g>'; });
      s += '<g transform="translate(200 470)"><rect x="-120" y="40" width="240" height="14" rx="6" fill="#8a5636"/><rect x="-90" y="-10" width="180" height="52" rx="10" fill="#fff6e8"/><path d="M-90 4q22 18 45 0t45 0 45 0 45 0V0q0-10-10-10H-80q-10 0-10 10z" fill="#f08a9a"/><rect x="-62" y="-54" width="124" height="46" rx="9" fill="#fff6e8"/><path d="M-62-42q15 13 31 0t31 0 31 0 31 0v-4q0-8-8-8H-54q-8 0-8 8z" fill="#f5ba45"/>';
      [-40, -14, 14, 40].forEach(function (x, k) { s += '<rect x="' + (x - 3) + '" y="-82" width="6" height="28" rx="2" fill="' + C[k + 1] + '"/><g class="cd-flame" style="--d:' + (6 + k * .5) + 's"><circle cx="' + x + '" cy="-92" r="16" fill="url(#cb2)"/><path d="M' + x + " -100q8 9 0 15q-8-6 0-15z" + '" fill="#ff9d2e"/></g>'; });
      s += '</g><g class="cd-gift" transform="translate(50 470)"><rect width="56" height="46" fill="#5aa7ff"/><path d="M24 0h8v46h-8zM0 18h56v8H0z" fill="#ffe08a"/></g><g class="cd-gift" transform="translate(300 476)"><rect width="50" height="40" fill="#ef7fa8"/><path d="M21 0h8v40h-8z" fill="#fff"/></g>';
      for (i = 0; i < 46; i++) s += '<rect class="cd-snow" style="--d:-' + r(0, 14).toFixed(1) + "s;--t:" + r(7, 13).toFixed(1) + "s;--x:" + r(-40, 40).toFixed(0) + 'px" x="' + r(0, 400).toFixed(0) + '" y="-8" width="6" height="10" rx="1" fill="' + C[i % 6] + '"/>';
      return s;
    },
    beach: function () {
      var s = "", i;
      s += '<defs><linearGradient id="cs1" x2="0" y2="1"><stop stop-color="#5fb8ec"/><stop offset=".55" stop-color="#bfe6f6"/><stop offset="1" stop-color="#ffe6bd"/></linearGradient><radialGradient id="cs2"><stop stop-color="#fff6c4"/><stop offset=".4" stop-color="#ffe28a" stop-opacity=".55"/><stop offset="1" stop-color="#ffe28a" stop-opacity="0"/></radialGradient><linearGradient id="cs3" x2="0" y2="1"><stop stop-color="#2f9bc0"/><stop offset="1" stop-color="#1c6f9a"/></linearGradient></defs><rect width="400" height="640" fill="url(#cs1)"/>';
      s += '<g class="cd-sun"><circle cx="300" cy="140" r="120" fill="url(#cs2)"/><circle cx="300" cy="140" r="40" fill="#ffd34d"/></g>';
      [[40, 80, .9, 0], [210, 60, .7, -12]].forEach(function (c) { s += '<g class="cd-cloud" style="--d:' + c[3] + 's"><g transform="translate(' + c[0] + " " + c[1] + ") scale(" + c[2] + ')" fill="#fff"><ellipse cx="40" cy="22" rx="46" ry="17"/><circle cx="26" cy="12" r="17"/><circle cx="52" cy="6" r="22"/></g></g>'; });
      s += '<rect y="330" width="400" height="170" fill="url(#cs3)"/>';
      for (i = 0; i < 4; i++) s += '<path class="cd-wave" style="--d:-' + i * 1.5 + 's" d="M-60 ' + (350 + i * 34) + "q25-10 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0" + '" stroke="#e6f6fb" stroke-width="3" fill="none" opacity=".75"/>';
      s += '<g class="cd-boat"><path d="M120 344h70l-12 18h-46z" fill="#e8443a"/><path d="M156 342V286l32 54z" fill="#fff6e2"/><path d="M150 342v-46l-24 44z" fill="#ffe1a8"/></g>';
      [[70, 210, 13], [150, 240, 17], [250, 200, 21]].forEach(function (b, k) { s += '<g class="cd-fly" style="--d:' + b[2] + "s;--t:" + (10 + k * 2) + 's"><path d="M' + b[0] + " " + b[1] + "q10-10 20 0q10-10 20 0" + '" stroke="#24324a" stroke-width="3" fill="none" stroke-linecap="round"/></g>'; });
      s += '<path d="M0 480q120-30 240-6t160-4V640H0z" fill="#f4d79e"/><path d="M0 520q150-24 260-4t140 2V640H0z" fill="#f8e2b3"/>';
      s += '<g transform="translate(70 470)"><path d="M0 0V-110" stroke="#7a5236" stroke-width="6"/><path d="M0-110q-60-6-74 26 74-14 74-26zM0-110q60-6 74 26-74-14-74-26zM0-110q-28-34-70-26 54 8 70 26zM0-110q28-34 70-26-54 8-70 26z" fill="#3f9a5c"/></g>';
      s += '<g class="cd-umb" transform="translate(290 520)"><path d="M0 0V-96" stroke="#fff" stroke-width="5"/><path d="M-70-90Q0-150 70-90z" fill="#e8443a"/><path d="M-35-90Q0-150 0-90zM35-90Q0-150 0-90z" fill="#fff" opacity=".85"/></g><rect x="236" y="520" width="80" height="12" rx="6" fill="#5aa7ff"/>';
      [[130, 560, "#ef7fa8"], [180, 590, "#f5ba45"], [350, 580, "#fff"]].forEach(function (c, k) { s += '<g class="cd-ball" style="--d:' + (8 + k) + 's"><path d="M' + c[0] + " " + c[1] + "q-12-2-12-12 0-10 12-10 12 0 12 10 0 10-12 12z" + '" fill="' + c[2] + '"/></g>'; });
      return s;
    },
    stars: function () {
      var s = "", i;
      s += '<defs><linearGradient id="cn1" x2="0" y2="1"><stop stop-color="#0b1236"/><stop offset=".6" stop-color="#3a2a6b"/><stop offset="1" stop-color="#7b4f8f"/></linearGradient><radialGradient id="cn2"><stop stop-color="#fff6d6"/><stop offset=".35" stop-color="#fff1c4" stop-opacity=".5"/><stop offset="1" stop-color="#fff1c4" stop-opacity="0"/></radialGradient><radialGradient id="cn3"><stop stop-color="#ffd27a"/><stop offset="1" stop-color="#ff9d4a"/></radialGradient></defs><rect width="400" height="640" fill="url(#cn1)"/>';
      for (i = 0; i < 70; i++) s += '<circle class="cd-tw" style="--d:' + r(0, 4).toFixed(1) + 's" cx="' + r(4, 396).toFixed(0) + '" cy="' + r(4, 380).toFixed(0) + '" r="' + r(.6, 2.2).toFixed(1) + '" fill="#fff"/>';
      s += '<path class="cd-shoot" d="M60 60l70 26" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>';
      s += '<g class="cd-moon"><circle cx="300" cy="110" r="96" fill="url(#cn2)"/><circle cx="300" cy="110" r="32" fill="#fff8df"/><circle cx="312" cy="102" r="28" fill="#1a1d4a" opacity=".92"/></g>';
      s += '<path d="M0 470Q100 420 210 452T400 430V640H0z" fill="#2a2556"/>' + house(40, 470, 64, 50, "#d8c3a5", "#6b3f5a", 6) + house(270, 458, 74, 56, "#c9a37f", "#4f3a63", 7.5);
      s += '<path d="M0 540Q140 500 260 524T400 512V640H0z" fill="#1c1a40"/>';
      for (i = 0; i < 9; i++) s += '<g class="cd-lantern" style="--d:' + (4 + i * 1.6).toFixed(1) + "s;--t:" + r(14, 20).toFixed(1) + 's"><g transform="translate(' + r(30, 370).toFixed(0) + ' 640)"><circle r="20" fill="#ffb347" opacity=".25"/><path d="M-9-12h18l-3 22h-12z" fill="url(#cn3)"/><path d="M-4 10h8v4h-8z" fill="#7a4a2c"/></g></g>';
      return s;
    },
    fireworks: function () {
      var s = "", i, C = ["#ffd34d", "#ef7fa8", "#5aa7ff", "#7bd0a0", "#e8443a", "#c9a6ff"];
      s += '<defs><linearGradient id="cf1" x2="0" y2="1"><stop stop-color="#070b26"/><stop offset=".7" stop-color="#1d2357"/><stop offset="1" stop-color="#3a2f6b"/></linearGradient></defs><rect width="400" height="640" fill="url(#cf1)"/>';
      for (i = 0; i < 40; i++) s += '<circle class="cd-tw" style="--d:' + r(0, 4).toFixed(1) + 's" cx="' + r(4, 396).toFixed(0) + '" cy="' + r(4, 300).toFixed(0) + '" r="' + r(.6, 1.6).toFixed(1) + '" fill="#fff"/>';
      [[100, 150, 0, 4], [290, 110, 1, 5.5], [200, 230, 2, 7], [70, 290, 3, 8.5], [330, 260, 4, 10], [170, 100, 5, 11.5]].forEach(function (f) {
        var g = '<g class="cd-burst" style="--d:' + f[3] + 's"><g transform="translate(' + f[0] + " " + f[1] + ')">';
        for (var a = 0; a < 16; a++) { var an = a / 16 * Math.PI * 2; g += '<path d="M' + (Math.cos(an) * 12).toFixed(1) + " " + (Math.sin(an) * 12).toFixed(1) + "L" + (Math.cos(an) * 54).toFixed(1) + " " + (Math.sin(an) * 54).toFixed(1) + '" stroke="' + C[f[2]] + '" stroke-width="3" stroke-linecap="round"/><circle cx="' + (Math.cos(an) * 60).toFixed(1) + '" cy="' + (Math.sin(an) * 60).toFixed(1) + '" r="2.6" fill="' + C[(f[2] + 2) % 6] + '"/>'; }
        s += g + '<circle r="8" fill="#fff"/></g></g>';
      });
      var x = 0, k = 0; while (x < 400) { var w = 34 + (k * 17) % 30, ht = 90 + (k * 53) % 120; s += '<rect x="' + x + '" y="' + (560 - ht) + '" width="' + w + '" height="' + (ht + 80) + '" fill="' + (k % 2 ? "#141a3f" : "#1b2250") + '"/>'; for (var yy = 572 - ht; yy < 550; yy += 18) for (var xx = x + 6; xx < x + w - 8; xx += 12) if ((xx + yy + k) % 3) s += '<g class="cd-win" style="--d:' + r(2, 14).toFixed(1) + 's"><rect x="' + xx + '" y="' + yy + '" width="6" height="8" fill="#2b2f52"/><rect class="lit" x="' + xx + '" y="' + yy + '" width="6" height="8" fill="#ffd873"/></g>'; x += w + 2; k++; }
      s += '<rect y="600" width="400" height="40" fill="#0d1130"/>';
      return s;
    },
    garden: function () {
      var s = "", i, C = ["#e8664f", "#f5ba45", "#7b5cc4", "#ef7fa8", "#fff"], F = [[34, 560, 1.1, 120], [84, 592, .9, 96], [128, 556, 1.25, 150], [176, 600, .85, 90], [222, 566, 1.15, 134], [270, 598, .95, 100], [318, 560, 1.2, 146], [366, 590, 1, 112]];
      s += '<defs><linearGradient id="cg1" x2="0" y2="1"><stop stop-color="#7cc4ec"/><stop offset=".7" stop-color="#fbe3c2"/><stop offset="1" stop-color="#ffd0ae"/></linearGradient><radialGradient id="cg2"><stop stop-color="#fff3b8"/><stop offset=".4" stop-color="#ffe28a" stop-opacity=".55"/><stop offset="1" stop-color="#ffe28a" stop-opacity="0"/></radialGradient><linearGradient id="cg3" x2="0" y2="1"><stop stop-color="#9ccf6c"/><stop offset="1" stop-color="#4f9350"/></linearGradient></defs><rect width="400" height="640" fill="url(#cg1)"/>';
      s += '<g class="cd-sun"><circle cx="286" cy="150" r="130" fill="url(#cg2)"/><circle cx="286" cy="150" r="38" fill="#ffdc6b"/></g>';
      [[60, 90, 1, 0], [250, 60, .7, -9], [150, 160, .8, -16]].forEach(function (c) { s += '<g class="cd-cloud" style="--d:' + c[3] + 's"><g transform="translate(' + c[0] + " " + c[1] + ") scale(" + c[2] + ')" fill="#fff"><ellipse cx="40" cy="22" rx="46" ry="17"/><circle cx="26" cy="12" r="17"/><circle cx="52" cy="6" r="22"/></g></g>'; });
      s += '<path d="M0 350Q90 280 190 330T400 300V640H0z" fill="#a9cfa4"/><path d="M0 400Q120 340 230 384T400 362V640H0z" fill="#86bd78"/>';
      s += '<g transform="translate(74 300)"><path d="M-9 130Q-4 70-8 20L8 20Q4 70 12 130z" fill="#7a5236"/><path d="M2 60Q22 44 30 24" stroke="#7a5236" stroke-width="7" fill="none"/><g class="cd-puff" style="--d:3s"><circle cx="-30" cy="4" r="34" fill="#f3a9c0"/><circle cx="30" cy="0" r="38" fill="#f7bccd"/><circle cx="0" cy="-32" r="42" fill="#fbd0dc"/><circle cx="-18" cy="-10" r="26" fill="#fbd0dc"/></g></g>';
      s += '<path d="M0 476Q110 430 210 462T400 440V640H0z" fill="url(#cg3)"/>';
      F.forEach(function (f, k) {
        var c = C[k % 5], y = -f[3], pet = "";
        for (var a = 0; a < 6; a++) pet += '<ellipse cy="-14" rx="9" ry="15" fill="' + c + '" transform="rotate(' + a * 60 + ')"/>';
        s += '<g transform="translate(' + f[0] + " " + (f[1] + 40) + ')"><g class="cd-sway" style="--d:-' + k * .6 + 's"><path class="cd-stem" pathLength="1" style="--d:' + (5 + k * .7) + 's" d="M0 0Q' + (k % 2 ? 12 : -12) + " " + y / 2 + " 0 " + y + '" fill="none" stroke="#2f7a3f" stroke-width="5" stroke-linecap="round"/><path class="cd-leaf" style="--d:' + (6.4 + k * .7) + 's" d="M0 ' + y * .4 + "q24-6 28-24-24 0-28 24M0 " + y * .55 + 'q-22-8-26-24 22 2 26 24" fill="#4a9a4c"/><g transform="translate(0 ' + y + ") scale(" + f[2] + ')"><g class="cd-bloom" style="--d:' + (7 + k * .7) + 's">' + pet + '<circle r="9" fill="#ffd34d"/><circle r="4" fill="#d99a1c"/></g></g></g></g>';
      });
      [[90, 300, "#7b5cc4", 11], [250, 260, "#e8664f", 13], [330, 360, "#f5ba45", 15]].forEach(function (b, k) { s += '<g class="cd-fly" style="--d:' + b[3] + "s;--t:" + (9 + k * 2) + 's"><g transform="translate(' + b[0] + " " + b[1] + ')"><g class="cd-wing"><path d="M0 0C-22-26-34-6-20 4-30 14-14 24 0 4zM0 0C22-26 34-6 20 4 30 14 14 24 0 4z" fill="' + b[2] + '"/><circle cx="-16" cy="-6" r="4" fill="#fff"/><circle cx="16" cy="-6" r="4" fill="#fff"/></g><path d="M0-8V14" stroke="#3a2733" stroke-width="4" stroke-linecap="round"/></g></g>'; });
      for (i = 0; i < 22; i++) s += '<ellipse class="cd-snow" style="--d:' + r(8, 20).toFixed(1) + "s;--t:" + r(9, 16).toFixed(1) + "s;--x:" + r(20, 90).toFixed(0) + 'px" cx="' + r(-40, 330).toFixed(0) + '" cy="-8" rx="5" ry="3" fill="#fbd0dc"/>';
      return s;
    }
  };
  // Where the crew flies, lands and sits (percent of the picture).
  function build(h, img, name, greeting, tap) {
    var box = h("div", { class: "cd cd-" + name }), pic = h("div", { class: "cd-pic", "aria-hidden": "true" });
    pic.innerHTML = '<svg viewBox="0 0 400 640" preserveAspectRatio="xMidYMax slice">' + SCENE[name]() + "</svg>";
    box.append(pic, h("div", { class: "cd-flit" }, img("flit")), h("div", { class: "cd-pip" }, img("pip")), h("div", { class: "cd-spark" }, img("spark")), h("div", { class: "cd-words", text: greeting }));
    // Little surprises: touch anything in the picture
    pic.addEventListener("click", function (e) { var g = e.target.closest(".cd-win,.cd-bell,.cd-ball,.cd-bloom,.cd-top,.cd-sun,.cd-moon,.cd-bal,.cd-flame,.cd-gift,.cd-umb,.cd-boat,.cd-lantern,.cd-burst"); if (g) { g.classList.remove("cd-hop"); void g.getBoundingClientRect(); g.classList.add("cd-hop"); } tap(!!g); });
    return box;
  }
  // ---------- Places for a story: small painted pictures of a house, a town, a backyard... ----------
  function win(x, y, w, k) { return '<rect class="pl-win" style="animation-delay:' + (k || 0) + 's" x="' + x + '" y="' + y + '" width="' + w + '" height="' + w * 1.15 + '" rx="2" fill="#ffd98a"/>'; }
  function tree(x, y, s) { return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><rect x="-4" y="-6" width="8" height="34" fill="#7a4a2c"/><circle cy="-22" r="24" fill="#5d9a5a"/><circle cx="-15" cy="-8" r="16" fill="#4d8a50"/><circle cx="15" cy="-9" r="17" fill="#6cab63"/></g>'; }
  function home(x, y, s, wall, roof) { return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><rect x="-44" y="-50" width="88" height="54" fill="' + wall + '"/><path d="M-54-48L0-90L54-48z" fill="' + roof + '"/><rect x="22" y="-88" width="10" height="22" fill="' + roof + '"/><rect x="-9" y="-28" width="18" height="32" rx="3" fill="#7a4a2c"/><circle cx="5" cy="-12" r="1.6" fill="#ffd98a"/>' + win(-36, -38, 17) + win(19, -38, 17, 1.2) + "</g>"; }
  var SPOT = {
    house: function () { return tree(60, 138, 1) + home(165, 152, 1.15, "#fff1d8", "#c65b46") + tree(268, 142, .85) + '<path d="M158 156q-8 14-30 24h70q-20-10-22-24z" fill="#ead7b0"/>'; },
    apartment: function () { var o = ""; [[70, 62, 92, "#e9b98f"], [146, 34, 120, "#d98c76"], [224, 72, 82, "#c7a4d6"]].forEach(function (b, n) { o += '<rect x="' + (b[0] - 32) + '" y="' + b[1] + '" width="64" height="' + b[2] + '" fill="' + b[3] + '"/>'; for (var y = b[1] + 10; y < 138; y += 24) for (var x = 0; x < 3; x++) o += win(b[0] - 25 + x * 19, y, 11, (x + y + n) % 5 * .7); }); return o + tree(284, 146, .6); },
    town: function () { return '<rect x="148" y="66" width="26" height="86" fill="#fff1d8"/><path d="M142 68L161 34L180 68z" fill="#8a5aa0"/><circle cx="161" cy="84" r="7" fill="#fff" stroke="#8a5aa0" stroke-width="2"/>' + home(62, 152, .74, "#f7d9c4", "#4f86a6") + home(114, 154, .56, "#fff1d8", "#c65b46") + home(218, 154, .66, "#e4efd3", "#b8742c") + home(276, 152, .76, "#f3d3de", "#7b5cc4"); },
    backyard: function () { var o = '<rect y="112" width="320" height="6" fill="#e7cfa3"/><rect y="132" width="320" height="6" fill="#e7cfa3"/>'; for (var x = 6; x < 320; x += 22) o += '<path d="M' + x + " 152V104l7-8 7 8v48z\" fill=\"#f7e6c4\"/>"; return o + tree(74, 128, 1.35) + '<g class="pl-swing"><path d="M104 98V150M126 98V150" stroke="#7a4a2c" stroke-width="2.4"/><rect x="99" y="148" width="32" height="5" rx="2" fill="#c65b46"/></g><path d="M66 100H140" stroke="#7a4a2c" stroke-width="6" stroke-linecap="round"/>' + [196, 222, 250, 280].map(function (x, i) { return '<path d="M' + x + ' 164v-15" stroke="#4d8a50" stroke-width="2.6"/><circle cx="' + x + '" cy="146" r="6" fill="' + ["#e8664f", "#f5ba45", "#b86adf", "#e8664f"][i] + '"/><circle cx="' + x + '" cy="146" r="2.2" fill="#fff6d8"/>'; }).join(""); },
    farm: function () { return '<rect x="92" y="94" width="84" height="60" fill="#c65b46"/><path d="M84 96L104 70H164L184 96z" fill="#8f3a2c"/><path d="M118 154V118H150V154M118 118L150 154M150 118L118 154" stroke="#fff1d8" stroke-width="3" fill="none"/><rect x="194" y="74" width="26" height="80" rx="4" fill="#e6dccb"/><path d="M194 78a13 13 0 0 1 26 0z" fill="#b9ab94"/>' + tree(48, 142, .9) + '<path d="M0 158H320M0 168H320" stroke="#e7cfa3" stroke-width="3"/>' + '<g fill="#fffdf6"><ellipse cx="262" cy="150" rx="16" ry="11"/><circle cx="279" cy="144" r="6.5" fill="#3a2f36"/></g><path d="M254 158v9M269 158v9" stroke="#3a2f36" stroke-width="3"/>'; },
    sea: function () { return '<rect y="112" width="320" height="44" fill="#3f93ad"/><path class="pl-wave" d="M-40 122q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0" stroke="#bfe6ec" stroke-width="3" fill="none"/><path class="pl-wave" style="animation-delay:-2s" d="M-60 138q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0" stroke="#e6f6f6" stroke-width="3" fill="none"/><path d="M196 110h44l-9 14h-27z" fill="#c65b46"/><path d="M217 108V66l24 40z" fill="#fff6e2"/><path d="M213 108V74l-17 32z" fill="#ffe1a8"/><path d="M0 154q160-14 320 2v24H0z" fill="#f2dba8"/>'; },
    kitchen: function () { return '<rect width="320" height="180" fill="#fbe7c6"/><rect y="128" width="320" height="52" fill="#d9a873"/><rect x="28" y="24" width="84" height="66" rx="4" fill="#fff"/><rect x="34" y="30" width="72" height="54" fill="#9fd0e4"/><path d="M34 84q30-22 72-6v6z" fill="#86b36f"/><path d="M70 30v54M34 57h72" stroke="#fff" stroke-width="4"/><path d="M24 24q20 26 14 66h-14zM116 24q-20 26-14 66h14z" fill="#e8664f"/><rect x="190" y="70" width="104" height="66" rx="5" fill="#f7f3ea"/><rect x="202" y="90" width="80" height="38" rx="4" fill="#4a3b46"/><rect class="pl-win" x="208" y="96" width="68" height="26" rx="3" fill="#ffb95e"/><path d="M222 70v-14h34v14z" fill="#c65b46"/><path d="M218 56h42" stroke="#8f3a2c" stroke-width="5" stroke-linecap="round"/><g class="pl-steam" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M231 46q-6-8 0-15t0-14M247 46q-6-8 0-15t0-14"/></g><path d="M72 142v38M158 142v38" stroke="#8a5636" stroke-width="8"/><rect x="60" y="132" width="110" height="10" rx="4" fill="#8a5636"/><ellipse cx="114" cy="131" rx="24" ry="5" fill="#fff"/><path d="M96 129q18-26 36 0z" fill="#c98a4b"/><path d="M106 121l4 6M115 118l2 8M124 121l-2 7" stroke="#fff1d8" stroke-width="2"/>'; },
    park: function () { return tree(44, 132, 1.15) + tree(286, 134, 1.1) + tree(112, 122, .6) + '<path d="M130 180q10-26 44-34t34-22h12q2 18-24 28t-22 28z" fill="#ead7b0"/><path d="M206 146h50M206 137h50M212 130v30M250 130v30" stroke="#7a4a2c" stroke-width="4" stroke-linecap="round"/><ellipse cx="92" cy="160" rx="34" ry="9" fill="#7cc0d8"/><ellipse cx="88" cy="154" rx="8" ry="5" fill="#fffdf6"/><circle cx="96" cy="149" r="4" fill="#fffdf6"/><path d="M99 148l6 2-6 2z" fill="#f5ba45"/><g class="pl-kite"><path d="M180 34l13 17-13 19-13-19z" fill="#e8664f"/><path d="M180 34v36M167 51h26" stroke="#fff" stroke-width="1.5"/><path d="M180 70q-8 14 2 24t-4 22" fill="none" stroke="#fff" stroke-width="2"/></g>'; },
    night: function () { var o = '<rect width="320" height="180" fill="url(#pl-night)"/><circle cx="256" cy="42" r="20" fill="#fff3c4"/><circle cx="248" cy="37" r="18" fill="#253670"/>'; [[30, 24], [72, 48], [112, 20], [150, 56], [190, 26], [214, 66], [294, 84], [52, 82], [132, 90], [286, 18]].forEach(function (p, i) { o += '<circle class="pl-win" style="animation-delay:-' + i * .7 + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 3 ? 1.6 : 2.6) + '" fill="#fff6d2"/>'; }); return o + '<path d="M0 138q80-34 160-10t160-6v58H0z" fill="#2f5a55"/><path d="M0 156q90-10 170 0t150-4v28H0z" fill="#234743"/>' + home(158, 156, .95, "#e9d5b6", "#8a4a5a"); },
    snow: function () { var o = '<path d="M0 134q70-38 150-14t170-8v68H0z" fill="#dbe8f2"/><path d="M0 152q90-12 170-2t150-4v34H0z" fill="#fff"/>' + home(190, 154, 1.02, "#f3c9a0", "#c65b46") + '<path d="M133 103L190 60L247 103q-8 6-15-1t-14 1-14-2-14 2-14-2-14 1-14-1-15 2z" fill="#fff"/>'; [[44, 152, 1], [284, 154, 1]].forEach(function (t) { o += '<g transform="translate(' + t[0] + " " + t[1] + ") scale(" + t[2] + ')"><rect x="-4" y="-8" width="8" height="14" fill="#7a4a2c"/><path d="M-26-8L0-44L26-8zM-20-28L0-60L20-28z" fill="#3f7a5c"/><path d="M-9-45L0-60L9-45q-5 4-9 0t-9 0z" fill="#fff"/></g>'; }); o += '<circle cx="106" cy="158" r="13" fill="#fff" stroke="#bcd2e3"/><circle cx="106" cy="139" r="9" fill="#fff" stroke="#bcd2e3"/><circle cx="103" cy="137" r="1.2" fill="#2c2433"/><circle cx="109" cy="137" r="1.2" fill="#2c2433"/><path d="M106 140l9 2-9 1.5z" fill="#e8874f"/><path d="M98 147h16" stroke="#e8664f" stroke-width="4" stroke-linecap="round"/>'; for (var i = 0; i < 16; i++) o += '<circle class="pl-flake" style="animation-delay:-' + i * .55 + 's" cx="' + (i * 47 % 320) + '" cy="-6" r="' + (2 + i % 3 * .7) + '" fill="#fff"/>'; return o; },
    party: function () { var o = '<rect width="320" height="180" fill="#ffe9c9"/><rect y="140" width="320" height="40" fill="#e9b98f"/>', c = ["#e8664f", "#f5ba45", "#2a9d8f", "#7b5cc4"]; for (var i = 0; i < 12; i++) o += '<path d="M' + (4 + i * 26.5) + " " + (8 + Math.sin(i / 11 * 3.14) * 20) + 'l22 0-11 20z" fill="' + c[i % 4] + '"/>'; [[44, 84, 0], [76, 66, 3], [252, 66, 2], [284, 86, 1]].forEach(function (b) { o += '<g class="pl-swing" style="transform-origin:' + b[0] + 'px 150px"><path d="M' + b[0] + " " + (b[1] + 20) + 'q-6 24 2 48" stroke="#a98a6a" fill="none"/><ellipse cx="' + b[0] + '" cy="' + b[1] + '" rx="16" ry="20" fill="' + c[b[2]] + '"/></g>'; }); return o + '<rect x="104" y="118" width="112" height="36" rx="8" fill="#fff6e8"/><path d="M104 128q14 12 28 0t28 0 28 0 28 0v-3q0-7-7-7h-98q-7 0-7 7z" fill="#f08a9a"/><rect x="124" y="92" width="72" height="27" rx="7" fill="#fff6e8"/><path d="M124 101q12 10 24 0t24 0 24 0v-3q0-6-6-6h-60q-6 0-6 6z" fill="#f5ba45"/>' + [142, 160, 178].map(function (x, i) { return '<path d="M' + x + ' 92v-15" stroke="' + c[i] + '" stroke-width="4"/><path class="pl-win" d="M' + x + ' 64q6 7 0 12q-6-5 0-12z" fill="#ff9d2e"/>'; }).join(""); }
  };
  function place(spot) {
    if (!SPOT[spot]) return null;
    var d = document.createElement("div"); d.className = "pl"; d.setAttribute("aria-hidden", "true");
    d.innerHTML = '<svg viewBox="0 0 320 180"><defs><linearGradient id="pl-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc7df"/><stop offset=".7" stop-color="#fde3b8"/></linearGradient><linearGradient id="pl-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2b5e"/><stop offset="1" stop-color="#4a5f9a"/></linearGradient></defs><rect width="320" height="180" fill="url(#pl-sky)"/><circle cx="272" cy="36" r="17" fill="#fff0b8"/><g class="pl-cloud" fill="#fff" opacity=".85"><ellipse cx="70" cy="32" rx="24" ry="8"/><ellipse cx="84" cy="26" rx="15" ry="8"/></g>' + (/sea|kitchen|night|snow|party/.test(spot) ? "" : '<path d="M0 134q70-38 150-14t170-8v68H0z" fill="#a9c98c"/><path d="M0 152q90-12 170-2t150-4v34H0z" fill="#86b36f"/>') + SPOT[spot]() + "</svg>";
    return d;
  }
  window.HomfettiCards = { place: place, build: build, music: music, names: { winter: "Christmas village", garden: "Garden in bloom", birthday: "Birthday party", beach: "Summer beach", stars: "Starry night", fireworks: "Fireworks" }, sceneTune: { winter: "winter", garden: "garden", birthday: "birthday", beach: "bus", stars: "canon", fireworks: "party" }, tunes: { ride: "Happy little ride", hommely: "Hommely theme", bus: "Road trip", bunny: "Bunny hop", hop: "Hop along", saints: "Marching band", susanna: "Sunny day", happy: "Happy beat", party: "Celebration", birthday: "Happy Birthday", mozart: "Bright classical (Mozart)", canon: "Calm (Canon)", winter: "Silent Night", garden: "Lullaby", none: "No music" }, ms: 30000 };
})();
