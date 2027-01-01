/* Homfetti letters: write one (words, voice, video, photo memories or a chronicle), send the link, and the crew delivers it.
   Made to be enjoyed by ear: Flit calls the person by name, Pip reads everything aloud, Spark asks how it felt.
   One big tap is always enough, so little ones who can't read yet and people who can't see can open it too. */
(function () {
  "use strict";
  var API = "/api/homfetti-letters", STORY = "/api/homfetti-story", STORE = "homfetti:letters", DRAFT = "homfetti:letter-draft", PART = 2400000;
  var KINDS = ["card", "classic", "voice", "video", "reel", "album", "chronicle"];
  var INFO = {
    card: { name: "Animated card", blurb: "A painted scene that comes to life with music.", c: "#22408c" },
    classic: { name: "Written letter", blurb: "Your words, read aloud with a warm voice.", c: "#b8412d" },
    voice: { name: "Voice letter", blurb: "Record your own voice, or write and a storyteller reads it.", c: "#1e7066" },
    video: { name: "Video letter", blurb: "A video that plays when the envelope opens.", c: "#55399a" },
    reel: { name: "Photo reel", blurb: "Full-screen photos with music, like a reel.", c: "#b0286b" },
    album: { name: "Memories album", blurb: "Photos with a memory for each one.", c: "#8a5200" },
    chronicle: { name: "Chronicle", blurb: "Your story together, told in chapters.", c: "#27418f" }
  };
  var COLORS = { rose: "Rose", night: "Starry night", sunny: "Sunny", lilac: "Lilac", ivory: "Ivory and gold", navy: "Navy and gold", black: "Black and white", sage: "Sage green", kraft: "Brown paper", airmail: "Airmail", garden: "Flower garden", holly: "Christmas green" };
  // What the crew says, in the language of the letter.
  var W = {
    en: { label: "English", tag: "en-US", mail: "You've got a letter!", wake: "Tap anywhere to hear it", hi: "Hello, {to}. There's a letter for you.", from: "It's from {from}, with lots of love.", press: "Press the envelope!", ready: "Press the envelope to open it.", big: "Press the envelope", opening: "Here it comes...",
      classic: "I'll read it to you.", voice: "Listen. This is {from}'s own voice.", video: "{from} made a video for you.", reel: "{from} made a reel for you.", album: "These are your memories with {from}.", chronicle: "This is the chronicle of {to}.", greet: { winter: "Merry Christmas, {to}", garden: "Thinking of you, {to}", birthday: "Happy birthday, {to}!", beach: "Sunny days, {to}", stars: "Good night, {to}", fireworks: "Let's celebrate, {to}!" }, tale: { winter: ["Snow is falling on a quiet little village.", "One by one, the windows light up, and the church bell rings.", "Now the tree puts on its colours, and Spark lands on the very top."], garden: ["The sun is coming up over a quiet garden.", "One by one, the flowers open to say good morning.", "And here come the butterflies, just for you."], birthday: ["The balloons are up and the party is ready.", "One by one, the candles light up on the cake.", "Make a wish! Today is all about you."], beach: ["The sun is shining on a happy beach.", "The waves roll in, and a little boat sails by.", "Summer is here, and it brought this for you."], stars: ["The night is quiet, and the stars come out.", "Little lanterns float up into the sky.", "Each one carries a wish, just for you."], fireworks: ["The city lights up, one window at a time.", "And then, the sky bursts into colour!", "Everyone is celebrating, and so are we, with you."] }, chapter: "Chapter {n}", memory: "Memory {n}", memories: ["Do you remember this?", "Those days when everything felt easy", "One of my favourite moments with you", "A day I'll never forget", "Us, back then", "This one always makes me smile", "The little things I love", "Still one of the best days", "Remember how we laughed?", "A moment worth keeping", "Those were the days", "Always in my heart"], love: "With love, {from}", end: "The end.", feel: "How did your letter make you feel? Tap a picture.", thanks: "I'll tell {from} right away!", love_: "I love it", laugh: "It made me laugh", tears: "Happy tears", hug: "A big hug back",
      back: "Back", next: "Next", pause: "Pause", play: "Play", again: "Hear it again", aloud: "Read aloud", aloudOff: "Stop reading", storyOf: "A story for {to}, from {from}", tellWait: "The storyteller is getting ready...", tellNo: "The storyteller can't read right now. Here are the words.", voiceOn: "Voices on", help: "No sound? Turn off silent mode and turn up the volume.", voiceOff: "Voices off", close: "Close", once: "Read it again", reply: "Send a letter back", tapPlay: "Tap to play", wait: "Flit is flying as fast as possible...", gone: "This letter can't be opened", share: "Letter for {to}! {from} sent you something special with Homfetti. Tap to open it (turn your sound on):" },
    es: { label: "Español", tag: "es-MX", mail: "¡Tienes una carta!", wake: "Toca la pantalla para escucharla", hi: "Hola, {to}. Tengo una carta para ti.", from: "Es de {from}, con mucho cariño.", press: "¡Presiona el sobre!", ready: "Presiona el sobre para abrirla.", big: "Presiona el sobre", opening: "Aquí viene...",
      classic: "Te la voy a leer.", voice: "Escucha. Es la voz de {from}.", video: "{from} hizo un video para ti.", reel: "{from} hizo un reel para ti.", album: "Estos son tus recuerdos con {from}.", chronicle: "Esta es la crónica de {to}.", greet: { winter: "Feliz Navidad, {to}", garden: "Pienso en ti, {to}", birthday: "¡Feliz cumpleaños, {to}!", beach: "Días de sol, {to}", stars: "Buenas noches, {to}", fireworks: "¡A celebrar, {to}!" }, tale: { winter: ["La nieve cae sobre un pueblito tranquilo.", "Una por una se encienden las ventanas, y suena la campana de la iglesia.", "Ahora el árbol se viste de colores, y Spark se posa en lo más alto."], garden: ["El sol sale sobre un jardín tranquilo.", "Una por una, las flores se abren para darte los buenos días.", "Y aquí vienen las mariposas, solo para ti."], birthday: ["Los globos ya están arriba y la fiesta está lista.", "Una por una, se encienden las velas del pastel.", "¡Pide un deseo! Hoy todo es para ti."], beach: ["El sol brilla sobre una playa feliz.", "Llegan las olas y pasa un barquito.", "Llegó el verano, y trajo esto para ti."], stars: ["La noche está tranquila y salen las estrellas.", "Unos farolitos suben al cielo.", "Cada uno lleva un deseo, solo para ti."], fireworks: ["La ciudad se ilumina, ventana por ventana.", "¡Y entonces el cielo se llena de colores!", "Todos celebran, y nosotros también, contigo."] }, chapter: "Capítulo {n}", memory: "Recuerdo {n}", memories: ["¿Te acuerdas de esto?", "Esos días en que todo era fácil", "Uno de mis momentos favoritos contigo", "Un día que nunca olvidaré", "Nosotros, en aquel tiempo", "Esta siempre me hace sonreír", "Las pequeñas cosas que quiero", "Uno de los mejores días", "¿Te acuerdas de cómo nos reímos?", "Un momento para guardar", "Qué tiempos aquellos", "Siempre en mi corazón"], love: "Con cariño, {from}", end: "Fin.", feel: "¿Cómo te hizo sentir tu carta? Toca un dibujo.", thanks: "¡Se lo cuento a {from} ahora mismo!", love_: "Me encanta", laugh: "Me hizo reír", tears: "Lágrimas de felicidad", hug: "Un abrazo grande",
      back: "Atrás", next: "Siguiente", pause: "Pausa", play: "Seguir", again: "Escuchar otra vez", aloud: "Leer en voz alta", aloudOff: "No leer", storyOf: "Un cuento para {to}, de {from}", tellWait: "La narradora se está preparando...", tellNo: "La narradora no puede leer ahora. Aquí están las palabras.", voiceOn: "Voces encendidas", help: "¿No se oye? Quita el modo silencio y sube el volumen.", voiceOff: "Voces apagadas", close: "Cerrar", once: "Leerla otra vez", reply: "Responder con una carta", tapPlay: "Toca para reproducir", wait: "Flit viene volando a toda velocidad...", gone: "Esta carta no se puede abrir", share: "¡Carta para {to}! {from} te mandó algo especial con Homfetti. Toca para abrirla (con sonido):" },
    fr: { label: "Français", tag: "fr-CA", mail: "Tu as une lettre !", wake: "Touche l'écran pour l'écouter", hi: "Bonjour, {to}. J'ai une lettre pour toi.", from: "Elle vient de {from}, avec beaucoup d'amour.", press: "Appuie sur l'enveloppe !", ready: "Appuie sur l'enveloppe pour l'ouvrir.", big: "Appuie sur l'enveloppe", opening: "La voici...",
      classic: "Je vais te la lire.", voice: "Écoute. C'est la voix de {from}.", video: "{from} a fait une vidéo pour toi.", reel: "{from} a fait un reel pour toi.", album: "Voici tes souvenirs avec {from}.", chronicle: "Voici la chronique de {to}.", greet: { winter: "Joyeux Noël, {to}", garden: "Je pense à toi, {to}", birthday: "Joyeux anniversaire, {to} !", beach: "Des jours de soleil, {to}", stars: "Bonne nuit, {to}", fireworks: "On fête ça, {to} !" }, tale: { winter: ["La neige tombe sur un petit village tranquille.", "Une à une, les fenêtres s'allument, et la cloche de l'église sonne.", "Le sapin met ses couleurs, et Spark se pose tout en haut."], garden: ["Le soleil se lève sur un jardin tranquille.", "Une à une, les fleurs s'ouvrent pour te dire bonjour.", "Et voici les papillons, rien que pour toi."], birthday: ["Les ballons sont là et la fête est prête.", "Une à une, les bougies s'allument sur le gâteau.", "Fais un vœu ! Aujourd'hui, tout est pour toi."], beach: ["Le soleil brille sur une plage joyeuse.", "Les vagues arrivent, et un petit bateau passe.", "L'été est là, et il t'apporte ceci."], stars: ["La nuit est calme, et les étoiles apparaissent.", "De petites lanternes montent dans le ciel.", "Chacune porte un vœu, rien que pour toi."], fireworks: ["La ville s'illumine, fenêtre après fenêtre.", "Et puis le ciel explose de couleurs !", "Tout le monde fait la fête, et nous aussi, avec toi."] }, chapter: "Chapitre {n}", memory: "Souvenir {n}", memories: ["Tu te souviens ?", "Ces jours où tout était simple", "Un de mes moments préférés avec toi", "Un jour que je n'oublierai jamais", "Nous, à cette époque", "Celle-ci me fait toujours sourire", "Les petites choses que j'aime", "Un des plus beaux jours", "Tu te rappelles nos fous rires ?", "Un moment à garder", "C'était le bon temps", "Pour toujours dans mon cœur"], love: "Avec amour, {from}", end: "Fin.", feel: "Comment te sens-tu après ta lettre ? Touche une image.", thanks: "Je le dis à {from} tout de suite !", love_: "Je l'adore", laugh: "Ça m'a fait rire", tears: "Larmes de joie", hug: "Un gros câlin",
      back: "Retour", next: "Suivant", pause: "Pause", play: "Continuer", again: "Réécouter", aloud: "Lire à voix haute", aloudOff: "Ne plus lire", storyOf: "Une histoire pour {to}, de {from}", tellWait: "La conteuse se prépare...", tellNo: "La conteuse ne peut pas lire maintenant. Voici les mots.", voiceOn: "Voix activées", help: "Pas de son ? Désactive le mode silencieux et monte le volume.", voiceOff: "Voix coupées", close: "Fermer", once: "La relire", reply: "Répondre par une lettre", tapPlay: "Touche pour lire", wait: "Flit vole à toute vitesse...", gone: "Impossible d'ouvrir cette lettre", share: "Une lettre pour {to} ! {from} t'envoie quelque chose de spécial avec Homfetti. Touche pour l'ouvrir (avec le son) :" }
  };
  var ICON = {
    love: '<path fill="#e8443a" d="M32 56C8 38 6 24 12 15c6-8 16-6 20 2 4-8 14-10 20-2 6 9 4 23-20 41z"/>',
    laugh: '<circle cx="32" cy="32" r="25" fill="#f7c531"/><path d="M15 27q6-8 11 0M38 27q6-8 11 0" fill="none" stroke="#3a2604" stroke-width="4" stroke-linecap="round"/><path d="M16 35h32q-2 17-16 17T16 35z" fill="#3a2604"/>',
    tears: '<circle cx="32" cy="32" r="25" fill="#f7c531"/><path d="M16 28q6-7 11 0M37 28q6-7 11 0M21 41q11 9 22 0" fill="none" stroke="#3a2604" stroke-width="4" stroke-linecap="round"/><path d="M18 33c-9 12 5 16 5 7 0-3-3-5-5-7zM46 33c9 12-5 16-5 7 0-3 3-5 5-7z" fill="#2f7de1"/>',
    hug: '<circle cx="32" cy="27" r="19" fill="#f7c531"/><path d="M23 25q3-4 6 0M35 25q3-4 6 0M25 33q7 6 14 0" fill="none" stroke="#3a2604" stroke-width="3.5" stroke-linecap="round"/><path d="M8 36q4 20 24 18M56 36q-4 20-24 18" fill="none" stroke="#e8664f" stroke-width="10" stroke-linecap="round"/>'
  };
  var X = null, open = null; // helpers from app.js, and the letter on screen now
  function h() { return X.h.apply(null, arguments); }
  function fill(t, l) { return t.replace(/\{(\w+)\}/g, function (_, k) { return l[k] === undefined ? "" : l[k]; }); }
  function svg(k) { var s = h("span", { class: "ic", "aria-hidden": "true" }); s.innerHTML = '<svg viewBox="0 0 64 64">' + ICON[k] + "</svg>"; return s; }
  function sentList() { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch (e) { return []; } }
  function keep(list) { try { localStorage.setItem(STORE, JSON.stringify(list.slice(0, 100))); } catch (e) {} }
  function answer(r) {
    return r.json().catch(function () { return {}; }).then(function (j) {
      if (!r.ok) { var e = new Error(j.error || "Something went wrong. Please try again."); e.status = r.status; throw e; }
      return j;
    });
  }
  function offline() { throw new Error("You seem to be offline. Check your connection and try again."); }
  function api(body) { return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(answer, offline); }
  function linkOf(id, key) { return X.base() + "#/l/" + id + "." + key; }

  // ---------- Sound. The phone's own voice is never used: it sounds like a machine. Voices are always recordings. ----------
  var audio = null;
  // Gets the storyteller out of bed while the letter is being written, once per visit.
  var awake = false;
  function wakeTeller() {
    if (awake) return; awake = true; var left = 5;
    (function ask() { fetch(STORY, { method: "POST", headers: { "content-type": "application/json" }, body: '{"op":"wake"}' }).then(function (r) { if (r.status === 202 && left-- > 0) ask(); }).catch(function () { awake = false; }); })();
  }
  // The storyteller, line by line. A long part answers "more" (202) while it isn't finished, so ask again.
  function tell(text, lang, more) {
    var left = 20, slips = 2;
    return (function ask() {
      return fetch(STORY, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({ op: "speak", lang: lang, text: text }, more)) }).then(function (r) {
        if (r.status === 202 && left-- > 0) return ask();
        if (r.status >= 500 && r.status !== 503 && slips-- > 0) return new Promise(function (ok) { setTimeout(ok, 1500); }).then(ask);
        return r;
      });
    })().then(function (r) { if (r.status === 202) throw new Error("The story is taking too long. Try again, or choose another voice."); return r; }, offline);
  }
  function session(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} } // iPhone: loudspeaker, also with the silent switch on
  // iPhones only allow speech that starts inside the tap itself, never a moment later, and they mute web speech when the
  // silent switch is on unless real media has played. So: play a blink of silence, and speak right away.
  var blink = null;
  function wakeVoice() {
    session("playback");
    try { blink = blink || new Audio(); blink.src = SILENCE; blink.setAttribute("playsinline", ""); var p = blink.play(); if (p) p.catch(function () {}); } catch (e) {}
  }
  function chime(notes) { // little bells, so there's a sound even on phones without voices
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      notes.forEach(function (f, i) {
        var t = audio.currentTime + i * .13, o = audio.createOscillator(), g = audio.createGain();
        o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .7);
        o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + .75);
      });
    } catch (e) {}
  }
  var TUNE = [523, 659, 784, 659, 587, 698, 880, 698, 494, 587, 784, 587, 523, 659, 784, 1047], tuneAt = null;
  function music(play) { // a soft music-box loop for reels
    clearInterval(tuneAt); tuneAt = null; if (!play || !audio) return;
    var n = 0; tuneAt = setInterval(function () {
      if (audio.state !== "running") return;
      var t = audio.currentTime + .02, o = audio.createOscillator(), g = audio.createGain();
      o.type = "sine"; o.frequency.value = TUNE[n++ % TUNE.length]; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + .5);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + .55);
    }, 300);
  }
  function pieces(t) { // short sentences: phones stop talking in the middle of long ones
    var out = [];
    (t.match(/[^.!?…\n]+[.!?…]*|\S+/g) || []).forEach(function (s) {
      s = s.trim(); if (!s) return;
      while (s.length > 170) { var c = s.lastIndexOf(" ", 170); if (c < 40) c = 170; out.push(s.slice(0, c)); s = s.slice(c).trim(); }
      if (out.length && (out[out.length - 1] + s).length < 90) out[out.length - 1] += " " + s; else out.push(s);
    });
    return out;
  }
  // A long part is read a sentence or two at a time: the first words come soon, and one slow answer can't silence a whole story.
  function sentences(t) {
    var out = [];
    (t.match(/[^.!?…]+[.!?…]*["”»')]*\s*|[.!?…]+/g) || []).forEach(function (s) {
      s = s.trim();
      while (s.length > 230) { var c = Math.max(s.lastIndexOf(", ", 200), s.lastIndexOf("; ", 200)) + 1; if (c < 60) c = s.lastIndexOf(" ", 200); if (c < 60) c = 200; out.push(s.slice(0, c)); s = s.slice(c).trim(); }
      if (!s) return; if (out.length && ((out[out.length - 1] + s).length < 110 || !/[a-z0-9\u00c0-\uffff]/i.test(s))) out[out.length - 1] += " " + s; else out.push(s);
    });
    return out;
  }
  // The parts of a story with the rest that follows each: [text, milliseconds]. Longest after a title or a paragraph.
  function rests(t) {
    var out = [];
    String(t || "").split(/\n+/).forEach(function (p) { p = p.replace(/\s+/g, " ").trim(); if (!p) return; sentences(p).forEach(function (s) { out.push([s, 650]); }); out[out.length - 1][1] = 1250; });
    return out;
  }
  // Shows the lines one after another at reading pace, without a voice: [who, text]. Returns a stop function.
  function showLines(lines, each, done) {
    var q = [], dead = false, timer = null, i = 0;
    lines.forEach(function (l, n) { pieces(l[1]).forEach(function (p, k) { q.push({ who: l[0], text: p, line: n, first: !k }); }); });
    function next() {
      clearTimeout(timer); if (dead) return;
      var p = q[i++]; if (!p) { each(null); return done(); }
      if (p.first) each(p.who, lines[p.line][1]); else each(p.who);
      timer = setTimeout(next, 900 + p.text.split(/\s+/).length * 330);
    }
    timer = setTimeout(next, 0);
    return function () { dead = true; clearTimeout(timer); };
  }

  // ---------- Opening a letter ----------
  // l: the letter. media(name): promise of a blob URL. opts: { preview, onopen, onreact, onclose }
  function show(l, media, opts) {
    if (!opts.list) close();
    var w = Object.assign({}, W[l.lang] || W.en, opts.words), on = true, stop = null, at = -1, scenes = [], paused = false, clip = null, ended = false, before = document.activeElement;
    var root = h("div", { class: "lt lt-" + l.color, role: "dialog", "aria-modal": "true", lang: w.tag, "aria-label": fill(w.share.split("!")[0], l) });
    function t(k, more) { return fill(w[k], Object.assign({}, l, more)); }
    function bird(who) { return h("div", { class: "bird b-" + who }, X.img(who)); }
    var crew = { flit: bird("flit"), pip: bird("pip"), spark: bird("spark") };
    var words = h("p", { class: "words", "aria-hidden": "true" });
    var own = h("audio", { preload: "auto" }); // the sender's own voice; woken by the first tap so the phone lets it play later
    function hasOwn() { return !!(opts.lines || (l.said && l.said.length) || (l.rec && (l.rec.hello || l.rec.read)) || l.pages.some(function (p) { return p.say !== null && p.say !== undefined; })); }
    // live: the storyteller reads what has no recording, asked for while the letter is open. Always, unless the sender chose words only.
    var auto = l.reader !== "quiet", live = auto && !opts.list, told = {}, missed = 0, queued = false;
    function voiceOf(text) { // one lost sentence is tried again, and doesn't end the story
      function get() { return tell(text, l.lang).then(function (r) { return r.ok ? r.blob() : answer(r); }); }
      return told[text] || (told[text] = get().catch(function (e) { if (e.status === 429 || e.status === 503 || open !== self) throw e; return new Promise(function (ok) { setTimeout(ok, 1500); }).then(get); }).then(function (b) { missed = 0; return URL.createObjectURL(new Blob([b], { type: "audio/mpeg" })); })
        .catch(function (e) { delete told[text]; missed++; if (live && (e.status === 429 || e.status === 503 || missed > 2)) { live = false; label(); if (open === self) tip.textContent = w.tellNo; } throw e; }));
    }
    function ahead() { // gets the next lines ready, two at a time
      if (queued) return; queued = true;
      var list = show(l, media, { list: true, pages: opts.pages, words: opts.words }).slice(0, -4).filter(function (x) { return !cloned[x.t]; }), i = 0;
      list = list.reduce(function (all, x) { return all.concat(rests(x.p).map(function (s) { return s[0]; })); }, []);
      function one() { if (i < list.length && live && open === self) voiceOf(list[i++]).then(one, one); }
      one(); one();
    }
    function flat(x) { return String(x || "").replace(/\s+/g, " ").trim(); }
    var cloned = opts.lines || {}; (l.said || []).forEach(function (x, n) { if (x) cloned[x] = "a" + n; });
    function who1(who, text) { ["flit", "pip", "spark"].forEach(function (k) { crew[k].classList.toggle("on", k === who); }); if (text) words.textContent = text; }
    // Lines are [who, text] for the crew, or [who, text, "h0"] when the sender recorded that part.
    function talk(lines, done) {
      if (stop) stop();
      if (l.reader === "flit" || l.reader === "spark") lines = lines.map(function (x) { return x[0] === "pip" ? [l.reader].concat(x.slice(1)) : x; });
      lines = lines.map(function (x) { var f = flat(x[1]); return x[2] || !f ? x : cloned[f] ? [x[0], x[1], cloned[f]] : live ? [x[0], x[1], "~" + f] : x; });
      lines = lines.reduce(function (all, x) { return all.concat(x[2] && x[2].charAt(0) === "~" ? rests(x[1]).map(function (s) { return [x[0], s[0], "~" + s[0], s[1]]; }) : [x]); }, []);
      var dead = false, halt = null, n = 0;
      stop = function () { dead = true; if (halt) halt(); };
      (function step() {
        if (dead) return; if (n >= lines.length) { stop = null; who1(null); return done && done(); }
        if (lines[n][2] && on) return mine(lines[n++], step);
        var some = []; do some.push(lines[n++]); while (n < lines.length && !(lines[n][2] && on));
        halt = showLines(some, who1, step);
      })();
      function mine(x, next) {
        var moved = false, asked = x[2].charAt(0) === "~", wd = setTimeout(late, asked ? 150000 : 6000), soon = asked ? setTimeout(function () { tip.textContent = w.tellWait; }, 900) : 0;
        function late() { if (!moved && own.paused) wordsOnly(); }
        function calm() { clearTimeout(soon); if (tip.textContent === w.tellWait) tip.textContent = ""; }
        function end() { clearTimeout(wd); calm(); own.onended = own.onerror = null; own.pause(); root.classList.remove("hearing"); }
        function wordsOnly() { if (moved || dead) return; moved = true; end(); if (!x[1]) return next(); halt = showLines([x], who1, next); }
        halt = function () { moved = true; end(); };
        who1(x[0], x[1]);
        (asked ? voiceOf(x[2].slice(1)) : media(x[2])).then(function (u) {
          if (moved || dead) return;
          clearTimeout(wd); wd = setTimeout(late, 6000); calm(); root.classList.add("hearing");
          own.onended = function () { if (moved) return; moved = true; end(); setTimeout(function () { if (!dead) next(); }, x[3] || 350); };
          own.onerror = wordsOnly; own.src = u; var p = own.play(); if (p) p.catch(wordsOnly);
        }).catch(wordsOnly);
      }
    }
    function hush() { if (stop) stop(); stop = null; ["flit", "pip", "spark"].forEach(function (k) { crew[k].classList.remove("on"); }); }
    var voiceBtn = h("button", { type: "button", class: "lt-small", onclick: function () { if (hasOwn() || (auto && live)) on = !on; else { live = !live; if (live) { wakeVoice(); unlock(); ahead(); } } label(); if (at >= 0) scene(at); else if (root.classList.contains("up")) call(); } });
    function label() { var own1 = hasOwn() || (auto && live); voiceBtn.textContent = own1 ? (on ? w.voiceOn : w.voiceOff) : live ? w.aloudOff : w.aloud; voiceBtn.setAttribute("aria-pressed", String(own1 ? on : live)); }
    function unlock() { try { own.src = SILENCE; var p = own.play(); if (p) p.catch(function () {}); } catch (e) {} } // inside a tap, so the phone lets it play later
    label();
    var top = h("div", { class: "lt-top" }, voiceBtn, h("button", { type: "button", class: "lt-small", onclick: function () { close(); if (opts.onclose) opts.onclose(); } }, w.close));
    var body = h("div", { class: "lt-body" }), tip = h("p", { class: "lt-tip", role: "status" });
    root.append(top, tip, body);

    // 1. The first tap wakes the crew (phones only allow sound after a tap).
    var door = h("button", { type: "button", class: "lt-door", onclick: function () { wakeVoice(); if (hasOwn() || live) unlock(); chime([523, 659, 784, 1047]); envelope(); } },
      h("span", { class: "lt-crew" }, X.img("pip"), X.img("flit"), X.img("spark")), h("b", { text: w.mail }), h("span", { text: w.wake }));
    body.append(door);

    // 2. Flit calls their name with the envelope. The whole screen is the envelope button.
    var envBtn;
    function envelope() {
      root.classList.add("up");
      envBtn = h("button", { type: "button", class: "lt-envbtn", "aria-label": t("from") + " " + w.big, onclick: function () { if (!root.classList.contains("opening")) unseal(); } },
        h("span", { class: "env", "aria-hidden": "true" }, h("i", { class: "paper" }), h("i", { class: "pocket" }), h("i", { class: "flap" }), h("i", { class: "seal" }), h("i", { class: "stamp" }), h("em", { text: l.to })),
        h("span", { class: "press", text: w.big }));
      body.replaceChildren(h("div", { class: "lt-cast" }, crew.flit, crew.pip, crew.spark), words, envBtn);
      envBtn.focus({ preventScroll: true });
      call();
    }
    var nudge = null;
    function call() {
      clearTimeout(nudge);
      talk((l.rec && l.rec.hello ? [["flit", t("hi"), "h0"]] : [["flit", t("hi")], ["flit", t("from")]]).concat([["spark", w.ready]]), function () { nudge = setTimeout(function () { if (open === self && at < 0 && !root.classList.contains("opening")) talk([["flit", t("hi")], ["spark", w.press]]); }, 9000); });
    }
    function unseal() {
      clearTimeout(nudge); hush();
      root.classList.add("opening"); chime([392, 523, 659, 784, 1047, 1319]);
      if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
      if (clip && clip.src) { var p = clip.play(); if (p) p.then(function () { if (at < 0) clip.pause(); }, function () {}); } // lets the phone play it in a moment
      if (opts.onopen) opts.onopen();
      build();
      setTimeout(function () { if (open === self) stageUp(); }, 1500);
    }

    // 3. The letter itself, scene by scene, like a chronicle.
    if (l.video) {
      clip = h(l.template === "voice" ? "audio" : "video", { playsinline: true, preload: "auto" });
      clip.controls = l.template === "video";
      media("video").then(function (u) { clip.src = u; clip.dispatchEvent(new Event("ready")); }, function (e) { clip.failed = e.message; clip.dispatchEvent(new Event("ready")); });
      clip.addEventListener("ended", function () { if (open === self) go(1); });
    }
    function photo(n, alt) {
      var i = h("img", { alt: alt || "", class: "wait" });
      media("p" + n).then(function (u) { i.src = u; i.classList.remove("wait"); }, function () { i.remove(); });
      return i;
    }
    var pics = l.template === "album" || l.template === "reel";
    function add(cls, lines, kids, more) { scenes.push(Object.assign({ lines: lines, node: h("div", { class: "scene " + cls }, kids) }, more)); }
    function split(text) {
      var out = [];
      text.split(/\n+/).forEach(function (p) { p = p.trim(); if (!p) return; pieces(p).forEach(function (s) { var last = out[out.length - 1]; if (last && (last + s).length < 230) out[out.length - 1] += " " + s; else out.push(s); }); });
      return out;
    }
    function paperPages(text) { if (l.rec && l.rec.read) return add("s-paper", [["pip", "", "r0"]], [text ? h("p", { text: text }) : h("div", { class: "wave", "aria-hidden": "true" }, [1, 2, 3, 4, 5, 6, 7].map(function () { return h("i"); }))]); split(text).forEach(function (p) { add("s-paper", [["pip", p]], h("p", { text: p })); }); }
    function build() {
      scenes = [];
      var lead = l.template === "card" ? "" : t(l.template);
      if (l.template === "card") {
        var greetText = l.greeting || fill(w.greet[l.scene], l);
        add("s-card", [], [], { card: true, min: window.HomfettiCards.ms, fresh: function () { this.node.replaceChildren(window.HomfettiCards.build(X.h, X.img, l.scene, greetText, function (hit) { chime(hit ? [1047, 1319, 1568] : [784]); })); }, lines: w.tale[l.scene].map(function (z) { return ["pip", z]; }).concat([["flit", greetText]]) });
        if (l.message || (l.rec && l.rec.read)) paperPages(l.message);
      } else if (l.template === "classic") paperPages(l.message);
      else {
        if (l.template === "chronicle") {
          var face = (l.pages.filter(function (p) { return p.spot; })[0] || {}).spot, name1 = l.book || lead;
          add("s-cover", [["pip", l.book ? l.book + ". " + t("storyOf") : lead]], [window.HomfettiCards.place(face || "night"), h("div", { class: "cv" }, h("h2", { text: name1 }), h("p", { text: t("storyOf") }))], { gap: 1500 });
        } else add("s-title", [["pip", lead]], [h("small", { text: l.from }), h("h2", { text: lead })]);
        if (clip) add("s-clip", [], [l.template === "voice" ? h("div", { class: "wave", "aria-hidden": "true" }, [1, 2, 3, 4, 5, 6, 7].map(function () { return h("i"); })) : null, clip,
          h("button", { type: "button", class: "lt-play", onclick: function () { playClip(); } }, w.tapPlay)], { clip: true });
        if (opts.pages) opts.pages({ add: add, photo: photo, chime: chime, pop: pop, next: function () { go(1); }, talk: function (lines) { talk(lines); }, h: X.h, img: X.img }); // a celebration book brings its own pages
        else l.pages.forEach(function (p, i) {
          function sayOf(q) { return q.say === null || q.say === undefined ? [] : ["s" + q.say]; }
          var name = pics ? (w.memories ? w.memories[i % w.memories.length] : t("memory", { n: i + 1 })) : t("chapter", { n: i + 1 }); // warm words, not "Memory 1, Memory 2"
          if (l.template === "reel") {
            return add("s-reel", [["pip", p.text || name].concat(sayOf(p))], [p.photo === null ? null : photo(p.photo, p.text || name), p.text || p.when ? h("div", { class: "cap" }, p.when ? h("small", { text: p.when }) : null, p.text ? h("p", { text: p.text }) : null) : null], { gap: 900 });
          }
          var head = p.title, said = [];
          said.push(["pip", (l.book ? "" : (/[.?!]$/.test(name) ? name + " " : name + ". ")) + (l.book ? [p.title] : [p.when, p.place, p.title]).filter(Boolean).join(". ")]);
          if (sayOf(p).length) said = [["pip", p.text || name].concat(sayOf(p))];
          else if (p.text) said.push([l.template === "album" ? "flit" : "pip", p.text]);
          add(l.template === "album" ? "s-photo" : "s-chapter", said, [
            l.template === "chronicle" ? h("small", { text: (l.book ? [p.place, p.when] : [name, p.when, p.place]).filter(Boolean).join(" · ") }) : null,
            head && l.template === "chronicle" ? h("h2", { text: head }) : null,
            l.template === "album" ? h("h2", { class: "mem-h", text: name }) : null,
            p.photo !== null && p.photo !== undefined ? h("figure", null, photo(p.photo, p.text || p.title), l.template === "album" && (p.when || p.title) ? h("figcaption", { text: [p.title, p.when].filter(Boolean).join(" · ") }) : null) : null,
            l.template === "chronicle" && (p.photo === null || p.photo === undefined) && p.spot ? window.HomfettiCards.place(p.spot) : null,
            p.text ? h("p", { class: "tx", text: p.text }) : null, l.book ? h("b", { class: "pg", "aria-hidden": "true", text: i + 1 }) : null]);
        });
        if (l.message || (l.rec && l.rec.read)) paperPages(l.message);
      }
      add("s-end", [["pip", t("love")], ["spark", w.feel]], [h("h2", { text: t("love") }), h("p", { text: w.feel }),
        h("div", { class: "feels" }, ["love", "laugh", "tears", "hug"].map(function (k) {
          return h("button", { type: "button", class: "feel", onclick: function (e) { react(k, e.currentTarget); } }, svg(k), w[k === "love" ? "love_" : k]);
        })),
        h("div", { class: "row lt-after" },
          h("button", { type: "button", class: "btn sm", onclick: function () { scene(0); } }, w.once),
          opts.preview ? null : opts.after ? h("a", { class: "btn sm", href: opts.after }, w.reply) : h("a", { class: "btn sm", href: "#/letters", onclick: function () { X.replyTo = l.from; } }, w.reply))], { last: true });
    }
    function react(k, b) {
      chime([784, 988, 1319]); pop();
      [].forEach.call(b.parentNode.children, function (c) { c.classList.toggle("on", c === b); c.setAttribute("aria-pressed", String(c === b)); });
      talk([["spark", w[k === "love" ? "love_" : k] + ". " + t("thanks")]]);
      if (opts.onreact) opts.onreact(k);
    }
    function pop() {
      var c = ["#f5ba45", "#e8664f", "#7b5cc4", "#2a9d8f"], box = h("div", { class: "lt-pop", "aria-hidden": "true" });
      for (var i = 0; i < 46; i++) box.appendChild(h("i", { style: "left:" + Math.random() * 100 + "%;background:" + c[i % 4] + ";animation-delay:" + Math.random() * .8 + "s" }));
      root.appendChild(box); setTimeout(function () { box.remove(); }, 4500);
    }
    var dots = h("div", { class: "lt-dots", "aria-hidden": "true" }), holder = h("div", { class: "lt-scene" }), bar, pauseBtn, wait = null;
    function stageUp() {
      root.classList.add("telling");
      dots.replaceChildren.apply(dots, scenes.map(function () { return h("i"); }));
      pauseBtn = h("button", { type: "button", class: "lt-ctl", onclick: function () { paused = !paused; ctl(); if (paused) { music(false); hush(); clearTimeout(wait); if (clip) clip.pause(); } else scene(at, true); } });
      bar = h("div", { class: "lt-bar" },
        h("button", { type: "button", class: "lt-ctl", onclick: function () { go(-1); } }, w.back), pauseBtn,
        h("button", { type: "button", class: "lt-ctl", onclick: function () { paused = false; scene(at); } }, w.again),
        h("button", { type: "button", class: "lt-ctl main", onclick: function () { go(1); } }, w.next));
      body.replaceChildren(dots, h("div", { class: "lt-cast" }, crew.flit, crew.pip, crew.spark), holder, bar);
      pop(); scene(0);
    }
    function ctl() { pauseBtn.textContent = paused ? w.play : w.pause; root.classList.toggle("paused", paused); if (paused && tuneOn) { window.HomfettiCards.music(audio); tuneOn = false; } }
    function go(d) { var n = Math.max(0, Math.min(scenes.length - 1, at + d)); if (n !== at) { paused = false; scene(n); } }
    var swap = null;
    function scene(n, resume) {
      var s = scenes[n]; if (!s) return;
      hush(); clearTimeout(wait); at = n; if (!resume) paused = false; ctl();
      if (clip) { clip.pause(); if (!resume && s.clip) try { clip.currentTime = 0; } catch (e) {} }
      // The old page fades away before the new one comes, and the voice waits until it's there.
      clearTimeout(swap); var was = holder.firstChild, fresh = was !== s.node, calm = fresh && was && !s.clip && !s.card;
      function put() { s.node.classList.remove("leaving"); holder.replaceChildren(s.node); holder.scrollTop = 0; }
      if (calm) { was.classList.add("leaving"); swap = setTimeout(put, 560); } else if (fresh) put();
      [].forEach.call(dots.children, function (d, i) { d.classList.toggle("on", i <= n); });
      root.classList.toggle("last", !!s.last); if (s.last && !ended) { ended = true; pop(); }
      root.classList.toggle("reel", l.template === "reel" && /s-reel/.test(s.node.className)); if (l.template !== "card") { if (l.template === "reel" && l.tune) { var rt = l.tune !== "none" && on && !s.last; if (rt !== tuneOn) { window.HomfettiCards.music(audio, rt ? l.tune : "", .35); tuneOn = rt; } } else music(l.template === "reel" && on && !s.last); }
      root.classList.toggle("carding", !!s.card);
      if (l.template === "card") { if (!resume && s.card) s.fresh(); if (!resume || !tuneOn) { if (on) { if (s.card || !tuneOn) (l.tune === "none" ? window.HomfettiCards.music(audio) : window.HomfettiCards.music(audio, l.tune || window.HomfettiCards.sceneTune[l.scene] || l.scene, s.card ? .55 : .3)); tuneOn = true; } else { window.HomfettiCards.music(audio); tuneOn = false; } } }
      // Letters without a voice get the soft music they were promised; it steps aside for a recorded part.
      if (/^(classic|album|chronicle)$/.test(l.template)) {
        var tells = live || l.reader === "story" || (l.reader === "own" && Object.keys(cloned).length > 0), soft = on && !s.lines.some(function (x) { return (x[2] && l.reader !== "story") || (!tells && cloned[flat(x[1])]); });
        if (soft !== tuneOn) { window.HomfettiCards.music(audio, soft ? (l.template === "chronicle" ? "film" : l.template === "album" && l.tune ? (l.tune === "none" ? "" : l.tune) : "garden") : "", l.template === "chronicle" ? (tells ? .32 : .6) : tells ? .13 : .4); tuneOn = soft; }
      }
      drift(s, resume);
      if (s.card) return card(s, resume);
      if (s.clip) return playClip();
      wait = setTimeout(function () { if (open !== self) return; talk(s.lines, function () { if (!s.last && !s.stay) wait = setTimeout(function () { if (open === self && !paused) go(1); }, on ? s.gap || 2000 : 2200); }); }, calm ? 1500 : fresh ? 700 : 0);
    }
    // A page taller than the screen moves down by itself while it's read, until someone moves it with a finger or the wheel.
    var driftT = null;
    function drift(s, resume) {
      clearInterval(driftT); if (paused) return;
      var pos = resume ? holder.scrollTop : 0, begin = Date.now() + (resume ? 0 : 2500), before1 = null;
      driftT = setInterval(function () {
        if (open !== self || scenes[at] !== s || paused) return clearInterval(driftT);
        if (Date.now() < begin) return;
        var over = holder.scrollHeight - holder.clientHeight; if (over < 4) return;
        if (before1 !== null && Math.abs(holder.scrollTop - before1) > 3) return clearInterval(driftT);
        var chars = s.node.textContent.length;
        pos = Math.min(over, pos + Math.max(.6, over / Math.max(40, chars * 45 / 50 * .7))); holder.scrollTop = pos; before1 = holder.scrollTop;
        if (pos >= over) clearInterval(driftT);
      }, 50);
    }
    // The scene sets the pace: the crew's words arrive with the picture, and the page turns when it has finished.
    var cardT = 0, cardI = 0, tuneOn = false, CUES = [2500, 7000, 14500, 22500];
    function card(s, resume) {
      if (!resume) { cardT = 0; cardI = 0; }
      var last = Date.now();
      clearInterval(card.t); card.t = setInterval(function () {
        if (open !== self || scenes[at] !== s || paused) { clearInterval(card.t); return; }
        cardT += Date.now() - last; last = Date.now();
        if (cardI < s.lines.length && cardT >= CUES[cardI] && !stop) talk([s.lines[cardI++]]);
        if (cardT >= s.min && !stop) { clearInterval(card.t); go(1); }
      }, 200);
    }
    function playClip() {
      var n = scenes[at].node, b = n.querySelector(".lt-play");
      if (!clip.src && !clip.failed) { b.disabled = true; b.textContent = w.wait; b.hidden = false; clip.addEventListener("ready", function () { b.disabled = false; b.textContent = w.tapPlay; if (open === self && scenes[at].clip && !paused) playClip(); }, { once: true }); return; }
      if (clip.failed) { b.textContent = clip.failed; b.disabled = true; return; }
      var p = clip.play(); b.hidden = true;
      if (p) p.catch(function () { b.hidden = false; });
    }
    if (clip) clip.addEventListener("play", function () { root.classList.add("playing"); }), clip.addEventListener("pause", function () { root.classList.remove("playing"); });

    if (opts.list) { // not shown: only collects who says what, so real voices can be made for each line
      build(); var all = [["flit", t("hi")], ["flit", t("from")], ["spark", w.ready], ["spark", w.press]], seen = {};
      if (l.rec && l.rec.hello) all.splice(0, 2, ["flit", t("hi")]);
      scenes.forEach(function (q) { q.lines.forEach(function (x) { if (!x[2] && x[1]) all.push(x); }); });
      ["love_", "laugh", "tears", "hug"].forEach(function (k) { all.push(["spark", w[k] + ". " + t("thanks")]); });
      return all.map(function (x) {
        var who = x[0] === "pip" && (l.reader === "flit" || l.reader === "spark") ? l.reader : x[0];
        return { t: flat(x[1]), p: x[1], as: /^(woman|man|story|me)$/.test(l.reader) ? l.reader : who };
      }).filter(function (x) { return x.t && !seen[x.t] && (seen[x.t] = 1); });
    }
    function keys(e) {
      if (e.key === "Escape") { close(); if (opts.onclose) opts.onclose(); }
      if (at < 0) return;
      if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
    }
    document.addEventListener("keydown", keys);
    function hide() { if (document.hidden && at >= 0 && !paused) { paused = true; ctl(); music(false); hush(); clearTimeout(wait); if (clip) clip.pause(); } }
    document.addEventListener("visibilitychange", hide);
    var self = { end: function () { music(false); clearInterval(card.t); clearInterval(driftT); clearTimeout(swap); if (audio) window.HomfettiCards.music(audio); hush(); clearTimeout(nudge); clearTimeout(wait); if (clip) clip.pause(); document.removeEventListener("keydown", keys); document.removeEventListener("visibilitychange", hide); root.remove(); document.documentElement.classList.remove("lt-lock"); if (before && before.isConnected) before.focus({ preventScroll: true }); } };
    open = self; if (live) ahead();
    document.documentElement.classList.add("lt-lock"); document.body.append(root);
    door.focus({ preventScroll: true });
  }
  // ---------- A Voice from Home: the same letter, for someone who'd rather just listen ----------
  var EZ = {
    en: { from: "From {from}", play: "Play", pause: "Pause", start: "Start again", slow: "Slower", norm: "Normal speed", words: "Show the words", noWords: "Hide the words", hug: "Send a hug back", sent: "Your hug is on its way to {from}.", wait: "One moment...", close: "Close", softer: "Quieter", louder: "Louder" },
    es: { from: "De {from}", play: "Escuchar", pause: "Pausa", start: "Desde el principio", slow: "Más despacio", norm: "Velocidad normal", words: "Ver las palabras", noWords: "Ocultar las palabras", hug: "Mandar un abrazo", sent: "Tu abrazo va en camino a {from}.", wait: "Un momento...", close: "Cerrar", softer: "Más bajo", louder: "Más alto" },
    fr: { from: "De {from}", play: "Écouter", pause: "Pause", start: "Recommencer", slow: "Plus lentement", norm: "Vitesse normale", words: "Voir les mots", noWords: "Cacher les mots", hug: "Envoyer un câlin", sent: "Ton câlin est en route vers {from}.", wait: "Un moment...", close: "Fermer", softer: "Moins fort", louder: "Plus fort" }
  };
  function easy(l, media, opts) {
    close(); opts = opts || {};
    function flat(x) { return String(x || "").replace(/\s+/g, " ").trim(); }
    var w = W[l.lang] || W.en, z = EZ[l.lang] || EZ.en, list = [], at = 0, playing = false, turn = 0, rate = 1, begun = false, fresh = true, timer = 0, said = {}, shown = null, before = document.activeElement;
    (l.said || []).forEach(function (x, n) { if (x) said[x] = "a" + n; });
    function put(text, rec, rest) { list.push({ text: text || "", rec: rec || said[flat(text)] || "", photo: shown, rest: rest }); }
    function read(t) {
      if (said[flat(t)]) return put(t);
      var o = []; (t || "").split(/\n+/).forEach(function (p) { p = p.trim(); if (p) pieces(p).forEach(function (s) { var last = o[o.length - 1]; if (last && (last + s).length < 230) o[o.length - 1] += " " + s; else o.push(s); }); });
      if (o.length && o.every(function (s) { return said[flat(s)]; })) return o.forEach(function (s) { put(s); }); // recorded when it was sent, page by page
      rests(t).forEach(function (s) { put(s[0], "", s[1]); }); }
    if (l.rec && l.rec.hello) put(fill(w.hi, l), "h0"); else { put(fill(w.hi, l)); put(fill(w.from, l)); }
    if (l.video) list.push({ text: "", clip: true });
    l.pages.forEach(function (p) { if (p.photo !== null && p.photo !== undefined) shown = p.photo; var own = p.say === null || p.say === undefined ? "" : "s" + p.say, head = [p.when, p.place, p.title].filter(Boolean).join(". "); if (own) return put(p.text || p.title, own); if (l.template === "chronicle" && head && p.text) { var was = Object.keys(said).filter(function (x) { return x.slice(-head.length) === flat(head); })[0]; put(head, was && said[was], 1250); } read(p.text || p.title); });
    if (l.rec && l.rec.read) put(l.message, "r0"); else read(l.message);
    put(fill(w.love, l)); list = list.filter(function (x) { return x.text || x.rec || x.clip; });
    var a = h("audio", { preload: "auto" }), film = l.template === "video" ? h("video", { playsinline: true, preload: "auto", class: "ez-film", hidden: true }) : null, pic = h("div", { class: "ez-pic" }), words = h("p", { class: "ez-words" }), note = h("p", { class: "ez-note", role: "status" }), icon = h("span", { "aria-hidden": "true" }), lab = h("b");
    var big = h("button", { type: "button", class: "ez-play", onclick: function () { if (playing) pause(); else start(); } }, icon, lab);
    var again = h("button", { type: "button", onclick: function () { at = 0; fresh = true; stopAll(); start(); } }, z.start);
    var slow = h("button", { type: "button", onclick: function () { rate = rate === 1 ? 0.8 : 1; slow.textContent = rate === 1 ? z.slow : z.norm; [a, film].forEach(function (m) { if (m) m.playbackRate = rate; }); } }, z.slow);
    var txt = h("button", { type: "button", onclick: function () { words.hidden = !words.hidden; txt.textContent = words.hidden ? z.words : z.noWords; } }, z.noWords);
    a.volume = .5; var vol = 1, turns = a.volume === .5; a.volume = 1; // iPhones only change volume with their side buttons
    function louder(d, name) { return turns ? h("button", { type: "button", onclick: function () { vol = Math.max(.2, Math.min(1, vol + d)); [a, film].forEach(function (m) { if (m) m.volume = vol; }); } }, name) : null; }
    var hug = h("button", { type: "button", class: "ez-hug", hidden: true, onclick: function () { hug.hidden = true; note.textContent = fill(z.sent, l); if (opts.onreact) opts.onreact("hug"); } }, svg("hug"), z.hug);
    var root = h("div", { class: "ez", role: "dialog", "aria-modal": "true", lang: w.tag, "aria-label": fill(z.from, l) },
      h("div", { class: "ez-top" }, h("h1", { text: fill(z.from, l) }), h("button", { type: "button", class: "ez-close", onclick: function () { close(); if (opts.onclose) opts.onclose(); } }, z.close)),
      h("div", { class: "ez-mid" }, pic, film, words, note), h("div", { class: "ez-bar" }, hug, big, h("div", { class: "ez-row" }, again, slow, txt), turns ? h("div", { class: "ez-row two" }, louder(-.2, z.softer), louder(.2, z.louder)) : null));
    function face() { icon.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + (playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 3.5v17l14-8.5z") + '"/></svg>'; lab.textContent = playing ? z.pause : z.play; }
    function stopAll() { clearTimeout(timer); a.pause(); if (film) film.pause(); }
    function pause() { playing = false; turn++; stopAll(); face(); }
    function start() {
      if (!begun) { begun = true; try { a.src = SILENCE; var p = a.play(); if (p) p.catch(function () {}); } catch (e) {} if (opts.onopen) opts.onopen(); } // inside the tap, so the phone lets it play
      if (at >= list.length) { at = 0; fresh = true; }
      hug.hidden = true; note.textContent = ""; playing = true; turn++; face(); step();
    }
    function look(x) {
      words.textContent = x.text; if (film) film.hidden = !x.clip; pic.hidden = !!(x.clip && film); if (x.clip) { if (!film) pic.replaceChildren(X.img("pip")); return; }
      if (x.photo === null) return pic.replaceChildren(X.img("pip"));
      if (pic.dataset.n === String(x.photo)) return; pic.dataset.n = String(x.photo); var i = h("img", { alt: "", class: "ez-photo" }); pic.replaceChildren(i); media("p" + x.photo).then(function (u) { i.src = u; }, function () { i.remove(); });
    }
    // The next part is asked for while this one plays, so a rest is never longer than it should be.
    function ready(x) { return x.got || (x.got = tell(flat(x.text), l.lang, { calm: true }).then(function (r) { return r.ok ? r.blob() : answer(r); }).catch(function (e) { x.got = null; throw e; })); }
    function step() {
      var me = turn, x = list[at];
      if (!x) { playing = false; face(); hug.hidden = !opts.onreact; return; }
      look(x); var m = x.clip && film ? film : a;
      function next() { if (me !== turn) return; m.onended = m.onerror = null; at++; fresh = true; timer = setTimeout(function () { if (me === turn) step(); }, x.rest || 700); }
      function quiet() { if (me !== turn) return; note.textContent = ""; if (x.text) words.hidden = false, txt.textContent = z.noWords; timer = setTimeout(next, 1200 + x.text.split(/\s+/).length * 420); } // no sound: the words stay long enough to read
      function go() { if (me !== turn) return; note.textContent = ""; fresh = false; m.playbackRate = rate; m.onended = next; m.onerror = quiet; var p = m.play(); if (p) p.catch(function (e) { if (me !== turn) return; if (e && e.name === "NotAllowedError") pause(); else quiet(); }); }
      if (!fresh && m.dataset.at === String(at)) return go(); // after a pause, from the same place
      var soon = setTimeout(function () { if (me === turn) note.textContent = z.wait; }, 700);
      (x.clip ? media("video") : x.rec ? media(x.rec) : ready(x).then(function (b) { return URL.createObjectURL(new Blob([b], { type: "audio/mpeg" })); }))
        .then(function (u) { clearTimeout(soon); if (me !== turn) return; var up = list[at + 1]; if (up && up.text && !up.rec && !up.clip) ready(up).catch(function () {}); m.src = u; m.dataset.at = String(at); go(); }, function (e) { clearTimeout(soon); if (me === turn && !x.lost && !x.clip && !x.rec && e.status !== 429 && e.status !== 503) { x.lost = true; note.textContent = z.wait; timer = setTimeout(function () { if (me === turn) step(); }, 1500); } else quiet(); });
    }
    function keys(e) { if (e.key === "Escape") close(); }
    function hide() { if (document.hidden && playing) pause(); }
    document.addEventListener("keydown", keys); document.addEventListener("visibilitychange", hide);
    open = { end: function () { turn++; stopAll(); document.removeEventListener("keydown", keys); document.removeEventListener("visibilitychange", hide); root.remove(); document.documentElement.classList.remove("lt-lock"); if (before && before.isConnected) before.focus({ preventScroll: true }); } };
    face(); look(list[0] || { text: "", photo: null }); document.documentElement.classList.add("lt-lock"); document.body.append(root); big.focus({ preventScroll: true });
  }
  function close() { if (open) { var o = open; open = null; o.end(); } }

  function receive(code) {
    var p = String(code || "").split("."), id = p[0], key = p[1], mine = sentList().some(function (s) { return s.id === id; });
    X.title("A letter for you");
    X.render(h("div", { class: "spin" }, X.img("flit"), h("p", { role: "status", text: "Flit is bringing your letter..." })));
    api({ op: "open", id: id, key: key }).then(function (r) {
      if (location.hash.indexOf(id) < 0) return;
      var l = r.letter, got = {};
      function part(name) { return fetch(API + "?id=" + id + "&part=" + name, { headers: { "x-letter-key": key } }).then(function (q) { if (!q.ok) return answer(q); return q.blob(); }, offline); }
      function media(name) {
        if (!got[name]) got[name] = (name === "video"
          ? Promise.all(Array.from({ length: l.video.parts }, function (_, i) { return part("v" + i); })).then(function (b) { return new Blob(b, { type: l.video.type === "video/quicktime" ? "video/mp4" : l.video.type }); })
          : part(name).then(function (b) { return name[0] === "p" ? new Blob([b], { type: "image/jpeg" }) : name[0] === "a" ? new Blob([b], { type: "audio/mpeg" }) : new Blob([b], { type: l.rec.type }); })).then(function (b) { return URL.createObjectURL(b); });
        return got[name];
      }
      (l.said || []).forEach(function (x, n) { if (x) media("a" + n).catch(function () {}); });
      if (l.rec.hello) media("h0").catch(function () {});
      if (l.rec.read) media("r0").catch(function () {});
      l.pages.forEach(function (q) { if (q.photo !== null) media("p" + q.photo).catch(function () {}); if (q.say !== null && q.say !== undefined) media("s" + q.say).catch(function () {}); });
      X.render(h("div", { class: "wrap pad narrow stack" }, h("h1", { text: "Letter for " + l.to }), h("div", { class: "row" }, h("button", { type: "button", class: "btn spark", onclick: run }, "Open it again"), h("a", { class: "btn ghost", href: "#/letters" }, "Send a letter")),
        h("p", { class: "small muted" }, "Something wrong with this letter? ", h("a", { href: "https://hommely.co/contact" }, "Tell us"), ".")));
      function run() { (l.easy ? easy : show)(l, media, { onopen: function () { if (!mine) api({ op: "opened", id: id, key: key }).catch(function () {}); }, onreact: function (k) { if (!mine) api({ op: "react", id: id, key: key, kind: k }).catch(function () {}); } }); }
      run();
    }).catch(function (e) {
      X.render(h("div", { class: "wrap pad narrow stack" }, h("h1", { text: "This letter can't be opened" }), X.say("flit", e.message), h("div", { class: "row" }, h("a", { class: "btn spark", href: "#/letters" }, "Send a letter"))));
    });
  }

  // ---------- The letters page ----------
  function shelf(x) {
    X = x;
    return h("div", { class: "gshelf lshelf" }, KINDS.map(function (k) {
      return h("a", { class: "gcard", href: "#/letter/" + k, style: "--g:" + INFO[k].c }, h("span", { class: "mini mini-" + k, "aria-hidden": "true" }, h("i"), h("i"), h("i")), h("div", null, h("b", { text: INFO[k].name }), h("span", { text: INFO[k].blurb })), h("em", { text: "Choose" }));
    }));
  }
  function letters() {
    X.title("Letters");
    var list = sentList(), box = h("div", { class: "stack" });
    var FEEL = { love: "loves it", laugh: "laughed a lot", tears: "cried happy tears", hug: "sent you a big hug" };
    function rows(st) {
      box.replaceChildren(); if (!list.length) return;
      box.append(h("h2", { text: "My letters" }), h("ul", { class: "people" }, list.map(function (s) {
        var q = st && st[s.id], state = !st ? "Checking..." : !q || q.gone ? "No longer available" : q.reaction ? s.to + " " + FEEL[q.reaction] : q.opened ? "Opened on " + new Date(q.opened).toLocaleDateString("en", { month: "long", day: "numeric" }) : "Not opened yet";
        var sure = false;
        return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: "For " + s.to }), h("div", { class: "small muted", text: INFO[s.template].name + " · " + state })),
          h("div", { class: "row end" }, q && q.gone ? null : h("button", { type: "button", class: "btn sm", onclick: function () { X.copy(linkOf(s.id, s.key), "Link copied!"); } }, "Copy link"),
            q && q.gone ? null : h("button", { type: "button", class: "btn sm ghost", onclick: function (e) { var li = e.currentTarget.closest("li"); if (li.querySelector(".mailbox")) return; var b = emailBox(s, s.to, "en"); b.classList.add("mailbox"); li.append(b); } }, "Email"),
            h("button", { type: "button", class: "btn sm ghost", onclick: function (e) {
              if (!sure && !(q && q.gone)) { sure = true; e.currentTarget.textContent = "Delete for both?"; return; }
              api({ op: "delete", id: s.id, owner: s.owner }).catch(function (x) { if (x.status !== 404) { X.toast(x.message); throw x; } }).then(function () { X.letterGone(s.id); list = list.filter(function (z) { return z.id !== s.id; }); keep(list); rows(st); }, function () {});
            } }, q && q.gone ? "Remove" : "Delete")));
      })));
    }
    X.render(h("div", { class: "wrap pad stack" }, h("h1", { text: X.replyTo ? "Send a letter to " + X.replyTo : "Send a letter" }),
      box, X.say("flit", "I'll fly it over with their name on it, and Spark brings back how they felt. Record your voice and nobody needs to know how to read. Pick a letter:"), shelf(X), X.signinHint()));
    box.before(h("div", { class: "doors sy-doors" }, storyDoor(), h("a", { class: "bigdoor", href: "#/say", style: "--d:var(--teal-d)" }, X.img("pip"), h("b", { text: "Help me say something" }), h("span", { text: "You feel it. I help you find the words." })), h("a", { class: "bigdoor", href: "#/voice-from-home", style: "--d:#7a3b12" }, X.img("flit"), h("b", { text: "A Voice from Home" }), h("span", { text: "One large Play button, and your own voice." })))); rows();
    if (list.length) api({ op: "status", letters: list.map(function (s) { return { id: s.id, owner: s.owner }; }) }).then(function (r) { rows(r.letters); }, function () { rows({}); });
  }

  // ---------- Writing one ----------
  function shrink(file, most) { // photos become a light JPEG, without the hidden location data
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onerror = function () { URL.revokeObjectURL(u); no(new Error("That photo can't be opened. Try another one.")); };
      i.onload = function () {
        var max = most || 1500, q = .84;
        (function go() {
          var k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas");
          c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
          var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
          c.toBlob(function (b) { if (!b) return no(new Error("That photo can't be used.")); if (b.size > 1200000 && max > 700) { max *= .8; q -= .06; return go(); } URL.revokeObjectURL(u); ok(b); }, "image/jpeg", q);
        })();
      };
      i.src = u;
    });
  }
  var SILENCE = (function () { // a tenth of a second of nothing, to wake the player on the first tap
    var n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer), put = function (o, t) { for (var i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
    put(0, "RIFF"); v.setUint32(4, 36 + n, true); put(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); put(36, "data"); v.setUint32(40, n, true);
    for (var i = 44; i < b.length; i++) b[i] = 128;
    return "data:audio/wav;base64," + btoa(String.fromCharCode.apply(null, b));
  })();
  function clean(type, voice) { type = (type || "").split(";")[0]; return type || (voice ? "audio/mp4" : "video/mp4"); }

  // Small envelopes to choose from, drawn with the same pieces as the real one. Celebration Books use it too.
  function envelopes(name, opts, get, set) {
    var box = h("div", { class: "env-pick", role: "group", "aria-label": name });
    Object.keys(opts).forEach(function (k) {
      box.append(h("button", { type: "button", "aria-pressed": String(get() === k), onclick: function (e) { set(k); [].forEach.call(box.children, function (b) { b.setAttribute("aria-pressed", String(b === e.currentTarget)); }); } },
        h("span", { class: "env-mini lt-" + k, "aria-hidden": "true" }, h("span", { class: "env" }, h("i", { class: "pocket" }), h("i", { class: "flap" }), h("i", { class: "seal" }), h("i", { class: "stamp" }))), h("span", { text: opts[k] })));
    });
    return h("div", { class: "stack", style: "gap:8px" }, h("b", { text: name }), box);
  }
  function write(kind) {
    if (!INFO[kind]) return X.go("#/letters");
    var i = INFO[kind], old = {}; try { old = JSON.parse(localStorage.getItem(DRAFT)) || {}; } catch (e) {}
    var d = { to: X.replyTo || old.to || "", from: old.from || "", lang: old.lang || (W[(navigator.language || "en").slice(0, 2)] ? navigator.language.slice(0, 2) : "en"), color: old.color || (kind === "chronicle" ? "night" : "rose"), message: old.kind === kind ? old.message || "" : "", pages: [], clip: null, hello: null, read: null, reader: "own", picked: !!old.picked, scene: old.scene || "winter", tune: old.kind === kind ? old.tune || "" : "", greeting: old.kind === "card" && old.greeting || "" };
    X.replyTo = null; d.easy = X.easy !== undefined ? X.easy : old.kind === kind && !!old.easy; X.easy = undefined;
    var made = kind === "chronicle" && X.made || null; X.made = null; d.book = old.kind === kind && old.book || "";
    if (made) Object.assign(d, { to: made.to, from: made.from, lang: made.lang, book: made.book, message: made.last, color: made.color || d.color, reader: "story" });
    if (kind === "chronicle") d.pages = (old.kind === kind && old.pages && old.pages.length ? old.pages : [{}, {}, {}]).map(function (p) { return { title: p.title || "", when: p.when || "", text: p.text || "", place: p.place || "", spot: p.spot || "", intro: p.intro || "", blob: null }; });
    if (made) d.pages = made.pages;
    d.begin = old.kind === kind && old.begin || {};
    d.rec = {};
    var err = h("p", { class: "err", role: "alert" }), f = {}, mic = null;
    X.title(i.name);
    function remember() { try { localStorage.setItem(DRAFT, JSON.stringify({ kind: kind, to: d.to, from: d.from, lang: d.lang, color: d.color, message: d.message, scene: d.scene, tune: d.tune, reader: d.reader, picked: d.picked, greeting: d.greeting, pages: d.pages.map(function (p) { return { title: p.title, when: p.when, text: p.text, place: p.place, spot: p.spot, intro: p.intro }; }), begin: d.begin, book: d.book, easy: d.easy })); } catch (e) {} }
    function bind(key, attrs, tag) { return h(tag || "input", Object.assign({ oninput: function (e) { d[key] = e.target.value; remember(); } }, attrs)); }
    function chips(name, opts, key) {
      var box = h("div", { class: "typepick", role: "group", "aria-label": name });
      (function draw() { box.replaceChildren.apply(box, Object.keys(opts).map(function (k) { return h("button", { type: "button", class: "chip", "aria-pressed": String(d[key] === k), onclick: function () { d[key] = k; remember(); draw(); } }, opts[k]); })); })();
      return h("div", { class: "stack", style: "gap:8px" }, h("b", { text: name }), box);
    }
    function tunePick() { // the sender chooses the music; Listen plays a few seconds of it
      var T = window.HomfettiCards.tunes, ear = null, box = h("div", { class: "typepick", role: "group", "aria-label": "Music" }), lb;
      function cur() { return d.tune || (kind === "card" ? (window.HomfettiCards.sceneTune[d.scene] || d.scene) : "hommely"); }
      function stop() { if (ear) { window.HomfettiCards.music(ear); } if (lb) lb.textContent = "Listen"; playingTune = false; }
      var playingTune = false;
      (function draw() { box.replaceChildren.apply(box, Object.keys(T).map(function (k) { return h("button", { type: "button", class: "chip", "aria-pressed": String(cur() === k), onclick: function () { d.tune = k; remember(); stop(); draw(); } }, T[k]); })); })();
      lb = h("button", { type: "button", class: "btn sm ghost", onclick: function () {
        if (playingTune) return stop();
        if (cur() === "none") return;
        try { ear = ear || new (window.AudioContext || window.webkitAudioContext)(); if (ear.state === "suspended") ear.resume(); window.HomfettiCards.music(ear, cur(), .4); playingTune = true; lb.textContent = "Stop"; setTimeout(function () { if (playingTune) stop(); }, 15000); } catch (e) {}
      } }, "Listen");
      return h("div", { class: "stack", style: "gap:8px" }, h("b", { text: "Music" }), box, h("div", { class: "row" }, lb), h("p", { class: "small muted", text: "Happy tunes with a beat, or calm ones. All free for everyone to use, and they can turn the music off." }));
    }
    function pick(accept, text, cb, more) { // a label works as the button, on every phone
      return h("label", { class: "btn ghost lt-file" }, text, h("input", Object.assign({ type: "file", accept: accept, onchange: function (e) { var fs = [].slice.call(e.target.files); e.target.value = ""; if (fs.length) cb(fs); } }, more)));
    }
    // Who reads it: the crew, or the owner's cloned voice once this phone knows the secret words
    var readers = h("div", { class: "lt-own stack" }), vinfo = null;
    function vcode() { try { return localStorage.getItem("homfetti:voice") || ""; } catch (e) { return ""; } }
    var SAMPLE = { en: "Hello, my love. I have a letter for you.", es: "Hola, mi amor. Tengo una carta para ti.", fr: "Bonjour, mon coeur. J'ai une lettre pour toi." };
    function nat() { return !!(vinfo && vinfo.natural); }
    function tale() { return !!(vinfo && vinfo.story); }
    function about(k) {
      return { own: "Nothing is sweeter than hearing you. Record just a hello, or read the whole letter. " + (nat() ? "Pip reads anything you don't record." : tale() ? "The storyteller reads anything you don't record." : "Anything you don't record appears as words, with soft music."),
        quiet: "Soft music and words, without a voice.", pip: "Warm and calm, like a bedtime story.", flit: "Young and light.", spark: "Cheerful and full of joy.", story: "A storyteller reads the whole letter slowly, with pauses and soft music. You don't need to record anything.", woman: "A gentle woman's voice.", man: "A calm, smooth man's voice.", me: "The whole letter, from the first hello to the last word, in this voice." }[k];
    }
    function choices() {
      var a = kind === "voice" ? [] : [["own", "My own voice"]];
      if (tale()) a.push(["story", "Story time"]);
      if (vinfo && vinfo.ready) a.push(["me", vinfo.name]);
      if (nat()) a.push(["pip", "Pip"], ["flit", "Flit"], ["spark", "Spark"], ["woman", "Gentle woman"], ["man", "Calm man"]);
      a.push(["quiet", "Music and words"]); return a;
    }
    function drawReaders() {
      var list = choices(); if (!list.some(function (q) { return q[0] === d.reader; })) d.reader = tale() ? "story" : nat() ? "pip" : list[0][0];
      if (d.reader === "story") wakeTeller();
      readers.hidden = list.length < 2; readBox.hidden = d.reader !== "own";
      readers.replaceChildren(h("h3", { text: kind === "voice" ? "Who delivers it?" : "Whose voice reads it?" }),
        h("div", { class: "typepick", role: "group", "aria-label": "Whose voice reads it" }, list.map(function (q) {
          return h("button", { type: "button", class: "chip", "aria-pressed": String(d.reader === q[0]), onclick: function () { if (mic) return; if (blink) blink.pause(); d.reader = q[0]; d.picked = true; remember(); drawReaders(); draw(); } }, q[1]);
        })), h("p", { class: "small muted", text: about(d.reader) }));
      if (d.reader === "own") return readers.append(h("b", { text: "Say hello" }), h("p", { class: "small muted", text: "They hear you the moment the envelope arrives. A few words are enough, with your own accent. For example: \"Ana, my love, this letter is from me. Press the envelope!\"" }), recorder({ get: function () { return d.hello; }, set: function (c) { d.hello = c; }, max: 30, first: "Record my hello" }));
      if (d.reader === "quiet") return;
      if (d.reader !== "me") {
        var oops = h("p", { class: "err", role: "status" }), b = h("button", { type: "button", class: "btn sm teal", onclick: function () {
          wakeVoice(); oops.textContent = ""; b.disabled = true; b.textContent = "One moment...";
          say1({ t: SAMPLE[d.lang], as: d.reader }).then(function (bl) { blink.src = URL.createObjectURL(bl); return blink.play(); }).catch(function (e) { oops.textContent = e.status ? e.message : "Tap once more to listen."; }).then(function () { b.disabled = false; b.textContent = "Hear it"; });
        } }, "Hear it");
        return readers.append(h("div", { class: "row" }, b), oops, h("p", { class: "small muted", text: d.reader === "story" ? "A voice made by AI. The first time, it can take a minute to get ready." : "A natural voice made by AI. It sounds the same on every phone." }));
      }
      if (vcode()) return;
      var i, bad = h("p", { class: "err", role: "alert" }), go = h("button", { type: "button", class: "btn sm teal", onclick: function () {
        bad.textContent = ""; go.disabled = true;
        api({ op: "voiceUnlock", code: i.value }).then(function () { try { localStorage.setItem("homfetti:voice", i.value); } catch (e) {} drawReaders(); }, function (e) { go.disabled = false; bad.textContent = e.message; });
      } }, "Use this voice");
      readers.append(h("label", null, "Secret words", i = h("input", { id: "l-voicecode", type: "password", autocomplete: "off", placeholder: "Only for the owner of this voice" })), h("div", { class: "row" }, go), bad);
    }
    function voice1(x, more) {
      if (x.as === "story") return tell(x.p || x.t, d.lang, more);
      return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({ op: "speak", as: x.as, lang: d.lang, code: x.as === "me" ? vcode() : "", text: x.t }, more)) }).then(null, offline);
    }
    function say1(x) { return voice1(x).then(function (r) { return r.ok ? r.blob() : answer(r); }).then(function (b) { return new Blob([b], { type: "audio/mpeg" }); }); }
    var readBox = h("div", { class: "stack", style: "gap:6px" });
    api({ op: "voiceInfo" }).then(function (v) { var was = d.reader; vinfo = v; if (old.reader && old.picked && old.kind === kind && !d.hello && !d.read) d.reader = old.reader; else if (tale() && !d.hello && !d.read) d.reader = made || !d.picked ? "story" : d.reader; else if (nat() && was === "own" && !d.hello && !d.read) d.reader = "pip"; if (!mic) { drawReaders(); draw(); } }, function () {});
    function linesFor(letter) { if (d.reader !== "me" && d.reader !== "story" && (d.reader === "quiet" || !(nat() || tale()))) return [];
      var out = show(letter, function () { return new Promise(function () {}); }, { list: true });
      if (d.reader === "own" && !nat()) out.forEach(function (x) { x.as = "story"; });
      return out; }
    function voiced() { if (d.reader === "me" && !vcode()) throw new Error("Type the secret words to use this voice, or choose another voice."); }
    var content = h("div", { class: "stack" });
    function photosOf(fs, put) {
      err.textContent = "";
      return fs.reduce(function (p, file) { return p.then(function () { return shrink(file).then(function (b) { put(b); }, function (e) { err.textContent = e.message; }); }); }, Promise.resolve()).then(draw);
    }
    function thumb(p) { if (!p.url) p.url = URL.createObjectURL(p.blob); return h("img", { class: "lt-thumb", src: p.url, alt: "" }); }
    function field(p, key, label, attrs, tag) { var el = h(tag || "input", Object.assign({ oninput: function (e) { p[key] = e.target.value; remember(); } }, attrs)); el.value = p[key] || ""; return h("label", null, label, el); }
    // ---- A beginning made from real memories: only what the person types, in a few gentle sentences ----
    var SPOTS = { "": "No picture", house: "A house", apartment: "Apartment buildings", town: "A town", backyard: "A backyard", farm: "A farm", sea: "By the sea", kitchen: "A kitchen", park: "A park", night: "A starry night", snow: "Snow", party: "A party" };
    function spotPick(p, label) { var s = h("select", { onchange: function (e) { p.spot = e.target.value; remember(); } }, Object.keys(SPOTS).map(function (k) { return h("option", { value: k }, SPOTS[k]); })); s.value = p.spot || ""; return h("label", null, label, s); }
    function details(p) {
      return h("div", { class: "lt-adds" }, [0, 1, 2, 3, 4].map(function (n) {
        return h("button", { type: "button", class: "btn xs ghost", onclick: function (e) {
          var t = e.target.closest(".ch").querySelector("textarea"), v = t.value.replace(/\s+$/, ""), add = TELL[d.lang].adds[n];
          t.value = p.text = ((v ? v + (/[.!?…"]$/.test(v) ? " " : ". ") : "") + add).slice(0, 700); remember(); t.focus(); t.setSelectionRange(t.value.length, t.value.length);
        } }, ["The place", "The smell", "The sounds", "The weather", "What you said"][n]);
      }));
    }
    function beginning() {
      var b = d.begin, turn = 0, note = h("p", { class: "small", role: "status" });
      function inp(key, label, hint, max) { var i = h("input", { maxlength: max, placeholder: hint, autocomplete: "off", oninput: function (e) { b[key] = e.target.value; remember(); } }); i.value = b[key] || ""; return h("label", null, label, i); }
      function pick1(key, label, opts) { var s = h("select", { onchange: function (e) { b[key] = e.target.value; remember(); } }, Object.keys(opts).map(function (k) { return h("option", { value: k }, opts[k]); })); s.value = b[key] || ""; return h("label", null, label, s); }
      return h("div", { class: "lt-begin stack" }, h("h3", { text: "Where does your story begin?" }), h("p", { class: "small muted", text: "Fill in what you remember, and I'll write the first page. You can change every word." }),
        h("div", { class: "grid2" }, inp("city", "City or town", "Toronto", 50), inp("people", "Who was there?", "Maya, Leo and Grandpa", 90)),
        h("div", { class: "grid2" }, pick1("home", "What kind of place?", { "": "Choose...", house: "A house", apartment: "An apartment", town: "A small town", farm: "A farm", sea: "By the sea" }), pick1("spot", "Your favorite corner", { "": "Choose...", backyard: "The backyard", kitchen: "The kitchen", living: "The living room", porch: "The porch", street: "Our street", park: "The park" })),
        h("div", { class: "grid2" }, pick1("season", "What time of year?", { "": "Choose...", winter: "Winter", spring: "Spring", summer: "Summer", fall: "Fall" }), inp("thing", "One little thing you remember", "the smell of warm bread", 110)),
        h("div", { class: "row" }, h("button", { type: "button", class: "btn sm teal", onclick: function () {
          var old1 = d.pages.filter(function (p) { return p.intro; })[0], text = begin(b, d.lang, turn++);
          if (!text) { note.textContent = "Tell me at least one thing first, like the city or who was there."; return; }
          if (old1 && old1.text.trim() && old1.text !== old1.intro) { note.textContent = "You changed the first page, so I left it as it is. Clear its words if you want a new one."; return; }
          var p = old1 || d.pages[0]; if (!old1 && (!p || p.text.trim() || p.title.trim())) { p = { title: "", when: "", text: "", blob: null }; d.pages.unshift(p); }
          p.text = p.intro = text; p.title = p.title || TELL[d.lang].title; p.place = (b.city || "").trim(); p.spot = b.spot === "backyard" ? "backyard" : b.home || "";
          remember(); draw(); var first = content.querySelector(".ch"); if (first) first.scrollIntoView({ block: "center", behavior: "smooth" });
        } }, d.pages.some(function (p) { return p.intro; }) ? "Try another beginning" : "Write my first page")), note);
    }
    function tools(n) {
      return h("div", { class: "row" },
        n ? h("button", { type: "button", class: "btn xs ghost", onclick: function () { d.pages.splice(n - 1, 0, d.pages.splice(n, 1)[0]); remember(); draw(); } }, "Move up") : null,
        h("button", { type: "button", class: "btn xs ghost", onclick: function () { d.pages.splice(n, 1); remember(); draw(); } }, "Remove"));
    }
    // A record button. Only one records at a time.
    function recorder(o) {
      var box = h("div", { class: "lt-recbox" }), clock = h("span", { role: "status", class: "lt-clock" }), oops = h("p", { class: "err", role: "alert" });
      function fail(m) { oops.textContent = m; }
      (function show1() {
        var got = o.get(), b = h("button", { type: "button", class: "btn " + (o.big ? "spark lt-rec" : "sm teal") }, got ? "Record again" : o.first);
        b.addEventListener("click", function () {
          oops.textContent = "";
          if (mic) { if (mic.box === box) mic.stop(); else fail("Stop the other recording first."); return; }
          if (!navigator.mediaDevices || !window.MediaRecorder) return fail("This browser can't record. Open hommely.co/homfetti in Safari or Chrome.");
          b.disabled = true; session("play-and-record");
          navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (s) {
            b.disabled = false;
            var type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].filter(function (z) { return MediaRecorder.isTypeSupported(z); })[0], bits = [], t0 = Date.now();
            var m = new MediaRecorder(s, Object.assign({ audioBitsPerSecond: 64000 }, type ? { mimeType: type } : {}));
            function tell() { var n = Math.floor((Date.now() - t0) / 1000); clock.textContent = "Recording " + Math.floor(n / 60) + ":" + ("0" + n % 60).slice(-2) + " of " + Math.floor(o.max / 60) + ":" + ("0" + o.max % 60).slice(-2); if (n >= o.max || !box.isConnected) m.state !== "inactive" && m.stop(); }
            var tick = setInterval(tell, 500);
            m.ondataavailable = function (e) { if (e.data.size) bits.push(e.data); };
            m.onstop = function () { clearInterval(tick); mic = null; s.getTracks().forEach(function (z) { z.stop(); }); clock.textContent = ""; session("playback"); var ty = clean(m.mimeType || type, true), bl = new Blob(bits, { type: ty }); if (bl.size && box.isConnected) o.set({ blob: bl, type: ty, url: URL.createObjectURL(bl) }); show1(); };
            m.box = box; m.start(1000); mic = m; b.textContent = "Stop"; b.classList.add("live"); tell();
          }, function () { b.disabled = false; fail("Homfetti needs your permission to use the microphone. Allow it and try again."); });
        });
        box.replaceChildren(h("div", { class: "row" }, b, clock, got && !o.big ? h("button", { type: "button", class: "btn sm ghost", onclick: function () { if (!mic) { o.set(null); show1(); } } }, "Remove") : null));
        if (got) box.append(h("audio", { src: got.url, controls: true }));
        box.append(oops);
      })();
      return box;
    }
    function pageVoice(p) { return d.reader !== "own" ? null : h("div", { class: "stack", style: "gap:6px" }, h("b", { class: "small", text: "Read it in your own voice (optional)" }), recorder({ get: function () { return p.say; }, set: function (c) { p.say = c; }, max: 60, first: "Record" })); }
    function draw() {
      content.replaceChildren();
      if (kind === "card") {
        var greet = field(d, "greeting", h("span", null, "Words on the card ", h("small", { text: "(optional)" })), { id: "l-greeting", maxlength: 60, placeholder: "Merry Christmas, Ana" });
        content.append(chips("Scene", window.HomfettiCards.names, "scene"), tunePick(), greet, h("p", { class: "small muted", text: "The picture comes to life for half a minute with the music you chose. They can touch the windows, the bell or the flowers. Then your message opens." }));
      }
      if (kind === "album" || kind === "reel") {
        content.append(tunePick());
        content.append(h("h3", { text: kind === "reel" ? "Your reel" : "Your memories" }), h("p", { class: "small muted", text: (kind === "reel" ? "Up to 12 photos. Tall photos look best. Add a few words to each: " : "Up to 12 photos. ") + "Say what each one shows: the crew reads it aloud, so someone who can't see the photo can enjoy it too." }));
        d.pages.forEach(function (p, n) { content.append(h("div", { class: "lt-page" }, thumb(p), h("div", { class: "stack" }, field(p, "text", kind === "reel" ? "Words on this photo" : "The memory", { maxlength: 700, rows: 2, placeholder: "The two of us at the beach, laughing because..." }, "textarea"), field(p, "when", "When? (optional)", { maxlength: 40, placeholder: "Summer 2019" }), pageVoice(p), tools(n)))); });
        if (d.pages.length < 12) content.append(h("div", { class: "row" }, pick("image/*", d.pages.length ? "Add more photos" : "Add photos", function (fs) { photosOf(fs.slice(0, 12 - d.pages.length), function (b) { d.pages.push({ text: "", when: "", title: "", blob: b }); }); }, { multiple: true })));
      }
      if (kind === "chronicle") {
        var ideas = [["How it all began", "The day we met..."], ["The time we laughed the most", "Remember when..."], ["What I love about you", "You always..."], ["What comes next", "One day we will..."]];
        content.append(h("h3", { text: "Your story, chapter by chapter" }), h("p", { class: "small muted", text: "Empty chapters are left out. Tap Record to read a chapter in your own voice." }), d.book ? null : beginning());
        d.pages.forEach(function (p, n) {
          var idea = ideas[n] || ["Another moment", "And then..."];
          content.append(h("div", { class: "lt-page ch" }, h("div", { class: "stack" }, h("b", { text: "Chapter " + (n + 1) }), field(p, "title", "Title", { maxlength: 80, placeholder: idea[0] }), field(p, "text", "What happened", { maxlength: 700, rows: 3, placeholder: idea[1] }, "textarea"), h("p", { class: "small muted", text: "Make it feel real. Tap one and finish the sentence:" }), details(p), h("div", { class: "grid2" }, field(p, "when", "When? (optional)", { maxlength: 40, placeholder: "Christmas 2015" }), field(p, "place", "Where? (optional)", { maxlength: 60, placeholder: "Our backyard, Toronto" })), p.blob ? null : spotPick(p, "Picture of the place"), pageVoice(p),
            p.blob ? thumb(p) : null, h("div", { class: "row" }, pick("image/*", p.blob ? "Change photo" : "Add a photo", function (fs) { photosOf(fs.slice(0, 1), function (b) { p.blob = b; p.url = null; }); }), tools(n)))));
        });
        if (d.pages.length < 10) content.append(h("div", { class: "row" }, h("button", { type: "button", class: "btn ghost", onclick: function () { d.pages.push({ title: "", when: "", text: "", place: "", spot: "", blob: null }); draw(); } }, "Add a chapter")));
      }
      if (kind === "video") {
        content.append(h("h3", { text: "Your video" }), h("p", { class: "small muted", text: "About a minute works best (up to 38 MB). Say their name at the start!" }));
        if (d.clip) content.append(h("video", { class: "lt-cliptest", src: d.clip.url, controls: true, playsinline: true }));
        function got(fs) {
          var v = fs[0]; err.textContent = "";
          if (v.size > PART * 16) { err.textContent = "That video is " + Math.round(v.size / 1e6) + " MB. Please choose a shorter one, up to 38 MB."; return; }
          d.clip = { blob: v, type: clean(v.type), url: URL.createObjectURL(v) }; draw();
        }
        content.append(h("div", { class: "row" }, pick("video/*", "Record a video", got, { capture: "user" }), pick("video/*", d.clip ? "Choose another" : "Choose a video", got)));
      }
      if (kind === "voice") {
        content.append(h("h3", { text: "Your voice" }), h("p", { class: "small muted", text: "Up to 3 minutes. Tell a story, sing, or just say good night." }));
        content.append(recorder({ get: function () { return d.clip; }, set: function (c) { d.clip = c; }, max: 180, first: "Start recording", big: true }));
      }
    }
    draw();

    // The same check here and on the server; returns what will be sent.
    function gather() {
      var pages = d.pages.filter(function (p) { return p.blob || (own && p.say) || p.title.trim() || p.text.trim(); }), n = 0, k = 0, files = [], own = d.reader === "own", hello = own && d.hello, read = own && kind !== "voice" && d.read, any = hello || read || (own && d.pages.filter(function (p) { return p.say; })[0] || {}).say;
      if (hello) files.push(["h0", hello.blob]); if (read) files.push(["r0", read.blob]);
      if (!d.to.trim()) { f.to.focus(); throw new Error("Who is the letter for? Add their name."); }
      if (!d.from.trim()) { f.from.focus(); throw new Error("Add your name, so they know who wrote it."); }
      if (kind === "classic" && !d.message.trim() && !read) { f.message.focus(); throw new Error("Write your letter, or record yourself reading it."); }
      if ((kind === "album" || kind === "reel") && !pages.length) throw new Error("Add at least one photo.");
      if (kind === "chronicle" && !pages.length) throw new Error("Write at least one chapter.");
      if (mic) throw new Error("Stop the recording first.");
      var told = kind === "voice" && !d.clip && !!d.message.trim();
      if (kind === "voice" && !d.clip && !told) { f.message.focus(); throw new Error("Record your voice, or write your words and the storyteller reads them."); }
      if (kind === "video" && !d.clip) throw new Error("Add a video first.");
      var out = pages.map(function (p) { var q = { title: p.title.trim(), when: p.when.trim(), place: (p.place || "").trim(), spot: p.spot || "", text: p.text.trim(), photo: null, say: null }; if (own && p.say) { q.say = k; files.push(["s" + k++, p.say.blob]); } if (p.blob) { q.photo = n; files.push(["p" + n++, p.blob]); } return q; });
      var video = null;
      if (d.clip) { var c = Math.ceil(d.clip.blob.size / PART); for (var i = 0; i < c; i++) files.push(["v" + i, d.clip.blob.slice(i * PART, (i + 1) * PART)]); video = { parts: c, type: d.clip.type }; }
      return { files: files, letter: { easy: !!d.easy && kind !== "card", template: told ? "classic" : kind, to: d.to.trim(), from: d.from.trim(), lang: d.lang, book: kind === "chronicle" ? (d.book || "").trim() : "", color: d.color, message: d.message.trim(), scene: d.scene, tune: kind === "card" ? d.tune || "" : kind === "reel" || kind === "album" ? d.tune || "hommely" : "", greeting: d.greeting.trim(), reader: d.reader, rec: { hello: !!hello, read: !!read, type: any ? any.type : "audio/mp4" }, pages: out, video: video } };
    }
    function preview() {
      err.textContent = "";
      try { voiced(); var g = gather(); } catch (e) { err.textContent = e.message; return; }
      var texts = linesFor(g.letter), lines = {}, urls = {}, made = 0;
      function start() { (g.letter.easy ? easy : show)(g.letter, function (name) { return Promise.resolve(urls[name] || (name === "video" ? d.clip.url : URL.createObjectURL(g.files.filter(function (x) { return x[0] === name; })[0][1]))); }, { preview: true, lines: texts.length ? lines : null }); }
      if (!texts.length || d.reader === "story") { lines = {}; texts = []; return start(); } // the storyteller reads the preview while it's open
      seeBtn.disabled = sendBtn.disabled = true;
      each(texts, function (x, n) {
        return say1(x).then(function (b) { prog.textContent = "Making the voices: " + (++made) + " of " + texts.length; urls["a" + n] = URL.createObjectURL(b); lines[x.t] = "a" + n; });
      }).then(function () { prog.textContent = ""; seeBtn.disabled = sendBtn.disabled = false; if (root.isConnected) start(); }, voiceFail);
    }
    function voiceFail(x) { prog.textContent = ""; seeBtn.disabled = sendBtn.disabled = false; if (x.status === 403) { try { localStorage.removeItem("homfetti:voice"); } catch (e) {} drawReaders(); } err.textContent = x.message; }
    function each(list, fn) { // four at a time, two for the storyteller
      var i = 0; function next() { if (i >= list.length) return Promise.resolve(); var n = i++; return Promise.resolve(fn(list[n], n)).then(next); }
      return Promise.all(d.reader === "story" || (d.reader === "own" && !nat()) ? [next(), next()] : [next(), next(), next(), next()]);
    }
    var sendBtn = h("button", { type: "submit", class: "btn spark" }, "Seal it and get the link"), seeBtn = h("button", { type: "button", class: "btn ghost", onclick: preview }, "Listen first");
    var prog = h("p", { class: "small", role: "status" });
    function put(s, name, blob, tries) {
      return fetch(API + "?id=" + s.id + "&part=" + name, { method: "PUT", headers: { "x-letter-key": s.owner, "content-type": "application/octet-stream" }, body: blob }).then(answer, offline)
        .catch(function (e) { if (tries > 0 && (!e.status || e.status >= 500)) return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return put(s, name, blob, tries - 1); }); throw e; });
    }
    function send(e) {
      e.preventDefault(); err.textContent = "";
      try { voiced(); var g = gather(); } catch (x) { err.textContent = x.message; return; }
      var spoken = linesFor(g.letter), made = 0; g.letter.said = spoken.map(function (x) { return x.t; });
      sendBtn.disabled = seeBtn.disabled = true; prog.textContent = "Getting the envelope ready...";
      var s, total = g.files.reduce(function (a, x) { return a + x[1].size; }, 0), done = 0;
      api({ op: "start" }).then(function (r) {
        s = r;
        return g.files.reduce(function (p, x) { return p.then(function () { prog.textContent = "Packing your letter: " + Math.round(done / total * 100) + "%"; return put(s, x[0], x[1], 2); }).then(function () { done += x[1].size; }); }, Promise.resolve());
      }).then(function () {
        return each(spoken, function (x, n) { return voice1(x, { id: s.id, owner: s.owner, n: n }).then(answer).then(function () { prog.textContent = "Recording the voices: " + (++made) + " of " + spoken.length; }); });
      }).then(function () { prog.textContent = "Sealing it..."; return api(Object.assign({ op: "seal", id: s.id, owner: s.owner }, g.letter)); })
        .then(function () {
          keep([{ id: s.id, key: s.key, owner: s.owner, to: g.letter.to, template: g.letter.template, at: Date.now() }].concat(sentList())); X.letterSent(); if (made) { X.pics = null; try { localStorage.removeItem("homfetti:quiz"); } catch (e) {} }
          try { localStorage.setItem(DRAFT, JSON.stringify({ from: d.from, lang: d.lang })); } catch (e) {}
          if (root.isConnected) sealed(g.letter, s); else X.toast("Your letter for " + g.letter.to + " is ready. Find it in Letters.");
        }).catch(voiceFail);
    }
    if (kind !== "voice") readBox.append(h("b", { class: "small", text: kind === "classic" ? "Read your letter in your own voice (optional)" : "Say the last words yourself (optional)" }), recorder({ get: function () { return d.read; }, set: function (c) { d.read = c; }, max: 180, first: "Record" }), h("p", { class: "small muted", text: "You can leave this empty." }));
    drawReaders();
    var langs = {}; Object.keys(W).forEach(function (k) { langs[k] = W[k].label; });
    var ready = made ? h("div", { class: "lt-ready stack" }, h("div", { class: "s-cover mini-cover" }, window.HomfettiCards.place((d.pages.filter(function (p) { return p.spot; })[0] || {}).spot || "night"), h("div", { class: "cv" }, h("h2", { text: d.book }), h("p", { text: fill((W[d.lang] || W.en).storyOf, d) }))),
      h("p", { text: "Your story is ready! Listen to it first. Below, you can change any word or photo before you send it." }), h("div", { class: "row" }, h("button", { type: "button", class: "btn spark", onclick: preview }, "Read my story"), h("a", { class: "btn ghost sm", href: "#/story" }, "Write it another way"))) : null;
    var root = h("div", { class: "wrap pad narrow stack" }, h("h1", { text: made ? "Your story" : i.name }), ready, kind === "chronicle" && !made && !d.book ? storyDoor() : null,
      h("form", { class: "card stack", onsubmit: send, novalidate: true },
        h("div", { class: "grid2" }, h("label", null, "Who is it for?", f.to = bind("to", { id: "l-to", maxlength: 40, autocomplete: "off", placeholder: "Their name" })), h("label", null, "From", f.from = bind("from", { id: "l-from", maxlength: 40, autocomplete: "given-name", placeholder: "Your name" }))),
        kind === "chronicle" ? h("label", null, h("span", null, "Title of the story ", h("small", { text: "(optional)" })), f.book = bind("book", { id: "l-book", maxlength: 60, autocomplete: "off", placeholder: "The marshmallow car" })) : null,
        readers, content,
        h("label", null, kind === "classic" ? "Your letter" : kind === "voice" ? h("span", null, "Or write your words ", h("small", { text: "(a storyteller reads them)" })) : h("span", null, "Last words ", h("small", { text: "(optional, read at the end)" })), f.message = bind("message", { id: "l-message", maxlength: 3000, rows: kind === "classic" ? 9 : kind === "voice" ? 6 : 3, placeholder: kind === "classic" ? "Write from the heart..." : "I love you to the moon and back." }, "textarea")),
        readBox,
        chips("The crew speaks", langs, "lang"), envelopes("Choose an envelope", COLORS, function () { return d.color; }, function (k) { d.color = k; remember(); }),
        window.HomfettiSay ? h("div", null, h("button", { type: "button", class: "btn sm ghost", onclick: function () { window.HomfettiSay.open(X, { to: d.to, lang: d.lang, done: function (text) { f.message.value = d.message = text.slice(0, 3000); remember(); f.message.focus(); } }); } }, "Help me say something")) : null,
        kind === "card" ? null : (function () { var c = h("input", { type: "checkbox", id: "l-easy", onchange: function (e) { d.easy = e.target.checked; remember(); } }); c.checked = !!d.easy; return h("label", { class: "check ez-pick" }, c, h("span", null, h("b", { text: "Simple listening" }), h("small", { text: " One large Play button, big words and your photos. No envelope, no moving parts. Good for anyone who'd rather just listen." }))); })(),
        err, prog, h("div", { class: "row" }, seeBtn, sendBtn),
        h("p", { class: "small muted", text: "Anyone with the link can open the letter. It's kept for 90 days, then deleted, and you can delete it sooner." })),
      h("div", { class: "row" }, h("a", { class: "btn ghost sm", href: "#/letters" }, "Choose another kind")));
    f.to.value = d.to; f.from.value = d.from; f.message.value = d.message; if (f.book) f.book.value = d.book || "";
    X.render(root);
  }
  // ---------- The story quiz: a few questions, and the story is written ----------
  function storyDoor() { return h("a", { class: "bigdoor", href: "#/story", style: "--d:linear-gradient(120deg,#55399a,#b0286b)" }, X.img("spark"), h("b", { text: "Create a story with AI" }), h("span", { text: "Answer a few questions, add your photos, and get a beautiful story ready to send." })); }
  function quiz() {
    var QKEY = "homfetti:quiz", q = {}, at = 0, pics = X.pics || (X.pics = []);
    try { q = JSON.parse(localStorage.getItem(QKEY)) || {}; } catch (e) {}
    if (!W[q.lang]) q.lang = W[(navigator.language || "en").slice(0, 2)] ? navigator.language.slice(0, 2) : "en";
    X.title("Create a story");
    function keepQ() { try { localStorage.setItem(QKEY, JSON.stringify(q)); } catch (e) {} }
    function text(key, label, hint, max, rows) { var el = h(rows ? "textarea" : "input", Object.assign({ id: "q-" + key, maxlength: max, placeholder: hint, autocomplete: "off", oninput: function (e) { q[key] = e.target.value; keepQ(); } }, rows ? { rows: rows } : {})); el.value = q[key] || ""; return h("label", null, label, el); }
    function pickOne(key, opts, other) {
      var box = h("div", { class: "typepick" });
      (function draw() { box.replaceChildren.apply(box, opts.map(function (o) { var v = o[0], n = o[1] || o[0]; return h("button", { type: "button", class: "chip", "aria-pressed": String(q[key] === v), onclick: function () { q[key] = q[key] === v && other ? "" : v; keepQ(); draw(); if (other && other.value !== undefined) other.value = q[key]; } }, n); })); })();
      return box;
    }
    // Up to four things to say. Each tap writes its sentence in the box, or takes it out, and the box stays free to edit.
    function pickSome(key, opts, label, hint, max, rows) {
      var l = text(key, label, hint, max, rows), f = l.lastChild, box = h("div", { class: "typepick", role: "group", "aria-label": "Pick up to four" });
      function parts() { return (q[key] || "").match(/[^.!?\n]+[.!?\n]*/g) || []; }
      function bare(s) { return s.replace(/[.!?\s]+$/, "").trim(); }
      function has(v) { return parts().some(function (s) { return bare(s) === v; }); }
      function draw() {
        box.replaceChildren.apply(box, opts.map(function (v) { var on = has(v); return h("button", { type: "button", class: "chip", "aria-pressed": String(on), onclick: function () {
          var now = (q[key] || "").trim(), next; err.textContent = "";
          if (on) next = parts().filter(function (s) { return bare(s) !== v; }).join("").trim();
          else {
            if (opts.filter(has).length >= 4) { err.textContent = "Four is enough. Take one off first."; return; }
            next = (now ? now + (/[.!?]$/.test(now) ? " " : ". ") : "") + v + ".";
            if (next.length > max) { err.textContent = "There's no room for one more. Shorten your words first."; return; }
          }
          f.value = q[key] = next; keepQ(); draw(); var b = box.children[opts.indexOf(v)]; if (b) b.focus({ preventScroll: true });
        } }, v); }));
      }
      f.addEventListener("input", draw); draw(); return [box, l];
    }
    function both(key, opts, label, hint, max, rows) { var l = text(key, label, hint, max, rows), f = l.lastChild; return [pickOne(key, opts, f), l]; }
    var err = h("p", { class: "err", role: "alert" }), box = h("div", { class: "stack qz" }), bar = h("div", { class: "qdots", "aria-hidden": "true" }), back = h("button", { type: "button", class: "btn ghost", onclick: function () { go(-1); } }, "Back"), next = h("button", { type: "submit", class: "btn spark" });
    var steps = [
      { t: "Who is it for, and who is it from?", need: function () { return (q.to || "").trim() && (q.from || "").trim() ? "" : "Write both names, so the story can say them."; }, d: function () { return [text("to", "To", "Maya and Leo", 40), text("from", "From", "Grandma", 40)]; } },
      { t: function () { return "Who is " + (q.to || "").trim() + " to you?"; }, d: function () { return both("relation", [["my grandchild"], ["my grandchildren"], ["my son"], ["my daughter"], ["my mom"], ["my dad"], ["my partner"], ["my sister"], ["my brother"], ["my niece"], ["my nephew"], ["my best friend"]], "Or say it your way", "my godson", 60).concat([h("b", { text: "The story is for..." }), pickOne("age", [["little", "A little one"], ["big", "An older child"], ["adult", "A grown-up"]])]); } },
      { t: "What do you want to say?", hint: "Pick up to four, or write your own. You can do both.", d: function () { return pickSome("say", ["I love you", "I miss you", "Thank you", "I'm proud of you", "Happy birthday", "Merry Christmas", "Good night", "Get well soon", "I'm sorry", "Welcome to the family"], "In your own words", "I miss you, and I can't wait to hug you", 300, 3); } },
      { t: "Tell me the memory", hint: "Just talk, like you're telling it to a friend. You can use the microphone on your keyboard. Funny little details make the best stories.", need: function () { return (q.memory || "").trim() || (q.say || "").trim() ? "" : "Tell me a little about it, even one sentence."; }, d: function () { return [text("memory", "What happened?", "We built a car out of marshmallows. Leo was the radio and he sang all the way...", 2000, 6)]; } },
      { t: "Where did it happen?", hint: "Real places make it feel real: your city, the house, the backyard, the kitchen. You can leave this empty.", d: function () { return [text("place", "The place", "Our backyard in Toronto, behind the blue house", 100), text("people", "Who was there?", "Maya, Leo, Grandpa and the dog", 140)]; } },
      { t: "How should it feel?", d: function () { return [pickOne("tone", [["sweet", "Sweet"], ["funny", "Funny"], ["adventure", "An adventure"], ["calm", "Calm, for bedtime"]]), h("b", { text: "Language" }), pickOne("lang", Object.keys(W).map(function (k) { return [k, W[k].label]; }))]; } },
      { t: "Add your photos", hint: "Up to 6. Write what each one shows, and I'll put it on the right page. No photos? I'll paint the places for you.", d: function () { return [photosBox()]; } }
    ];
    function photosBox() {
      var b = h("div", { class: "stack" });
      (function draw() {
        b.replaceChildren(); pics.forEach(function (p, n) {
          if (!p.url) p.url = URL.createObjectURL(p.blob); var c = h("input", { maxlength: 100, placeholder: "Leo in the marshmallow car", autocomplete: "off", oninput: function (e) { p.cap = e.target.value; } }); c.value = p.cap || "";
          b.append(h("div", { class: "lt-page" }, h("img", { class: "lt-thumb", src: p.url, alt: "" }), h("div", { class: "stack" }, h("label", null, "What does it show?", c), h("div", { class: "row" }, h("button", { type: "button", class: "btn xs ghost", onclick: function () { pics.splice(n, 1); draw(); } }, "Remove")))));
        });
        if (pics.length < 6) b.append(h("label", { class: "btn ghost lt-file" }, pics.length ? "Add more photos" : "Add photos", h("input", { type: "file", accept: "image/*", multiple: true, onchange: function (e) {
          var fs = [].slice.call(e.target.files, 0, 6 - pics.length); e.target.value = ""; err.textContent = "";
          fs.reduce(function (p, f) { return p.then(function () { return shrink(f).then(function (bl) { pics.push({ blob: bl, cap: "" }); }, function (x) { err.textContent = x.message; }); }); }, Promise.resolve()).then(draw);
        } })));
      })();
      return b;
    }
    function draw() {
      var s = steps[at]; err.textContent = "";
      bar.replaceChildren.apply(bar, steps.map(function (_, n) { return h("i", { class: n <= at ? "on" : null }); }));
      box.replaceChildren(); box.append(h("p", { class: "small muted", text: "Question " + (at + 1) + " of " + steps.length }), h("h2", { tabindex: "-1", text: typeof s.t === "function" ? s.t() : s.t })); if (s.hint) box.append(h("p", { class: "muted", text: s.hint }));
      s.d().forEach(function (x) { box.append(x); });
      back.hidden = !at; next.textContent = at === steps.length - 1 ? "Write my story" : "Next";
    }
    function go(n) { if (n > 0 && steps[at].need) { var m = steps[at].need(); if (m) { err.textContent = m; return; } } if (n > 0 && at === steps.length - 1) return writeIt(); at += n; draw(); window.scrollTo(0, 0); var t = box.querySelector("h2"); if (t) t.focus({ preventScroll: true }); }
    function finish(r) {
      var left = pics.slice(), pages = r.pages.map(function (p) { var ph = p.photo && pics[p.photo - 1]; if (ph) left = left.filter(function (z) { return z !== ph; }); return { title: p.title, when: "", text: p.text, place: p.place || "", spot: p.spot || "", blob: ph ? ph.blob : null }; });
      left.forEach(function (ph) { var free = pages.filter(function (p) { return !p.blob; })[0]; if (free) free.blob = ph.blob; else pages.push({ title: "", when: "", text: ph.cap || "", place: "", spot: "", blob: ph.blob }); });
      X.made = { to: q.to.trim().slice(0, 40), from: q.from.trim().slice(0, 40), lang: q.lang, book: r.book, last: r.last, pages: pages.slice(0, 10), color: q.tone === "calm" ? "night" : q.tone === "funny" ? "sunny" : q.tone === "adventure" ? "lilac" : "rose" };
      X.go("#/letter/chronicle");
    }
    // Without the AI writer: the sender's own words, with a gentle beginning.
    function plain() {
      var T = TELL[q.lang], words = (q.memory || "").trim(), first = begin({ people: q.people }, q.lang, 0), pages = [], bits = [];
      if (first) pages.push({ title: T.title, text: first, place: q.place || "", spot: "house", photo: 0 });
      (words.match(/[^.!?\n]+[.!?]*\s*/g) || []).forEach(function (s) { if (bits.length && (bits[bits.length - 1] + s).length < 380) bits[bits.length - 1] += s; else bits.push(s); });
      bits.slice(0, 8).forEach(function (b, n) { pages.push({ title: "", text: b.trim(), place: "", spot: ["backyard", "town", "park", "night"][n % 4], photo: 0 }); });
      if (!pages.length) pages.push({ title: "", text: q.say, place: "", spot: "night", photo: 0 });
      return { book: "", pages: pages, last: (q.say || "").trim() };
    }
    function writeIt() {
      var WAIT = ["Reading your memories...", "Finding the first words...", "Painting the places...", "Choosing where your photos go...", "Adding a little magic...", "Reading it one more time..."], n = 0, line1 = h("p", { role: "status", text: WAIT[0] });
      var t = setInterval(function () { n = Math.min(n + 1, WAIT.length - 1); line1.textContent = WAIT[n]; }, 5000), page = h("div", { class: "wrap pad narrow stack qwait" }, X.img("spark"), h("h1", { text: "Writing your story" }), line1);
      X.render(page);
      fetch("/api/homfetti-write", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({}, q, { photos: pics.map(function (p) { return p.cap || ""; }) })) }).then(answer, offline).then(function (r) { clearInterval(t); if (page.isConnected) finish(r); })
        .catch(function (e) {
          clearInterval(t); if (!page.isConnected) return; var ask = e.status === 422 || e.status === 400;
          page.replaceChildren(h("h1", { text: "One moment" }), h("p", { class: "err", role: "alert", text: e.message }), h("div", { class: "row" }, h("button", { type: "button", class: "btn spark", onclick: ask ? function () { quiz(); } : writeIt }, ask ? "Change my answers" : "Try again"), ask ? null : h("button", { type: "button", class: "btn ghost", onclick: function () { finish(plain()); } }, "Make it with my own words")), h("p", { class: "small muted", text: "Your answers are saved." }));
        });
    }
    X.render(h("div", { class: "wrap pad narrow stack" }, h("h1", { text: "Create a story" }), h("form", { class: "card stack", novalidate: true, onsubmit: function (e) { e.preventDefault(); go(1); } }, bar, box, err, h("div", { class: "row" }, back, next)),
      h("p", { class: "small muted", text: "Your answers and photo captions are sent to an AI service to write the story. Your photos are not." })));
    draw();
  }

  // Sentences for the first page. Each one appears only when its fact was given.
  var TELL = {
    en: { title: "Where it all began", adds: ["We were in ", "It smelled like ", "We could hear ", "Outside, it was ", "You looked at me and said, \""],
      season: { winter: "on a cold winter day", spring: "on a bright spring morning", summer: "on a warm summer evening", fall: "on a golden fall afternoon" },
      both: ["Come with me to {city}, {season}.", "Let me take you back to {city}, {season}.", "Close your eyes. We're in {city}, {season}."], city: ["Come with me to {city}.", "Let me take you back to {city}.", "Close your eyes. We're in {city}."], when: ["This story begins {season}.", "It all started {season}.", "Close your eyes. We're going back, {season}."],
      home: { house: "There's a house there that I will always remember.", apartment: "There's an apartment there that I will always remember.", town: "It's a small town, and I still know every corner of it.", farm: "There's a farm there that I will always remember.", sea: "The sea is so close that you can hear it." },
      spot: { backyard: "The best place of all was the backyard.", kitchen: "The best place of all was the kitchen.", living: "The best place of all was the living room.", porch: "The best place of all was the porch.", street: "The best place of all was our street.", park: "The best place of all was the park." },
      people: ["I can still see {people} there.", "I can still hear {people} laughing.", "And there, waiting for me, I see {people}."], thing: ["And I never forgot {thing}.", "I can still remember {thing}.", "Even today, I remember {thing}."], end: ["This is where our story begins.", "Are you ready? This is our story.", "Now, let me tell you what happened..."] },
    es: { title: "Donde todo empezó", adds: ["Estábamos en ", "Olía a ", "Se oía ", "Afuera hacía ", "Me miraste y dijiste: \""],
      season: { winter: "en un día frío de invierno", spring: "en una mañana clara de primavera", summer: "en una tarde tibia de verano", fall: "en una tarde dorada de otoño" },
      both: ["Ven conmigo a {city}, {season}.", "Volvamos a {city}, {season}.", "Cierra los ojos. Estamos en {city}, {season}."], city: ["Ven conmigo a {city}.", "Volvamos a {city}.", "Cierra los ojos. Estamos en {city}."], when: ["Esta historia comienza {season}.", "Todo empezó {season}.", "Cierra los ojos. Volvemos atrás, {season}."],
      home: { house: "Allí hay una casa que siempre voy a recordar.", apartment: "Allí hay un apartamento que siempre voy a recordar.", town: "Es un pueblo pequeño, y todavía conozco cada rincón.", farm: "Allí hay una finca que siempre voy a recordar.", sea: "El mar está tan cerca que se puede oír." },
      spot: { backyard: "El mejor lugar de todos era el patio.", kitchen: "El mejor lugar de todos era la cocina.", living: "El mejor lugar de todos era la sala.", porch: "El mejor lugar de todos era el porche.", street: "El mejor lugar de todos era nuestra calle.", park: "El mejor lugar de todos era el parque." },
      people: ["Todavía puedo ver allí a {people}.", "Todavía puedo oír la risa de {people}.", "Y allí, esperándome, veo a {people}."], thing: ["Y nunca olvidé {thing}.", "Todavía recuerdo {thing}.", "Hasta hoy recuerdo {thing}."], end: ["Aquí comienza nuestra historia.", "¿Listos? Esta es nuestra historia.", "Ahora te cuento lo que pasó..."] },
    fr: { title: "Là où tout a commencé", adds: ["Nous étions dans ", "Ça sentait ", "On entendait ", "Dehors, il faisait ", "Tu m'as regardée et tu as dit : \""],
      season: { winter: "par une froide journée d'hiver", spring: "par un clair matin de printemps", summer: "par une douce soirée d'été", fall: "par un après-midi doré d'automne" },
      both: ["Viens avec moi à {city}, {season}.", "Retournons à {city}, {season}.", "Ferme les yeux. Nous sommes à {city}, {season}."], city: ["Viens avec moi à {city}.", "Retournons à {city}.", "Ferme les yeux. Nous sommes à {city}."], when: ["Cette histoire commence {season}.", "Tout a commencé {season}.", "Ferme les yeux. Nous revenons en arrière, {season}."],
      home: { house: "Il y a là une maison que je n'oublierai jamais.", apartment: "Il y a là un appartement que je n'oublierai jamais.", town: "C'est une petite ville, et j'en connais encore chaque coin.", farm: "Il y a là une ferme que je n'oublierai jamais.", sea: "La mer est si proche qu'on peut l'entendre." },
      spot: { backyard: "Le plus bel endroit, c'était la cour.", kitchen: "Le plus bel endroit, c'était la cuisine.", living: "Le plus bel endroit, c'était le salon.", porch: "Le plus bel endroit, c'était le perron.", street: "Le plus bel endroit, c'était notre rue.", park: "Le plus bel endroit, c'était le parc." },
      people: ["J'y vois encore {people}.", "J'entends encore rire {people}.", "Et là, je vois {people} qui m'attend" ], thing: ["Et je n'ai jamais oublié {thing}.", "Je revois encore {thing}.", "Aujourd'hui encore, je n'oublie pas {thing}."], end: ["C'est ici que commence notre histoire.", "Prêts ? Voici notre histoire.", "Maintenant, je te raconte..."] }
  };
  TELL.fr.people[2] = "Et là, tout près, je vois {people}.";
  function begin(b, lang, n) {
    var T = TELL[lang] || TELL.en, v = { city: (b.city || "").trim(), people: (b.people || "").trim().replace(/[.!]+$/, ""), thing: (b.thing || "").trim().replace(/[.!]+$/, ""), season: T.season[b.season] || "" }, out = [], k = n % 3;
    if (!(v.city || v.people || v.thing || v.season || b.home || b.spot)) return "";
    if (v.city && v.season) out.push(T.both[k]); else if (v.city) out.push(T.city[k]); else if (v.season) out.push(T.when[k]);
    if (T.home[b.home]) out.push(T.home[b.home]); if (T.spot[b.spot]) out.push(T.spot[b.spot]);
    if (v.people) out.push(T.people[k]); if (v.thing) out.push(T.thing[k]); out.push(T.end[k]);
    return fill(out.join(" "), v).slice(0, 700);
  }
  function emailBox(s, to, lang) { // Homfetti sends the link itself, from homfettiletter@hommely.co
    var em = h("input", { type: "email", autocomplete: "email", placeholder: to + "@example.com", "aria-label": "Their email" }), msg = h("p", { class: "small", role: "status" }), go;
    go = h("button", { type: "button", class: "btn", onclick: function () {
      msg.textContent = ""; var v = em.value.trim(); if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) { msg.textContent = "Please check the email address."; em.focus(); return; }
      go.disabled = true; go.textContent = "Sending...";
      api({ op: "mail", id: s.id, owner: s.owner, key: s.key, email: v, lang: lang }).then(function () { msg.textContent = "Sent! " + to + " will get an email from Homfetti with the link."; em.value = ""; go.textContent = "Send another"; go.disabled = false; },
        function (x) { msg.textContent = x.message; go.textContent = "Send by email"; go.disabled = false; });
    } }, "Send by email");
    return h("div", { class: "stack", style: "gap:8px" }, h("b", { text: "Email it to " + to }), h("p", { class: "small muted", text: "Homfetti sends it for you from homfettiletter@hommely.co. We don't keep their address." }), em, h("div", { class: "row" }, go), msg);
  }
  function sealed(l, s) {
    var url = linkOf(s.id, s.key), text = fill((W[l.lang] || W.en).share, l) + " " + url;
    X.render(h("div", { class: "wrap pad narrow stack" }, h("h1", { text: "Sealed with love!" }), X.say("flit", "Your letter for " + l.to + " is ready to fly. Send the link, and I'll do the rest."),
      h("div", { class: "card stack" }, emailBox(s, l.to, l.lang)), h("div", { class: "card stack" }, h("h3", { text: "Or send it another way" }), X.sendButtons(fill((W[l.lang] || W.en).hi, l).split("!")[0] + "!", text), h("label", null, "Or copy the link", h("input", { id: "l-link", readonly: true, value: url, onclick: function (e) { e.target.select(); } })),
        h("p", { class: "small muted", text: "You'll see in Letters when it's opened and how they felt." })),
      h("div", { class: "row" }, h("a", { class: "btn", href: "#/letters" }, "My letters"))));
    window.scrollTo(0, 0);
  }

  window.HomfettiLetters = {
    shelf: shelf, envelopes: envelopes, close: close, shrink: shrink, session: session,
    // Celebration books open with the same envelope, crew and voices.
    play: function (l, media, opts, x) { X = Object.assign(X || {}, x); show(l, media, opts); },
    // The account: what was sent from here, and what came back from the other devices.
    mine: function () { var o = {}; sentList().forEach(function (s) { o[s.id] = { key: s.key, owner: s.owner, to: s.to, template: s.template, at: s.at }; }); return o; },
    take: function (all, sent) {
      if (!all) return false; var now = sentList(), ids = {};
      var list = Object.keys(all).filter(function (k) { return INFO[all[k].template]; }).map(function (k) { return Object.assign({ id: k }, all[k]); }); list.forEach(function (s) { ids[s.id] = 1; });
      now.forEach(function (s) { if (!ids[s.id] && !sent[s.id]) list.push(s); }); list.sort(function (a, b) { return b.at - a.at; });
      var key = function (l) { return l.map(function (s) { return s.id; }).sort().join(); }, changed = key(list) !== key(now); if (changed) keep(list); return changed;
    },
    route: function (p, x) { X = Object.assign(X || {}, x); if (window.HomfettiLetters.simple) { X.easy = true; window.HomfettiLetters.simple = false; } if (p[0] === "l") receive(p[1]); else if (p[0] === "letter") write(p[1]); else if (p[0] === "story") quiz(); else letters(); }
  };
})();
