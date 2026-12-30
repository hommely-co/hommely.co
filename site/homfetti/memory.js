/* Homfetti Memory Lane: a private family space with a timeline, two guessing games, everyone's side of a story, and
   "A Little Visit From Home". Words are in memory-words.js, recording and uploads in media.js, the listening screen in home.js. */
(function () {
  "use strict";
  var API = "/api/homfetti-memory", STORE = "homfetti:families", UI = "homfetti:ui", W = window.HomfettiMemoryWords, X = null, F = null, R = null, cache = {}, playing = null, timer = null, filter = {};
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; }
  function ui() { var u = store(UI); if (W[u]) return u; u = (navigator.language || "en").slice(0, 2); return W[u] ? u : "en"; }
  function t(k, o, lang) { var s = (W[lang] || W[ui()])[k]; if (s === undefined) s = W.en[k]; return typeof s === "string" ? put(s, o) : s; }
  function put(s, o) { return s.replace(/\{(\w+)\}/g, function (_, q) { return o && o[q] !== undefined ? o[q] : ""; }); }
  function h() { return X.h.apply(null, arguments); }
  function btn(cls, text, fn, more) { return h("button", Object.assign({ type: "button", class: "btn " + cls, onclick: fn }, more), text); }
  function link(cls, text, href) { return h("a", { class: "btn " + cls, href: href }, text); }
  function p(cls, text) { return h("p", { class: cls, text: text }); }
  function mine() { return store(STORE) || {}; }
  function keep(id, x) { var m = mine(); if (x) m[id] = x; else delete m[id]; store(STORE, m); }
  function answer(r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || t("wrong")); e.status = r.status; throw e; } return j; }); }
  function api(body) { return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({ ui: ui() }, body)) }).then(answer, function () { throw new Error(t("offline")); }); }
  function cred(id) { var m = mine()[id]; return m ? { id: id, member: m.member, key: m.key } : null; }
  function ask(op, more) { return api(Object.assign({ op: op }, cred(F.id), more)).then(took); }
  function took(r) { if (r.family) { F = r.family; R = r; var m = mine()[F.id]; if (m && m.name !== F.name) keep(F.id, Object.assign(m, { name: F.name })); } return r; }
  function why(e) { return e.key ? t("E")[e.key] || t("wrong") : e.message; }
  function fail(e) { X.toast(why(e)); }
  function at(path) { return "#/family/" + F.id + (path ? "/" + path : ""); }
  function here(path) { return location.hash.indexOf(path) === 0; }

  // ---------- Files: fetched with the person's own key, never by a public address ----------
  function piece(id, key, q) { return fetch(API + "?" + new URLSearchParams(Object.assign({ id: id, ui: ui() }, q)), { headers: { "x-memory-key": key } }).then(function (r) { return r.ok ? r.blob() : answer(r); }, function () { throw new Error(t("offline")); }); }
  function whole(id, key, q, name, m) { // "p0", "voice" or "film", as one file
    var what = name === "voice" ? m.voice : name === "film" ? m.film : null;
    if (!what) return piece(id, key, Object.assign({ part: name }, q)).then(function (b) { return new Blob([b], { type: "image/jpeg" }); });
    return Promise.all(Array.from({ length: what.parts }, function (_, i) { return piece(id, key, Object.assign({ part: name[0] + i }, q)); })).then(function (b) { return new Blob(b, { type: what.type === "video/quicktime" ? "video/mp4" : what.type }); });
  }
  function blob(m, name, q) { var c = cred(F.id); return whole(F.id, c.member + "." + c.key, q || { m: m.id }, name, m); }
  function media(m, name, q) { var k = F.id + JSON.stringify(q || m.id) + name; return cache[k] || (cache[k] = blob(m, name, q).then(function (b) { return URL.createObjectURL(b); }, function (e) { delete cache[k]; throw e; })); }
  function forget() { Object.keys(cache).forEach(function (k) { cache[k].then(URL.revokeObjectURL, function () {}); }); cache = {}; }
  function photo(m, i, alt, cls, q) { var el = h("img", { class: cls || null, alt: alt || "" }); media(m, "p" + i, q).then(function (u) { el.src = u; }, function () { el.replaceWith(p("small muted", t("noLoad"))); }); return el; }
  function altOf(m) { var n = m.people.map(nameOf).filter(Boolean); return [m.title || t("example"), n.join(", ")].filter(Boolean).join(". "); }
  function hush() { clearTimeout(timer); if (playing) { playing.pause(); playing = null; } }
  // One sound at a time, on a button that says what it does. most: stop after so many seconds.
  function hear(m, text, q, most) {
    var a = null, b = btn("teal ml-hear", "", go), i = h("span", { "aria-hidden": "true" }), l = h("span", { text: text }); b.append(i, l); face();
    function face() { i.textContent = a && !a.paused ? "❚❚" : "▶"; b.setAttribute("aria-pressed", String(!!(a && !a.paused))); }
    function go() {
      if (a && !a.paused) return a.pause();
      if (playing && playing !== a) playing.pause();
      if (!a) { a = new Audio(); a.addEventListener("play", face); a.addEventListener("pause", face); a.addEventListener("ended", function () { a.currentTime = 0; face(); if (b.ondone) b.ondone(); }); if (most) a.addEventListener("timeupdate", function () { if (a.currentTime >= most) { a.pause(); a.currentTime = 0; l.textContent = t("hearAgain"); } }); }
      playing = a; if (window.HomfettiLetters.session) window.HomfettiLetters.session("playback");
      if (a.src) return a.play().catch(function (e) { fail(e); });
      b.disabled = true; media(m, "voice", q).then(function (u) { b.disabled = false; a.src = u; return a.play(); }).catch(function (e) { b.disabled = false; if (e.name !== "NotAllowedError") fail(e); });
    }
    return b;
  }

  // ---------- Names, dates and small pieces ----------
  function nameOf(id) { var q = F.people.filter(function (x) { return x.id === id; })[0]; return q ? q.name : ""; }
  function mem(id) { return F.memories.filter(function (m) { return m.id === id; })[0]; }
  function sidesOf(id) { return F.memories.filter(function (m) { return m.on === id; }); }
  function fmt(o, y, m, d) { return new Intl.DateTimeFormat(ui(), Object.assign({ timeZone: "UTC" }, o)).format(Date.UTC(y, (m || 1) - 1, d || 1)); }
  function whenText(w) {
    if (!w) return ""; if (w.decade) return t("decade", { y: w.y });
    var s = !w.y ? fmt({ month: "long", day: "numeric" }, 2024, w.m, w.d) : w.d ? fmt({ year: "numeric", month: "long", day: "numeric" }, w.y, w.m, w.d) : w.m ? fmt({ year: "numeric", month: "long" }, w.y, w.m) : String(w.y);
    return w.about ? t("around", { d: s }) : s;
  }
  function dayOf(ms) { return new Date(ms).toLocaleDateString(ui(), { year: "numeric", month: "long", day: "numeric" }); }
  function money(n, cur) { try { return cur.toUpperCase() + " " + new Intl.NumberFormat("en", { style: "currency", currency: cur.toUpperCase(), currencyDisplay: "narrowSymbol", minimumFractionDigits: n % 100 ? 2 : 0 }).format(n / 100); } catch (e) { return cur.toUpperCase() + " " + (n / 100).toFixed(2); } }
  function chips(label, opts, get, set) {
    var box = h("div", { class: "typepick", role: "group", "aria-label": label });
    (function draw() { box.replaceChildren.apply(box, Object.keys(opts).map(function (k) { return h("button", { type: "button", class: "chip", "aria-pressed": String(get() === k), onclick: function () { set(k); draw(); } }, opts[k]); })); })();
    return h("div", { class: "stack ml-q" }, h("b", { text: label }), box);
  }
  function input(d, key, label, attrs, tag) { var i = h(tag || "input", Object.assign({ oninput: function (e) { d[key] = e.target.value; } }, attrs)); i.value = d[key] || ""; return h("label", null, label, i); }
  function check(d, key, label, more) { return h("label", { class: "check" }, h("input", Object.assign({ type: "checkbox", checked: d[key] || null, onchange: function (e) { d[key] = e.target.checked; if (more && more.then) more.then(); } }, more && more.required ? { required: true } : {})), h("span", { text: label })); }
  function select(d, key, label, opts) { var s = h("select", { onchange: function (e) { d[key] = e.target.value; } }, opts.map(function (o) { return h("option", { value: o[0], text: o[1] }); })); s.value = d[key] || ""; return h("label", null, label, s); }
  function sure(b, text, fn) { b.addEventListener("click", function () { if (b.dataset.sure) return fn(b); var was = b.textContent; b.dataset.sure = "1"; b.textContent = text || t("sure"); setTimeout(function () { delete b.dataset.sure; if (b.isConnected && !b.disabled) b.textContent = was; }, 5000); }); return b; }
  function langs() { var o = {}; Object.keys(W).forEach(function (k) { o[k] = W[k]._name; }); return o; }
  function share(subject, text, url, id) {
    var box = h("div", { class: "ml-qr", hidden: true });
    return h("div", { class: "stack" }, X.sendButtons(subject, text + " " + url), h("label", null, t("copyL"), h("input", { id: id, readonly: true, value: url, onclick: function (e) { e.target.select(); } })),
      h("div", { class: "row" }, btn("sm ghost", t("qr"), function (e) { if (!box.firstChild) { var q = qrcode(0, "M"); q.addData(url); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } box.hidden = !box.hidden; e.currentTarget.setAttribute("aria-expanded", String(!box.hidden)); })), box);
  }

  // ---------- The frame of every page ----------
  var again = function () {};
  function page(title, draw) { hush(); again = draw; X.title(title); draw(); window.scrollTo(0, 0); }
  function wrap(kids, cls) {
    var ls = Object.keys(W);
    return h("div", { class: "wrap pad stack ml " + (cls || "narrow"), lang: ui() }, h("div", { class: "row end ml-top" }, ls.filter(function (k) { return k !== ui(); }).map(function (k) { return btn("xs ghost", W[k]._name, function () { store(UI, k); again(); }, { lang: k }); })), kids);
  }
  function wait() { X.render(h("div", { class: "spin" }, X.img("pip"), h("p", { role: "status", text: t("busy") }))); }
  function oops(e) { page(t("name"), function () { X.render(wrap([h("h1", { text: t("name") }), X.say("pip", e.message), h("div", { class: "row" }, btn("teal", t("retry"), function () { route(null); }), link("ghost", t("back"), "#/family"))])); }); }
  function load(id, then) {
    var c = cred(id); if (!c) return oops(new Error(t("gone")));
    if (F && F.id !== id) { F = null; forget(); filter = {}; } if (!F) wait();
    var from = location.hash; api(Object.assign({ op: "view" }, c)).then(function (r) { if (location.hash !== from) return; took(r); then(); }, function (e) { if (location.hash === from) oops(e); });
  }

  // ---------- The door, and the first page ----------
  function lane() { // three small prints on a path
    return h("span", { class: "ml-prints", "aria-hidden": "true" }, h("i", null, X.img("pip")), h("i", null, X.img("nook")), h("i", null, X.img("spark")));
  }
  function door(x) { X = x; return h("a", { class: "ml-door", href: "#/family" }, lane(), h("span", null, h("b", { text: t("name", null, "en") }), h("span", { text: t("door", null, "en") }))); }
  function home() {
    var m = mine(), ids = Object.keys(m).sort(function (a, b) { return m[b].at - m[a].at; }), st = null;
    page(t("name"), function () {
      X.render(wrap([h("section", { class: "ml-hero" }, h("div", { class: "stack" }, p("ml-tag", t("tag")), h("h1", { text: t("name") }), p("lead", t("lead")), h("div", { class: "row" }, link("spark", t("start"), "#/family/new"), link("ghost", t("plT"), "#/family/plans"))), lane()),
        ids.length ? h("section", { class: "stack" }, h("h2", { text: t("mine") }), h("ul", { class: "people" }, ids.map(function (id) {
          var q = st && st[id], s = !q ? "" : q.gone ? t("gone") : [q.memories === 1 ? t("oneMem") : t("nMem", { n: q.memories }), q.fresh ? t("nNew", { n: q.fresh }) : "", q.waiting ? t("nWait", { n: q.waiting }) : ""].filter(Boolean).join(" · ");
          return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: m[id].name || t("name") }), p("small muted", s)), q && q.gone ? btn("sm ghost", t("remove"), function () { keep(id); X.familyGone(id); home(); }) : link("sm", t("open"), "#/family/" + id));
        }))) : null,
        h("ol", { class: "bk-how" }, t("how").map(function (q) { return h("li", null, h("b", { text: q[0] }), h("span", { text: q[1] })); })), X.say("pip", t("safe")), ids.length ? X.signinHint() : null], "wide"));
    });
    if (ids.length) api({ op: "mine", families: ids.slice(0, 30).map(cred) }).then(function (r) { st = r.families; if (location.hash.replace(/\/$/, "") === "#/family") again(); }, function () {});
  }
  function zone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ""; } }
  function create() {
    var d = { name: "", me: store("homfetti:myname") || "", lang: ui(), agreed: false };
    page(t("newT"), function () {
      var err = h("p", { class: "err", role: "alert" }), b;
      X.render(wrap([h("h1", { text: t("newT") }), h("form", { class: "card stack", onsubmit: function (e) {
        e.preventDefault(); err.textContent = ""; b.disabled = true;
        api(Object.assign({ op: "create", zone: zone() }, d)).then(function (r) { store("homfetti:myname", d.me); keep(r.id, { member: r.member, key: r.key, name: d.name, at: Date.now() }); X.letterSent(); X.go("#/family/" + r.id); }).catch(function (x) { err.textContent = x.message; b.disabled = false; });
      } }, input(d, "name", t("fName"), { id: "ml-name", required: true, maxlength: 60, placeholder: t("fNameP") }), input(d, "me", t("me"), { id: "ml-me", required: true, maxlength: 40, placeholder: t("meP"), autocomplete: "name" }), chips(t("lang"), langs(), function () { return d.lang; }, function (k) { d.lang = k; }), check(d, "agreed", t("agree"), { required: true }), err, h("div", { class: "row" }, b = h("button", { class: "btn spark", type: "submit" }, t("start")))), p("small muted", t("safe"))]));
    });
  }
  function join(id, code, rest) {
    var q = { id: id, invite: String(code).split(".")[0], key: String(code).split(".")[1] }, to = rest && rest.length ? "/" + rest.join("/") : "";
    if (cred(id)) return X.go("#/family/" + id + to);
    wait(); api(Object.assign({ op: "peek" }, q)).then(function (r) {
      if (!store(UI) && !W[(navigator.language || "").slice(0, 2)] && W[r.lang]) store(UI, r.lang); var d = { name: store("homfetti:myname") || "", agreed: false };
      page(t("jT", r), function () {
        var err = h("p", { class: "err", role: "alert" }), b;
        X.render(wrap([h("div", { class: "ml-join" }, lane(), h("h1", { text: t("jT", r) }), p("", t("jS"))), p("", t("jRole")[r.role]), h("form", { class: "card stack", onsubmit: function (e) {
          e.preventDefault(); err.textContent = ""; b.disabled = true;
          api(Object.assign({ op: "join", zone: zone() }, q, d)).then(function (j) { store("homfetti:myname", d.name); keep(id, { member: j.member, key: j.key, name: r.name, at: Date.now() }); X.letterSent(); X.go("#/family/" + id + to); }).catch(function (x) { err.textContent = x.message; b.disabled = false; });
        } }, input(d, "name", t("me"), { id: "ml-me", required: true, maxlength: 40, placeholder: t("meP"), autocomplete: "name" }), check(d, "agreed", t("jOk"), { required: true }), err, h("div", { class: "row" }, b = h("button", { class: "btn spark", type: "submit" }, t("jGo"))))]));
      });
    }, oops);
  }

  // ---------- A family space ----------
  var boss = function () { return F.me.role === "organizer"; }, keeper = function () { return boss() || F.me.role === "keeper"; }, adds = function () { return F.me.role !== "viewer"; };
  function space(tab) {
    var T = t("tabs"), tabs = ["timeline", "games", "visits", "people", "settings"].filter(function (k) { return k !== "visits" || boss(); }); if (tabs.indexOf(tab) < 0) tab = "timeline";
    page(F.name, function () {
      T = t("tabs");
      X.render(wrap([h("div", { class: "ml-head" }, h("div", null, p("ml-tag", t("tag")), h("h1", { text: F.name })), adds() ? link("spark", t("addB"), at("add")) : null),
        h("nav", { class: "tabs", "aria-label": F.name }, tabs.map(function (k) { return h("a", { class: "tab", href: at(k === "timeline" ? "" : k), "aria-current": k === tab ? "page" : null, "aria-selected": String(k === tab) }, T[k]); })),
        boss() && F.exp - Date.now() < 45 * 864e5 ? h("div", { class: "card stack ml-soon" }, h("b", { text: t("soon", { d: dayOf(F.exp) }) }), h("div", { class: "row" }, link("sm", t("exT"), at("settings")), link("sm ghost", t("plT"), at("plans")))) : null,
        { timeline: timeline, games: games, visits: visits, people: people, settings: settings }[tab]()], "wide"));
    });
  }
  function byLine(m) { return t("by", { by: m.by }); }
  function badge(m) { return m.state === "private" ? h("span", { class: "tag org", text: t("priv") }) : m.state === "asked" ? h("span", { class: "tag", text: t("waiting", { who: m.waits.map(function (w) { return w || t("organizer"); }).join(", ") }) }) : null; }
  function card(m, big) {
    var n = sidesOf(m.id).length, title = m.hush ? t("K")[m.kind] : m.title || (m.text ? m.text.slice(0, 60).replace(/\s\S*$/, "") + (m.text.length > 60 ? "..." : "") : t("K")[m.kind]), w = whenText(m.when);
    return h("article", { class: "ml-card k-" + m.kind + (big ? " big" : "") }, m.photos ? h("a", { class: "ml-print", href: at("m/" + m.id), tabindex: "-1", "aria-hidden": "true" }, photo(m, 0, "")) : null,
      h("div", { class: "ml-words" }, w ? p("ml-when", w) : null, h("h3", null, h("a", { href: at("m/" + m.id) }, title)), !m.hush && m.title && m.text ? p("ml-text", m.text) : null, m.voice ? hear(m, t("K").voice) : null, m.film ? h("a", { class: "btn sm ghost", href: at("m/" + m.id) }, "▶ " + t("K").video) : null,
        p("small muted", [byLine(m), n ? (n === 1 ? t("side") : t("sides", { n: n })) : ""].filter(Boolean).join(" · ")), badge(m)));
  }
  function order(w) { return (w.y || 0) * 1e4 + (w.m || 0) * 100 + (w.d || 0); }
  function fits(m) {
    if (filter.person && m.people.concat(m.voiceOf).indexOf(filter.person) < 0) return false;
    if (filter.occasion && m.occasion !== filter.occasion) return false;
    return !filter.time || (filter.time === "none" ? !m.when : !!(m.when && m.when.y && m.when.y - m.when.y % 10 === Number(filter.time)));
  }
  function timeline() {
    var top = F.memories.filter(function (m) { return !m.on; }), ask1 = F.memories.filter(function (m) { return m.canSay; }), all = top.filter(function (m) { return m.state === "shared" && !m.hush; }), now = new Date(), box = h("div", { class: "stack" }), out = [];
    if (!top.length) return h("div", { class: "ml-empty" }, lane(), p("lead", t(adds() ? "empty" : "emptyV")), adds() ? link("spark", t("addB"), at("add")) : null);
    if (ask1.length) out.push(h("section", { class: "card stack ml-ask" }, h("h2", { text: t("waitT") }), p("small", t("waitS")), ask1.map(function (m) { return h("div", { class: "person" }, h("div", null, h("span", { class: "nm", text: m.title || m.text.slice(0, 50) || t("K")[m.kind] }), p("small muted", byLine(m))), h("div", { class: "row" }, link("sm ghost", t("see"), at("m/" + m.id)), btn("sm teal", t("approve"), function (e) { e.currentTarget.disabled = true; ask("approve", { memory: m.id }).then(again, fail); }))); })));
    var fresh = F.memories.filter(function (m) { return m.state === "shared" && !m.mine && m.at > F.me.seen; });
    if (fresh.length && fresh.length < F.memories.length) out.push(h("section", { class: "stack" }, h("h2", { text: t("newS") }), h("ul", { class: "people" }, fresh.slice(-5).reverse().map(function (m) { return h("li", { class: "person" }, h("div", null, h("a", { class: "nm", href: at("m/" + (m.on || m.id)), text: m.hush ? t("K")[m.kind] : m.title || t("K")[m.kind] }), p("small muted", byLine(m) + " · " + new Date(m.at).toLocaleString(ui(), { weekday: "long", hour: "numeric", minute: "2-digit" })))); }))));
    all = all.filter(function (m) { return m.photos || m.voice || m.film || m.text; }); if (all.length > 2) { // the same one all day, for everybody; a real anniversary goes first
      var same = all.filter(function (m) { return m.when && m.when.y && m.when.d && !m.when.about && m.when.m === now.getMonth() + 1 && m.when.d === now.getDate() && m.when.y < now.getFullYear(); })[0], pick = same || all[Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5) % all.length];
      out.push(h("section", { class: "stack ml-today" }, h("h2", { text: same ? t("onDay") + ": " + t("nyears", { n: now.getFullYear() - same.when.y }) : t("today") }), card(pick, true)));
    }
    var dates = top.filter(function (m) { return m.kind === "date" && m.when && m.when.d && !m.when.about; });
    if (dates.length) out.push(h("section", { class: "stack" }, h("h2", { text: t("dates") }), h("ul", { class: "people" }, dates.sort(function (a, b) { return next(a) - next(b); }).slice(0, 12).map(function (m) { return h("li", { class: "person" }, h("div", null, h("a", { class: "nm", href: at("m/" + m.id), text: m.title || t("K").date }), p("small muted", whenText(m.when))), btn("sm ghost", t("cal"), function () { calendar(m); })); })), p("small muted", t("calS"))));
    var used = {}, occ = { "": t("all") }, time = { "": t("all") }; top.forEach(function (m) { m.people.concat(m.voiceOf || []).forEach(function (q) { used[q] = 1; }); if (m.occasion) occ[m.occasion] = t("O")[m.occasion]; });
    top.map(function (m) { return m.when && m.when.y ? m.when.y - m.when.y % 10 : 0; }).filter(function (y, i, a) { return y && a.indexOf(y) === i; }).sort().forEach(function (y) { time[" " + y] = t("decade", { y: y }); }); if (top.some(function (m) { return !m.when; })) time.none = t("noDate");
    function pickOne(label, key, list) { var s = h("select", { id: "ml-f-" + key, onchange: function (e) { filter[key] = e.target.value.trim(); draw(); } }, list.map(function (o) { return h("option", { value: o[0], text: o[1] }); })); s.value = filter[key] ? (key === "time" && filter[key] !== "none" ? " " : "") + filter[key] : ""; return h("label", null, label, s); }
    var fs = h("div", { class: "ml-filter", role: "group" });
    function bar() { fs.replaceChildren(pickOne(t("fPerson"), "person", [["", t("all")]].concat(F.people.filter(function (q) { return used[q.id]; }).map(function (q) { return [q.id, q.name]; }))), pickOne(t("fTime"), "time", Object.entries(time)), pickOne(t("fOcc"), "occasion", Object.entries(occ))); }
    function draw() {
      var list = top.filter(fits), dated = list.filter(function (m) { return m.when && m.when.y; }).sort(function (a, b) { return order(a.when) - order(b.when); }), yearly = list.filter(function (m) { return m.when && !m.when.y && m.kind !== "date"; }), none = list.filter(function (m) { return !m.when; }), was = 0, on = filter.person || filter.time || filter.occasion, i = 0;
      var line = []; dated.forEach(function (m) { var y = m.when.y - m.when.y % 10; if (y !== was) { was = y; line.push(h("li", { class: "ml-dec" }, h("h2", { text: t("decade", { y: y }) }))); } line.push(h("li", { class: i % 2 ? "r" : "l" }, card(m))); i++; });
      box.replaceChildren.apply(box, [on ? h("div", null, btn("xs ghost", t("clear"), function () { filter = {}; bar(); draw(); })) : null, list.length ? null : p("empty", t("noMatch")), line.length ? h("ol", { class: "ml-line" }, line) : null,
        yearly.length ? h("section", { class: "stack" }, h("h2", { text: t("W").yearly }), h("div", { class: "ml-grid" }, yearly.map(function (m) { return card(m); }))) : null,
        none.length ? h("section", { class: "stack" }, h("h2", { text: t("noDate") }), p("muted", t("noDateS")), h("div", { class: "ml-grid" }, none.map(function (m) { return card(m); }))) : null].filter(Boolean));
    }
    bar(); draw(); return h("div", { class: "stack ml-gap" }, out, h("section", { class: "stack" }, top.length > 3 ? fs : null, box));
  }
  function next(m) { var n = new Date(), d = new Date(n.getFullYear(), m.when.m - 1, m.when.d); n.setHours(0, 0, 0, 0); if (d < n) d.setFullYear(d.getFullYear() + 1); return d; }
  function calendar(m) { // a reminder at 9 in the morning, wherever each person lives
    var d = next(m), two = function (n) { return ("0" + n).slice(-2); }, day = d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()), esc = function (s) { return String(s).replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n"); };
    window.HomfettiMedia.save(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hommely//Homfetti//EN", "BEGIN:VEVENT", "UID:" + m.id + "@homfetti", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), "DTSTART;VALUE=DATE:" + day, "RRULE:FREQ=YEARLY", "SUMMARY:" + esc(m.title || t("K").date), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(m.title || t("K").date), "TRIGGER:PT9H", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n")], { type: "text/calendar" }), "homfetti-date.ics");
  }

  // ---------- One memory, and everyone's side of it ----------
  function show(id) {
    var m = mem(id); if (!m) return oops(new Error(t("gone"))); if (m.on && mem(m.on)) return X.go(at("m/" + m.on));
    page(m.title || t("K")[m.kind], function () {
      m = mem(id); if (!m) return X.go(at()); var sides = sidesOf(id), bits = [whenText(m.when), m.place, m.occasion ? t("O")[m.occasion] : ""].filter(Boolean);
      X.render(wrap([h("div", null, link("xs ghost", t("back"), at())), badge(m), h("article", { class: "ml-page" }, m.photos ? h("div", { class: "ml-photos n" + Math.min(m.photos, 3) }, Array.from({ length: m.photos }, function (_, i) { return h("figure", null, photo(m, i, altOf(m))); })) : null,
        bits.length ? p("ml-when", bits.join(" · ")) : null, h("h1", { text: m.hush ? t(m.kind === "voice" ? "voiceQ" : "babyQ") : m.title || t("K")[m.kind] }), m.hush ? link("teal", t("play1"), at("games")) : [body(m), sound(m), m.people.length ? h("p", { class: "ml-who" }, m.people.map(function (q) { return h("span", { class: "chip", text: nameOf(q) }); })) : null, m.there ? p("", t("there") + " " + m.there) : null],
        p("small muted", byLine(m) + (m.unsure ? " · " + t("unsure", m) : "") + (m.ai ? " · " + t("aiNote", m) : "")), m.hush || m.state !== "shared" ? null : reacts(m), tools(m)),
        m.hush || m.state !== "shared" ? null : h("section", { class: "stack ml-sides" }, h("h2", { text: t("rem") }), p("muted", t("remS")), sides.map(function (s) { return h("article", { class: "card stack" }, badge(s), s.photos ? h("div", { class: "ml-photos small" }, Array.from({ length: s.photos }, function (_, i) { return h("figure", null, photo(s, i, s.title || t("example"))); })) : null, body(s), sound(s), [whenText(s.when), s.place].filter(Boolean).length ? p("small", [whenText(s.when), s.place].filter(Boolean).join(" · ")) : null, s.there ? p("small", t("there") + " " + s.there) : null, p("small muted", byLine(s) + (s.unsure ? " · " + t("unsure", s) : "")), s.state === "shared" ? reacts(s) : null, tools(s)); }),
          adds() ? h("div", { class: "row" }, link("spark", t("addSide"), at("add/on/" + id))) : null, boss() ? h("details", { class: "add" }, h("summary", { text: t("askOther") }), inviter("m/" + id, t("askMsg"))) : null)]));
    });
  }
  function body(m) {
    if (!m.text) return null; var box = h("div", { class: "stack ml-story" }), el = p("ml-tell", m.text), other = m.lang !== ui() && m.tr && R.helper; el.lang = m.lang; box.append(el);
    if (other) { var note = p("small muted", ""), said = null, b = btn("xs ghost", t("tr", { l: W[ui()]._name }), function () {
      if (said) { var showing = el.textContent === said; el.textContent = showing ? m.text : said; el.lang = showing ? m.lang : ui(); note.textContent = showing ? "" : t("trNote"); b.textContent = t(showing ? "tr" : "orig", { l: W[ui()]._name }); return; }
      b.disabled = true; api(Object.assign({ op: "translate", memory: m.id, to: ui() }, cred(F.id))).then(function (r) { b.disabled = false; said = r.said.text; b.click(); }, function (e) { b.disabled = false; fail(e); });
    }); box.append(h("div", { class: "row" }, b, note)); }
    return box;
  }
  function sound(m) {
    return [m.voice ? h("div", { class: "stack" }, hear(m, m.voiceOf ? nameOf(m.voiceOf) : t("play")), m.spoken ? h("details", null, h("summary", { text: t("spoken").replace(/ \(.*/, "") }), p("ml-tell", m.spoken)) : null) : null, m.film ? video(m) : null];
  }
  function video(m) { var v = h("video", { controls: true, playsinline: true, preload: "metadata", class: "ml-film", "aria-label": m.title || t("K").video }); media(m, "film").then(function (u) { v.src = u; }, fail); return h("div", { class: "stack" }, v, m.spoken ? p("small", m.spoken) : null); }
  var FACE = { love: "❤️", laugh: "😄", tears: "🥹", hug: "🤗" };
  function reacts(m) {
    var box = h("div", { class: "ml-react", role: "group", "aria-label": t("rT") });
    (function draw() { var q = mem(m.id) || m; box.replaceChildren.apply(box, Object.keys(FACE).map(function (k) { return h("button", { type: "button", "aria-pressed": String(q.my === k), "aria-label": t("R")[k] + (q.react[k] ? " (" + q.react[k] + ")" : ""), title: t("R")[k], onclick: function () { ask("react", { memory: m.id, kind: q.my === k ? "" : k }).then(draw, fail); } }, h("span", { "aria-hidden": "true", text: FACE[k] }), q.react[k] ? h("small", { text: q.react[k] }) : null); })); })();
    return box;
  }
  function tools(m) {
    var out = [];
    if (m.canSay) out.push(btn("sm teal", t("approve"), function () { ask("approve", { memory: m.id }).then(again, fail); }));
    if (m.mine && m.state === "private") out.push(btn("sm teal", t("shareIt"), function () { ask("share", { memory: m.id, on: true }).then(again, fail); }));
    if (m.mine && m.state !== "private") out.push(btn("xs ghost", t("unshare"), function () { ask("share", { memory: m.id, on: false }).then(again, fail); }));
    if ((m.mine && adds()) || keeper()) out.push(link("xs ghost", t("edit"), at("edit/" + m.id)));
    if (m.mine || keeper()) ["voice", "film"].concat(Array.from({ length: m.photos }, function (_, i) { return "p" + i; })).filter(function (k) { return k[0] === "p" || m[k]; }).slice(0, 1).forEach(function () { out.push(btn("xs ghost", t("down"), function () { copyOf([m], m.title || "memory"); })); });
    if (m.canDrop) out.push(sure(btn("xs danger", t("del")), sidesOf(m.id).length ? t("sidesGo") + " " + t("sure") : t("delSure"), function () { ask("drop", { memory: m.id }).then(function () { if (m.on) again(); else X.go(at()); }, fail); }));
    return out.length ? h("div", { class: "row ml-tools" }, out) : null;
  }

  // ---------- Adding one ----------
  function peoplePick(d, label, then) {
    var box = h("div", { class: "stack ml-q" });
    (function draw(open) {
      var n = { name: "", child: false }, i;
      box.replaceChildren(h("b", { text: label }), h("div", { class: "typepick", role: "group", "aria-label": label }, F.people.map(function (q) { var on = d.people.indexOf(q.id) >= 0; return h("button", { type: "button", class: "chip", "aria-pressed": String(on), onclick: function () { d.people = on ? d.people.filter(function (x) { return x !== q.id; }) : d.people.concat(q.id); draw(); then(); } }, q.name); }), h("button", { type: "button", class: "chip ml-plus", "aria-expanded": String(!!open), onclick: function () { draw(!open); if (!open) box.querySelector("input").focus(); } }, "+ " + t("addP"))),
        open ? h("div", { class: "ml-new" }, h("label", null, t("pName"), i = h("input", { id: "ml-newname", maxlength: 40, oninput: function (e) { n.name = e.target.value; }, onkeydown: function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } } })), check(n, "child", t("isKid")), btn("sm teal", t("save"), go)) : "", p("small muted", t("whoS")));
      function go() { if (!n.name.trim()) return i.focus(); ask("person", { name: n.name, child: n.child }).then(function (r) { d.people = d.people.concat(r.person); draw(); then(); }, fail); }
    })();
    return box;
  }
  function whenPick(d) {
    var w = d.when, kind = d.wk || (!w ? "none" : w.decade ? "decade" : !w.y ? "yearly" : w.about ? "about" : w.d ? "day" : w.m ? "month" : "year"), v = { y: w && w.y || "", m: w && w.m || "", d: w && w.d || "" }, box = h("div", { class: "ml-date" });
    function sync() { d.wk = kind; d.when = kind === "none" ? null : { y: kind === "yearly" ? null : v.y, m: /day|month|yearly/.test(kind) ? v.m : null, d: /day|yearly/.test(kind) ? v.d : null, about: kind === "about", decade: kind === "decade" }; }
    function f(key, label, attrs) { return h("label", null, label, h("input", Object.assign({ id: "ml-w-" + key, type: "number", inputmode: "numeric", value: v[key], required: true, oninput: function (e) { v[key] = e.target.value; sync(); } }, attrs))); }
    function month() { var s = h("select", { id: "ml-w-m", required: true, onchange: function (e) { v.m = e.target.value; sync(); } }, h("option", { value: "", text: "" }), Array.from({ length: 12 }, function (_, i) { return h("option", { value: i + 1, text: fmt({ month: "long" }, 2024, i + 1, 1) }); })); s.value = v.m; return h("label", null, t("m"), s); }
    function draw() { box.replaceChildren.apply(box, [/day|yearly/.test(kind) ? f("d", t("d"), { min: 1, max: 31 }) : null, /day|month|yearly/.test(kind) ? month() : null, /none|yearly/.test(kind) ? null : f("y", t("y"), { min: 1800, max: new Date().getFullYear() + 1 })].filter(Boolean)); sync(); }
    draw(); return h("div", { class: "stack ml-q" }, chips(t("whenQ"), t("W"), function () { return kind; }, function (k) { kind = k; draw(); }), box);
  }
  function hasKid(d) { return F.people.some(function (q) { return q.child && (d.people.indexOf(q.id) >= 0 || d.voiceOf === q.id); }); }
  // edit: an existing memory, only its words. on: someone else's memory, to add another side of it.
  function write(on, edit) {
    var side = on && mem(on), old = edit && mem(edit), M = window.HomfettiMedia, arrange = old && !old.mine; if ((on && !side) || (edit && !old) || (!adds() && !old)) return X.go(at());
    if (old && old.on) side = mem(old.on) || side;
    var d = old ? Object.assign({}, old, { people: old.people.slice() }) : { kind: side ? "story" : "photo", title: "", text: "", spoken: "", people: [], voiceOf: "", occasion: "", when: null, place: "", there: "", unsure: false, from: "", tr: true, lang: ui(), share: "family", agreed: false, adult: false }, photos = [], voice = null, film = null;
    page(side ? t("sideT") : old ? t("edit") : t("addT"), function () {
      var err = h("p", { class: "err", role: "alert" }), go, who = h("div", { class: "stack" }), kid = h("div"), pics = h("div", { class: "stack" }), rec = h("div", { class: "stack" }), words;
      function kids() { kid.replaceChildren(hasKid(d) ? check(d, "adult", t("ok2"), { required: true }) : ""); }
      function whose() { who.replaceChildren(d.voice || voice ? select(d, "voiceOf", t("whose"), [["", t("whoseNo")]].concat(F.people.map(function (q) { return [q.id, q.name]; }))) : "", d.voice || voice || d.film || film ? h("div", null, input(d, "spoken", t("spoken"), { rows: 3, maxlength: 4000 }, "textarea"), p("small muted", t("spokenS"))) : ""); var s = who.querySelector("select"); if (s) s.addEventListener("change", kids); kids(); }
      function drawPics() { pics.replaceChildren(photos.length ? h("div", { class: "ml-thumbs" }, photos.map(function (z, i) { return h("figure", null, h("img", { alt: t("photoN", { n: i + 1 }), src: z.url || (z.url = URL.createObjectURL(z.blob)) }), btn("xs ghost", t("remove"), function () { photos.splice(i, 1); drawPics(); })); })) : "", photos.length < 8 ? pick(t("photos"), "image/*", true, function (files) { files.slice(0, 8 - photos.length).reduce(function (q, f) { return q.then(function () { return window.HomfettiLetters.shrink(f); }).then(function (b) { photos.push({ blob: b }); drawPics(); }); }, Promise.resolve()).catch(function (e) { err.textContent = why(e); }); }) : ""); }
      function pick(text, accept, many, fn) { return h("label", { class: "btn sm ghost lt-file" }, text, h("input", { type: "file", accept: accept, multiple: many || null, onchange: function (e) { var fs = [].slice.call(e.target.files); e.target.value = ""; err.textContent = ""; if (fs.length) fn(fs); } })); }
      function drawRec() {
        function bad(e) { err.textContent = why(e); }
        rec.replaceChildren(p("small", t("tellMe")), M.recorder({ h: X.h, max: 300, get: function () { return voice; }, set: function (c) { if (voice) URL.revokeObjectURL(voice.url); voice = c; whose(); }, fail: function (k) { err.textContent = k ? why({ key: k }) : ""; }, busy: function (on) { hush(); go.disabled = on; }, words: { rec: t("recV"), stop: t("stop"), again: t("recAgain"), rem: t("remove"), upto: t("maxV") } }),
          film ? h("video", { controls: true, playsinline: true, src: film.url, class: "ml-film", "aria-label": t("K").video }) : "", h("div", { class: "row" }, pick(t("file"), "audio/*", false, function (f) { M.fromFile(f[0], 300).then(function (z) { voice = z; drawRec(); whose(); }).catch(bad); }),
            film ? btn("xs ghost", t("remove"), function () { URL.revokeObjectURL(film.url); film = null; drawRec(); whose(); }) : pick(t("film"), "video/*", false, function (f) { M.film(f[0], 90).then(function (z) { film = z; drawRec(); whose(); }).catch(bad); }), film ? null : h("span", { class: "small muted", text: t("maxF") })));
      }
      function submit(e) {
        e.preventDefault(); err.textContent = ""; if (M.recording()) return;
        if (old) { go.disabled = true; return ask("change", arrange ? { memory: old.id, people: d.people, occasion: d.occasion, when: d.when } : Object.assign({ memory: old.id }, words1())).then(function () { X.toast(t("saved")); X.go(at("m/" + (old.on || old.id))); }, bad); }
        if (!photos.length && !voice && !film && !d.title.trim() && !d.text.trim() && !d.place.trim() && !d.there.trim()) { err.textContent = t("need"); return; }
        go.disabled = true; put1(Object.assign({ on: on || "", share: d.share === "family", agreed: d.agreed }, words1()), photos.map(function (z) { return z.blob; }), voice, film, function (n) { go.textContent = t("sending", { n: n }); }).then(function (id) { var m = mem(id); X.toast(t(m && m.state === "shared" ? "doneT" : m && m.state === "private" ? "doneP" : "doneW")); X.go(at("m/" + (on || id))); }, bad);
      }
      function bad(x) { err.textContent = why(x); go.disabled = false; go.textContent = t("keep"); }
      function words1() { return { kind: d.kind, title: d.title, text: d.text, spoken: d.spoken, people: d.people, voiceOf: d.voiceOf, occasion: d.occasion, when: d.when, place: d.place, there: d.there, unsure: d.unsure, from: d.from, tr: d.tr, ai: !!d.ai, lang: d.lang, adult: d.adult }; }
      X.render(wrap([h("div", null, link("xs ghost", t("back"), side ? at("m/" + side.id) : at())), h("h1", { text: side ? t("sideT") : old ? t("edit") : t("addT") }), side ? h("div", { class: "ml-ref" }, side.photos ? photo(side, 0, altOf(side)) : null, h("div", null, h("b", { text: side.title || t("K")[side.kind] }), p("small muted", t("remS")))) : null,
        h("form", { class: "stack ml-form", onsubmit: submit }, side || arrange ? null : h("section", { class: "card stack" }, chips(t("kindQ"), t("K"), function () { return d.kind; }, function (k) { d.kind = k; })), old ? null : h("section", { class: "card stack" }, pics, rec),
          arrange ? null : h("section", { class: "card stack" }, side ? null : input(d, "title", t("title"), { id: "ml-title", maxlength: 90, placeholder: t("titleP") }), words = input(d, "text", t("text"), { id: "ml-text", rows: 6, maxlength: side ? 1500 : 4000, placeholder: t("textP") }, "textarea"), helper(d, words, function () { return document.getElementById("app").querySelector("#ml-title"); }), who),
          h("section", { class: "card stack" }, side ? null : peoplePick(d, t("whoIn"), function () { whose(); }), whenPick(d), arrange ? null : input(d, "place", t("place"), { maxlength: 80, placeholder: t("placeP") }), arrange ? null : input(d, "there", t("there"), { maxlength: 200, placeholder: t("thereP") }), side ? null : chips(t("occQ"), t("O"), function () { return d.occasion; }, function (k) { d.occasion = d.occasion === k ? "" : k; }), arrange ? null : check(d, "unsure", t("notSure"))),
          arrange ? null : h("section", { class: "card stack" }, keeper() && !old ? input(d, "from", t("from"), { maxlength: 40 }) : null, check(d, "tr", t("trOk")), old ? null : chips(t("who"), { family: t("fam") + ", " + t(keeper() ? "famO" : "famS"), me: t("only") + ", " + t("onlyS") }, function () { return d.share; }, function (k) { d.share = k; }), old ? null : check(d, "agreed", t("ok1"), { required: true }), kid),
          err, h("div", { class: "row" }, go = h("button", { class: "btn spark", type: "submit" }, old ? t("save") : t("keep")), link("ghost", t("cancel"), at(old ? "m/" + (old.on || old.id) : on ? "m/" + on : ""))))]));
      if (!old) { drawPics(); drawRec(); } whose();
    });
  }
  // Saves the words, then each file in pieces, then says it's finished. Nobody sees it half done.
  function put1(b, pics, voice, film, tell) {
    var c = cred(F.id), M = window.HomfettiMedia, v = voice ? M.pieces("v", voice.blob) : [], f = film ? M.pieces("f", film.blob) : [], files = pics.map(function (z, i) { return ["p" + i, z]; }).concat(v, f);
    function meta(z, n) { return z ? { parts: n.length, type: z.type, secs: Math.round(z.secs || 0) } : null; }
    return api(Object.assign({ op: "add", photos: pics.length, voice: meta(voice, v), film: meta(film, f) }, c, b)).then(function (r) {
      return (files.length ? M.upload(function (name) { return API + "?" + new URLSearchParams({ id: c.id, m: r.memory, part: name, ui: ui() }); }, { "x-memory-key": c.member + "." + c.key }, files, tell) : Promise.resolve()).then(function () { return ask("done", { memory: r.memory }); }).then(function () { return r.memory; });
    });
  }
  // Pip asks, or tidies. Whatever Pip writes waits next to the person's own words until they choose.
  function helper(d, words, title) {
    var box = h("div", { class: "stack" }), said = h("div", { class: "stack", "aria-live": "polite" }), n = 0, area = words.querySelector("textarea"), first = R.helper;
    function plain() { said.replaceChildren(X.say("pip", t("Q")[n++ % t("Q").length])); }
    function call(what, b) { b.disabled = true; return api(Object.assign({ op: "help", what: what, title: d.title, text: d.text, place: d.place, there: d.there, when: d.when && d.when.y ? whenText({ y: Number(d.when.y), about: d.when.about, decade: d.when.decade }) : "", kind: d.kind }, cred(F.id))).then(function (r) { b.disabled = false; return r.said; }, function (e) { b.disabled = false; throw e; }); }
    var q = btn("sm ghost", t("ask"), function () { q.textContent = t("askAgain"); if (!first || !d.text.trim()) return plain(); call("ask", q).then(function (s) { said.replaceChildren(X.say("pip", s.text)); }, plain); });
    var tidy = first ? btn("sm ghost", t("polish"), function () {
      call("polish", tidy).then(function (s) {
        said.replaceChildren(h("div", { class: "ml-sug stack" }, h("b", { text: t("sug") }), s.title ? h("i", { text: s.title }) : null, p("ml-tell", s.text), h("div", { class: "row" }, btn("sm teal", t("use"), function () { d.text = area.value = s.text; var ti = title(); if (ti && !ti.value && s.title) d.title = ti.value = s.title; d.ai = true; said.replaceChildren(); area.focus(); }), btn("sm ghost", t("keepMine"), function () { said.replaceChildren(); area.focus(); }))));
      }, function (e) { said.replaceChildren(p("err", e.message)); });
    }) : null;
    box.append(h("div", { class: "row" }, h("span", { class: "ml-pip" }, X.img("pip"), h("b", { text: t("ai") })), q, tidy || ""), said); if (first) box.append(p("small muted", t("aiS"))); return box;
  }

  // ---------- Games ----------
  function games() {
    var firstPhoto = F.memories.filter(function (m) { return !m.on && m.photos && m.state === "shared" && !m.hush; }), pick = firstPhoto.sort(function (a, b) { return sidesOf(a.id).length - sidesOf(b.id).length; })[0];
    function kind(k, who, href, text, off) { return h("div", { class: "ml-game g-" + k }, X.img(who), h("div", { class: "stack" }, h("h2", { text: t(k) }), p("", t(k + "S")), off ? p("small", off) : href ? h("div", null, link("sm", text, href)) : null)); }
    return h("div", { class: "stack ml-gap" }, h("div", { class: "ml-games" }, kind("baby", "pip", adds() ? at("newgame/baby") : "", t("make")), kind("voice", "flit", adds() ? at("newgame/voice") : "", t("make")), kind("mom", "spark", pick ? at("m/" + pick.id) : "", t("open"), pick ? "" : t("momNo"))),
      F.games.length ? h("ul", { class: "people" }, F.games.map(function (g) { var left = g.rounds.filter(function (r) { return !r.done; }).length; return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: g.title || t(g.type) }), p("small muted", [g.title ? t(g.type) : "", t("made", g), g.rounds.length === 1 ? t("round1") : t("rounds", { n: g.rounds.length })].filter(Boolean).join(" · "))), h("div", { class: "row" }, g.mine || keeper() ? sure(btn("xs ghost", t("delG")), "", function () { ask("dropGame", { game: g.id }).then(again, fail); }) : null, g.rounds.length ? link("sm spark", left || g.mine ? t("play1") : t("again"), at("play/" + g.id)) : null)); })) : p("empty", t("noGames")));
  }
  function newGame(type) {
    type = type === "voice" ? "voice" : "baby"; var isV = type === "voice", d = { title: "", rounds: {} };
    page(t(type), function () {
      var all = F.memories.filter(function (m) { return m.state === "shared" && !m.hush && (isV ? m.voice && m.voiceOf : m.photos && m.people.length); }), err = h("p", { class: "err", role: "alert" }), list = h("div", { class: "stack" }), go;
      if (F.people.length < 2 || !all.length) return X.render(wrap([h("h1", { text: t(type) }), X.say("pip", all.length ? t("ngAdd") : t(isV ? "ngNoV" : "ngNo")), h("div", { class: "row" }, link("spark", all.length ? t("tabs").people : t("addB"), at(all.length ? "people" : "add")), link("ghost", t("back"), at("games")))]));
      function shared(fn) { return F.memories.filter(function (m) { return m.state === "shared" && fn(m); }); }
      function names(ms) { return [["", t("none")]].concat(ms.map(function (m) { return [m.id, (m.title || m.text.slice(0, 40) || t("K")[m.kind]) + " · " + m.by]; })); }
      (function draw() {
        list.replaceChildren.apply(list, all.map(function (m) {
          var r = d.rounds[m.id], who = isV ? m.voiceOf : r && r.answer;
          var head = h("label", { class: "check ml-pickm" }, h("input", { type: "checkbox", checked: r ? true : null, onchange: function (e) {
            if (!e.target.checked) delete d.rounds[m.id]; else { var a = isV ? m.voiceOf : m.people[0], v = shared(function (x) { return x.voice && x.voiceOf === a && x.id !== m.id; })[0]; d.rounds[m.id] = { m: m.id, p: 0, answer: a, options: F.people.filter(function (q) { return q.id !== a; }).slice(0, 3).map(function (q) { return q.id; }), now: "", voice: v ? v.id : "", story: "" }; }
            draw();
          } }), m.photos ? photo(m, 0, "") : null, h("span", null, h("b", { text: m.title || t("K")[m.kind] }), h("small", { text: " " + (isV ? nameOf(m.voiceOf) : m.people.map(nameOf).join(", ")) })));
          if (!r) return h("div", { class: "card" }, head);
          return h("div", { class: "card stack" }, head, !isV && m.photos > 1 ? h("div", { class: "ml-thumbs", role: "group" }, Array.from({ length: m.photos }, function (_, i) { return h("button", { type: "button", "aria-pressed": String(r.p === i), "aria-label": t("photoN", { n: i + 1 }), onclick: function () { r.p = i; draw(); } }, photo(m, i, "")); })) : null,
            !isV && m.people.length > 1 ? chips(t("ngWho"), m.people.reduce(function (o, q) { o[q] = nameOf(q); return o; }, {}), function () { return r.answer; }, function (k) { r.answer = k; r.options = r.options.filter(function (x) { return x !== k; }); draw(); }) : null,
            h("div", { class: "stack ml-q" }, h("b", { text: t("ngOpt") }), h("div", { class: "typepick", role: "group", "aria-label": t("ngOpt") }, h("span", { class: "chip ml-ans", text: nameOf(who) }), F.people.filter(function (q) { return q.id !== r.answer; }).map(function (q) { var on = r.options.indexOf(q.id) >= 0; return h("button", { type: "button", class: "chip", "aria-pressed": String(on), onclick: function () { r.options = on ? r.options.filter(function (x) { return x !== q.id; }) : r.options.concat(q.id).slice(-5); draw(); } }, q.name); })), r.options.length ? null : p("small err", t("ngTwo"))),
            select(r, "now", t("ngNow"), names(shared(function (x) { return x.photos && x.id !== m.id; }))), isV ? null : select(r, "voice", t("ngVoice"), names(shared(function (x) { return x.voice; }))), select(r, "story", t("ngStory"), names(shared(function (x) { return x.text && x.id !== m.id; })).map(function (o, i) { return i ? o : ["", m.text ? m.title || t("text") : t("none")]; })));
        }));
      })();
      X.render(wrap([h("div", null, link("xs ghost", t("back"), at("games"))), h("h1", { text: t(isV ? "ngV" : "ngB") }), p("muted", t(isV ? "ngVS" : "ngBS")), h("form", { class: "stack", onsubmit: function (e) {
        e.preventDefault(); err.textContent = ""; go.disabled = true; ask("game", { type: type, title: d.title, rounds: Object.keys(d.rounds).map(function (k) { return d.rounds[k]; }) }).then(function (r) { X.go(at("game/" + r.game)); }, function (x) { err.textContent = x.message; go.disabled = false; });
      } }, list, input(d, "title", t("ngName"), { maxlength: 60, placeholder: t("ngNameP") }), err, h("div", null, go = h("button", { class: "btn spark", type: "submit" }, t("ngGo"))))]));
    });
  }
  function madeGame(gid) {
    var g = F.games.filter(function (x) { return x.id === gid; })[0]; if (!g) return X.go(at("games"));
    page(g.title || t(g.type), function () { X.render(wrap([h("h1", { text: g.title || t(g.type) }), h("div", { class: "row" }, link("spark", t("play1"), at("play/" + gid)), link("ghost", t("back"), at("games"))), boss() ? h("section", { class: "card stack" }, h("h2", { text: t("sendGame") }), inviter("play/" + gid, t("gameMsg"), "viewer")) : null])); });
  }
  function play(gid) {
    var g = F.games.filter(function (x) { return x.id === gid; })[0]; if (!g || !g.rounds.length) return X.go(at("games")); var isV = g.type === "voice", n = 0, how = "", team = [F.me.name, ""];
    page(g.title || t(g.type), first);
    function first() {
      var list = h("div", { class: "stack" });
      function names() { list.replaceChildren(h("b", { text: t("players") }), h("div", { class: "ml-team" }, team.map(function (v, i) { return h("input", { value: v, maxlength: 30, "aria-label": t("players") + " " + (i + 1), oninput: function (e) { team[i] = e.target.value; } }); })), h("div", { class: "row" }, team.length < 8 ? btn("sm ghost", t("addPl"), function () { team.push(""); names(); list.querySelectorAll("input")[team.length - 1].focus(); }) : null, btn("spark", t("go"), function () { team = team.map(function (x) { return x.trim(); }).filter(Boolean); if (!team.length) team = [F.me.name]; how = "group"; turn(); }))); }
      X.render(wrap([h("div", { class: "ml-stage" }, X.img(isV ? "flit" : "pip"), h("h1", { text: g.title || t(g.type) }), p("lead", t(g.type + "S")), h("h2", { text: t("how2") }), h("div", { class: "ml-modes" }, h("button", { type: "button", onclick: function () { how = "solo"; turn(); } }, h("b", { text: t("solo") }), h("span", { text: t("soloS") })), h("button", { type: "button", onclick: names }, h("b", { text: t("group") }), h("span", { text: t("groupS") }))), list)]));
    }
    function focus() { var q = document.getElementById("app").querySelector(".ml-stage h1"); if (q) { q.tabIndex = -1; q.focus({ preventScroll: true }); } window.scrollTo(0, 0); }
    function turn() {
      hush(); again = turn; var r = g.rounds[n], q = { game: gid, round: r.i }, said = [], stage = h("div", { class: "ml-stage" }), told = null;
      X.render(wrap([stage])); ask1();
      function ask1() {
        var who = how === "group" ? team[said.length] : "", title = who ? t("turn", { name: who }) : t(isV ? "voiceQ" : "babyQ");
        stage.replaceChildren(g.rounds.length > 1 ? p("ml-of", (n + 1) + " / " + g.rounds.length) : "", isV ? h("div", { class: "ml-ear" }, X.img("flit"), voiceClue()) : h("figure", { class: "ml-big" }, photo({ id: "", photos: 1, people: [] }, 0, t("babyQ"), "", q)), h("h1", { text: title }),
          h("div", { class: "ml-names", role: "group", "aria-label": title }, r.options.map(function (o) { return h("button", { type: "button", onclick: function () { pick(o); } }, nameOf(o)); })), btn("ghost sm", t("tell"), function () { said.length = 0; pick("", true); }));
        if (said.length) focus();
      }
      function voiceClue() { return hear({ voice: r.voice }, t("hear"), q, 8); }
      function pick(o, stop) {
        if (how === "group" && !stop) { said.push([team[said.length], o]); if (said.length < team.length) return ask1(); }
        [].forEach.call(stage.querySelectorAll("button"), function (b) { b.disabled = true; }); hush();
        ask("guess", { game: gid, round: r.i, pick: how === "group" ? "" : o }).then(function (x) { told = x.told; again = function () { reveal(o); }; reveal(o); }, function (e) { fail(e); ask1(); });
      }
      function reveal(o) {
        var a = told.answer, m = mem(told.memory), v = told.voice && mem(told.voice), s = told.story && mem(told.story), nw = told.now && mem(told.now), last = n === g.rounds.length - 1, others = said.map(function (z) { return { by: z[0], pick: nameOf(z[1]) }; }).concat(told.family);
        stage.replaceChildren(h("h1", { role: "status", text: o === a.id && how !== "group" ? t("yesIt", a) : t("itIs", a) }), !isV || nw ? h("div", { class: "ml-pair" + (nw && !isV ? " two" : "") }, isV ? null : h("figure", null, photo(m, r.p, a.name), nw ? h("figcaption", { text: t("then") }) : null), nw ? h("figure", null, photo(nw, 0, a.name), h("figcaption", { text: t("now") })) : null) : X.img("spark"),
          isV ? h("div", null, hear(m, t("hearAll"))) : v ? h("div", null, hear(v, v.voiceOf === a.id ? t("hearV") : t("by", { by: v.by }))) : "", s && (s.text || s.title) ? h("div", { class: "ml-note" }, s.title ? h("h2", { text: s.title }) : null, whenText(s.when) ? p("ml-when", whenText(s.when)) : null, body(s), p("small muted", byLine(s))) : "",
          others.length ? h("div", { class: "stack" }, h("b", { text: t("fam2") }), h("p", { class: "ml-who" }, others.map(function (z) { return h("span", { class: "chip", text: z.by + ": " + z.pick }); }))) : "", reacts(isV || !v ? m : v), h("div", { class: "row" }, adds() ? link("sm ghost", t(isV ? "sayBack" : "addSide"), at("add/on/" + (m.on || m.id))) : null, last ? link("spark", t("back"), at("games")) : btn("spark", t("next"), function () { n++; turn(); focus(); })), last ? p("muted", t("end")) : "");
        focus();
      }
    }
  }

  // ---------- A Little Visit From Home ----------
  function visits() {
    return h("div", { class: "stack ml-gap" }, h("div", { class: "ml-visit" }, X.img("flit"), h("div", { class: "stack" }, h("h2", { text: t("vT") }), p("", t("vS")), h("div", null, link("spark", t("vNew"), at("visit/new"))))), F.visits.length ? h("ul", { class: "people" }, F.visits.map(function (v) { return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: v.to }), p("small muted", [v.items.length === 1 ? t("oneMem") : t("nMem", { n: v.items.length }), v.on ? v.opened ? t("vOpened", { d: dayOf(v.opened) }) : t("vNot") : t("invOffd")].join(" · "))), link("sm", t("open"), at("visit/" + v.id))); })) : null, p("small muted", t("vNote")));
  }
  function visit(vid) {
    var v = F.visits.filter(function (x) { return x.id === vid; })[0]; if (!boss() || (vid !== "new" && !v)) return X.go(at("visits"));
    var d = v ? { to: v.to, from: v.from, lang: v.lang, intro: v.intro, flow: v.flow, read: v.read, items: v.items.map(function (i) { return { m: i.m, who: i.who }; }), agreed: true } : { to: "", from: F.name, lang: F.lang, intro: true, flow: false, read: true, items: [], agreed: false };
    page(t("vT"), function () {
      v = F.visits.filter(function (x) { return x.id === vid; })[0]; var all = F.memories.filter(function (m) { return m.state === "shared" && !m.hush; }), err = h("p", { class: "err", role: "alert" }), list = h("div", { class: "stack" }), go, url = v && X.base() + "#/visit/" + F.id + "." + v.id + "." + v.key;
      (function draw() {
        var inn = d.items.map(function (i) { return [i, mem(i.m)]; }).filter(function (q) { return q[1]; }), out = all.filter(function (m) { return !d.items.some(function (i) { return i.m === m.id; }); });
        list.replaceChildren(h("ol", { class: "ml-picked" }, inn.map(function (q, n) { return h("li", { class: "card stack" }, h("div", { class: "ml-pickm" }, q[1].photos ? photo(q[1], 0, "") : null, h("b", { text: q[1].title || t("K")[q[1].kind] })), input(q[0], "who", t("vWho"), { maxlength: 80, placeholder: t("vWhoP") }), h("div", { class: "row" }, n ? btn("xs ghost", "↑", function () { d.items.splice(n - 1, 0, d.items.splice(n, 1)[0]); draw(); }, { "aria-label": "↑ " + (q[1].title || "") }) : null, btn("xs ghost", t("remove"), function () { d.items.splice(n, 1); draw(); }))); })), inn.length ? p("small muted", t("vWhoS")) : "",
          out.length ? h("div", { class: "ml-choose" }, out.map(function (m) { return h("button", { type: "button", onclick: function () { d.items.push({ m: m.id, who: "" }); draw(); } }, m.photos ? photo(m, 0, "") : h("span", { "aria-hidden": "true", text: m.voice ? "♪" : "✎" }), h("b", { text: "+ " + (m.title || t("K")[m.kind]) }), h("small", { text: byLine(m) })); })) : "");
      })();
      X.render(wrap([h("div", null, link("xs ghost", t("back"), at("visits"))), h("h1", { text: v ? t("vT") + ": " + v.to : t("vNew") }), v ? h("section", { class: "card stack" }, v.on ? [p("", t("vLink", v)), share(t("vT"), t("vMsg", v, v.lang), url, "ml-visitlink")] : h("b", { text: t("invOffd") }), h("div", { class: "row" }, v.on ? link("flit sm", t("vSee", v), url) : null, btn("xs ghost", t(v.on ? "vOff" : "vOn"), function () { ask("link", { what: "visit", link: v.id, on: !v.on }).then(again, fail); }), sure(btn("xs ghost", t("vRenew")), t("vRenewS") + " " + t("sure"), function () { ask("link", { what: "visit", link: v.id, renew: true }).then(again, fail); }), sure(btn("xs danger", t("vDel")), "", function () { ask("dropVisit", { visit: v.id }).then(function () { X.go(at("visits")); }, fail); }))) : null,
        !all.length ? [X.say("flit", t("vNo")), link("spark", t("addB"), at("add"))] : h("form", { class: "stack", onsubmit: function (e) { e.preventDefault(); err.textContent = ""; go.disabled = true; ask("visit", Object.assign({ visit: v ? v.id : "" }, d)).then(function (r) { X.toast(t("saved")); if (v) again(); else X.go(at("visit/" + r.visit)); }, function (x) { err.textContent = x.message; go.disabled = false; }); } },
          h("section", { class: "card stack" }, input(d, "to", t("vTo"), { id: "ml-to", required: true, maxlength: 40 }), input(d, "from", t("vFrom"), { required: true, maxlength: 60 }), chips(t("lang"), langs(), function () { return d.lang; }, function (k) { d.lang = k; })), h("h2", { text: t("vWhat") }), list, h("section", { class: "card stack" }, check(d, "intro", t("vIntro")), check(d, "flow", t("vFlow")), check(d, "read", t("vReadB")), p("small muted", t("vRead")), v ? null : check(d, "agreed", t("vOk"), { required: true })), err, h("div", null, go = h("button", { class: "btn spark", type: "submit" }, t("vGo")))), p("small muted", t("vNote"))]));
    });
  }
  // What the listener opens. The screen itself belongs to A Voice from Home.
  function receive(code) {
    var c = String(code || "").split("."), got = {}; wait();
    api({ op: "open", id: c[0], visit: c[1], key: c[2] }).then(function (r) {
      if (!here("#/visit/" + c[0])) return; var v = r.visit, key = "v." + c[1] + "." + c[2], own = !!cred(c[0]);
      page(t("vT", null, v.lang), function () { X.render(h("div", { class: "wrap pad narrow stack ml ml-hello", lang: v.lang }, X.img("flit"), h("h1", { text: t("vHello", v, v.lang) }), p("lead", t("vHelloS", v, v.lang)), h("button", { type: "button", class: "btn spark ml-begin", onclick: run }, t("vPlay", null, v.lang)))); });
      // Written memories are read aloud by Homfetti's narrator if the organizer wants it. Relatives' recordings are always their own voice.
      function read(text, lang) { return window.HomfettiMedia.narrate(text, lang === "es" ? "es" : lang === "fr" ? "fr" : "en", "woman"); }
      function run() {
        var msgs = v.items.map(function (m) {
          var silent = v.read && !m.voice && !m.film && m.text;
          return { id: m.id, by: m.by, rel: m.rel, title: m.title, text: m.voice ? m.spoken || m.text : m.text, lang: m.lang, photos: m.photos, alts: [], voice: m.voice ? Object.assign({ ai: false, caps: [] }, m.voice) : silent ? { type: "audio/mpeg", secs: 0, ai: true, caps: [] } : null, film: m.film, intro: v.intro, music: false, src: m };
        });
        window.HomfettiHome.listen({ to: v.to, from: v.from, lang: v.lang, intro: v.intro, flow: v.flow, wall: false, faves: [], msgs: msgs }, function (msg, name) {
          var k = msg.id + name; if (got[k]) return got[k].then(function (z) { if (z.caps && name === "voice") msg.voice.caps = z.caps; return z.url; });
          got[k] = name === "intro" ? read(t(msg.rel ? "vRel" : "vOne", msg, v.lang), v.lang) : name === "voice" && msg.voice.ai ? read([msg.title, msg.text].filter(Boolean).join(". "), msg.lang) : whole(c[0], key, { m: msg.id }, name, msg.src).then(function (b) { return { url: URL.createObjectURL(b) }; });
          return got[k].then(function (z) { if (z.caps && name === "voice") msg.voice.caps = z.caps; return z.url; }, function (e) { delete got[k]; throw e; });
        }, { plain: true, onopen: function () { if (!own) api({ op: "opened", id: c[0], visit: c[1], key: c[2] }).catch(function () {}); }, onclose: function () { X.render(h("div", { class: "wrap pad narrow stack ml ml-hello", lang: v.lang }, X.img("pip"), h("h1", { text: t("vEnd", null, v.lang) }), p("lead", t("vEndS", null, v.lang)), h("button", { type: "button", class: "btn spark ml-begin", onclick: run }, t("vAgain", null, v.lang)))); } }, X);
      }
    }, oops);
  }

  // ---------- The family ----------
  function inviter(path, msg, role) {
    var d = { role: role || "family", label: "" }, box = h("div", { class: "stack" });
    (function form() { var roles = Object.assign({}, t("RL")); delete roles.organizer; box.replaceChildren(chips(t("invRole"), roles, function () { return d.role; }, function (k) { d.role = k; }), input(d, "label", t("invL"), { maxlength: 40 }), h("div", null, btn("teal", t("invGo"), function (e) { e.currentTarget.disabled = true; ask("invite", d).then(function () { var v = F.invites[F.invites.length - 1]; box.replaceChildren(p("small", t("invS")), share(F.name, msg || t("invMsg", F), X.base() + "#/family/" + F.id + "/join/" + v.id + "." + v.key + (path ? "/" + path : ""), "ml-invite"), h("div", null, btn("xs ghost", t("invT"), form))); }, function (x) { fail(x); form(); }); }))); })();
    return box;
  }
  function people() {
    var RL = t("RL"), roles = Object.assign({}, RL); delete roles.organizer;
    function clock(z) { try { return t("itsNow", { t: new Intl.DateTimeFormat(ui(), { timeZone: z, weekday: "long", hour: "numeric", minute: "2-digit" }).format(new Date()) }); } catch (e) { return ""; } }
    return h("div", { class: "stack ml-gap" }, h("section", { class: "stack" }, h("h2", { text: t("pT") }), p("muted", t("pS")), h("ul", { class: "people" }, F.members.map(function (m) { var me = m.id === F.me.id, d = { role: m.role }; return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: m.name + (me ? " (" + t("you") + ")" : "") }), p("small muted", [RL[m.role], !me && m.zone && m.zone !== zone() ? clock(m.zone) : ""].filter(Boolean).join(" · "))), boss() && !me ? h("div", { class: "row" }, (function () { var s = select(d, "role", "", Object.entries(roles)); s.querySelector("select").setAttribute("aria-label", t("invRole") + " " + m.name); s.addEventListener("change", function () { ask("member", { who: m.id, role: d.role }).then(function () { X.toast(t("saved")); again(); }, fail); }); return s; })(), sure(btn("xs danger", t("remove")), "", function () { ask("part", { who: m.id }).then(again, fail); })) : null); }))),
      boss() ? h("section", { class: "card stack" }, h("h2", { text: t("invT") }), inviter()) : null,
      F.invites.length ? h("details", { class: "add" }, h("summary", { text: t("links") }), h("ul", { class: "people" }, F.invites.map(function (v) { return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: v.label || RL[v.role] }), p("small muted", [v.on && v.exp > Date.now() ? RL[v.role] : t("invOffd"), t("invUsed", { n: v.uses })].join(" · "))), v.on ? btn("xs ghost", t("invOff"), function () { ask("link", { what: "invite", link: v.id, on: false }).then(again, fail); }) : null); }))) : null,
      h("section", { class: "stack" }, h("h2", { text: t("nT") }), p("muted", t("nS")), h("ul", { class: "people" }, F.people.map(function (q) {
        var d = { name: q.name, child: q.child, guard: q.guard }, can = keeper() || (q.mine && adds()), f = can ? h("form", { class: "stack", hidden: true, onsubmit: function (e) { e.preventDefault(); ask("person", { person: q.id, name: d.name, child: d.child, guard: d.guard }).then(again, fail); } }, input(d, "name", t("pName"), { required: true, maxlength: 40 }), check(d, "child", t("isKid")), keeper() && q.child ? [select(d, "guard", t("guard"), [["", F.members[0].name]].concat(F.members.slice(1).filter(function (m) { return m.role !== "viewer"; }).map(function (m) { return [m.id, m.name]; }))), p("small muted", t("kidS"))] : null, h("div", { class: "row" }, h("button", { class: "btn sm teal", type: "submit" }, t("save")), keeper() ? sure(btn("xs danger", t("remove")), "", function () { ask("person", { person: q.id, drop: true }).then(again, fail); }) : null)) : null;
        return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: q.name }), q.child ? h("span", { class: "tag kid", text: t("kid") }) : null), can ? btn("xs ghost", t("ed"), function () { f.hidden = !f.hidden; }) : null, f);
      })), adds() ? (function () { var d = { name: "", child: false }; return h("form", { class: "card stack", onsubmit: function (e) { e.preventDefault(); ask("person", d).then(again, fail); } }, input(d, "name", t("addP"), { id: "ml-pname", required: true, maxlength: 40 }), check(d, "child", t("isKid")), h("div", null, h("button", { class: "btn sm teal", type: "submit" }, t("save")))); })() : null));
  }

  // ---------- Settings, plans, a copy, and goodbye ----------
  function settings() {
    var L = t("L"), d = { name: F.name, lang: F.lang }, me = { name: F.me.name }, album = F.limits.album;
    return h("div", { class: "stack ml-gap" },
      boss() ? h("form", { class: "card stack", onsubmit: function (e) { e.preventDefault(); ask("edit", d).then(function () { X.toast(t("saved")); again(); }, fail); } }, input(d, "name", t("sName"), { required: true, maxlength: 60 }), chips(t("lang"), langs(), function () { return d.lang; }, function (k) { d.lang = k; }), h("div", null, h("button", { class: "btn sm teal", type: "submit" }, t("save")))) : null,
      h("section", { class: "card stack" }, h("h2", { text: t("plan", { p: t("P")[F.plan] }) }), h("dl", { class: "ml-use" }, Object.keys(F.used).map(function (k) { return h("div", null, h("dt", { text: L[k] }), h("dd", { text: F.used[k] + " / " + F.limits[k] })); })), p("small muted", t(F.plan === "free" ? "untilF" : "until", { d: dayOf(F.exp) })), boss() && F.plan !== "laneplus" ? h("div", null, link("sm", t("plT"), at("plans"))) : null, (R.orders || []).length ? h("div", null, h("b", { text: t("orders") }), R.orders.map(function (o) { return p("small", t("P")[o.plan] + " · " + money(o.amount, o.currency) + " · " + dayOf(o.at) + " · " + o.id); })) : null),
      h("section", { class: "card stack" }, h("h2", { text: t("exT") }), p("", t("exS")), h("div", { class: "row" }, btn("teal", t("exGo"), function (e) { copyOf(F.memories.filter(function (m) { return !m.hush; }), F.name, e.currentTarget); })), album ? [h("h3", { text: t("album") }), p("", t("albumS")), h("div", null, link("sm ghost", t("album"), at("album")))] : null),
      adds() ? bring() : null,
      h("section", { class: "card stack" }, h("form", { class: "stack", onsubmit: function (e) { e.preventDefault(); ask("member", { who: F.me.id, name: me.name, zone: zone() }).then(function () { X.toast(t("saved")); again(); }, fail); } }, input(me, "name", t("myName"), { required: true, maxlength: 40 }), h("div", null, h("button", { class: "btn sm ghost", type: "submit" }, t("save")))), h("h3", { text: t("dev") }), p("small", t("devS")), h("div", null, btn("sm ghost", t("devB"), function () { var c = cred(F.id); X.copy(X.base() + "#/family/" + F.id + "/me/" + c.member + "." + c.key, "OK!"); }))),
      boss() ? h("section", { class: "card stack ml-bye" }, h("h2", { text: t("delAll") }), p("", t("delAllS")), h("div", null, sure(btn("danger", t("delAll")), t("delAllY"), function (b) { b.disabled = true; ask("delete").then(bye, fail); }))) :
        h("section", { class: "card stack ml-bye" }, h("h2", { text: t("leave") }), p("", t("leaveS")), h("div", { class: "row" }, sure(btn("sm danger", t("leave")), "", function () { ask("part", { who: F.me.id }).then(bye, fail); }), sure(btn("sm danger", t("leaveAll")), "", function () { ask("part", { who: F.me.id, all: true }).then(bye, fail); }))));
  }
  function bye() { var id = F.id; keep(id); X.familyGone(id); forget(); F = null; X.toast(t("deleted")); X.go("#/family"); }
  function bring() {
    var ls = window.HomfettiLetters.mine(), ids = Object.keys(ls), d = { letter: ids[0] || "", agreed: false, adult: false }, err = h("p", { class: "err", role: "alert" }), go;
    return h("details", { class: "add" }, h("summary", { text: t("brT") }), ids.length ? h("form", { class: "stack", onsubmit: function (e) { e.preventDefault(); err.textContent = ""; go.disabled = true; ask("bring", { letter: d.letter, owner: ls[d.letter].owner, agreed: d.agreed }).then(function () { X.toast(t("brDone")); X.go(at()); }, function (x) { err.textContent = x.message; go.disabled = false; }); } }, p("small", t("brS")), select(d, "letter", t("K").letter, ids.map(function (k) { return [k, ls[k].to + " · " + dayOf(ls[k].at)]; })), check(d, "agreed", t("ok1"), { required: true }), err, h("div", null, go = h("button", { class: "btn sm teal", type: "submit" }, t("brGo")))) : p("small", t("brNo")));
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var EXT = { "audio/webm": "webm", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/wav": "wav", "video/webm": "webm", "video/mp4": "mp4", "video/quicktime": "mov" };
  // A zip with the original files and one page that opens in any browser. Big families get it in several files.
  function copyOf(list, name, b) {
    var files = [], rows = [], size = 0, zips = [], n = 0, was = b && b.textContent, safe = (name || "homfetti").replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 40) || "homfetti"; if (b) b.disabled = true;
    function close1() { if (!rows.length) return; var html = '<!doctype html><html lang="' + ui() + '"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + esc(name) + '</title><style>body{font:18px/1.6 Georgia,serif;max-width:720px;margin:40px auto;padding:0 18px;background:#fff8ea;color:#2c2433}img,video{max-width:100%;border-radius:8px}article{border-top:1px solid #e3d3b2;padding:26px 0}pre{white-space:pre-wrap;font:inherit}</style><h1>' + esc(name) + "</h1>" + rows.join("") + "</html>"; zips.push(files.concat([["index.html", new Blob([html], { type: "text/html" })]])); files = []; rows = []; size = 0; }
    list.reduce(function (q, m) { return q.then(function () {
      if (b) b.textContent = t("exN", { n: ++n, m: list.length }); var got = [], want = Array.from({ length: m.photos }, function (_, i) { return "p" + i; }).concat(m.voice ? "voice" : [], m.film ? "film" : []);
      return want.reduce(function (z, w) { return z.then(function () { return blob(m, w); }).then(function (x) { got.push([w, x]); }); }, Promise.resolve()).then(function () {
        var html = "", base = ("00" + n).slice(-3) + "-" + m.id; got.forEach(function (g) { var f = "files/" + base + "-" + g[0] + "." + (g[0][0] === "p" ? "jpg" : EXT[(g[0] === "voice" ? m.voice : m.film).type] || "bin"); files.push([f, g[1]]); size += g[1].size; html += g[0][0] === "p" ? '<p><img alt="" src="' + f + '"></p>' : g[0] === "voice" ? '<p><audio controls src="' + f + '"></audio></p>' : '<p><video controls src="' + f + '"></video></p>'; });
        rows.push("<article><h2>" + esc(m.title || t("K")[m.kind]) + "</h2><p>" + esc([whenText(m.when), m.place, m.people.map(nameOf).join(", "), byLine(m)].filter(Boolean).join(" · ")) + "</p>" + html + "<pre>" + esc([m.text, m.spoken, m.there].filter(Boolean).join("\n\n")) + "</pre></article>"); if (size > 15e7) close1();
      });
    }); }, Promise.resolve()).then(function () { close1(); return zips.reduce(function (q, z, i) { return q.then(function () { return window.HomfettiMedia.zip(z); }).then(function (x) { window.HomfettiMedia.save(x, safe + (zips.length > 1 ? "-" + (i + 1) : "") + ".zip"); }); }, Promise.resolve()); })
      .then(function () { X.toast(zips.length > 1 ? t("exPart", { n: zips.length }) : t("exDone")); }, fail).then(function () { if (b) { b.disabled = false; b.textContent = was; } });
  }
  function album() {
    if (!F.limits.album) return X.go(at("plans"));
    page(F.name, function () { var all = F.memories.filter(function (m) { return !m.on && m.state === "shared" && !m.hush; }).sort(function (a, b) { return (a.when && a.when.y ? order(a.when) : 1e9) - (b.when && b.when.y ? order(b.when) : 1e9); });
      X.render(wrap([h("div", { class: "row noprint" }, link("ghost sm", t("back"), at("settings")), btn("spark", t("album"), function () { window.print(); })), h("div", { class: "ml-album" }, h("header", null, h("h1", { text: F.name }), p("ml-tag", t("tag"))), all.map(function (m) { return h("article", null, m.photos ? h("div", { class: "ml-photos n" + Math.min(m.photos, 3) }, Array.from({ length: Math.min(m.photos, 4) }, function (_, i) { return h("figure", null, photo(m, i, altOf(m))); })) : null, p("ml-when", [whenText(m.when), m.place].filter(Boolean).join(" · ")), h("h2", { text: m.title || t("K")[m.kind] }), m.text || m.spoken ? p("ml-tell", m.text || m.spoken) : null, p("small", byLine(m)), sidesOf(m.id).filter(function (s) { return s.state === "shared" && s.text; }).map(function (s) { return h("blockquote", null, p("ml-tell", s.text), p("small", byLine(s))); })); }))], "wide")); });
  }
  function plans(inside) {
    var c = null; wait();
    api({ op: "plans" }).then(function (r) {
      c = r; page(t("plT"), function () {
        var P = t("P"), L = t("L"), err = h("p", { class: "err", role: "alert" }), row = c.prices[c.currency], rank = Object.keys(c.plans), paid1 = inside ? (R.orders || []).filter(function (o) { return o.status === "paid"; }) : [], cur = paid1.length ? paid1[0].currency : c.currency, had = paid1.reduce(function (s, o) { return s + o.amount; }, 0); row = c.prices[cur] || row;
        X.render(wrap([h("h1", { text: t("plT") }), p("lead", t("plS")), h("div", { class: "bk-plans ml-plans" }, rank.map(function (k, i) { var q = c.plans[k], own = inside && F.plan === k, b;
          return h("section", { class: "bk-plan p-" + ["free", "card", "group"][i] }, h("h2", { text: P[k] }), h("strong", { text: i ? money(row[k], cur) : money(0, cur) }), p("", t("pf")[k]), h("dl", null, Object.keys(L).map(function (l) { return h("div", null, h("dt", { text: L[l] }), h("dd", { class: q[l] ? "yes" : "no", text: l === "days" ? t("d" + q.days) : l === "album" ? (q.album ? "✓" : "–") : q[l] || "–" })); })), own ? h("b", { text: t("plan", { p: P[k] }) }) : inside && boss() && i > rank.indexOf(F.plan) && c.mode !== "off" ? b = btn("spark", t("payB", { p: money(row[k] - had, cur) }), function () { b.disabled = true; err.textContent = ""; api(Object.assign({ op: "checkout", plan: k, currency: cur }, cred(F.id))).then(function (r2) { location.href = r2.url; }, function (e) { b.disabled = false; err.textContent = e.message; }); }) : null, own || !inside || !had || i <= rank.indexOf(F.plan) ? null : p("small", t("upg"))); })), err, c.mode === "off" ? p("bk-soon", t("off")) : null, p("", t("copyFree")), h("div", { class: "row" }, inside ? link("ghost", t("back"), at("settings")) : link("spark", t("start"), "#/family/new"))], "wide"));
      });
    }, oops);
  }
  function paid(id, oid) {
    var n = 0, c = cred(id); if (!c) return oops(new Error(t("gone"))); wait();
    (function look() { api(Object.assign({ op: "confirm", order: oid }, c)).then(function (r) {
      if (!here("#/family/" + id + "/paid")) return; took(r); var s = r.order.status;
      page(t("plT"), function () { X.render(wrap([h("h1", { text: F.name }), h("div", { role: "status" }, X.say(s === "paid" ? "spark" : "pip", t(s === "paid" ? "paidT" : s === "pending" ? "paidW" : "paidF"))), link("spark", t("open"), at())])); }); if (s === "pending" && n++ < 20) setTimeout(look, 3000);
    }, oops); })();
  }

  // ---------- From another part of Homfetti: an event's notes, photos and recordings become a private space ----------
  function importEvent(o, x, tell) {
    X = x || X; var made = o.family && cred(o.family) ? Promise.resolve(o.family) : api({ op: "create", name: o.name || o.title, me: o.me, lang: o.lang, zone: zone(), agreed: true }).then(function (r) { keep(r.id, { member: r.member, key: r.key, name: o.name || o.title, at: Date.now() }); X.letterSent(); return r.id; });
    return made.then(function (id) { return api(Object.assign({ op: "view" }, cred(id))); }).then(took).then(function () {
      var d = /^(\d{4})-(\d\d)-(\d\d)/, added = 0, skipped = 0, why = "", items = (o.items || []).filter(function (i) { if (i.consent && i.consent.adultOk === true) return true; skipped++; return false; });
      return items.reduce(function (q, i, n) { return q.then(function () {
        var w = d.exec(i.date || o.date || ""), z = i.blob && { blob: i.blob, type: String(i.blob.type).split(";")[0], secs: i.secs || 0 }; if (tell) tell(n, items.length);
        return (i.kind === "photo" && i.blob ? window.HomfettiLetters.shrink(i.blob) : Promise.resolve(null)).then(function (pic) { return put1({ kind: { note: "letter", photo: "photo", voice: "voice", video: "video" }[i.kind] || "story", title: o.title, text: [i.caption, i.text].filter(Boolean).join("\n\n"), from: i.by, occasion: t("O", null, "en")[o.occasion] ? o.occasion : "other", when: w ? { y: w[1], m: Number(w[2]), d: Number(w[3]) } : null, lang: o.lang, share: true, agreed: true }, pic ? [pic] : [], i.kind === "voice" ? z : null, i.kind === "video" ? z : null, function () {}); }).then(function () { added++; }, function (e) { skipped++; why = e.message; });
      }); }, Promise.resolve()).then(function () { return Object.assign(new String("#/family/" + F.id), { address: "#/family/" + F.id, added: added, skipped: skipped, why: why }); });
    });
  }

  var last = null;
  function route(q) {
    q = last = q || last; hush(); if (q[0] === "visit") return receive(q[1]);
    if (!q[1]) return home(); if (q[1] === "new") return create(); if (q[1] === "plans") return plans(false);
    if (q[2] === "join") return join(q[1], q[3], q.slice(4));
    if (q[2] === "me" && q[3]) { var c = q[3].split("."); keep(q[1], { member: c[0], key: c[1], name: "", at: Date.now() }); history.replaceState(null, "", "#/family/" + q[1]); X.letterSent(); last = [q[0], q[1]]; return load(q[1], function () { space(); }); }
    if (q[2] === "paid") return paid(q[1], q[3]);
    load(q[1], function () {
      switch (q[2]) {
        case "add": return write(q[3] === "on" ? q[4] : ""); case "edit": return write("", q[3]); case "m": return show(q[3]); case "newgame": return newGame(q[3]); case "game": return madeGame(q[3]); case "play": return play(q[3]);
        case "visit": return visit(q[3]); case "album": return album(); case "plans": return plans(true); default: return space(q[2]);
      }
    });
  }
  window.HomfettiMemory = {
    door: door, importEvent: importEvent, mine: mine,
    // The three family-photo games, next to the live ones.
    cards: function (h, img) { return [["baby", "pip"], ["voice", "flit"], ["mom", "spark"]].map(function (k) { return h("a", { class: "gcard ml-g g-" + k[0], href: "#/family" }, img(k[1]), h("div", null, h("b", { text: t(k[0], null, "en") }), h("span", { text: t(k[0] + "S", null, "en") })), h("em", { text: "In Memory Lane" })); }); },
    take: function (all, sent) { if (!all) return false; var now = mine(), out = {}; Object.keys(all).forEach(function (k) { out[k] = all[k]; }); Object.keys(now).forEach(function (k) { if (!out[k] && !sent[k]) out[k] = now[k]; }); var changed = Object.keys(out).sort().join() !== Object.keys(now).sort().join(); if (changed) store(STORE, out); return changed; },
    route: function (q, x) { X = x; route(q); }
  };
})();
