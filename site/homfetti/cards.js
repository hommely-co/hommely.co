/* Homfetti animated cards: small painted scenes that come to life with soft music, drawn here in SVG.
   Melodies are old enough to belong to everyone: Silent Night (Gruber, 1818) and Brahms' Lullaby (1868). */
(function () {
  "use strict";
  // ---------- Music box ----------
  var N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function hz(n) { var m = /^([A-G])(\d)$/.exec(n); return 440 * Math.pow(2, (N[m[1]] + (+m[2] + 1) * 12 - 69) / 12); }
  var CH = { C: ["C3", "G3", "E4"], G: ["G2", "D3", "B3"], F: ["F2", "C3", "A3"] };
  var TUNES = {
    winter: { beat: .56, bar: 3, notes: "G4 1.5 A4 .5 G4 1 E4 3 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 B4 3 C5 2 C5 1 G4 3 A4 2 A4 1 C5 1.5 B4 .5 A4 1 G4 1.5 A4 .5 G4 1 E4 3 A4 2 A4 1 C5 1.5 B4 .5 A4 1 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 F5 1.5 D5 .5 B4 1 C5 3 E5 3 C5 1.5 G4 .5 E4 1 G4 1.5 F4 .5 D4 1 C4 6", chords: "C C C C G G C C F F C C F F C C G G C C C G C C" },
    garden: { beat: .5, bar: 3, lead: 1, notes: "E4 .5 E4 .5 G4 2 E4 .5 E4 .5 G4 2 E4 .5 G4 .5 C5 1 B4 1 A4 1 A4 1 G4 1 D4 .5 E4 .5 F4 1 D4 1 D4 .5 E4 .5 F4 2 D4 .5 F4 .5 B4 .5 A4 .5 G4 1 B4 1 C5 2 C4 .5 C4 .5 C5 2 A4 .5 F4 .5 G4 2 E4 .5 C4 .5 F4 1 G4 1 A4 1 G4 2 C4 .5 C4 .5 C5 2 A4 .5 F4 .5 G4 2 E4 .5 C4 .5 F4 1 E4 1 D4 1 C4 2", chords: "C C C C G G G C F C F C F C G C" }
  };
  var playing = null;
  function music(ac, name, quiet) {
    if (playing) { var old = playing; playing = null; clearTimeout(old.t); try { old.out.gain.setTargetAtTime(0, ac.currentTime, .15); } catch (e) {} setTimeout(function () { try { old.out.disconnect(); } catch (e) {} }, 900); }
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
    var ev = [], at = 0, L = T.notes.split(" ");
    for (var i = 0; i < L.length; i += 2) { ev.push([at, hz(L[i]) * 2, .17, Math.max(1.3, L[i + 1] * T.beat * 1.6)]); at += +L[i + 1]; }
    T.chords.split(" ").forEach(function (c, b) { for (var k = 0; k < 3; k++) ev.push([(T.lead || 0) + b * T.bar + k, hz(CH[c][k]) * 2, .06, 1.5]); });
    ev.sort(function (a, b) { return a[0] - b[0]; });
    var total = at + T.bar - (T.lead || 0), n = 0, t0 = ac.currentTime + .25, loop = 0;
    playing = me;
    (function feed() {
      if (playing !== me) return;
      while (true) { var e = ev[n], t = t0 + (loop * total + e[0]) * T.beat; if (t > ac.currentTime + 1.2) break; if (t > ac.currentTime - .05) ping(e[1], Math.max(t, ac.currentTime), e[2], e[3]); if (++n >= ev.length) { n = 0; loop++; } }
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
    pic.addEventListener("click", function (e) { var g = e.target.closest(".cd-win,.cd-bell,.cd-ball,.cd-bloom,.cd-top,.cd-sun,.cd-moon"); if (g) { g.classList.remove("cd-hop"); void g.getBoundingClientRect(); g.classList.add("cd-hop"); } tap(!!g); });
    return box;
  }
  window.HomfettiCards = { build: build, music: music, names: { winter: "Christmas village", garden: "Garden in bloom" }, ms: 30000 };
})();
