/* Homfetti "Help me say something": three questions, one message, and changes until it sounds right. Also opens over any form. */
(function () {
  "use strict";
  var API = "/api/homfetti-say", UI = "homfetti:ui", X = null, last = null;
  var MOM = [["g1", ["miss", "thinking", "thanks", "sorry", "proud", "love", "morning", "night", "checking"]], ["g2", ["birthday", "wedding", "anniversary", "graduation", "baby", "home", "holiday", "reunion"]], ["g3", ["illness", "hospital", "lonely", "grief", "condolences", "far", "hard", "peace"]]];
  var TENDER = ["illness", "hospital", "lonely", "grief", "hard", "peace", "condolences"], OCC = { birthday: "birthday", wedding: "wedding", anniversary: "anniversary", graduation: "graduation", baby: "baby", holiday: "holiday", thanks: "thanks", love: "love", illness: "getwell", hospital: "getwell" };
  var T = {
    en: {
      name: "Help me say something", tag: "You feel it. Homfetti helps you say it.", door: "Tell me who it's for and what you feel. I'll help you find the words.", other: "Español",
      pick: "What do you want to say?", pickH: "Pick up to four. I'll bring them together in one message.", none: "Pick at least one, or tap “Something else”.", skip: "Something else", g1: "Every day", g2: "Special moments", g3: "When it's hard",
      m: { miss: "I miss you", thinking: "Thinking about you", thanks: "Thank you", sorry: "I'm sorry", proud: "I'm proud of you", love: "I love you", morning: "Good morning", night: "Good night", checking: "Just checking in", birthday: "Birthday", wedding: "Wedding", anniversary: "Anniversary", graduation: "Graduation", baby: "New baby", home: "New home", holiday: "Holidays", reunion: "Family reunion", illness: "Someone is ill", hospital: "In hospital", lonely: "Someone feels alone", grief: "Someone is grieving", condolences: "Condolences", far: "We live far apart", hard: "A hard time", peace: "Making peace" },
      q1: "Who is it for?", nm: "Their name", nmP: "Ana", rel: "Who are they to you?", relP: "my sister", R: ["my mom", "my dad", "my son", "my daughter", "my partner", "my friend", "my grandma", "my grandpa", "my sister", "my brother"],
      q2: "What do you want them to know?", q2h: "Say it messy, the way it comes. I'll only use what you tell me.", sayP: "I think about her every day, and I don't call enough...", dunno: "I don't know what to say", st: "Need a start? Tap one and finish it.", S: ["I remember when", "What I love about them is", "I never told them that", "I wish we could"],
      q3: "How should it sound?", q3h: "Pick up to three, or none.", s: { loving: "Loving", funny: "Funny", heartfelt: "Heartfelt", encouraging: "Encouraging", romantic: "Romantic", playful: "Playful", casual: "Casual", formal: "Formal", short: "Short and simple", deep: "Deeply meaningful", talk: "Like a real conversation" }, lang: "Language of the message",
      next: "Next", back: "Back", go: "Find my words", busy: "Looking for the right words...", speak: "Speak", stop: "Stop", mic: "This browser can't turn speech into words. Use the microphone on your phone's keyboard.", micNo: "I need your permission to use the microphone.",
      here: "Here's a start. Make it yours.", edit: "Your message (you can change anything)", tip: "To make it more personal:", tipB: "Answer", tipQ: "What is one small thing only the two of you would know?", fix: "Want to change something?", F: [["Shorter", "Make it shorter."], ["Less dramatic", "Make it less dramatic."], ["Funnier", "Make it funnier."], ["More personal", "Make it sound more personal.", 1], ["Simpler words", "Use simpler, everyday words."], ["Try another way", "Say it a different way."]], me: "More like me", meH: "Write or say a line the way you'd really talk to them.", free: "Or tell me in your own words", freeP: "Mention that I'm coming in March", change: "Change it", undo: "Go back to the one before", ai: "Written with the help of AI. Read it before you send it: it should be true, and it should sound like you.",
      ok: "This is what I want to say", use: "Use this message", how: "How do you want to send it?", keep: "Change the words",
      O: { classic: ["As a letter", "They press the envelope and a storyteller reads it aloud."], own: ["In my own voice", "I show you the words, you read them and record."], card: ["Animated card", "A painted scene comes to life, then your message opens."], easy: ["A Voice from Home", "One large Play button. The simplest way to listen."], album: ["With our photos", "Your pictures one by one, and these words at the end."], story: ["As a story", "Tell me a memory, and it becomes an illustrated story."], chronicle: ["In a family chronicle", "Chapters of your life together, closing with these words."], book: ["In a Celebration Book", "Everyone adds a page. You can choose the day it opens."], copy: ["Just copy it", "Paste it in WhatsApp, a text or an email."] },
      copied: "Copied!", over: "Start over", care: "Let's stop here for a moment", careB: "I'd like to keep writing", close: "Close", offline: "You seem to be offline. Check your connection and try again.", wrong: "Something went wrong. Please try again.", more3: "Three is enough. Take one off first."
    },
    es: {
      name: "Ayúdame a decirlo", tag: "Tú lo sientes. Homfetti te ayuda a decirlo.", door: "Dime para quién es y qué sientes. Yo te ayudo a encontrar las palabras.", other: "English",
      pick: "¿Qué quieres decir?", pickH: "Elige hasta cuatro. Yo las uno en un solo mensaje.", none: "Elige al menos una, o toca «Otra cosa».", skip: "Otra cosa", g1: "De todos los días", g2: "Momentos especiales", g3: "Cuando es difícil",
      m: { miss: "Te extraño", thinking: "Pienso en ti", thanks: "Gracias", sorry: "Perdóname", proud: "Me llenas de orgullo", love: "Te quiero", morning: "Buenos días", night: "Buenas noches", checking: "Solo quería saludarte", birthday: "Cumpleaños", wedding: "Boda", anniversary: "Aniversario", graduation: "Graduación", baby: "Un bebé", home: "Casa nueva", holiday: "Fiestas", reunion: "Reunión familiar", illness: "Alguien está enfermo", hospital: "En el hospital", lonely: "Alguien se siente solo", grief: "Alguien está de duelo", condolences: "Pésame", far: "Vivimos lejos", hard: "Un momento difícil", peace: "Hacer las paces" },
      q1: "¿Para quién es?", nm: "Su nombre", nmP: "Ana", rel: "¿Quién es para ti?", relP: "mi hermana", R: ["mi mamá", "mi papá", "mi hijo", "mi hija", "mi pareja", "mi amigo", "mi amiga", "mi abuela", "mi abuelo", "mi hermana", "mi hermano"],
      q2: "¿Qué quieres que sepa?", q2h: "Dilo como te salga, aunque sea en desorden. Solo usaré lo que me cuentes.", sayP: "Pienso en ella todos los días y no la llamo lo suficiente...", dunno: "No sé qué decir", st: "¿Necesitas un comienzo? Toca uno y termínalo.", S: ["Me acuerdo de cuando", "Lo que más quiero de esa persona es", "Nunca le dije que", "Ojalá pudiéramos"],
      q3: "¿Cómo quieres que suene?", q3h: "Elige hasta tres, o ninguna.", s: { loving: "Cariñoso", funny: "Divertido", heartfelt: "Sincero", encouraging: "Que anime", romantic: "Romántico", playful: "Juguetón", casual: "Informal", formal: "Formal", short: "Corto y sencillo", deep: "Muy profundo", talk: "Como una conversación" }, lang: "Idioma del mensaje",
      next: "Siguiente", back: "Atrás", go: "Encontrar mis palabras", busy: "Buscando las palabras...", speak: "Hablar", stop: "Parar", mic: "Este navegador no convierte la voz en palabras. Usa el micrófono del teclado de tu teléfono.", micNo: "Necesito tu permiso para usar el micrófono.",
      here: "Aquí tienes un comienzo. Hazlo tuyo.", edit: "Tu mensaje (puedes cambiar lo que quieras)", tip: "Para que sea más personal:", tipB: "Responder", tipQ: "¿Qué detalle pequeño conocen solo ustedes dos?", fix: "¿Quieres cambiar algo?", F: [["Más corto", "Hazlo más corto."], ["Menos dramático", "Hazlo menos dramático."], ["Más divertido", "Hazlo más divertido."], ["Más personal", "Que suene más personal.", 1], ["Palabras más sencillas", "Usa palabras más sencillas, de todos los días."], ["De otra manera", "Dilo de otra manera."]], me: "Más como yo", meH: "Escribe o di una frase como de verdad le hablarías.", free: "O dímelo con tus palabras", freeP: "Dile que voy en marzo", change: "Cambiarlo", undo: "Volver al anterior", ai: "Escrito con ayuda de IA. Léelo antes de enviarlo: debe ser verdad y sonar como tú.",
      ok: "Esto es lo que quiero decir", use: "Usar este mensaje", how: "¿Cómo quieres enviarlo?", keep: "Cambiar las palabras",
      O: { classic: ["Como una carta", "Presiona el sobre y una narradora la lee en voz alta."], own: ["Con mi propia voz", "Te muestro las palabras, tú las lees y te grabas."], card: ["Tarjeta animada", "Una escena pintada cobra vida y luego se abre tu mensaje."], easy: ["Una voz desde casa", "Un solo botón grande. La forma más sencilla de escuchar."], album: ["Con nuestras fotos", "Tus fotos una por una, y estas palabras al final."], story: ["Como un cuento", "Cuéntame un recuerdo y se convierte en un cuento ilustrado."], chronicle: ["En una crónica familiar", "Capítulos de su vida juntos, que terminan con estas palabras."], book: ["En un libro de celebración", "Todos agregan una página. Puedes elegir el día en que se abre."], copy: ["Solo copiarlo", "Pégalo en WhatsApp, un mensaje o un correo."] },
      copied: "¡Copiado!", over: "Empezar de nuevo", care: "Paremos aquí un momento", careB: "Quiero seguir escribiendo", close: "Cerrar", offline: "Parece que no hay conexión. Revísala e inténtalo otra vez.", wrong: "Algo salió mal. Inténtalo otra vez.", more3: "Con tres basta. Quita una primero."
    }
  };
  function ui() { var u = null; try { u = JSON.parse(localStorage.getItem(UI)); } catch (e) {} return u === "es" || u === "en" ? u : /^es/.test(navigator.language || "") ? "es" : "en"; }
  function t(k) { return T[ui()][k]; }
  function h() { return X.h.apply(null, arguments); }
  function btn(cls, text, fn, more) { return h("button", Object.assign({ type: "button", class: "btn " + cls, onclick: fn }, more), text); }

  // Speaking instead of typing: the browser writes down what it hears, into the box.
  var ear = null;
  function mic(field, set, err) {
    var R = window.SpeechRecognition || window.webkitSpeechRecognition, b = btn("sm teal sy-mic", t("speak"), function () {
      err.textContent = ""; if (ear) { var same = ear.b === b; ear.stop(); if (same) return; }
      if (!R) { err.textContent = t("mic"); field.focus(); return; }
      var r = new R(), base = field.value.trim(), final = ""; r.lang = ui() === "es" ? "es-MX" : /^en/.test(navigator.language || "") ? navigator.language : "en-US"; r.interimResults = true; r.continuous = true; r.b = b;
      r.onresult = function (e) { var now = ""; final = ""; for (var i = 0; i < e.results.length; i++) if (e.results[i].isFinal) final += e.results[i][0].transcript + " "; else now += e.results[i][0].transcript; field.value = ((base ? base + " " : "") + final + now).replace(/\s+/g, " ").trim().slice(0, field.maxLength > 0 ? field.maxLength : 1200); set(field.value); };
      r.onerror = function (e) { if (e.error === "not-allowed" || e.error === "service-not-allowed") err.textContent = t("micNo"); else if (e.error !== "no-speech" && e.error !== "aborted") err.textContent = t("mic"); };
      r.onend = function () { if (ear === r) ear = null; b.textContent = t("speak"); b.classList.remove("live"); };
      try { r.start(); ear = r; b.textContent = t("stop"); b.classList.add("live"); } catch (e) { err.textContent = t("mic"); }
    });
    return b;
  }
  function hush() { if (ear) { try { ear.stop(); } catch (e) {} ear = null; } }

  // The conversation, drawn inside "root". o.done: gives the message back to a form instead of offering ways to send it.
  function talk(root, o) {
    var d = Object.assign({ moments: [], to: o.to || "", relation: "", say: "", style: [], lang: o.lang === "es" || o.lang === "en" || o.lang === "fr" ? o.lang : ui() }, o.keep), at = o.keep && o.keep.message ? "message" : "moment", olds = [], tip = "";
    function ask(body) {
      return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({ ui: ui(), moments: d.moments, to: d.to, relation: d.relation, say: d.say, style: d.style, lang: d.lang }, body)) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || t("wrong")); return j; }); }, function () { throw new Error(t("offline")); });
    }
    function tender() { return d.moments.some(function (k) { return TENDER.indexOf(k) >= 0; }); }
    function full() { [].forEach.call(root.querySelectorAll(".sy-group .chip"), function (b) { b.disabled = d.moments.length >= 4 && b.getAttribute("aria-pressed") !== "true"; }); } // with four picked, the rest wait
    function go(k) { hush(); at = k; draw(); var q = root.querySelector("h2"); if (q) q.focus({ preventScroll: true }); if (o.top) o.top(); }
    function title(x, sub) { return [h("h2", { tabindex: "-1", text: x }), sub ? h("p", { class: "muted", text: sub }) : null]; }
    function form(kids, last, back, submit, err) { return h("form", { class: "stack", onsubmit: function (e) { e.preventDefault(); err.textContent = ""; submit(); } }, kids, err, h("div", { class: "row" }, back ? btn("ghost", t("back"), function () { go(back); }) : null, h("button", { type: "submit", class: "btn spark" }, last))); }
    function field(key, label, attrs, tag) { var i = h(tag || "input", Object.assign({ autocomplete: "off", oninput: function (e) { d[key] = e.target.value; } }, attrs)); i.value = d[key] || ""; return [h("label", null, label, i), i]; }
    function dots(n) { return h("div", { class: "qdots", "aria-hidden": "true" }, [1, 2, 3].map(function (i) { return h("i", { class: i <= n ? "on" : null }); })); }
    function busy() { hush(); root.replaceChildren(h("div", { class: "sy-wait" }, X.img("pip"), h("p", { role: "status", text: t("busy") }))); }
    function write(body, was) {
      busy(); ask(body).then(function (r) {
        if (!root.isConnected) return;
        if (r.kind === "ok") { if (was) olds.push([was, tip]); d.message = r.message; tip = r.tip; return go("message"); }
        care = r; go("care");
      }, function (e) { if (!root.isConnected) return; go(was ? "message" : "how"); var x = root.querySelector(".err"); if (x) x.textContent = e.message; });
    }
    var care = null;
    function draw() {
      var err = h("p", { class: "err", role: "alert" });
      if (at === "moment") return root.replaceChildren.apply(root, title(t("pick"), t("pickH")).concat(MOM.map(function (g) {
        return h("div", { class: "sy-group" }, h("h3", { text: t(g[0]) }), h("div", { class: "typepick" }, g[1].map(function (k) { return h("button", { type: "button", class: "chip", "aria-pressed": String(d.moments.indexOf(k) >= 0), onclick: function (e) {
          var i = d.moments.indexOf(k); err.textContent = ""; if (i >= 0) d.moments.splice(i, 1); else if (d.moments.length < 4) d.moments.push(k); e.currentTarget.setAttribute("aria-pressed", String(i < 0)); full();
        } }, t("m")[k]); })));
      }), h("div", { class: "sy-go" }, err, h("div", { class: "row" }, btn("spark", t("next"), function () { if (d.moments.length) go("who"); else err.textContent = t("none"); }), btn("ghost", t("skip"), function () { d.moments = []; go("who"); }))))), full();
      if (at === "who") {
        var n = field("to", t("nm"), { id: "sy-to", maxlength: 60, placeholder: t("nmP") }), r = field("relation", t("rel"), { id: "sy-rel", maxlength: 80, placeholder: t("relP") });
        return root.replaceChildren(dots(1), form([title(t("q1")), n[0], r[0], h("div", { class: "typepick" }, t("R").map(function (k) { return h("button", { type: "button", class: "chip", onclick: function () { d.relation = r[1].value = k; } }, k); }))], t("next"), "moment", function () { if (!d.to.trim() && !d.relation.trim()) { n[1].focus(); err.textContent = t("q1"); return; } go("say"); }, err));
      }
      if (at === "say") {
        var s = field("say", h("span", { class: "sr", text: t("q2") }), { id: "sy-say", maxlength: 1200, rows: 5, placeholder: t("sayP") }, "textarea");
        function start(k) { var v = s[1].value.trim(); s[1].value = d.say = ((v ? v + (/[.!?]$/.test(v) ? " " : ". ") : "") + k + " ").slice(0, 1200); s[1].focus(); s[1].setSelectionRange(s[1].value.length, s[1].value.length); }
        return root.replaceChildren(dots(2), form([title(t("q2"), t("q2h")), s[0], h("p", { class: "small muted", text: t("st") }), h("div", { class: "typepick" }, t("S").map(function (k) { return h("button", { type: "button", class: "chip", onclick: function () { start(k); } }, k + "..."); })), h("div", { class: "row" }, mic(s[1], function (v) { d.say = v; }, err), d.moments.length ? btn("sm ghost", t("dunno"), function () { d.say = ""; go("how"); }) : null)], t("next"), "who", function () { if (!d.say.trim() && !d.moments.length) { s[1].focus(); err.textContent = t("q2"); return; } go("how"); }, err));
      }
      if (at === "how") {
        var soft = tender(), keys = Object.keys(t("s")).filter(function (k) { return !soft || ["funny", "playful", "romantic"].indexOf(k) < 0; }), box = h("div", { class: "typepick", role: "group", "aria-label": t("q3") }), L = { en: "English", es: "Español", fr: "Français" }, lbox = h("div", { class: "typepick", role: "group", "aria-label": t("lang") });
        d.style = d.style.filter(function (k) { return keys.indexOf(k) >= 0; });
        (function chips() { box.replaceChildren.apply(box, keys.map(function (k) { var on = d.style.indexOf(k) >= 0; return h("button", { type: "button", class: "chip", "aria-pressed": String(on), onclick: function () { err.textContent = ""; if (on) d.style.splice(d.style.indexOf(k), 1); else if (d.style.length < 3) d.style.push(k); else err.textContent = t("more3"); chips(); } }, t("s")[k]); })); })();
        (function langs() { lbox.replaceChildren.apply(lbox, Object.keys(L).map(function (k) { return h("button", { type: "button", class: "chip", "aria-pressed": String(d.lang === k), onclick: function () { d.lang = k; langs(); } }, L[k]); })); })();
        return root.replaceChildren(dots(3), form([title(t("q3"), t("q3h")), box, h("b", { text: t("lang") }), lbox], t("go"), "say", function () { olds = []; write({}); }, err));
      }
      if (at === "care") return root.replaceChildren(h("div", { class: "stack sy-care" }, h("h2", { tabindex: "-1", text: care.kind === "care" ? t("care") : t("name") }), h("p", { text: care.message }), h("div", { class: "row" }, btn("ghost", care.kind === "care" ? t("careB") : t("back"), function () { go("say"); }))));
      if (at === "send") return root.replaceChildren(h("h2", { tabindex: "-1", text: t("how") }), h("blockquote", { class: "sy-quote", text: d.message }), h("div", { class: "sy-ways" }, Object.keys(t("O")).map(function (k) { var w = t("O")[k]; return h("button", { type: "button", onclick: function () { sendAs(k); } }, h("b", { text: w[0] }), h("span", { text: w[1] })); })), h("div", { class: "row" }, btn("ghost sm", t("keep"), function () { go("message"); }), btn("ghost sm", t("over"), function () { d = Object.assign(d, { moments: [], to: "", relation: "", say: "", style: [], message: "" }); olds = []; go("moment"); })));
      // The message, and everything that can change it
      var m = field("message", t("edit"), { id: "sy-msg", maxlength: 2500, rows: 9, lang: d.lang }, "textarea"), more = h("div", { class: "stack" });
      function change(c) { d.message = m[1].value.trim(); if (!d.message) return; write({ message: d.message, change: c }, d.message); }
      function openBox(label, hint, make) {
        var i = h("textarea", { id: "sy-change", rows: 2, maxlength: 500, placeholder: hint }), e2 = h("p", { class: "err", role: "alert" });
        more.replaceChildren(h("label", null, label, i), e2, h("div", { class: "row" }, mic(i, function () {}, e2), btn("sm spark", t("change"), function () { var v = i.value.trim(); if (v) change(make(v)); else i.focus(); }))); i.focus();
      }
      // A more personal message needs something true to add, so this asks for it instead of moving the same words around.
      function personal() { var q = tip || t("tipQ"); openBox(q, "", function (v) { return "Add this true detail, in the sender's words. Question: " + q + " Answer: " + v; }); }
      root.replaceChildren(h("h2", { tabindex: "-1", text: t("here") }), m[0], tip ? h("div", { class: "sy-tip" }, h("p", null, h("b", { text: t("tip") + " " }), tip), btn("sm flit", t("tipB"), personal)) : "",
        err, h("div", { class: "row" }, btn("spark", o.done ? t("use") : t("ok"), function () { d.message = m[1].value.trim(); if (!d.message) { m[1].focus(); return; } hush(); if (o.done) return o.done(d.message); go("send"); })),
        h("div", { class: "stack sy-fix" }, h("b", { text: t("fix") }), h("div", { class: "typepick" }, t("F").filter(function (q, i) { return i !== 2 || !tender(); }).map(function (q) { return h("button", { type: "button", class: "chip", onclick: function () { if (q[2]) personal(); else change(q[1]); } }, q[0]); }), h("button", { type: "button", class: "chip", onclick: function () { openBox(t("meH"), "", function (v) { return "Make it sound more like the sender. This is how the sender really talks (copy the manner, not the content): " + v; }); } }, t("me")), h("button", { type: "button", class: "chip", onclick: function () { openBox(t("free"), t("freeP"), function (v) { return v; }); } }, t("free")), olds.length ? h("button", { type: "button", class: "chip", onclick: function () { var o1 = olds.pop(); d.message = o1[0]; tip = o1[1]; draw(); } }, t("undo")) : null), more),
        h("p", { class: "small muted", text: t("ai") }));
    }
    function sendAs(k) {
      var to = d.to.trim().slice(0, 40), lang = d.lang, old = {}; last = { to: to, text: d.message, occasion: d.moments.map(function (k) { return OCC[k]; }).filter(Boolean)[0] };
      if (k === "copy") return X.copy(d.message, t("copied"));
      if (k === "book") return X.go("#/book/new");
      if (k === "story") { try { localStorage.setItem("homfetti:quiz", JSON.stringify({ to: to, from: "", relation: d.relation.slice(0, 60), say: (d.say.trim() || d.message).slice(0, 300), lang: lang })); } catch (e) {} return X.go("#/story"); }
      var kind = k === "own" || k === "easy" ? "classic" : k; try { old = JSON.parse(localStorage.getItem("homfetti:letter-draft")) || {}; } catch (e) {}
      try { localStorage.setItem("homfetti:letter-draft", JSON.stringify({ kind: kind, to: to, from: old.from || "", lang: lang, color: old.color, message: d.message, reader: k === "own" ? "own" : "story", picked: true, easy: k === "easy" })); } catch (e) {}
      X.go("#/letter/" + kind);
    }
    draw(); return { stop: hush, data: d };
  }

  var kept = null;
  window.HomfettiSay = {
    last: null,
    name: function () { return t("name"); },
    door: function (x) { X = x; return h("a", { class: "sy-door", href: "#/say" }, X.img("pip"), h("span", null, h("b", { text: t("name") }), h("span", { text: t("door") }))); },
    // Over a form: a small window that gives the message back.
    open: function (x, o) {
      X = x; var before = document.activeElement, box = h("div", { class: "stack" }), dlg = h("dialog", { class: "sy-dialog", "aria-label": t("name") }, h("div", { class: "row sy-top" }, h("b", { text: t("name") }), btn("sm ghost", t("close"), function () { dlg.close(); })), box), c;
      dlg.addEventListener("close", function () { c.stop(); dlg.remove(); if (before && before.isConnected) before.focus({ preventScroll: true }); });
      document.body.append(dlg); dlg.showModal(); c = talk(box, Object.assign({}, o, { done: function (m) { dlg.close(); o.done(m); }, top: function () { dlg.scrollTop = 0; } }));
    },
    route: function (x) {
      X = x; X.title(t("name")); var box = h("div", { class: "card stack sy-card" });
      X.render(h("div", { class: "wrap pad narrow stack" }, h("div", { class: "row end" }, btn("xs ghost", t("other"), function () { kept = c.data; try { localStorage.setItem(UI, JSON.stringify(ui() === "es" ? "en" : "es")); } catch (e) {} c.stop(); window.HomfettiSay.route(X); }, { lang: ui() === "es" ? "en" : "es" })), h("h1", { text: t("name") }), h("p", { class: "lead", text: t("tag") }), box));
      var c = talk(box, { keep: kept, top: function () { box.scrollIntoView({ block: "start" }); window.scrollBy(0, -80); } }); kept = null;
      window.addEventListener("hashchange", function off() { c.stop(); window.removeEventListener("hashchange", off); });
    }
  };
  Object.defineProperty(window.HomfettiSay, "last", { get: function () { return last; }, set: function (v) { last = v; } });
})();
