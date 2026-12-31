/* Homfetti invitations: ten designs, and the way each one opens. Every picture is drawn here in SVG on a 400 x 600 stage.
   A scene gets c = { v, w(key, data), h, photo(n, cls), lines: {what, when, where}, still, cover, done(), hush(), play(add) } and gives back what goes on the stage.
   Everything you can touch is a real button, so it also works with a keyboard and a screen reader. */
(function () {
  "use strict";
  // a: deep background, b: light background, hi: main accent, lo: second accent, paper + ink: the card with the details
  function pal(a, b, hi, lo, paper, ink) { return { a: a, b: b, hi: hi, lo: lo, paper: paper, ink: ink }; }
  var D = {
    adventure: { kind: "birthday", font: "playful", tune: "party", pals: [pal("#2f6fb5", "#bfe6f7", "#e8664f", "#f5ba45", "#fffaf0", "#27324d"), pal("#55399a", "#f3cfe6", "#f5ba45", "#2a9d8f", "#fffaf5", "#3a2a5e"), pal("#1e7066", "#d5f0c8", "#e8664f", "#7b5cc4", "#fbfff4", "#17403a"), pal("#b8412d", "#ffe0b0", "#2a9d8f", "#f5ba45", "#fffaf0", "#4d1f16")] },
    candles: { kind: "birthday", grown: true, font: "elegant", tune: "birthday", pals: [pal("#17120f", "#cfc1ae", "#8a6a35", "#d3b477", "#fbf8f2", "#2a221b"), pal("#10201b", "#b9c4b4", "#4a6554", "#cdb27a", "#fafaf4", "#1c2b25"), pal("#141a29", "#b7bfce", "#4a5a7c", "#cdb988", "#fafafa", "#1d2536"), pal("#2a1218", "#d2b9b3", "#7d3a45", "#d3b083", "#fcf8f4", "#33191f")] },
    mobile: { kind: "newborn", font: "playful", tune: "garden", pals: [pal("#7fb4c9", "#f3f8f4", "#e59a7f", "#f2cf83", "#fffdf8", "#2d4652"), pal("#d59aa9", "#fdf3ee", "#7f9fc4", "#f2cf83", "#fffaf8", "#56323c"), pal("#8fb393", "#f8f6e6", "#d98f6c", "#e9c86f", "#fefdf5", "#30452f"), pal("#a99bcb", "#f8f3fb", "#e2937c", "#f2cf83", "#fefcff", "#3d3358")] },
    star: { kind: "newborn", font: "script", tune: "garden", pals: [pal("#111b45", "#5a63a8", "#ffd98a", "#f7b9c4", "#fbfaff", "#1e2754"), pal("#2a1746", "#8a5fa8", "#ffd98a", "#ffc3d8", "#fdf9ff", "#38215a"), pal("#0f2f3f", "#4f8f98", "#ffe2a0", "#bfe8dd", "#f7fcfb", "#153a49"), pal("#3b2338", "#b0728a", "#ffe0a3", "#ffd0c0", "#fffaf8", "#4a2b43")] },
    bear: { kind: "shower", font: "hand", tune: "garden", pals: [pal("#5f8a5a", "#f6ecc9", "#c26a3f", "#e8b04b", "#fffcf1", "#3b3324"), pal("#5d86a5", "#f3eedb", "#c26a3f", "#e8b04b", "#fffdf6", "#2f3b47"), pal("#b27a68", "#fbeadb", "#5f8a5a", "#e8b04b", "#fffbf5", "#4d3129"), pal("#8574a8", "#f5edf3", "#c26a3f", "#e8b04b", "#fffcfb", "#3a3150")] },
    bloom: { kind: "shower", font: "elegant", tune: "canon", pals: [pal("#5c7a63", "#f4f3e8", "#c9727f", "#e6b89c", "#fffefa", "#2f4035"), pal("#8a5d74", "#fbf1f0", "#c9727f", "#e9c39b", "#fffcfb", "#4a2f3e"), pal("#4f6f8c", "#eef3f4", "#8a78b4", "#e8b7b0", "#fdfeff", "#293c4e"), pal("#a3714a", "#fbf3e6", "#6f8a5c", "#d98f7a", "#fffdf8", "#4a331f")] },
    romance: { kind: "wedding", grown: true, font: "script", tune: "canon", pals: [pal("#4a1c26", "#d9cec2", "#742636", "#a98a55", "#fbf8f1", "#33201f"), pal("#23352d", "#cdd1c4", "#3d5a4a", "#a98f5a", "#fbfaf4", "#1f2d27"), pal("#1f2b42", "#c9ced8", "#2f4467", "#a99462", "#fafafa", "#1d2739"), pal("#4b3f35", "#dcd3c6", "#7a6149", "#a5875a", "#fcfaf5", "#3a3028")] },
    modern: { kind: "wedding", grown: true, font: "modern", tune: "film", pals: [pal("#16171a", "#e4e1db", "#16171a", "#c9bfae", "#ffffff", "#16171a"), pal("#18261f", "#dfe3dc", "#2c4a3b", "#c4bfa4", "#ffffff", "#18261f"), pal("#1b2436", "#dfe3ea", "#2a3b5c", "#bcc3cf", "#ffffff", "#1b2436"), pal("#3a1d1f", "#e8dfda", "#7a3436", "#d0b8ac", "#ffffff", "#331a1c")] },
    years: { kind: "anniversary", grown: true, font: "classic", tune: "film", pals: [pal("#1f1a17", "#d6c8b6", "#80602f", "#cfae72", "#fbf8f2", "#2b231d"), pal("#13262b", "#bfcccb", "#3f6167", "#cdb07a", "#fafbf9", "#1b2d32"), pal("#2b1519", "#d8c2ba", "#7c3b41", "#d3b07f", "#fcf8f4", "#351d21"), pal("#1c2135", "#c3c8d6", "#495780", "#ccb688", "#fafafb", "#20263b")] },
    golden: { kind: "anniversary", grown: true, font: "classic", tune: "canon", pals: [pal("#2b2621", "#cbbda9", "#86652f", "#cba964", "#faf6ec", "#2f261c"), pal("#1c2b26", "#b7c2b4", "#6d6a34", "#cba964", "#fafaf0", "#1f2e28"), pal("#321b20", "#d0b7b0", "#8a5b3a", "#cba964", "#fbf6ef", "#371f24"), pal("#1e2536", "#b9c0cf", "#6f653f", "#cba964", "#fafaf7", "#222a3c")] },
    present: { kind: "gift", grown: true, font: "classic", tune: "canon", pals: [pal("#1f3b33", "#dad3c6", "#2f5a4d", "#d8c49a", "#fbf8f2", "#22302b"), pal("#232c45", "#d5d6da", "#38476e", "#d9ccb4", "#fafafa", "#1f2739"), pal("#5a1f2b", "#dfd3cb", "#7a2e3c", "#e3cdbd", "#fcf8f4", "#38201f"), pal("#e9e2d5", "#cfc5b7", "#4a4038", "#2b2724", "#fdfbf7", "#2b2622")] }
  };
  function r(a, b) { return a + Math.random() * (b - a); }
  function svg(inner, box, cls) { return '<svg viewBox="' + (box || "0 0 400 600") + '" class="' + (cls || "") + '" aria-hidden="true" focusable="false">' + inner + "</svg>"; }
  function art(c, inner, cls) { var d = c.h("div", { class: "iv-art " + (cls || ""), "aria-hidden": "true" }); d.innerHTML = svg(inner); return d; }
  // A button on the stage: where (in percent), how wide, what it looks like, what it's called.
  function hit(c, x, y, w, inner, label, fn, cls, box) { var b = c.h("button", { type: "button", class: "iv-hit " + (cls || ""), style: "left:" + x + "%;top:" + y + "%;width:" + w + "%", "aria-label": label, tabindex: c.cover ? "-1" : null, onclick: function () { fn(b); } }); b.innerHTML = svg(inner, box || "0 0 100 100"); return b; }
  function say(c, text) { var p = c.h("p", { class: "iv-say", role: c.cover ? null : "status" }); p.textContent = text; return p; }
  function next(c, text, fn) { return c.h("button", { type: "button", class: "iv-go", onclick: fn }, text); }
  function off(b) { b.disabled = true; }
  function later(c, ms, fn) { setTimeout(fn, c.still ? Math.min(ms, 60) : ms); }
  function show(el) { el.hidden = false; void el.offsetWidth; el.classList.add("in"); return el; }
  function burst(c, box, x, y, n) { // a little confetti from one spot
    if (c.still || D[c.v.design].grown) return; var v = ["--hi", "--lo", "--paper"];
    for (var i = 0; i < (n || 12); i++) { var a = r(0, 6.28), d = r(8, 26), p = c.h("i", { class: "iv-bit", "aria-hidden": "true", style: "left:" + x + "%;top:" + y + "%;background:var(" + v[i % 3] + ");--x:" + (Math.cos(a) * d).toFixed(1) + "cqw;--y:" + (Math.sin(a) * d).toFixed(1) + "cqw;--r:" + r(-300, 300).toFixed(0) + "deg" }); box.append(p); setTimeout(p.remove.bind(p), 1100); }
  }
  function first(v) { return (v.names || "?").trim().charAt(0).toUpperCase(); }
  function initials(v) { var p = (v.names || "?").split(/\s*(?:&|\+|,| and | y )\s*/i).filter(Boolean); return p.length > 1 ? p[0].charAt(0).toUpperCase() + " & " + p[1].charAt(0).toUpperCase() : first(v); }
  function portrait(c, n, cls) { var p = c.v.photos[n]; return p ? c.photo(p.n, cls) : c.h("span", { class: (cls || "") + " iv-mono", text: initials(c.v) }); }
  function star(x, y, s) { var p = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? s * .45 : s; p.push((x + Math.cos(a) * q).toFixed(1) + "," + (y + Math.sin(a) * q).toFixed(1)); } return p.join(" "); }
  // A flower with n petals. Used by the garden, and by the guests' own flowers.
  function flower(kind, petal, eye) {
    var K = [[6, 11, 20, 20], [5, 15, 17, 16], [9, 6, 21, 21], [8, 9, 17, 17], [4, 17, 17, 14], [12, 5, 19, 22]][kind % 6], s = "";
    if (kind % 6 === 3) for (var j = 0; j < 8; j++) s += '<ellipse cy="-24" rx="9" ry="15" fill="' + petal + '" opacity=".6" transform="rotate(' + (j * 45 + 22) + ')"/>';
    for (var i = 0; i < K[0]; i++) s += '<ellipse cy="-' + K[3] + '" rx="' + K[1] + '" ry="' + K[2] + '" fill="' + petal + '" transform="rotate(' + i * 360 / K[0] + ')"/><path d="M0-6V-' + (K[3] + K[2] * .5) + '" stroke="#fff" opacity=".35" stroke-width="1.4" transform="rotate(' + i * 360 / K[0] + ')"/>';
    return s + '<circle r="9" fill="' + eye + '"/><circle r="4.5" fill="#fff" opacity=".45"/>';
  }

  var S = {};
  // ---------- 1. Magical Birthday Adventure: pop balloons, find three clues, and Pip follows the path to the treasure ----------
  S.adventure = function (c) {
    var box = c.h("div", { class: "iv-in" }), got = 0, keys = ["what", "when", "where"], C = ["--hi", "--lo", "--paper", "--hi", "--paper", "--lo"], spots = [[8, 12], [36, 6], [66, 11], [20, 27], [52, 24], [78, 28], [6, 43], [36, 43], [66, 42]];
    var hills = '<g class="iv-drift"><g fill="#fff" opacity=".85"><ellipse cx="70" cy="70" rx="44" ry="15"/><circle cx="60" cy="58" r="18"/><circle cx="84" cy="54" r="22"/></g><g fill="#fff" opacity=".7"><ellipse cx="320" cy="130" rx="38" ry="12"/><circle cx="312" cy="120" r="15"/><circle cx="332" cy="117" r="18"/></g></g><circle cx="330" cy="58" r="30" fill="var(--lo)"/><circle cx="330" cy="58" r="44" fill="var(--lo)" opacity=".25"/>' +
      '<path d="M0 440Q90 370 200 420T400 390V600H0z" fill="#8cc58a"/><path d="M0 480Q120 430 240 474T400 452V600H0z" fill="#6cb074"/><path d="M0 545Q140 505 270 536T400 526V600H0z" fill="#4c9560"/>' +
      '<path d="M50 562C120 520 90 488 160 480S250 520 300 486 330 446 352 440" fill="none" stroke="#fff3cf" stroke-width="15" stroke-linecap="round"/><path d="M50 562C120 520 90 488 160 480S250 520 300 486 330 446 352 440" fill="none" stroke="#c98b3a" stroke-width="3" stroke-dasharray="2 13" stroke-linecap="round"/>' +
      '<g transform="translate(24 470)"><rect x="-4" y="0" width="8" height="26" fill="#7a4a2c"/><circle cy="-10" r="22" fill="#3f8455"/><circle cx="-12" cy="2" r="13" fill="#357549"/></g><g transform="translate(226 440)"><rect x="-3" y="0" width="6" height="20" fill="#7a4a2c"/><circle cy="-8" r="16" fill="#3f8455"/></g>' +
      '<g transform="translate(346 424)" class="iv-chest"><path class="lid" d="M-27-12Q-27-32 0-32T27-12z" fill="#b9652e" stroke="#6d3513" stroke-width="3"/><rect x="-27" y="-12" width="54" height="32" rx="4" fill="#cf7a3b" stroke="#6d3513" stroke-width="3"/><rect x="-6" y="-14" width="12" height="14" rx="3" fill="#ffd873" stroke="#6d3513" stroke-width="2"/></g>';
    var order = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(function () { return Math.random() - .5; }).slice(0, 5), pops = 0;
    var pip = c.h("img", { class: "iv-pip", src: "img/pip.svg", alt: "" }), tell = say(c, c.w("adventure1"));
    var tray = c.h("ul", { class: "iv-clues", "aria-label": c.w("clues") }, keys.map(function (k) { return c.h("li", { class: "k-" + k }, c.h("b", { text: c.w("c_" + k) }), c.h("span", { text: "?" })); }));
    box.append(art(c, hills), pip, tell);
    spots.forEach(function (p, i) {
      var f = C[i % 6], col = f.charAt(0) === "-" ? "var(" + f + ")" : f;
      box.append(hit(c, p[0], p[1], 21, '<path d="M50 86q-7 14 2 28t-3 24" fill="none" stroke="#fff" stroke-width="2.4"/><g><ellipse cx="50" cy="46" rx="33" ry="40" fill="' + col + '"/><path d="M44 85h12l-6-8z" fill="' + col + '"/><ellipse cx="38" cy="30" rx="8" ry="12" fill="#fff" opacity=".55" transform="rotate(20 38 30)"/></g>', c.w("balloon", { n: i + 1 }), function (b) {
        off(b); b.classList.add("pop"); pops++; burst(c, box, p[0] + 10, p[1] + 5, 14);
        // One of the first five balloons always hides a clue until all three are found.
        if (got < 3 && (order.indexOf(i) >= 0 || pops > 3 + got * 2)) {
          var k = keys[got], li = tray.children[got]; got++; li.lastChild.textContent = c.lines[k] || "★"; li.classList.add("in"); tell.textContent = c.w("found", { what: c.w("c_" + k) }) + " " + (c.lines[k] || ""); pip.setAttribute("data-p", got);
          if (got === 3) { [].forEach.call(box.querySelectorAll(".iv-hit"), off); box.classList.add("won"); later(c, 1300, function () { burst(c, box, 86, 68, 26); tell.textContent = c.w("adventure2"); var g = next(c, c.w("treasure"), c.done); box.append(g); g.focus({ preventScroll: true }); }); }
        } else tell.textContent = c.w("star");
      }, "iv-balloon b" + i % 3, "0 0 100 140"));
    });
    box.append(tray); return box;
  };

  // ---------- 2. Elegant Birthday Celebration: a dark room. Each taper you light brings the photograph out of the shadows ----------
  S.candles = function (c) {
    var box = c.h("div", { class: "iv-in iv-candles" }), lit = 0, tell = say(c, c.w("candles1")), N = 5, tall = [92, 112, 128, 106, 86], set = [];
    box.append(c.h("div", { class: "g-photo" }, c.v.photos.length ? portrait(c, 0, "iv-face") : c.h("img", { class: "iv-face", src: "img/invites/roses.jpg", alt: "" })), c.h("div", { class: "g-name" }, c.h("b", { class: c.v.names.length > 14 ? "long" : null, text: c.v.names }), c.h("em", { text: c.title })), c.h("i", { class: "g-shelf", "aria-hidden": "true" }), tell);
    tall.forEach(function (H, i) {
      var y = 170 - H, b = hit(c, 20.5 + i * 12, 69.4, 11, '<defs><linearGradient id="g-wax"><stop offset="0" stop-color="#cfc3ae"/><stop offset=".35" stop-color="#fbf5e8"/><stop offset="1" stop-color="#a99b84"/></linearGradient><linearGradient id="g-brass"><stop offset="0" stop-color="#6f5426"/><stop offset=".4" stop-color="#ecd59a"/><stop offset="1" stop-color="#6b4f22"/></linearGradient><radialGradient id="g-halo"><stop offset="0" stop-color="#ffd48a" stop-opacity=".75"/><stop offset=".4" stop-color="#ffb95c" stop-opacity=".22"/><stop offset="1" stop-color="#ffb95c" stop-opacity="0"/></radialGradient><linearGradient id="g-flame" x2="0" y2="1"><stop offset="0" stop-color="#ffc25e"/><stop offset=".55" stop-color="#fff3cf"/><stop offset="1" stop-color="#8fa6d8" stop-opacity=".7"/></linearGradient></defs>' +
        '<path d="M27.6 ' + y + "h8.8l1 " + H + 'h-10.8z" fill="url(#g-wax)"/><path d="M32 ' + y + 'v-7" stroke="#2a211a" stroke-width="1.2"/><path d="M22 170h20l-3 12h-14zM30 182h4v8h-4z" fill="url(#g-brass)"/><g class="flame" style="transform-origin:32px ' + (y - 4) + 'px"><circle cx="32" cy="' + (y - 15) + '" r="46" fill="url(#g-halo)"/><path d="M32 ' + (y - 32) + "c7 11 6.4 28 0 28s-7-17 0-28z" + '" fill="url(#g-flame)"/></g><path class="smoke" d="M32 ' + (y - 6) + 'q-5-9 0-18t0-18" fill="none" stroke="#e9e2d6" stroke-width="1"/>', c.w("candle", { n: i + 1 }), function (b) {
        off(b); b.classList.add("lit"); lit++; box.style.setProperty("--lit", lit / N); tell.textContent = lit < N ? c.w("lit", { n: lit, m: N }) : c.w("candles2");
        if (lit === N) { var w = next(c, c.w("wish"), function () { off(w); box.classList.add("blown"); set.forEach(function (x) { x.classList.remove("lit"); x.classList.add("out"); }); later(c, 1700, c.done); }); later(c, 900, function () { tell.textContent = ""; box.append(w); w.focus({ preventScroll: true }); }); }
      }, "iv-candle", "0 0 64 192"); set.push(b); box.append(b);
    });
    return box;
  };

  // ---------- 3. Welcome Little One: turn the pieces of the crib mobile, then lift the blanket ----------
  S.mobile = function (c) {
    var f = c.v.facts || {}, items = [["name", c.v.names], ["born", c.lines.born], ["hour", c.lines.hour], ["weight", f.weight], ["length", f.length]].filter(function (x) { return x[1]; }), turned = 0, tell = say(c, c.w("mobile1"));
    if (items.length < 3) items.push(["from", c.v.host]);
    if (items.length < 3) items.push(["love", "♥"]);
    var P = ['<path d="M66 12A40 40 0 1 0 88 66 32 32 0 1 1 66 12z" fill="var(--lo)"/>', '<path d="M20 70a19 19 0 0 1 4-37 25 25 0 0 1 47-6 21 21 0 0 1 9 43z" fill="#fff"/>', '<polygon points="' + star(50, 52, 46) + '" fill="var(--hi)" stroke="var(--hi)" stroke-width="7" stroke-linejoin="round"/>', '<path d="M50 88C4 56 10 14 34 14q12 0 16 13 4-13 16-13c24 0 30 42-16 74z" fill="var(--hi)"/>', '<circle cx="50" cy="50" r="38" fill="var(--lo)"/><path d="M50 12v76M12 50h76" stroke="#fff" stroke-width="5"/>'];
    var xs = items.length === 3 ? [14, 40, 66] : items.length === 4 ? [6, 28.5, 51, 73.5] : [2, 21, 40, 59, 78], ys = [17, 29, 21, 31, 19], w = items.length > 4 ? 20 : 22, box = c.h("div", { class: "iv-in iv-mobile" });
    var strings = xs.map(function (x, i) { var cx = (x + w / 2) * 4; return '<path d="M' + cx + " 58V" + (ys[i] * 6 + 8) + '" stroke="var(--ink)" opacity=".45" stroke-width="1.8"/>'; }).join("");
    var wall = '<g fill="var(--a)" opacity=".13">' + Array.from({ length: 28 }, function (_, i) { return '<circle cx="' + (i % 7 * 62 + (Math.floor(i / 7) % 2 ? 31 : 0)) + '" cy="' + (Math.floor(i / 7) * 88 + 96) + '" r="5"/>'; }).join("") + '</g><path d="M200 0V44" stroke="var(--ink)" stroke-width="3" opacity=".5"/><path d="M34 60Q200 26 366 60" fill="none" stroke="#c89a63" stroke-width="9" stroke-linecap="round"/>' + strings +
      '<path d="M0 520H400V600H0z" fill="var(--a)" opacity=".35"/><ellipse cx="200" cy="560" rx="168" ry="12" fill="#000" opacity=".12"/><path d="M70 566q130 26 260 0" fill="none" stroke="#a87443" stroke-width="10" stroke-linecap="round"/><path d="M52 398H348L322 548H78z" fill="#e3bb87"/><path d="M52 398H348L345 414H55z" fill="#c89a63"/>' + [94, 134, 174, 214, 254, 294].map(function (x) { return '<path d="M' + x + ' 420l6 122" stroke="#c89a63" stroke-width="6" opacity=".7"/>'; }).join("");
    box.append(art(c, wall), tell);
    items.forEach(function (it, i) {
      var b = hit(c, xs[i], ys[i], w, P[i], c.w("turn", { n: i + 1 }), function () { if (b.classList.contains("on")) return; b.classList.add("on"); b.setAttribute("aria-label", c.w("f_" + it[0]) + ": " + it[1]); turned++; tell.textContent = c.w("f_" + it[0]) + ": " + it[1]; if (turned === items.length) later(c, 900, open); }, "iv-hang s" + i);
      b.append(c.h("span", { class: "back" }, c.h("small", { text: c.w("f_" + it[0]) }), c.h("b", { class: String(it[1]).length > 12 ? "long" : null, text: it[1] }))); box.append(b);
    });
    var baby = c.h("div", { class: "iv-baby" }, portrait(c, 0, "iv-face")), quilt = hit(c, 16, 67.5, 68, '<path d="M4 22Q50 4 100 18T196 20L186 128Q100 146 14 128z" fill="var(--hi)"/><path d="M4 22Q50 4 100 18T196 20L194 40Q148 26 100 38T6 42z" fill="#fff" opacity=".9"/><g fill="#fff" opacity=".55">' + [40, 80, 120, 160].map(function (x, i) { return '<polygon points="' + star(x, i % 2 ? 100 : 74, 10) + '"/>'; }).join("") + "</g>", c.w("blanket"), function (b) { off(b); box.classList.add("open"); tell.textContent = c.w("mobile3"); burst(c, box, 50, 62, 18); later(c, 1900, c.done); }, "iv-quilt", "0 0 200 140");
    box.append(baby, quilt); if (!c.cover) off(quilt);
    function open() { quilt.disabled = false; quilt.classList.add("call"); tell.textContent = c.w("mobile2"); quilt.focus({ preventScroll: true }); }
    return box;
  };

  // ---------- 4. Our Little Star: join the stars, and the photo shines inside the shape ----------
  S.star = function (c) {
    var pts = [], n = 0, box = c.h("div", { class: "iv-in iv-star" }), tell = say(c, c.w("star1")), i, sky = "";
    for (i = 0; i < 5; i++) { var a = -Math.PI / 2 + i * 4 * Math.PI / 5; pts.push([200 + Math.cos(a) * 138, 286 + Math.sin(a) * 138]); }
    for (i = 0; i < 60; i++) sky += '<circle class="iv-tw" style="--d:-' + r(0, 5).toFixed(1) + 's" cx="' + r(4, 396).toFixed(0) + '" cy="' + r(4, 470).toFixed(0) + '" r="' + r(.6, 1.9).toFixed(1) + '" fill="#fff"/>';
    sky += '<g transform="translate(66 78)"><circle r="46" fill="var(--hi)" opacity=".14"/><path d="M12-26A28 28 0 1 0 26 14 22 22 0 1 1 12-26z" fill="var(--hi)"/></g><path d="M0 520q60-46 120-14 44-44 108-8 50-34 98 4 40-20 74 4v94H0z" fill="#fff" opacity=".16"/><path d="M0 556q70-38 130-8 60-34 128 0 66-30 142 4v48H0z" fill="#fff" opacity=".3"/>' + '<g class="iv-lines" fill="none" stroke="var(--hi)" stroke-width="2.6" stroke-linecap="round">' + pts.map(function (p, k) { var q = pts[(k + 1) % 5]; return '<path pathLength="1" d="M' + p[0].toFixed(1) + " " + p[1].toFixed(1) + "L" + q[0].toFixed(1) + " " + q[1].toFixed(1) + '"/>'; }).join("") + "</g>";
    var pic = c.h("div", { class: "iv-shine" }, portrait(c, 0, "iv-face")), back = art(c, sky), set = [];
    box.append(back, pic, tell);
    pts.forEach(function (p, k) {
      var b = hit(c, p[0] / 4 - 7, p[1] / 6 - 4.67, 14, '<circle class="halo" cx="50" cy="50" r="40" fill="var(--hi)"/><polygon points="' + star(50, 50, 24) + '" fill="#fff"/>', c.w("starN", { n: k + 1 }), function () {
        if (k !== n % 5) { b.classList.add("no"); setTimeout(function () { b.classList.remove("no"); }, 400); tell.textContent = c.w("star2"); return; }
        if (n > 0) back.querySelectorAll(".iv-lines path")[n - 1].classList.add("on");
        b.classList.add("on"); b.classList.remove("next"); n++;
        if (n < 5) { set[n].classList.add("next"); tell.textContent = c.w("starLeft", { n: 5 - n }); if (document.activeElement === b) set[n].focus({ preventScroll: true }); }
        else { back.querySelectorAll(".iv-lines path")[4].classList.add("on"); set.forEach(off); box.classList.add("whole"); tell.textContent = c.v.names; later(c, 1500, function () { var g = next(c, c.w("starGo"), c.done); box.append(g); g.focus({ preventScroll: true }); }); }
      }, "iv-dot" + (k ? "" : " next")); set.push(b); box.append(b);
    });
    return box;
  };

  // ---------- 5. Little Bear's Celebration: hide and seek in the forest, until everyone is at the picnic ----------
  var bearSvg = '<circle cx="28" cy="24" r="14" fill="#a9713f"/><circle cx="92" cy="24" r="14" fill="#a9713f"/><circle cx="28" cy="24" r="7" fill="#e9c39b"/><circle cx="92" cy="24" r="7" fill="#e9c39b"/><ellipse cx="60" cy="112" rx="38" ry="36" fill="#a9713f"/><ellipse cx="60" cy="118" rx="23" ry="25" fill="#e9c39b"/><circle cx="60" cy="50" r="40" fill="#b98049"/><ellipse cx="60" cy="64" rx="19" ry="15" fill="#f3d9b8"/><ellipse cx="60" cy="56" rx="7" ry="5" fill="#3a2820"/><path d="M60 61v5m-8 3q8 7 16 0" stroke="#3a2820" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="44" cy="46" r="4" fill="#3a2820"/><circle cx="76" cy="46" r="4" fill="#3a2820"/><circle cx="36" cy="60" r="6" fill="#e58f7a" opacity=".6"/><circle cx="84" cy="60" r="6" fill="#e58f7a" opacity=".6"/><path d="M42 86l18 10 18-10v18L60 98l-18 6z" fill="var(--hi)"/><circle cx="60" cy="96" r="5" fill="var(--lo)"/>';
  function eyes(y) { return '<circle cx="38" cy="' + y + '" r="4" fill="#2c2020"/><circle cx="62" cy="' + y + '" r="4" fill="#2c2020"/>'; }
  var PALS = [
    ["bunny", '<ellipse cx="36" cy="20" rx="8" ry="21" fill="#efe6dc"/><ellipse cx="64" cy="20" rx="8" ry="21" fill="#efe6dc"/><ellipse cx="36" cy="22" rx="4" ry="14" fill="#f0b9b4"/><ellipse cx="64" cy="22" rx="4" ry="14" fill="#f0b9b4"/><circle cx="50" cy="62" r="30" fill="#f7f0e8"/>' + eyes(58) + '<path d="M46 67h8l-4 5z" fill="#e58f8a"/><path d="M50 72v5" stroke="#2c2020" stroke-width="2"/>'],
    ["fox", '<path d="M20 20l22 16-20 18zM80 20L58 36l20 18z" fill="#d9713a"/><circle cx="50" cy="60" r="30" fill="#e58447"/><path d="M50 92q-26-4-29-28 18 0 29 14 11-14 29-14-3 24-29 28z" fill="#fff6ea"/>' + eyes(58) + '<circle cx="50" cy="77" r="5" fill="#2c2020"/>'],
    ["hedgehog", '<path d="M14 72q-2-20 8-30l-2-10 11 3 6-12 9 8 9-10 7 11 11-3 1 12 11 4-5 10q8 10 4 20z" fill="#8a6246"/><ellipse cx="50" cy="66" rx="27" ry="23" fill="#f0d6b3"/>' + eyes(62) + '<circle cx="50" cy="73" r="5" fill="#2c2020"/><path d="M43 80q7 5 14 0" stroke="#2c2020" stroke-width="2" fill="none"/>'],
    ["owl", '<path d="M24 26q6 10 14 10h24q8 0 14-10l2 34q0 32-28 32T22 60z" fill="#8f7a9e"/><circle cx="38" cy="54" r="14" fill="#fff"/><circle cx="62" cy="54" r="14" fill="#fff"/>' + eyes(54) + '<path d="M45 62h10l-5 10z" fill="#e8b04b"/><path d="M36 80q14 10 28 0" stroke="#cbbcd6" stroke-width="4" fill="none"/>']
  ];
  S.bear = function (c) {
    var box = c.h("div", { class: "iv-in iv-bear" }), found = 0, tell = say(c, c.w("bear1")), trees = "";
    [[30, 250, 1.2], [100, 220, .9], [310, 214, 1], [376, 254, 1.25], [196, 206, .75]].forEach(function (t) { trees += '<g transform="translate(' + t[0] + " " + t[1] + ") scale(" + t[2] + ')"><rect x="-8" y="0" width="16" height="70" fill="#7b5638"/><path d="M0-130L54-50H30L64 8H-64L-30-50H-54z" fill="var(--a)"/><path d="M0-130L54-50H30L64 8H20Q30-50 0-130z" fill="#000" opacity=".12"/></g>'; });
    var ground = '<circle cx="316" cy="84" r="34" fill="var(--lo)" opacity=".85"/><path d="M0 250Q110 200 210 236T400 226V600H0z" fill="#9dbb7d"/>' + trees + '<path d="M0 330Q130 286 250 318T400 304V600H0z" fill="#b8cf8f"/><path d="M0 470Q150 428 280 458T400 450V600H0z" fill="#cfdfa3"/>' +
      '<g transform="translate(200 520)"><path d="M-150-26H150L182 58H-182z" fill="#fff"/><path d="M-150-26H-112L-138 58H-182zM-74-26H-36L-46 58H-92zM2-26H40L46 58H0zM78-26H114L138 58H92z" fill="var(--hi)" opacity=".75"/><path d="M-160 2H160L166 20H-168z" fill="var(--hi)" opacity=".35"/><path d="M-26 0h52l-6 30h-40z" fill="#c98f4d"/><path d="M-22 0q22-38 44 0" fill="none" stroke="#a87038" stroke-width="5"/><circle cx="-8" cy="-2" r="8" fill="#e8664f"/><circle cx="9" cy="-2" r="8" fill="#f2cf83"/></g>' +
      [[40, 400], [330, 392], [180, 372], [365, 446]].map(function (p) { return '<g transform="translate(' + p[0] + " " + p[1] + ')"><circle cx="-5" r="4" fill="#fff"/><circle cx="5" r="4" fill="#fff"/><circle cy="-5" r="4" fill="#fff"/><circle cy="5" r="4" fill="#fff"/><circle r="3.4" fill="var(--lo)"/></g>'; }).join("");
    var hides = [
      [3, 47, 30, '<path d="M4 88Q-2 60 18 52 18 30 40 34 50 14 68 30 90 26 88 50 104 62 96 88z" fill="#5d8f4e"/><path d="M4 88Q20 66 44 72T96 88z" fill="#4b7a40"/><circle cx="30" cy="56" r="4" fill="#e8664f"/><circle cx="62" cy="48" r="4" fill="#e8664f"/><circle cx="76" cy="68" r="4" fill="#e8664f"/>', "bush"],
      [66, 44, 30, '<path d="M14 90V52q0-14 36-14t36 14v38z" fill="#8f6440"/><ellipse cx="50" cy="50" rx="36" ry="13" fill="#d8ad7a"/><ellipse cx="50" cy="50" rx="22" ry="8" fill="none" stroke="#a87443" stroke-width="2.6"/><ellipse cx="50" cy="50" rx="10" ry="3.6" fill="none" stroke="#a87443" stroke-width="2.6"/><path d="M26 66v18M44 70v16M66 68v18" stroke="#6f4b2d" stroke-width="3"/>', "stump"],
      [36, 40, 27, '<path d="M38 52h24l5 38H33z" fill="#f7ecd9"/><path d="M6 56Q10 12 50 12t44 44q-44 14-88 0z" fill="#d95745"/><circle cx="32" cy="36" r="7" fill="#fff"/><circle cx="60" cy="28" r="8" fill="#fff"/><circle cx="76" cy="46" r="5" fill="#fff"/><rect x="43" y="68" width="14" height="22" rx="7" fill="#8f6440"/>', "mushroom"],
      [68, 62, 25, '<path d="M12 90Q4 56 34 44 52 30 72 44 98 56 90 90z" fill="#9aa0a6"/><path d="M12 90Q30 70 60 76T90 90z" fill="#7f868c"/><path d="M30 58q12-10 24-6" stroke="#c4c9cd" stroke-width="4" fill="none" stroke-linecap="round"/>', "rock"]];
    var seats = [[7, 79], [77, 79], [24, 80], [60, 80]];
    var bear = c.h("div", { class: "iv-bigbear", "aria-hidden": "true" }); bear.innerHTML = svg(bearSvg, "0 0 120 150");
    box.append(art(c, ground), tell, bear);
    hides.forEach(function (q, i) {
      var pal = c.h("div", { class: "iv-pal", "aria-hidden": "true", style: "left:" + (q[0] + q[2] / 2 - 8) + "%;top:" + (q[1] + 2) + "%" }); pal.innerHTML = svg(PALS[i][1], "0 0 100 100"); box.append(pal);
      box.append(hit(c, q[0], q[1], q[2], q[3], c.w("look_" + q[4]), function (b) {
        off(b); b.classList.add("moved"); pal.classList.add("peek"); found++; tell.textContent = c.w("foundPal", { who: c.w(PALS[i][0]) }) + (found < 4 ? " " + c.w("left", { n: 4 - found }) : "");
        later(c, 900, function () { pal.style.left = seats[i][0] + "%"; pal.style.top = seats[i][1] + "%"; pal.classList.add("sit"); });
        if (found === 4) later(c, 2100, function () { box.classList.add("feast"); tell.textContent = c.w("bear2"); burst(c, box, 50, 76, 22); var g = next(c, c.w("bearGo"), c.done); box.append(g); g.focus({ preventScroll: true }); });
      }, "iv-hide"));
    });
    return box;
  };

  // ---------- 6. A Baby Is Blooming: hold the watering can and the garden grows with you ----------
  S.bloom = function (c) {
    var box = c.h("div", { class: "iv-in iv-bloom" }), g = 0, tick = 0, over = false, tell = say(c, c.w("bloom1")), sprig = "", beds = "";
    for (var i = 0; i < 26; i++) { var a = i / 26 * 6.283, x = 200 + Math.cos(a) * 142, y = 208 + Math.sin(a) * 142; sprig += '<g class="iv-leaf" style="--at:' + (i / 26 * .7).toFixed(2) + '" transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + (a * 57.3 + 60).toFixed(0) + ')"><g><path d="M0 0Q13-13 34 0 13 13 0 0z" fill="var(--a)" opacity="' + (i % 3 ? .85 : .5) + '"/><path d="M2 0H28" stroke="#fff" opacity=".4"/></g></g>'; }
    [[70, 150, 1, 0], [100, 108, .8, 3], [58, 196, .7, 1], [318, 282, 1.05, 3], [284, 322, .85, 0], [342, 236, .7, 2], [236, 346, .6, 4]].forEach(function (f, i) { sprig += '<g transform="translate(' + f[0] + " " + f[1] + ") scale(" + f[2] + ')"><g class="iv-open" style="--at:' + (.35 + i * .08).toFixed(2) + '">' + flower(f[3], i % 2 ? "var(--lo)" : "var(--hi)", "#f2d38b") + "</g></g>"; });
    [[34, 90, 1], [84, 124, 3], [136, 84, 0], [272, 92, 2], [322, 128, 3], [368, 86, 5]].forEach(function (f, i) { beds += '<g transform="translate(' + f[0] + ' 580)"><path class="iv-stem" pathLength="1" style="--at:' + i * .05 + '" d="M0 0Q' + (i % 2 ? 12 : -12) + " -" + f[1] / 2 + " 0 -" + f[1] + '" fill="none" stroke="var(--a)" stroke-width="4" stroke-linecap="round"/><g transform="translate(0 -' + f[1] + ') scale(.85)"><g class="iv-open" style="--at:' + (.5 + i * .06).toFixed(2) + '">' + flower(f[2], i % 2 ? "var(--hi)" : "var(--lo)", "#f2d38b") + "</g></g></g>"; });
    box.append(art(c, sprig + '<path d="M0 566q100-18 200 0t200 0v34H0z" fill="#8a6a4d"/><path d="M0 574q100-16 200 0t200 0" fill="none" stroke="#6d5239" stroke-width="3"/>' + beds), c.h("div", { class: "iv-center" }, c.h("small", { text: c.words("title") }), c.h("b", { class: c.v.names.length > 14 ? "long" : null, text: c.v.names })), tell);
    var bar = c.h("div", { class: "iv-bar", "aria-hidden": "true" }, c.h("i"));
    var can = c.h("button", { type: "button", class: "iv-hit iv-can", "aria-label": c.w("water"), tabindex: c.cover ? "-1" : null });
    can.innerHTML = svg('<g class="tilt"><path d="M44 40h54v46q0 8-8 8H52q-8 0-8-8z" fill="var(--hi)"/><path d="M44 74L16 46" stroke="var(--hi)" stroke-width="10" stroke-linecap="round"/><path d="M4 48L22 34l4 8L12 56z" fill="var(--hi)"/><path d="M98 48q24 2 18 22t-20 14" fill="none" stroke="var(--hi)" stroke-width="7"/><path d="M50 40q21-26 42 0" fill="none" stroke="var(--hi)" stroke-width="6"/><path d="M52 50h38" stroke="#fff" opacity=".5" stroke-width="4"/></g><g class="drops" fill="#6fb3cf"><ellipse cx="4" cy="66" rx="3" ry="6"/><ellipse cx="13" cy="80" rx="3" ry="6"/><ellipse cx="0" cy="92" rx="3" ry="6"/></g>', "0 0 126 104");
    function grow(n) { if (over) return; g = Math.min(1, g + n); box.style.setProperty("--g", g.toFixed(3)); if (g >= 1) { over = true; stop(); off(can); box.classList.add("full"); tell.textContent = c.w("bloom3"); later(c, 900, function () { var b = next(c, c.w("bloomGo"), c.done); box.append(b); b.focus({ preventScroll: true }); }); } else if (g > .45 && g - n <= .45) tell.textContent = c.w("bloom2"); }
    function start() { if (tick || over) return; can.classList.add("pour"); tick = setInterval(function () { if (!box.isConnected) return stop(); grow(.022); }, 60); }
    function stop() { clearInterval(tick); tick = 0; can.classList.remove("pour"); }
    can.addEventListener("pointerdown", function (e) { try { can.setPointerCapture(e.pointerId); } catch (x) {} start(); }); ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach(function (k) { can.addEventListener(k, stop); });
    can.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    can.addEventListener("click", function () { can.classList.add("pour"); setTimeout(function () { if (!tick) can.classList.remove("pour"); }, 450); grow(.12); }); // taps, Enter and Space pour a little each time
    box.append(bar, can); if (c.cover) box.style.setProperty("--g", 1); return box;
  };

  // ---------- 7. Timeless Romance: a real envelope on linen. Break the wax seal, the lined flap lifts and the card rises ----------
  S.romance = function (c) {
    var box = c.h("div", { class: "iv-in iv-romance" }), tell = say(c, c.w("romance1")), ini = initials(c.v);
    box.append(c.h("i", { class: "g-light", "aria-hidden": "true" }));
    var card = c.h("div", { class: "iv-letter g-grain" }, c.h("div", { class: "g-pic" }, c.v.photos.length ? portrait(c, 0, "iv-face") : null), c.h("small", { text: c.words("title") }), c.h("b", { class: c.v.names.length > 16 ? "long" : null, text: c.v.names }), c.h("i", { class: "g-rule", "aria-hidden": "true" }), c.h("em", { text: c.lines.when }), c.lines.where ? c.h("em", { text: c.lines.where }) : null);
    var env = c.h("div", { class: "iv-env" }), back = c.h("div", { class: "e-back" }, c.h("i")), front = c.h("div", { class: "e-front" }), flap = c.h("div", { class: "e-flap" }, c.h("i", { class: "out" }), c.h("i", { class: "in" }, c.h("i")));
    front.innerHTML = svg('<defs><linearGradient id="g-e1" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#5a4630" stop-opacity=".13"/></linearGradient><linearGradient id="g-e2" x1="1" x2="0"><stop offset="0" stop-color="#5a4630" stop-opacity=".07"/><stop offset="1" stop-color="#5a4630" stop-opacity=".16"/></linearGradient><linearGradient id="g-e3" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#5a4630" stop-opacity=".1"/></linearGradient></defs><path d="M0 0L152 108 0 200z" fill="var(--env)"/><path d="M0 0L152 108 0 200z" fill="url(#g-e1)"/><path d="M300 0L148 108 300 200z" fill="var(--env)"/><path d="M300 0L148 108 300 200z" fill="url(#g-e2)"/><path d="M0 200L142 100q8-5 16 0L300 200z" fill="#3a2a18" opacity=".16" transform="translate(0 -1.6)"/><path d="M0 200L142 100q8-5 16 0L300 200z" fill="var(--env)"/><path d="M0 200L142 100q8-5 16 0L300 200z" fill="url(#g-e3)"/>', "0 0 300 200");
    var seal = hit(c, 38, 36.5, 24, '<defs><radialGradient id="g-s1" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".35" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient><radialGradient id="g-s2" cx=".62" cy=".7" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></radialGradient></defs><g><path d="M50 7c11-2 17 4 25 8s15 10 17 20-1 14-2 22-3 18-12 25-16 8-26 10-18-2-27-8S11 71 9 61s-1-17 2-27 10-15 18-20 12-5 21-7z" fill="var(--hi)"/><path d="M50 7c11-2 17 4 25 8s15 10 17 20-1 14-2 22-3 18-12 25-16 8-26 10-18-2-27-8S11 71 9 61s-1-17 2-27 10-15 18-20 12-5 21-7z" fill="url(#g-s1)"/><circle cx="50.5" cy="49.5" r="30" fill="var(--hi)"/><circle cx="50.5" cy="49.5" r="30" fill="url(#g-s2)"/><circle cx="50.5" cy="49.5" r="30" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.4"/><circle cx="51" cy="50.3" r="30.4" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".9"/><g class="g-ini" text-anchor="middle"><text x="50" y="55.4" fill="#000" opacity=".65"></text><text x="50.9" y="56.6" fill="#fff" opacity=".75"></text><text x="50.4" y="56" fill="var(--hi)"></text></g></g>', c.w("seal"), function (b) {
      off(b); box.classList.add("crack"); tell.textContent = c.w("romance2");
      later(c, 700, function () { box.classList.add("opened"); }); later(c, 1800, function () { box.classList.add("out"); });
      later(c, 3300, function () { tell.textContent = ""; var g = next(c, c.w("romanceGo"), c.done); box.append(g); g.focus({ preventScroll: true }); });
    }, "iv-seal");
    [].forEach.call(seal.querySelectorAll("text"), function (x) { x.textContent = ini.replace(/ /g, ""); if (ini.length > 1) x.style.fontSize = "20px"; });
    env.append(back, card, front, flap, seal); box.append(env, tell); return box;
  };

  // ---------- 8. Modern Love Story: photographs that develop as you go, then scratch to find the date ----------
  S.modern = function (c) {
    var v = c.v, list = v.moments.length ? v.moments.map(function (m) { return m; }) : v.photos.map(function (p) { return { title: p.alt, text: "", when: "", photo: p.n }; }), at = 0, box = c.h("div", { class: "iv-in iv-modern" }), tell = say(c, c.w(list.length ? "modern1" : "modern2"));
    if (!list.length) list = [];
    var head = c.h("div", { class: "iv-head" }, c.h("b", { class: v.names.length > 22 ? "long" : null, text: v.names }));
    var film = c.h("ol", { class: "iv-film", "aria-label": c.w("story") }, list.map(function (m) { return c.h("li", { class: "iv-slide", tabindex: "-1" }, c.h("div", { class: "pic" }, m.photo === null || m.photo === undefined ? c.h("span", { class: "iv-mono", text: initials(v) }) : c.photo(m.photo, "iv-face")), c.h("div", { class: "tx" }, m.when ? c.h("small", { text: m.when }) : null, c.h("b", { text: m.title }), m.text ? c.h("p", { text: m.text }) : null)); }));
    var last = c.h("li", { class: "iv-slide iv-scratch", tabindex: "-1" }, c.h("div", { class: "pic" }, c.h("small", { text: c.w("saveDate") }), c.h("strong", { text: c.lines.day || c.lines.when || c.v.names }), c.h("em", { text: c.lines.where || "" }))); film.append(last);
    var back = c.h("button", { type: "button", class: "iv-arrow", "aria-label": c.w("before"), onclick: function () { go(at - 1); } }, "\u2190"), fwd = c.h("button", { type: "button", class: "iv-arrow", "aria-label": c.w("after"), onclick: function () { go(at + 1); } }, "\u2192"), dots = c.h("span", { class: "iv-dots", "aria-hidden": "true" }, list.concat([0]).map(function () { return c.h("i"); }));
    var bar = c.h("div", { class: "iv-row" }, back, fwd), open = next(c, c.w("reveal"), reveal), cv = c.h("canvas", { "aria-hidden": "true" }), scratched = false;
    if (c.cover) { back.tabIndex = fwd.tabIndex = -1; }
    last.firstChild.append(cv); box.append(film, dots, head, bar, tell);
    function go(n) {
      at = Math.max(0, Math.min(list.length, n)); [].forEach.call(film.children, function (li, i) { li.classList.toggle("now", i === at); li.setAttribute("aria-hidden", String(i !== at)); if (i === at) li.classList.add("dev"); });
      [].forEach.call(dots.children, function (d, i) { d.className = i <= at ? "on" : ""; }); back.disabled = at === 0; fwd.disabled = at === list.length;
      if (at < list.length) tell.textContent = [list[at].when, list[at].title, list[at].text].filter(Boolean).join(". ") || c.w("modern1"); else { tell.textContent = c.w("modern2"); if (!scratched) { paint(); if (!open.isConnected) box.append(open); } }
    }
    function paint() {
      if (cv.width > 300 || !cv.getContext) return; cv.width = 420; cv.height = 420; var x = cv.getContext("2d"), st = getComputedStyle(box), g = x.createLinearGradient(0, 60, 420, 360), lo = st.getPropertyValue("--lo").trim() || "#c9bfae"; [lo, "#f3efe7", lo, "#fbf9f5", lo].forEach(function (k, i) { g.addColorStop(i / 4, k); }); x.fillStyle = g; x.fillRect(0, 0, 420, 420);
      for (var q = 0; q < 420; q += 2) { x.fillStyle = q % 4 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.035)"; x.fillRect(0, q, 420, 1); }
      x.fillStyle = st.getPropertyValue("--ink"); x.font = "500 21px Jost, sans-serif"; try { x.letterSpacing = "5px"; } catch (z) {} x.textAlign = "center"; x.fillText(c.w("scratch").toUpperCase(), 210, 217); x.globalCompositeOperation = "destination-out"; x.lineWidth = 62; x.lineCap = "round"; x.lineJoin = "round";
      var on = false, px, py, moved = 0;
      function pt(e) { var q = cv.getBoundingClientRect(); return [(e.clientX - q.left) / q.width * 420, (e.clientY - q.top) / q.height * 420]; }
      cv.onpointerdown = function (e) { on = true; var p = pt(e); px = p[0]; py = p[1]; try { cv.setPointerCapture(e.pointerId); } catch (z) {} e.preventDefault(); };
      cv.onpointermove = function (e) { if (!on) return; var p = pt(e); x.beginPath(); x.moveTo(px, py); x.lineTo(p[0], p[1]); x.stroke(); moved += Math.hypot(p[0] - px, p[1] - py); px = p[0]; py = p[1]; if (moved > 1500) reveal(); };
      cv.onpointerup = cv.onpointercancel = function () { on = false; };
    }
    function reveal() { if (scratched) return; scratched = true; last.classList.add("clear"); burst(c, box, 50, 50, 24); tell.textContent = [c.lines.when, c.lines.where].filter(Boolean).join(". ") || v.names; open.remove(); later(c, 700, function () { var g = next(c, c.w("modernGo"), c.done); box.append(g); g.focus({ preventScroll: true }); }); }
    var sx = null; film.addEventListener("pointerdown", function (e) { sx = e.target === cv ? null : e.clientX; }); film.addEventListener("pointerup", function (e) { if (sx === null) return; var d = e.clientX - sx; sx = null; if (Math.abs(d) > 36) go(at + (d < 0 ? 1 : -1)); });
    go(0); return box;
  };

  // ---------- 9. Our Love Story: turn the years, and two rings come together ----------
  S.years = function (c) {
    var v = c.v, list = v.moments.length > 1 ? v.moments : [{ when: "", title: c.words("title"), text: "", photo: v.photos[0] ? v.photos[0].n : null }, { when: "", title: v.names, text: "", photo: v.photos[1] ? v.photos[1].n : null }, { when: c.lines.day || "", title: c.lines.where || c.w("together"), text: "", photo: v.photos[2] ? v.photos[2].n : null }];
    var box = c.h("div", { class: "iv-in iv-years" }), tell = say(c, c.w("years1")), most = 0, n = list.length;
    function band(id) { return '<g fill="none"><ellipse rx="25" ry="25" stroke="url(#' + id + ')" stroke-width="5"/><circle r="27.4" stroke="#5d431b" stroke-width=".5" opacity=".7"/><circle r="22.6" stroke="#fff2cf" stroke-width=".6" opacity=".8"/></g>'; }
    var rings = c.h("div", { class: "g-rings", "aria-hidden": "true" }); rings.innerHTML = svg('<defs><linearGradient id="g-r1" x2="1" y2="1"><stop offset="0" stop-color="#8d6a2e"/><stop offset=".25" stop-color="#f6e3b0"/><stop offset=".5" stop-color="#b48a42"/><stop offset=".75" stop-color="#f9ebc4"/><stop offset="1" stop-color="#7a5822"/></linearGradient><linearGradient id="g-r2" y2="1"><stop offset="0" stop-color="#f7e6b8"/><stop offset=".4" stop-color="#94702f"/><stop offset=".7" stop-color="#f3dda3"/><stop offset="1" stop-color="#86632a"/></linearGradient></defs><g transform="translate(200 32)"><g class="ring one">' + band("g-r1") + '</g><g class="ring two">' + band("g-r2") + "</g></g>", "0 0 400 64");
    var face = c.h("div", { class: "iv-memory", "aria-hidden": "true" }), slide = c.h("input", { type: "range", min: 0, max: n - 1, step: .01, value: 0, class: "iv-range", "aria-label": c.w("yearsL"), tabindex: c.cover ? "-1" : null, oninput: function () { turn(+slide.value); }, onchange: function () { var k = Math.round(slide.value); slide.value = k; turn(k); } });
    slide.addEventListener("keydown", function (e) { var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); slide.value = Math.round(+slide.value) + d; turn(+slide.value); });
    list.forEach(function (m) { face.append(c.h("div", { class: "m" }, c.h("div", { class: "pic" }, m.photo === null || m.photo === undefined ? c.h("span", { class: "iv-mono", text: initials(v) }) : c.photo(m.photo, "iv-face")), c.h("div", { class: "tx" }, m.when ? c.h("small", { text: m.when }) : null, c.h("b", { text: m.title }), m.text ? c.h("p", { text: m.text }) : null))); });
    box.append(face, rings, tell, slide); var now = -1, over = false;
    function turn(x) {
      box.style.setProperty("--p", (x / (n - 1)).toFixed(3)); var k = Math.round(x);
      if (k !== now) { now = k; if (k) box.classList.add("told"); [].forEach.call(face.children, function (d, i) { d.classList.toggle("on", i === k); }); var m = list[k]; slide.setAttribute("aria-valuetext", [m.when, m.title].filter(Boolean).join(", ")); if (k || most) tell.textContent = [m.when, m.title, m.text].filter(Boolean).join(". "); most = Math.max(most, k); }
      if (x >= n - 1.02 && !over) { over = true; box.classList.add("joined"); burst(c, box, 50, 82, 20); later(c, 900, function () { tell.textContent = c.w("years2"); box.append(next(c, c.w("yearsGo"), c.done)); }); }
    }
    turn(0); if (c.cover) { box.style.setProperty("--p", .72); } return box;
  };

  // ---------- 10. Golden Memories: a quiet gallery. Switch on each picture light, hear the family, find your own empty frame ----------
  S.golden = function (c) {
    // Where each frame hangs: left, top, width, shape
    var v = c.v, box = c.h("div", { class: "iv-in iv-golden" }), tell = say(c, c.w("golden1")), lit = 0, spots = [[7, 17, 41, "4/5"], [54, 17, 39, "1"], [54, 48, 39, "4/3"], [7, 56, 41, "4/3"], [62, 73.5, 23, "1"]], pics = v.photos.map(function (p) { return { pic: p.n, by: p.alt || v.names }; }), adds = (v.adds || []).slice(-3).map(function (m) { return { add: m, by: m.by, text: m.text }; }), w = [];
    while (w.length < 4 && (pics.length || adds.length)) { if (pics.length) w.push(pics.shift()); if (adds.length && w.length < 4) w.push(adds.shift()); }
    while (w.length < 4) w.push({ mono: initials(v), by: v.names }); w.push({ empty: true });
    box.append(c.h("div", { class: "iv-title" }, c.h("b", { class: v.names.length > 16 ? "long" : null, text: v.names }), c.h("small", { text: c.words("title") })), tell);
    spots.forEach(function (p, i) {
      var m = w[i], b = c.h("button", { type: "button", class: "iv-hit iv-frame", tabindex: c.cover ? "-1" : null, style: "left:" + p[0] + "%;top:" + p[1] + "%;width:" + p[2] + "%;--ar:" + p[3], "aria-label": c.w("light", { n: i + 1 }) });
      var inside = m.empty ? c.h("span", { class: "iv-yours", text: c.w("yours") }) : m.mono ? c.h("span", { class: "iv-mono", text: m.mono }) : m.add ? (m.add.photo ? c.addPhoto(m.add, "iv-face") : c.h("span", { class: "iv-quote", text: m.add.text ? "“" + m.add.text.slice(0, 84) + (m.add.text.length > 84 ? "…" : "") + "”" : "♪" })) : c.photo(m.pic, "iv-face");
      b.append(c.h("i", { class: "lamp", "aria-hidden": "true" }), c.h("span", { class: "pic" }, inside, m.add && m.add.voice ? c.h("em", { "aria-hidden": "true", text: "♪" }) : null)); box.append(b);
      b.addEventListener("click", function () {
        var name = m.empty ? c.w("goldenYours") : (m.by || "") + (m.text ? ": " + m.text : ""); tell.textContent = name; b.setAttribute("aria-label", name);
        if (m.add && m.add.voice) { box.classList.add("playing"); c.play(m.add, function () { box.classList.remove("playing"); }); }
        if (b.classList.contains("on")) return; b.classList.add("on"); lit++; box.style.setProperty("--lit", lit / 5);
        if (lit === 5) later(c, 900, function () { box.classList.add("bright"); var g = next(c, c.w("goldenGo"), c.done); box.append(g); });
      });
    });
    return box;
  };

  // ---------- A gift card: pull the satin ribbon, the lid lifts, fold back the tissue and the card is there ----------
  S.present = function (c) {
    var box = c.h("div", { class: "iv-in iv-present" }), tell = say(c, c.w("present1")), v = c.v;
    var satin = '<defs><linearGradient id="p-v"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".18" stop-color="#fff" stop-opacity=".3"/><stop offset=".45" stop-color="#fff" stop-opacity=".05"/><stop offset=".72" stop-color="#fff" stop-opacity=".38"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient><linearGradient id="p-h" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".12"/><stop offset=".2" stop-color="#fff" stop-opacity=".4"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset=".78" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient><linearGradient id="p-l" x1="1" x2="0"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity=".1"/><stop offset=".6" stop-color="#fff" stop-opacity=".46"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient><radialGradient id="p-k" cx=".4" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient></defs>';
    function both(p, g) { return '<path d="' + p + '" fill="var(--lo)"/><path d="' + p + '" fill="url(#' + g + ')"/>'; }
    var loop = "M150 150C128 118 84 92 58 104 34 116 38 158 62 168 92 178 128 164 150 150z", inner = "M140 148C116 128 88 116 72 124 60 132 64 148 78 152 100 158 122 154 140 148z", tail = "M146 154C132 182 112 204 100 236L112 232 122 244C134 212 148 186 156 158z";
    var half = both(tail, "p-l") + both(loop, "p-l") + '<path d="' + inner + '" fill="#000" opacity=".3"/><path d="M70 110C96 112 124 128 146 146" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.6"/>';
    var bow = '<g class="bow"><g style="filter:drop-shadow(0 5px 5px rgba(0,0,0,.4))">' + half + '<g transform="matrix(-1 0 0 1 300 0)">' + half + '</g></g><path d="M137 139q13-7 26 0 5 11 0 23-13 7-26 0-5-12 0-23z" fill="var(--lo)"/><path d="M137 139q13-7 26 0 5 11 0 23-13 7-26 0-5-12 0-23z" fill="url(#p-k)"/></g>';
    var card = c.h("div", { class: "p-card g-grain" }, c.h("small", { text: c.w("presentFor") }), c.h("b", { class: v.names.length > 14 ? "long" : null, text: v.names }), c.h("i", { class: "g-rule", "aria-hidden": "true" }), c.h("em", { text: v.host }));
    var base = c.h("div", { class: "p-base" }, c.h("div", { class: "p-in" }, card, c.h("i", { class: "p-t one", "aria-hidden": "true" }), c.h("i", { class: "p-t two", "aria-hidden": "true" }))), lid = c.h("div", { class: "p-lid g-grain", "aria-hidden": "true" });
    var tissue = c.h("button", { type: "button", class: "iv-hit p-fold", "aria-label": c.w("tissue"), hidden: true, tabindex: c.cover ? "-1" : null, onclick: function () {
      tissue.hidden = true; box.classList.add("folded"); tell.textContent = v.names;
      later(c, 1700, function () { tell.textContent = ""; var g = next(c, c.w("presentGo"), c.done); box.append(g); g.focus({ preventScroll: true }); });
    } });
    var ribbon = hit(c, 11, 24, 78, satin + '<g class="r1">' + both("M136 0h28v300h-28z", "p-v") + '</g><g class="r2">' + both("M0 136h300v28H0z", "p-h") + "</g>" + bow, c.w("ribbon"), function (b) {
      off(b); box.classList.add("untied"); tell.textContent = "";
      later(c, 1100, function () { box.classList.add("lifted"); }); later(c, 2500, function () { tell.textContent = c.w("present2"); tissue.hidden = false; tissue.focus({ preventScroll: true }); });
    }, "p-ribbon", "0 0 300 300");
    box.append(c.h("i", { class: "g-light", "aria-hidden": "true" }), base, lid, ribbon, tissue, tell); return box;
  };

  // ---------- Words the scenes say ----------
  var W = {
    en: {
      skip: "Go straight to the invitation", clues: "Clues found", c_what: "Who", c_when: "When", c_where: "Where", adventure1: "Pop the balloons! Three of them hide a clue.", balloon: "Pop balloon {n}", found: "A clue!", star: "Just a star in this one. Try another!", adventure2: "Pip found the treasure!", treasure: "Open the treasure",
      candles1: "Light each candle", candle: "Light candle {n}", lit: "{n} of {m} candles", candles2: "Close your eyes...", wish: "Make a wish",
      mobile1: "Turn each little shape to meet someone new", turn: "Turn shape {n}", f_name: "My name", f_born: "I was born", f_hour: "At", f_weight: "Weight", f_length: "Length", f_from: "Love from", f_love: "With", blanket: "Lift the blanket", mobile2: "Now gently lift the blanket", mobile3: "Hello, world!",
      star1: "Touch the glowing star, then follow the light", starN: "Star {n}", star2: "Look for the star that glows", starLeft: "{n} stars to go", starGo: "Read the message",
      bear1: "Little Bear's friends are hiding. Can you find all four?", look_bush: "Look behind the bush", look_stump: "Look behind the tree stump", look_mushroom: "Look behind the mushroom", look_rock: "Look behind the rock", bunny: "Bunny", fox: "Fox", hedgehog: "Hedgehog", owl: "Owl", foundPal: "You found {who}!", left: "{n} to go.", bear2: "Everyone is here. The picnic can start!", bearGo: "Open the picnic basket",
      bloom1: "Hold the watering can to help the garden grow", water: "Water the garden", bloom2: "It's blooming. Keep going...", bloom3: "A whole garden, just for this day", bloomGo: "Step into the garden",
      romance1: "Press the wax seal", seal: "Break the seal", romance2: "Something beautiful is inside...", romanceGo: "Read the invitation",
      modern1: "Swipe through our story", modern2: "One thing is still hidden", story: "Our story", before: "Previous photo", after: "Next photo", oneMore: "One more thing...", saveDate: "Save the date", scratch: "Scratch here", reveal: "Show me", modernGo: "See the invitation",
      years1: "Slide to turn the years", yearsL: "Turn the years", years2: "And here we are, still together", together: "Still together", yearsGo: "Celebrate with us",
      golden1: "Tap each picture to light it", light: "Switch on light {n}", yours: "Your memory here", goldenYours: "This frame is waiting for your memory", goldenGo: "Come in",
      present1: "Pull the ribbon", ribbon: "Pull the ribbon", present2: "Fold back the paper", tissue: "Fold back the paper", presentFor: "For", presentGo: "Open the card", presentSkip: "Skip the opening"
    },
    es: {
      skip: "Ir directo a la invitación", clues: "Pistas encontradas", c_what: "Quién", c_when: "Cuándo", c_where: "Dónde", adventure1: "¡Revienta los globos! Tres esconden una pista.", balloon: "Reventar el globo {n}", found: "¡Una pista!", star: "En este solo había una estrella. ¡Prueba otro!", adventure2: "¡Pip encontró el tesoro!", treasure: "Abrir el tesoro",
      candles1: "Enciende cada vela", candle: "Encender la vela {n}", lit: "{n} de {m} velas", candles2: "Cierra los ojos...", wish: "Pide un deseo",
      mobile1: "Gira cada figura para conocer a alguien muy especial", turn: "Girar la figura {n}", f_name: "Me llamo", f_born: "Nací el", f_hour: "A las", f_weight: "Peso", f_length: "Medida", f_from: "Con amor de", f_love: "Con", blanket: "Levantar la cobijita", mobile2: "Ahora levanta la cobijita con cuidado", mobile3: "¡Hola, mundo!",
      star1: "Toca la estrella que brilla y sigue la luz", starN: "Estrella {n}", star2: "Busca la estrella que brilla", starLeft: "Faltan {n} estrellas", starGo: "Leer el mensaje",
      bear1: "Los amigos de Osito están escondidos. ¿Encuentras a los cuatro?", look_bush: "Mirar detrás del arbusto", look_stump: "Mirar detrás del tronco", look_mushroom: "Mirar detrás del hongo", look_rock: "Mirar detrás de la roca", bunny: "a Conejito", fox: "a Zorrito", hedgehog: "a Erizo", owl: "a Búho", foundPal: "¡Encontraste {who}!", left: "Faltan {n}.", bear2: "Ya están todos. ¡Empieza el pícnic!", bearGo: "Abrir la canasta",
      bloom1: "Mantén presionada la regadera para que crezca el jardín", water: "Regar el jardín", bloom2: "Está floreciendo. Sigue...", bloom3: "Un jardín entero para este día", bloomGo: "Entrar al jardín",
      romance1: "Presiona el sello de cera", seal: "Romper el sello", romance2: "Hay algo hermoso adentro...", romanceGo: "Leer la invitación",
      modern1: "Desliza para ver nuestra historia", modern2: "Falta descubrir una cosa", story: "Nuestra historia", before: "Foto anterior", after: "Foto siguiente", oneMore: "Una cosa más...", saveDate: "Reserva la fecha", scratch: "Raspa aquí", reveal: "Mostrar", modernGo: "Ver la invitación",
      years1: "Desliza para recorrer los años", yearsL: "Recorrer los años", years2: "Y aquí seguimos, juntos", together: "Siempre juntos", yearsGo: "Celebra con nosotros",
      golden1: "Toca cada cuadro para iluminarlo", light: "Encender la luz {n}", yours: "Aquí va tu recuerdo", goldenYours: "Este marco espera tu recuerdo", goldenGo: "Pasar",
      present1: "Tira de la cinta", ribbon: "Tirar de la cinta", present2: "Abre el papel de seda", tissue: "Abrir el papel de seda", presentFor: "Para", presentGo: "Abrir la tarjeta", presentSkip: "Saltar la apertura"
    }
  };

  // ---------- Music: old melodies that belong to everyone, played by the music box in cards.js ----------
  window.HomfettiScenes = { designs: D, order: Object.keys(D), scene: function (k, c) { return S[k](c); }, words: W, flower: flower, svg: svg, star: star, initials: initials, burst: burst };
})();
