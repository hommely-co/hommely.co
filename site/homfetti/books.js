/* Homfetti celebration books: everyone adds a page, one person opens it. Uses the helpers of app.js and the letter screen of letters.js. */
(function () {
  "use strict";
  var API = "/api/homfetti-books", STORE = "homfetti:books", PAGES = "homfetti:bookpages", UI = "homfetti:ui", X = null, ticker = null;
  var T = {
    en: {
      name: "Celebration Book", tagline: "Everyone adds a page. One person gets all the love.", other: "Español",
      door: "Everyone adds a page: words, a photo, their own voice. They open it all at once.", start: "Start a book", example: "See an example", plans: "Plans and prices",
      how1: "Start a book", how1t: "Say who it's for and what you're celebrating.", how2: "Share one link", how2t: "Family and friends add a page from their own phone. No sign-up.", how3: "Send the surprise", how3t: "They press the envelope, and the whole family is inside.",
      flit: "I bring everyone together, even from different countries. You start, I'll carry the invitations.",
      mine: "My books", none: "No books here yet.", pagesN: "{n} pages", page1: "1 page", draft: "Not sent yet", sent: "Sent, not opened yet", opened: "Opened", gone: "No longer available", openIt: "Open", own: "In their own voice", loves: "{to} loves it", laugh: "{to} laughed a lot", tears: "{to} cried happy tears", hug: "{to} sent a big hug", opensOn: "Opens {d}",
      newT: "Start a celebration book", occ: "What are we celebrating?", to: "Who is it for?", toP: "Their name", from: "Who is it from?", fromP: "For example: the whole family", lang: "Language of the book", color: "Color", create: "Create the book", busy: "One moment...",
      O: { birthday: "Birthday", anniversary: "Anniversary", wedding: "Wedding", baby: "New baby", graduation: "Graduation", farewell: "Farewell", retirement: "Retirement", getwell: "Get well", thanks: "Thank you", love: "I love you", holiday: "Holidays", other: "Just because" },
      C: { rose: "Rose", night: "Starry night", sunny: "Sunny", lilac: "Lilac", ivory: "Ivory and gold", navy: "Navy and gold", black: "Black and white", sage: "Sage green", kraft: "Brown paper", airmail: "Airmail", garden: "Flower garden", holly: "Christmas green" },
      bookOf: "{to}'s book", invite: "1. Invite everyone", inviteT: "Send this link to family and friends. Not to {to}!", inviteMsg: "It's a surprise for {to}! {from} is making a book together. Add your page here (it takes two minutes):", copyL: "Or copy the link", qr: "Show QR code", noq: "Hide QR code",
      ask: "A note for your guests (optional)", askP: "For example: tell your funniest memory with Rosa",
      pages: "2. The pages", empty: "No pages yet. Add yours first, so everyone sees how it's done.", addMine: "Add my page", up: "Move up", drop: "Remove", dropSure: "Remove for good?", refresh: "Check for new pages",
      extras: "3. Make it special", when: "Choose the day it opens", whenT: "Until then, they see a countdown and nothing else.", day: "Day", time: "Time", zone: "Time zone of the person who opens it", clear: "Open right away",
      game: "Guess who wrote it", gameT: "A quick game before the pages. Needs words from at least 3 people.", gift: "A gift under the gold", giftT: "They scratch the gold to see it. Tell them what's waiting, or add a link to a gift card you bought.", giftN: "What is it?", giftNP: "Dinner for two on Saturday!", giftX: "More details (optional)", giftL: "Link to the gift (optional)", save: "Save", saved: "Saved",
      look: "Try it as {to}", sendT: "4. Send it", ready: "Your book is ready to send.", noPages: "Add at least one page, then you can send it.", need: "This book has {why}. It goes with this plan or a bigger one:", whyN: "{n} pages", whyD: "an opening day", whyG: "a gift", whyW: "the guessing game", and: " and ", freeNote: "To send it free, keep up to {n} pages and leave out the extras in step 3.", sendB: "Seal the book", sendSure: "After this, nobody can add or change pages. Seal it?", yes: "Yes, seal it", notyet: "Not yet", pay: "Continue to payment", upg: "You already have {plan}. You only pay the difference.", have: "Your plan: {plan}", more: "Compare plans",
      off: "Paid plans open soon. Your book is saved, and guests can keep adding pages.", payNote: "One payment, no subscription. You pay on Stripe's secure page.",
      sealed: "Sealed with love!", sealedT: "Send this link to {to}.", sealedW: "You can send it now: it opens by itself on {d}.", shareMsg: "{to}, {from} made something special for you with Homfetti. Tap to open it (turn your sound on):",
      status: "Opened: {o}", notOpen: "Not opened yet", orders: "Purchases", st: { paid: "Paid", refunded: "Refunded", disputed: "Under review", failed: "Didn't go through" }, order: "Order", until: "Everyone's pages are kept until {d}.",
      private: "Copy my private link", privateT: "It opens this page on another phone. Don't share it: whoever has it can change the book.", del: "Delete this book", delSure: "Delete it for everyone?", deleted: "The book was deleted.",
      addT: "Add your page for {to}", closed: "This book was already sent, so it can't take more pages.", yn: "Your name", words: "Your words", wordsP: "A memory, a joke, a wish...", photo: "Add a photo", photoR: "Remove photo", voice: "Record my voice", stop: "Stop", again: "Record again", rem: "Remove recording", maxV: "Up to one minute", put: "Add my page", putting: "Adding your page...", kids: "Only the organizer and {to} see your page. If your photo shows someone else's child, ask their parents first.", sofar: "{n} pages so far. {to} doesn't know yet!", sofar1: "1 page so far. {to} doesn't know yet!", sofar0: "You're the first one! {to} doesn't know yet.",
      thanks: "Your page is in the book!", thanksT: "Shhh... {to} doesn't know yet. The book flies when everyone is ready.", another: "Add another page", takeback: "Take my page back", took: "Your page was removed.", your: "Whose book is next? Make one for someone you love.",
      waitT: "Something is waiting for you, {to}", waitB: "It's from {from}. It opens on {d}.", D: ["days", "hours", "minutes", "seconds"], noOpen: "This book can't be opened", openAgain: "Open it again", makeOne: "Make one for someone I love",
      plT: "Plans and prices", plS: "Start for free. Pay only when your book needs more, once per book, with no subscription.", cur: "Currency", P: { free: "Free", card: "Premium card", party: "Interactive celebration", group: "Group celebration", letter: "Premium audio letter", family: "Family voice collection", memory: "Interactive family memories", lane: "Memory Lane", laneplus: "Family Memories", ipremium: "Premium invitation", iparty: "Interactive celebration invitation", ifull: "Full event package", voices: "Voice collection", capsule: "Future memory capsule", film: "Group celebration video", chronicle: "Family chronicle" }, pf: { free: "A small book from the closest ones", card: "Your own surprise, with a gift to scratch", party: "A family celebration with a game", group: "The whole crowd: school, work, big families" }, r: ["Pages", "Photos and voices on each page", "Read aloud by the storyteller", "Choose the day and time it opens", "Gift under the gold", "Guess-who game", "Kept for"], upTo: "Up to {n}", y1: "1 year", y2: "2 years", d90: "90 days", always: "Always free in Homfetti", alwaysT: "Letters that talk, AI stories, animated cards, events, gift draws, wish lists and the family games.", trial: "These are our opening prices and they may change. Nothing changes for a book you already paid for.", soon: "Paid plans open soon. You can start a book today.",
      prT: "Practice checkout", prS: "This is only a test. No card and no money.", prY: "Approve the practice payment", prN: "Go back without paying", paidT: "Payment received. Thank you!", paidW: "We're waiting for the payment to be confirmed. This page checks by itself.", paidF: "The payment didn't go through, and nothing was unlocked. You can try again.",
      mail: "You've got a Celebration Book!", hi: "Hello, {to}. There's a book for you.", fr: "It's from {from}. Everyone wrote you a page.", title: "{n} people made this for you, {to}.", title1: "This was made for you, {to}.", feel: "How did your book make you feel? Tap a picture.", gq: "Who wrote this?", gr: "Yes! It was {by}.", gw: "It was {by}!", gs: "You guessed {a} of {b}!", gn: "Next one", gd: "Open the pages", ggo: "First, a little game! Guess who wrote each one.", scr: "Scratch the gold with your finger", scrB: "Show me", scrS: "There's one more thing. Scratch the gold!", goTo: "Open the gift", leads: "Goes to {h}",
      mic: "This browser can't record. Open hommely.co/homfetti in Safari or Chrome.", micNo: "Homfetti needs your permission to use the microphone. Allow it and try again.", offline: "You seem to be offline. Check your connection and try again.", wrong: "Something went wrong. Please try again."
    },
    es: {
      name: "Libro de celebración", tagline: "Todos agregan una página. Una persona recibe todo el cariño.", other: "English",
      door: "Todos agregan una página: palabras, una foto, su propia voz. Y lo abre todo de una vez.", start: "Empezar un libro", example: "Ver un ejemplo", plans: "Planes y precios",
      how1: "Empieza un libro", how1t: "Di para quién es y qué celebran.", how2: "Comparte un enlace", how2t: "Familia y amigos agregan su página desde su teléfono. Sin registrarse.", how3: "Envía la sorpresa", how3t: "Presiona el sobre, y ahí está toda la familia.",
      flit: "Yo reúno a todos, aunque estén en países distintos. Tú empiezas y yo llevo las invitaciones.",
      mine: "Mis libros", none: "Todavía no hay libros aquí.", pagesN: "{n} páginas", page1: "1 página", draft: "Sin enviar", sent: "Enviado, sin abrir", opened: "Abierto", gone: "Ya no está disponible", openIt: "Abrir", own: "Con su voz", loves: "A {to} le encanta", laugh: "{to} se rio mucho", tears: "{to} lloró de felicidad", hug: "{to} mandó un abrazo grande", opensOn: "Se abre el {d}",
      newT: "Empezar un libro de celebración", occ: "¿Qué celebramos?", to: "¿Para quién es?", toP: "Su nombre", from: "¿De parte de quién?", fromP: "Por ejemplo: toda la familia", lang: "Idioma del libro", color: "Color", create: "Crear el libro", busy: "Un momento...",
      O: { birthday: "Cumpleaños", anniversary: "Aniversario", wedding: "Boda", baby: "Bebé", graduation: "Graduación", farewell: "Despedida", retirement: "Jubilación", getwell: "Que te mejores", thanks: "Gracias", love: "Te quiero", holiday: "Fiestas", other: "Porque sí" },
      C: { rose: "Rosa", night: "Noche estrellada", sunny: "Soleado", lilac: "Lila", ivory: "Marfil y dorado", navy: "Azul y dorado", black: "Blanco y negro", sage: "Verde salvia", kraft: "Papel café", airmail: "Correo aéreo", garden: "Jardín de flores", holly: "Verde Navidad" },
      bookOf: "El libro de {to}", invite: "1. Invita a todos", inviteT: "Manda este enlace a la familia y a los amigos. ¡A {to} no!", inviteMsg: "¡Es una sorpresa para {to}! {from} prepara un libro entre todos. Agrega tu página aquí (toma dos minutos):", copyL: "O copia el enlace", qr: "Mostrar código QR", noq: "Ocultar código QR",
      ask: "Una nota para tus invitados (opcional)", askP: "Por ejemplo: cuenta tu recuerdo más divertido con Rosa",
      pages: "2. Las páginas", empty: "Todavía no hay páginas. Agrega la tuya primero, para que todos vean cómo se hace.", addMine: "Agregar mi página", up: "Subir", drop: "Quitar", dropSure: "¿Quitar para siempre?", refresh: "Ver si hay páginas nuevas",
      extras: "3. Hazlo especial", when: "Elige el día en que se abre", whenT: "Hasta entonces solo se ve una cuenta regresiva.", day: "Día", time: "Hora", zone: "Zona horaria de quien lo abre", clear: "Que se abra de una vez",
      game: "Adivina quién lo escribió", gameT: "Un juego corto antes de las páginas. Necesita palabras de al menos 3 personas.", gift: "Un regalo bajo el dorado", giftT: "Raspa el dorado para verlo. Cuéntale qué le espera, o agrega el enlace de una tarjeta de regalo que compraste.", giftN: "¿Qué es?", giftNP: "¡Cena para dos el sábado!", giftX: "Más detalles (opcional)", giftL: "Enlace del regalo (opcional)", save: "Guardar", saved: "Guardado",
      look: "Probarlo como {to}", sendT: "4. Envíalo", ready: "Tu libro está listo para enviar.", noPages: "Agrega al menos una página y podrás enviarlo.", need: "Este libro tiene {why}. Va con este plan o con uno más grande:", whyN: "{n} páginas", whyD: "un día de apertura", whyG: "un regalo", whyW: "el juego de adivinar", and: " y ", freeNote: "Para enviarlo gratis, deja hasta {n} páginas y quita los extras del paso 3.", sendB: "Sellar el libro", sendSure: "Después nadie podrá agregar ni cambiar páginas. ¿Lo sellamos?", yes: "Sí, sellarlo", notyet: "Todavía no", pay: "Continuar al pago", upg: "Ya tienes {plan}. Solo pagas la diferencia.", have: "Tu plan: {plan}", more: "Comparar planes",
      off: "Los planes de pago abren pronto. Tu libro está guardado y los invitados pueden seguir agregando páginas.", payNote: "Un solo pago, sin suscripción. Pagas en la página segura de Stripe.",
      sealed: "¡Sellado con cariño!", sealedT: "Manda este enlace a {to}.", sealedW: "Puedes mandarlo ya: se abre solo el {d}.", shareMsg: "{to}, {from} hizo algo especial para ti con Homfetti. Toca para abrirlo (con sonido):",
      status: "Abierto: {o}", notOpen: "Todavía no lo abre", orders: "Compras", st: { paid: "Pagado", refunded: "Reembolsado", disputed: "En revisión", failed: "No se completó" }, order: "Compra", until: "Las páginas de todos se guardan hasta el {d}.",
      private: "Copiar mi enlace privado", privateT: "Abre esta página en otro teléfono. No lo compartas: quien lo tenga puede cambiar el libro.", del: "Borrar este libro", delSure: "¿Borrarlo para todos?", deleted: "El libro se borró.",
      addT: "Agrega tu página para {to}", closed: "Este libro ya se envió y no puede recibir más páginas.", yn: "Tu nombre", words: "Tus palabras", wordsP: "Un recuerdo, un chiste, un deseo...", photo: "Agregar una foto", photoR: "Quitar la foto", voice: "Grabar mi voz", stop: "Parar", again: "Grabar otra vez", rem: "Quitar la grabación", maxV: "Hasta un minuto", put: "Agregar mi página", putting: "Agregando tu página...", kids: "Solo quien organiza y {to} ven tu página. Si en la foto sale el hijo de otra persona, pide permiso a sus padres.", sofar: "Ya hay {n} páginas. ¡{to} todavía no lo sabe!", sofar1: "Ya hay 1 página. ¡{to} todavía no lo sabe!", sofar0: "¡Eres la primera persona! {to} todavía no lo sabe.",
      thanks: "¡Tu página ya está en el libro!", thanksT: "Shhh... {to} todavía no lo sabe. El libro volará cuando todos estén listos.", another: "Agregar otra página", takeback: "Retirar mi página", took: "Tu página se quitó.", your: "¿Para quién será el próximo? Haz uno para alguien que quieres.",
      waitT: "Algo te está esperando, {to}", waitB: "Es de {from}. Se abre el {d}.", D: ["días", "horas", "minutos", "segundos"], noOpen: "Este libro no se puede abrir", openAgain: "Abrirlo otra vez", makeOne: "Hacer uno para alguien que quiero",
      plT: "Planes y precios", plS: "Empieza gratis. Paga solo cuando tu libro necesite más, una vez por libro, sin suscripción.", cur: "Moneda", P: { free: "Gratis", card: "Tarjeta premium", party: "Celebración interactiva", group: "Celebración en grupo", letter: "Carta de voz premium", family: "Colección de voces de la familia", memory: "Recuerdos interactivos de la familia", lane: "Memory Lane", laneplus: "Family Memories", ipremium: "Invitación premium", iparty: "Invitación con celebración interactiva", ifull: "Paquete completo para tu evento", voices: "Colección de voces", capsule: "Cápsula de recuerdos", film: "Video de celebración en grupo", chronicle: "Crónica familiar" }, pf: { free: "Un libro pequeño de los más cercanos", card: "Tu propia sorpresa, con un regalo para raspar", party: "Una celebración familiar con juego", group: "Todos juntos: escuela, trabajo, familias grandes" }, r: ["Páginas", "Fotos y voces en cada página", "Leído en voz alta por la narradora", "Elige el día y la hora en que se abre", "Regalo bajo el dorado", "Juego de adivinar quién", "Se guarda"], upTo: "Hasta {n}", y1: "1 año", y2: "2 años", d90: "90 días", always: "Siempre gratis en Homfetti", alwaysT: "Cartas que hablan, cuentos con IA, tarjetas animadas, eventos, sorteos, listas de deseos y los juegos familiares.", trial: "Son nuestros precios de apertura y pueden cambiar. Un libro que ya pagaste no cambia.", soon: "Los planes de pago abren pronto. Puedes empezar un libro hoy.",
      prT: "Pago de práctica", prS: "Es solo una prueba. Sin tarjeta y sin dinero.", prY: "Aprobar el pago de práctica", prN: "Volver sin pagar", paidT: "Pago recibido. ¡Gracias!", paidW: "Esperamos la confirmación del pago. Esta página revisa sola.", paidF: "El pago no se completó y no se activó nada. Puedes intentarlo otra vez.",
      mail: "¡Tienes un libro de celebración!", hi: "Hola, {to}. Tengo un libro para ti.", fr: "Es de {from}. Todos te escribieron una página.", title: "{n} personas hicieron esto para ti, {to}.", title1: "Esto se hizo para ti, {to}.", feel: "¿Cómo te hizo sentir tu libro? Toca un dibujo.", gq: "¿Quién escribió esto?", gr: "¡Sí! Fue {by}.", gw: "¡Fue {by}!", gs: "¡Adivinaste {a} de {b}!", gn: "La siguiente", gd: "Abrir las páginas", ggo: "¡Primero, un juego! Adivina quién escribió cada una.", scr: "Raspa el dorado con el dedo", scrB: "Mostrar", scrS: "Falta una cosa más. ¡Raspa el dorado!", goTo: "Abrir el regalo", leads: "Lleva a {h}",
      mic: "Este navegador no puede grabar. Abre hommely.co/homfetti en Safari o Chrome.", micNo: "Homfetti necesita tu permiso para usar el micrófono. Permítelo e inténtalo otra vez.", offline: "Parece que no hay conexión. Revísala e inténtalo otra vez.", wrong: "Algo salió mal. Inténtalo otra vez."
    }
  };
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; }
  function ui() { var u = store(UI); return u === "es" || u === "en" ? u : /^es/.test(navigator.language || "") ? "es" : "en"; }
  function t(k, o, lang) { var s = T[lang || ui()][k]; return typeof s === "string" ? s.replace(/\{(\w+)\}/g, function (_, q) { return o && o[q] !== undefined ? o[q] : ""; }) : s; }
  function h() { return X.h.apply(null, arguments); }
  function btn(cls, text, fn, more) { return h("button", Object.assign({ type: "button", class: "btn " + cls, onclick: fn }, more), text); }
  function link(cls, text, href) { return h("a", { class: "btn " + cls, href: href }, text); }
  function api(body) {
    return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({ ui: ui() }, body)) }).then(answer, function () { throw new Error(t("offline")); });
  }
  function answer(r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || t("wrong")); e.status = r.status; throw e; } return j; }); }
  function file(id, page, part, key) { return fetch(API + "?id=" + id + "&page=" + page + "&part=" + part, { headers: { "x-book-key": key } }).then(function (r) { return r.ok ? r.blob() : answer(r); }); }
  function mineAll() { return store(STORE) || {}; }
  function keep(id, x) { var m = mineAll(); if (x) m[id] = x; else delete m[id]; store(STORE, m); }
  function money(n, cur) { try { var whole = n % 100 === 0; return cur.toUpperCase() + " " + new Intl.NumberFormat("en", { style: "currency", currency: cur.toUpperCase(), currencyDisplay: "narrowSymbol", minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(n / 100); } catch (e) { return cur.toUpperCase() + " " + (n / 100).toFixed(2); } }
  function when(ms, zone, lang) { var o = { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }; try { return new Intl.DateTimeFormat(lang || ui(), Object.assign({ timeZone: zone || undefined, timeZoneName: "short" }, o)).format(ms); } catch (e) { return new Date(ms).toLocaleString(); } }
  function dayOf(ms) { return new Date(ms).toLocaleDateString(ui(), { year: "numeric", month: "long", day: "numeric" }); }
  function top(kids, wide) { // every page of the books, with its language button
    return h("div", { class: "wrap pad stack bk" + (wide ? "" : " narrow") }, h("div", { class: "row end" }, btn("xs ghost", t("other"), function () { store(UI, ui() === "es" ? "en" : "es"); again(); }, { lang: ui() === "es" ? "en" : "es" })), kids);
  }
  var again = function () {};
  function page(name, draw) { again = draw; X.title(name); draw(); }
  function wait() { X.render(h("div", { class: "spin" }, X.img("flit"), h("p", { role: "status", text: t("busy") }))); }
  function oops(e, who) { X.render(top([h("h1", { text: who || t("name") }), X.say("flit", e.message), h("div", { class: "row" }, link("spark", t("start"), "#/books"))])); }
  function chips(label, opts, get, set) {
    var box = h("div", { class: "typepick", role: "group", "aria-label": label });
    (function draw() { box.replaceChildren.apply(box, Object.keys(opts).map(function (k) { return h("button", { type: "button", class: "chip", "aria-pressed": String(get() === k), onclick: function () { set(k); draw(); } }, opts[k]); })); })();
    return h("div", { class: "stack", style: "gap:8px" }, h("b", { text: label }), box);
  }
  function sure(b, ask, fn) { b.addEventListener("click", function () { if (b.dataset.sure) return fn(b); var was = b.textContent; b.dataset.sure = "1"; b.textContent = ask; setTimeout(function () { delete b.dataset.sure; if (b.isConnected && !b.disabled) b.textContent = was; }, 5000); }); return b; }
  function share(text, url, id) {
    var box = h("div", { class: "bk-qr", hidden: true }), b;
    return h("div", { class: "stack" }, X.sendButtons(t("name"), text + " " + url), h("label", null, t("copyL"), h("input", { id: id, readonly: true, value: url, onclick: function (e) { e.target.select(); } })),
      h("div", { class: "row" }, b = btn("sm ghost", t("qr"), function () {
        if (!box.firstChild) { var q = qrcode(0, "M"); q.addData(url); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
        box.hidden = !box.hidden; b.textContent = t(box.hidden ? "qr" : "noq");
      })), box);
  }

  // ---------- The door on the home page, and the books page ----------
  function door(x) {
    X = x;
    return h("a", { class: "bk-door", href: "#/books" }, h("span", { class: "bk-stack", "aria-hidden": "true" }, h("i"), h("i"), h("i", null, X.img("spark"))), h("span", null, h("b", { text: t("name") }), h("span", { text: t("door") })));
  }
  function home() {
    var m = mineAll(), ids = Object.keys(m).sort(function (a, b) { return m[b].at - m[a].at; }), list = h("div", { class: "stack" });
    page(t("name"), function () {
      X.render(top([
        h("section", { class: "bk-hero" }, h("div", { class: "stack" }, h("h1", { text: t("name") }), h("p", { class: "lead", text: t("tagline") }), h("div", { class: "row" }, link("spark", t("start"), "#/book/new"), btn("ghost", t("example"), example), link("ghost", t("plans"), "#/plans/books"))),
          h("div", { class: "bk-art", "aria-hidden": "true" }, h("i"), h("i"), h("i", null, X.img("flit"), X.img("pip"), X.img("spark")))),
        list,
        h("ol", { class: "bk-how" }, [1, 2, 3].map(function (n) { return h("li", null, h("b", { text: t("how" + n) }), h("span", { text: t("how" + n + "t") })); })),
        X.say("flit", t("flit")), ids.length ? X.signinHint() : null], true));
      rows();
    });
    function rows(st) {
      if (!ids.length) return list.replaceChildren();
      list.replaceChildren(h("h2", { text: t("mine") }), h("ul", { class: "people" }, ids.map(function (id) {
        var q = st && st[id], s = !st ? t("busy") : !q || q.gone ? t("gone") : q.reaction ? t(q.reaction === "love" ? "loves" : q.reaction, q) : q.opened ? t("opened") : q.state === "sent" ? (q.openAt > Date.now() ? t("opensOn", { d: when(q.openAt) }) : t("sent")) : t("draft");
        return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: t("bookOf", { to: q && q.to || m[id].to }) }), h("div", { class: "small muted", text: s + (q && !q.gone ? " · " + (q.pages === 1 ? t("page1") : t("pagesN", { n: q.pages })) + " · " + t("P")[q.plan] : "") })),
          q && q.gone ? btn("sm ghost", t("drop"), function () { keep(id); X.bookGone(id); home(); }) : link("sm", t("openIt"), "#/book/" + id));
      })));
    }
    if (ids.length) api({ op: "mine", books: ids.slice(0, 40).map(function (id) { return { id: id, owner: m[id].owner }; }) }).then(function (r) { rows(r.books); }, function () {});
  }

  // ---------- Starting one ----------
  function create() {
    var pre = window.HomfettiSay.last || {}, d = { occasion: pre.occasion || "birthday", to: pre.to || "", from: "", lang: ui(), color: "rose" };
    page(t("newT"), function () {
      var err = h("p", { class: "err", role: "alert" }), b;
      X.render(top([h("h1", { text: t("newT") }), h("form", { class: "card stack", onsubmit: function (e) {
        e.preventDefault(); err.textContent = ""; b.disabled = true; b.textContent = t("busy");
        api(Object.assign({ op: "create" }, d)).then(function (r) { keep(r.id, { owner: r.owner, to: d.to, at: Date.now() }); X.letterSent(); X.go("#/book/" + r.id); }).catch(function (x) { err.textContent = x.message; b.disabled = false; b.textContent = t("create"); });
      } }, chips(t("occ"), t("O"), function () { return d.occasion; }, function (k) { d.occasion = k; }), input(d, "to", t("to"), { id: "bk-to", maxlength: 40, required: true, placeholder: t("toP"), autocomplete: "off" }), input(d, "from", t("from"), { id: "bk-from", maxlength: 60, required: true, placeholder: t("fromP") }),
        chips(t("lang"), { en: "English", es: "Español" }, function () { return d.lang; }, function (k) { d.lang = k; }), window.HomfettiLetters.envelopes(t("color"), t("C"), function () { return d.color; }, function (k) { d.color = k; }), err, h("div", { class: "row" }, b = h("button", { class: "btn spark", type: "submit" }, t("create"))))]));
    });
  }
  function input(d, key, label, attrs, tag) { var i = h(tag || "input", Object.assign({ oninput: function (e) { d[key] = e.target.value; } }, attrs)); i.value = d[key] || ""; return h("label", null, label, i); }

  // ---------- The organizer's page ----------
  function manage(code, extra) {
    var id = code.split(".")[0], given = code.split(".")[1], m = mineAll();
    if (given) { keep(id, { owner: given, to: m[id] && m[id].to || "", at: Date.now() }); history.replaceState(null, "", "#/book/" + id); m = mineAll(); }
    if (!m[id]) return page(t("name"), function () { oops(new Error(t("gone"))); });
    var owner = m[id].owner, b = null, r0 = null, paid = "", tries = 0;
    wait();
    function load(q) { return api(Object.assign({ op: "manage", id: id, owner: owner }, q)).then(function (r) { r0 = Object.assign({}, r0, r); b = r.book; if (m[id].to !== b.to) keep(id, Object.assign(m[id], { to: b.to })); return r; }); }
    function here() { return location.hash.indexOf("#/book/" + id) === 0; }
    var order = extra[0] === "paid" && extra[1];
    (order ? (function check() { return load({ op: "confirm", order: order }).then(function (r) { paid = r.order.status; if (paid === "pending" && tries++ < 20) setTimeout(function () { if (here()) check().then(function () { if (here()) again(); }, function () {}); }, 3000); }); })() : load()).then(function () { if (here()) { page(t("bookOf", b), draw); if (order && paid === "paid") history.replaceState(null, "", "#/book/" + id); } }, function (e) { if (here()) { again = function () { oops(e); }; again(); } });

    function draw() {
      var kids = [h("h1", { text: t("bookOf", b) })];
      if (paid) kids.push(h("div", { class: "card bk-paid", role: "status" }, X.say(paid === "paid" ? "spark" : "pip", paid === "paid" ? t("paidT") : paid === "pending" ? t("paidW") : t("paidF"))));
      if (b.state === "sent") kids = kids.concat(sent()); else kids = kids.concat(invite(), pages(), special(), sending());
      kids.push(bought(), h("div", { class: "card stack" }, h("p", { class: "small muted", text: t("privateT") }), h("div", { class: "row" }, btn("sm ghost", t("private"), function () { X.copy(X.base() + "#/book/" + id + "." + owner, "OK!"); }),
        sure(btn("sm danger", t("del")), t("delSure"), function () { api({ op: "delete", id: id, owner: owner }).then(function () { keep(id); X.bookGone(id); X.toast(t("deleted")); X.go("#/books"); }, function (e) { X.toast(e.message); }); }))));
      X.render(top(kids));
    }
    function url(k) { return X.base() + (k === "invite" ? "#/add/" : "#/b/") + id + "." + b[k]; }
    function invite() {
      var d = { ask: b.ask };
      return h("section", { class: "card stack" }, h("h2", { text: t("invite") }), h("p", { text: t("inviteT", b) }), share(t("inviteMsg", b, b.lang), url("invite"), "bk-invite"),
        h("label", null, t("ask"), input1(d, "ask", { maxlength: 300, placeholder: t("askP"), onchange: function () { save({ ask: d.ask }); } })));
    }
    function input1(d, key, attrs, tag) { var i = h(tag || "input", Object.assign({ oninput: function (e) { d[key] = e.target.value; } }, attrs)); i.value = d[key] || ""; return i; }
    function save(x) { return api(Object.assign({ op: "edit", id: id, owner: owner, to: b.to, from: b.from, occasion: b.occasion, lang: b.lang, color: b.color, openAt: b.openAt, zone: b.zone, game: b.game, gift: b.gift, ask: b.ask }, x)).then(function (r) { b = r.book; X.toast(t("saved")); }, function (e) { X.toast(e.message); throw e; }); }
    function pages() {
      var form = h("div"), list = h("ul", { class: "bk-pages" }, b.pages.map(function (p, i) {
        var th = null; if (p.photo) { th = h("img", { alt: "", class: "bk-th" }); file(id, p.id, "photo", owner).then(function (z) { th.src = URL.createObjectURL(new Blob([z], { type: "image/jpeg" })); }, function () {}); }
        return h("li", null, th, h("div", null, h("b", { text: p.by }), p.text ? h("p", { text: p.text }) : null, p.voice ? h("span", { class: "bk-v", text: "♪ " + t("own") }) : null),
          h("div", { class: "row" }, i ? btn("xs ghost", t("up"), function () { var o = b.pages.map(function (q) { return q.id; }); o.splice(i, 1); o.splice(i - 1, 0, p.id); load({ op: "order", pages: o }).then(draw, function (e) { X.toast(e.message); }); }) : null, sure(btn("xs danger", t("drop")), t("dropSure"), function () { load({ op: "drop", page: p.id }).then(draw, function (e) { X.toast(e.message); }); })));
      }));
      return h("section", { class: "card stack" }, h("h2", { text: t("pages") + (b.pages.length ? " (" + b.pages.length + ")" : "") }), b.pages.length ? list : h("p", { text: t("empty") }), form,
        h("div", { class: "row" }, btn("teal", t("addMine"), function (e) { e.currentTarget.hidden = true; form.replaceChildren(pageForm({ id: id, owner: owner }, b, function () { load().then(draw); })); }), btn("sm ghost", t("refresh"), function () { load().then(draw, function (e) { X.toast(e.message); }); })));
    }
    function special() {
      var zones = [], mineZ = "UTC"; try { mineZ = Intl.DateTimeFormat().resolvedOptions().timeZone; zones = Intl.supportedValuesOf("timeZone"); } catch (e) {} if (zones.indexOf(mineZ) < 0) zones.unshift(mineZ);
      var z = b.zone || mineZ, lo = b.openAt ? local(b.openAt, z) : ["", "09:00"], d = { day: lo[0], time: lo[1], zone: z }, g = Object.assign({ title: "", text: "", link: "" }, b.gift), err = h("p", { class: "err", role: "alert" }), gerr = h("p", { class: "err", role: "alert" });
      function tag(p) { return h("span", { class: "bk-tag", text: t("P")[p] + " +" }); }
      function tz() { var s = h("select", { id: "bk-zone", onchange: function (e) { d.zone = e.target.value; } }, zones.map(function (q) { return h("option", { value: q }, q.replace(/_/g, " ")); })); s.value = d.zone; return s; }
      return h("section", { class: "card stack" }, h("h2", { text: t("extras") }),
        h("details", { class: "bk-x", open: !!b.openAt }, h("summary", null, h("b", { text: t("when") }), tag("card")), h("div", { class: "stack" }, h("p", { class: "small muted", text: t("whenT") }), h("div", { class: "bk-two" }, h("label", null, t("day"), input1(d, "day", { type: "date", id: "bk-day" })), h("label", null, t("time"), input1(d, "time", { type: "time", id: "bk-time" }))), h("label", null, t("zone"), tz()), err,
          h("div", { class: "row" }, btn("sm teal", t("save"), function () { err.textContent = ""; if (!d.day || !d.time) return; save({ openAt: epoch(d.day, d.time, d.zone), zone: d.zone }).then(draw, function (e) { err.textContent = e.message; }); }), b.openAt ? btn("sm ghost", t("clear"), function () { save({ openAt: null }).then(draw, function () {}); }) : null))),
        h("details", { class: "bk-x", open: !!b.gift }, h("summary", null, h("b", { text: t("gift") }), tag("card")), h("div", { class: "stack" }, h("p", { class: "small muted", text: t("giftT") }), h("label", null, t("giftN"), input1(g, "title", { id: "bk-gift", maxlength: 80, placeholder: t("giftNP") })), h("label", null, t("giftX"), input1(g, "text", { maxlength: 400 }, "textarea")), h("label", null, t("giftL"), input1(g, "link", { type: "url", inputmode: "url", maxlength: 500, placeholder: "https://" })), gerr,
          h("div", { class: "row" }, btn("sm teal", t("save"), function () { gerr.textContent = ""; save({ gift: g }).then(draw, function (e) { gerr.textContent = e.message; }); }), b.gift ? btn("sm ghost", t("drop"), function () { save({ gift: null }).then(draw, function () {}); }) : null))),
        h("label", { class: "check bk-x" }, h("input", { type: "checkbox", id: "bk-game", checked: b.game || null, onchange: function (e) { save({ game: e.target.checked }).then(draw, draw); } }), h("span", null, h("b", { text: t("game") }), " ", tag("party"), h("small", { text: " " + t("gameT") }))));
    }
    function why() { var F = r0.free, a = []; if (b.pages.length > F.pages) a.push(t("whyN", { n: b.pages.length })); if (b.openAt) a.push(t("whyD")); if (b.gift) a.push(t("whyG")); if (b.game) a.push(t("whyW")); var l = a.pop(); return a.length ? a.join(", ") + t("and") + l : l || ""; }
    function sending() {
      var box = h("section", { class: "card stack", id: "bk-send" }, h("h2", { text: t("sendT") })), fits = RANK.indexOf(b.plan) >= RANK.indexOf(b.needs);
      if (!b.pages.length) { box.append(h("p", { text: t("noPages") })); return box; }
      box.append(h("div", { class: "row" }, btn("flit", t("look", b), function () { play(b, owner, { preview: true }); })));
      if (b.plan !== "free") box.append(h("p", null, h("b", { text: t("have", { plan: t("P")[b.plan] }) })));
      if (fits) { box.append(h("p", { text: t("ready") }), sealer()); return box; }
      var pick = b.needs, slot = h("div", { class: "stack" }), err = h("p", { class: "err", role: "alert" });
      box.append(h("p", { text: t("need", { why: why() }) }), slot, err, h("p", { class: "small muted", text: t("freeNote", { n: r0.free.pages }) }));
      api({ op: "plans" }).then(function (c) {
        var cur = (r0.orders.filter(function (o) { return o.status === "paid"; })[0] || {}).currency || c.currency, had = r0.orders.reduce(function (s, o) { return s + (o.status === "paid" ? o.amount : 0); }, 0);
        (function show() {
          var go;
          slot.replaceChildren(h("div", { class: "bk-pick", role: "group", "aria-label": t("plans") }, RANK.slice(RANK.indexOf(b.needs)).map(function (k) { return h("button", { type: "button", "aria-pressed": String(pick === k), onclick: function () { pick = k; show(); } }, h("b", { text: t("P")[k] }), h("span", { text: t("upTo", { n: c.plans[k].pages }) + " " + t("r")[0].toLowerCase() }), h("strong", { text: money(c.prices[cur][k] - had, cur) })); })),
            had ? h("p", { class: "small", text: t("upg", { plan: t("P")[b.plan] }) }) : "",
            c.mode === "off" ? h("p", { class: "bk-soon", text: t("off") }) : h("div", { class: "row" }, go = btn("spark", t("pay") + " · " + money(c.prices[cur][pick] - had, cur), function () { err.textContent = ""; go.disabled = true; api({ op: "checkout", id: id, owner: owner, plan: pick, currency: cur }).then(function (r) { location.href = r.url; if (r.url.indexOf("#/pay/") > 0) go.disabled = false; }, function (e) { go.disabled = false; err.textContent = e.message; }); }), link("sm ghost", t("more"), "#/plans")),
            h("p", { class: "small muted", text: t("payNote") }));
        })();
      }, function (e) { err.textContent = e.message; });
      return box;
    }
    function sealer() {
      var box = h("div", { class: "stack" });
      (function first() { box.replaceChildren(h("div", { class: "row" }, btn("spark", t("sendB"), function () {
        var go; box.replaceChildren(h("p", { role: "status" }, h("b", { text: t("sendSure") })), h("div", { class: "row" }, go = btn("spark", t("yes"), function () { go.disabled = true; load({ op: "send" }).then(function () { paid = ""; draw(); window.scrollTo(0, 0); }, function (e) { X.toast(e.message); first(); }); }), btn("ghost", t("notyet"), first)));
      }))); })();
      return box;
    }
    function sent() {
      return [X.say("flit", t("sealed")), h("section", { class: "card stack" }, h("h2", { text: t("sealedT", b) }), b.openAt > Date.now() ? h("p", { text: t("sealedW", { d: when(b.openAt, b.zone) }) }) : null, share(t("shareMsg", b, b.lang), url("key"), "bk-link"),
        h("p", null, h("b", { text: b.reaction ? t(b.reaction === "love" ? "loves" : b.reaction, b) : b.opened ? t("status", { o: dayOf(b.opened) }) : t("notOpen") })), h("p", { class: "small muted", text: t("until", { d: dayOf(b.exp) }) }), h("div", { class: "row" }, btn("sm ghost", t("look", b), function () { play(b, owner, { preview: true }); })))];
    }
    function bought() { return r0.orders.length ? h("section", { class: "card stack" }, h("h3", { text: t("orders") }), r0.orders.map(function (o) { return h("p", { class: "small" }, h("b", { text: t("P")[o.plan] + " · " + money(o.amount, o.currency) }), " · " + t("st")[o.status] + " · " + dayOf(o.at), h("br"), h("span", { class: "muted", text: t("order") + " " + o.id })); })) : null; }
  }
  var RANK = ["free", "card", "party", "group"];

  // A wall-clock time in another time zone, as the moment it happens, and back.
  function local(ms, zone) { var p = {}; new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ms).forEach(function (x) { p[x.type] = x.value; }); return [p.year + "-" + p.month + "-" + p.day, p.hour + ":" + p.minute]; }
  function epoch(day, time, zone) { var want = Date.parse(day + "T" + time + ":00Z"), at = want; for (var i = 0; i < 3; i++) { var l = local(at, zone); at += want - Date.parse(l[0] + "T" + l[1] + ":00Z"); } return at; }

  // ---------- Writing a page ----------
  function pageForm(who, b, done) {
    var pre = who.owner && window.HomfettiSay.last, d = { by: store("homfetti:myname") || "", text: pre ? pre.text.slice(0, 600) : "" }, photo = null, voice = null, err = h("p", { class: "err", role: "alert" }), pic = h("div", { class: "stack" }), rec = h("div", { class: "stack" }), go, live = null;
    function drawPic() {
      pic.replaceChildren(photo ? h("div", { class: "stack" }, h("img", { class: "lt-thumb", alt: "", src: URL.createObjectURL(photo) }), h("div", null, btn("xs ghost", t("photoR"), function () { photo = null; drawPic(); }))) :
        h("label", { class: "btn sm ghost lt-file" }, t("photo"), h("input", { type: "file", accept: "image/*", onchange: function (e) { var f = e.target.files[0]; if (f) window.HomfettiLetters.shrink(f).then(function (z) { photo = z; drawPic(); }, function (x) { err.textContent = x.message; }); } })));
    }
    function drawRec() {
      var clock = h("span", { class: "small muted", role: "status", text: voice ? "" : t("maxV") }), rb;
      rec.replaceChildren(voice ? h("audio", { controls: true, src: voice.url }) : "", h("div", { class: "row" }, rb = btn("sm teal", voice ? t("again") : t("voice"), function () {
        err.textContent = "";
        if (live) return live.stop();
        if (!navigator.mediaDevices || !window.MediaRecorder) { err.textContent = t("mic"); return; }
        rb.disabled = true; window.HomfettiLetters.session("play-and-record");
        navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (s) {
          rb.disabled = false; var type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].filter(function (z) { return MediaRecorder.isTypeSupported(z); })[0], bits = [], t0 = Date.now();
          var r = new MediaRecorder(s, Object.assign({ audioBitsPerSecond: 64000 }, type ? { mimeType: type } : {})), tick = setInterval(function () { var n = Math.floor((Date.now() - t0) / 1000); clock.textContent = "0:" + ("0" + n).slice(-2) + " / 1:00"; if ((n >= 60 || !rec.isConnected) && r.state !== "inactive") r.stop(); }, 400);
          r.ondataavailable = function (e) { if (e.data.size) bits.push(e.data); };
          r.onstop = function () { clearInterval(tick); live = null; go.disabled = false; s.getTracks().forEach(function (z) { z.stop(); }); window.HomfettiLetters.session("playback"); var ty = /webm/.test(r.mimeType || type) ? "audio/webm" : "audio/mp4", z = new Blob(bits, { type: ty }); if (z.size) voice = { blob: z, type: ty, url: URL.createObjectURL(z) }; drawRec(); };
          live = r; go.disabled = true; r.start(1000); rb.textContent = t("stop"); rb.classList.add("live");
        }, function () { rb.disabled = false; err.textContent = t("micNo"); });
      }), voice ? btn("xs ghost", t("rem"), function () { voice = null; drawRec(); }) : null, clock));
    }
    var f = h("form", { class: "stack bk-form", onsubmit: function (e) {
      e.preventDefault(); err.textContent = ""; go.disabled = true; go.textContent = t("putting"); var got;
      function up(part, blob, tries) { return fetch(API + "?ui=" + ui() + "&id=" + who.id + "&page=" + got.page + "&part=" + part, { method: "PUT", headers: { "x-book-key": got.secret, "content-type": "application/octet-stream" }, body: blob }).then(answer, function () { throw new Error(t("offline")); }).catch(function (x) { if (tries && !(x.status < 500)) return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return up(part, blob, tries - 1); }); throw x; }); }
      api(Object.assign({ op: "add" }, who, { by: d.by, text: d.text, photo: !!photo, voice: voice ? voice.type : "" })).then(function (r) { got = r; return photo && up("photo", photo, 2); }).then(function () { return voice && up("voice", voice.blob, 2); }).then(function () { return api({ op: "done", id: who.id, page: got.page, secret: got.secret }); })
        .then(function () { if (pre) window.HomfettiSay.last = null; store("homfetti:myname", d.by); var all = store(PAGES) || []; all.unshift({ id: who.id, page: got.page, secret: got.secret, by: d.by }); store(PAGES, all.slice(0, 60)); done(got); }).catch(function (x) { err.textContent = x.message; go.disabled = false; go.textContent = t("put"); });
    } }, input(d, "by", t("yn"), { id: "bk-by", maxlength: 40, required: true, autocomplete: "name" }), input(d, "text", t("words"), { id: "bk-text", maxlength: 600, rows: 5, placeholder: t("wordsP") }, "textarea"), h("div", null, btn("xs ghost", window.HomfettiSay.name(), function () { window.HomfettiSay.open(X, { to: b.to, lang: b.lang, done: function (z) { var q = f.querySelector("#bk-text"); q.value = d.text = z.slice(0, 600); q.focus(); } }); })), pic, rec, h("p", { class: "small muted", text: t("kids", b) }), err, h("div", { class: "row" }, go = h("button", { class: "btn spark", type: "submit" }, t("put"))));
    drawPic(); drawRec(); return f;
  }
  function guest(code) {
    var id = code.split(".")[0], inv = code.split(".")[1]; wait();
    api({ op: "invited", id: id, invite: inv }).then(function (r) {
      var b = r.book, state = b.closed ? "closed" : "form", last = null; if (!store(UI)) store(UI, b.lang);
      page(t("addT", b), function () {
        var old = (store(PAGES) || []).filter(function (p) { return p.id === id; }), hd = h("div", { class: "bk-guest lt-" + b.color }, h("div", { class: "bk-crew", "aria-hidden": "true" }, X.img("flit"), X.img("pip"), X.img("spark")), h("p", { text: t("O")[b.occasion] }), h("h1", { text: state === "thanks" ? t("thanks") : t("addT", b) }));
        var back = old.length ? h("div", { class: "row" }, old.map(function (p) { return sure(btn("xs ghost", t("takeback") + (old.length > 1 ? " (" + p.by + ")" : "")), t("dropSure"), function () { api({ op: "undo", id: id, page: p.page, secret: p.secret }).catch(function (e) { if (e.status !== 404) throw e; }).then(function () { store(PAGES, (store(PAGES) || []).filter(function (q) { return q.page !== p.page; })); if (b.count) b.count--; X.toast(t("took")); state = b.closed ? "closed" : "form"; again(); }, function (e) { X.toast(e.message); }); }); })) : null;
        X.render(top(state === "thanks" ? [hd, X.say("pip", t("thanksT", b)), h("div", { class: "row" }, btn("teal", t("another"), function () { state = "form"; again(); })), back, h("div", { class: "card stack bk-next" }, h("h3", { text: t("your") }), h("div", { class: "row" }, link("spark", t("start"), "#/book/new"), btn("ghost sm", t("example"), example)))] :
          state === "closed" ? [hd, X.say("flit", t("closed")), back, link("spark", t("start"), "#/books")] :
          [hd, X.say("flit", b.count ? t(b.count === 1 ? "sofar1" : "sofar", { n: b.count, to: b.to }) : t("sofar0", b)), b.ask ? h("p", { class: "card", text: "“" + b.ask + "” " + b.from }) : null, h("div", { class: "card" }, pageForm({ id: id, invite: inv }, b, function () { b.count++; state = "thanks"; again(); window.scrollTo(0, 0); })), back]));
      });
    }).catch(function (e) { page(t("name"), function () { oops(e); }); });
  }

  // ---------- Opening it ----------
  function reader(code) {
    var id = code.split(".")[0], key = code.split(".")[1], own = !!mineAll()[id]; wait();
    api({ op: "open", id: id, key: key }).then(function (r) {
      if (location.hash.indexOf(id) < 0) return; var b = r.book; if (!store(UI)) store(UI, b.lang);
      if (b.locked) return soon(b, code);
      page(t("bookOf", b), function () { X.render(top([h("h1", { text: t("bookOf", b) }), h("div", { class: "row" }, btn("spark", t("openAgain"), run)), h("div", { class: "card stack bk-next" }, h("h3", { text: t("your") }), h("div", { class: "row" }, link("teal", t("makeOne"), "#/book/new"))), h("p", { class: "small muted" }, h("a", { href: "https://hommely.co/contact" }, "Hommely"))])); });
      function run() { play(b, key, { onopen: function () { if (!own) api({ op: "opened", id: id, key: key }).catch(function () {}); }, onreact: function (k) { if (!own) api({ op: "react", id: id, key: key, kind: k }).catch(function () {}); } }); }
      run();
    }).catch(function (e) { page(t("name"), function () { oops(e, t("noOpen")); }); });
  }
  function soon(b, code) {
    var off = b.now - Date.now(), nums = [0, 1, 2, 3].map(function () { return h("b", { text: "0" }); });
    page(t("name"), function () {
      X.render(h("div", { class: "bk-soonpage lt-" + b.color }, h("div", { class: "bk-crew", "aria-hidden": "true" }, X.img("flit"), X.img("pip"), X.img("spark")), h("h1", { text: t("waitT", b, b.lang) }), h("div", { class: "bk-count", role: "timer" }, nums.map(function (n, i) { return h("span", null, n, h("small", { text: T[b.lang].D[i] })); })), h("p", { text: t("waitB", { from: b.from, d: when(b.openAt, undefined, b.lang) }, b.lang) })));
      clearInterval(ticker); ticker = null; (function tick() { var s = Math.max(0, Math.round((b.openAt - Date.now() - off) / 1000)); [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach(function (v, i) { nums[i].textContent = v; }); if (!s) { clearInterval(ticker); setTimeout(function () { if (location.hash.indexOf(code) > 0) reader(code); }, 1200); return; } if (!ticker) ticker = setInterval(tick, 1000); })();
    });
  }
  // One book on the letter screen: a small game, everyone's pages, and the gift.
  function play(b, key, more, media) {
    var L = b.lang, got = {}, x = function (k, o) { return t(k, o, L); }, people = b.pages.map(function (p) { return p.by; }).filter(function (n, i, a) { return a.indexOf(n) === i; });
    media = media || function (name) { var p = b.pages[Number(name.slice(1))], part = name[0] === "p" ? "photo" : "voice"; return got[name] || (got[name] = file(b.id, p.id, part, key).then(function (z) { return URL.createObjectURL(new Blob([z], { type: part === "photo" ? "image/jpeg" : p.voice })); })); };
    window.HomfettiLetters.play({ to: b.to, from: b.from, lang: L, color: b.color, template: "album", reader: "story", message: "", rec: {}, said: [], pages: b.pages.map(function (p, i) { return { say: p.voice ? i : null }; }) }, media, Object.assign({
      after: "#/books", words: { mail: x("mail"), hi: x("hi"), from: x("fr"), album: people.length > 1 ? x("title", { n: people.length, to: b.to }) : x("title1", b), feel: x("feel"), reply: x("makeOne") },
      pages: function (z) {
        var h = z.h;
        if (b.game) guess(z);
        b.pages.forEach(function (p, i) { z.add("s-book" + (p.photo ? " has" : ""), [p.voice ? ["pip", p.text || p.by, "s" + i] : ["pip", p.by + ". " + p.text]], [p.photo ? h("figure", null, z.photo(i, p.by)) : null, h("div", { class: "bk-words" }, p.text ? h("p", { text: p.text }) : p.voice ? h("div", { class: "wave", "aria-hidden": "true" }, [1, 2, 3, 4, 5, 6, 7].map(function () { return h("i"); })) : null, h("b", { text: p.by }))], { gap: 2600 }); });
        if (b.gift) scratch(z);
      }
    }, more), X);

    function guess(z) {
      var h = z.h, seen = {}, pool = b.pages.filter(function (p) { return p.text && !seen[p.by] && (seen[p.by] = 1); }); if (pool.length < 3) return;
      var qs = mix(pool).slice(0, 4), box = h("div", { class: "bk-game" }), n = 0, right = 0;
      (function ask() {
        var q = qs[n], said = q.text.length > 150 ? q.text.slice(0, 150).replace(/\s\S*$/, "") + "..." : q.text, tell = h("p", { class: "bk-tell", role: "status" }), next = h("button", { type: "button", class: "lt-play", hidden: true, onclick: function () { n++; if (n < qs.length) return ask(); box.replaceChildren(h("h2", { text: x("gs", { a: right, b: qs.length }) }), h("button", { type: "button", class: "lt-play", onclick: z.next }, x("gd"))); z.pop(); z.chime([523, 659, 784, 1047]); box.querySelector("button").focus(); } }, n < qs.length - 1 ? x("gn") : "OK");
        var names = mix([q.by].concat(mix(pool.filter(function (p) { return p.by !== q.by; })).slice(0, 2).map(function (p) { return p.by; }))), bs;
        box.replaceChildren(h("small", { text: (n + 1) + " / " + qs.length }), h("h2", { text: x("gq") }), h("p", { class: "bk-quote", text: "“" + said + "”" }), h("div", { class: "bk-names" }, bs = names.map(function (m) { return h("button", { type: "button", onclick: function (e) { var ok = m === q.by; if (ok) right++; bs.forEach(function (c) { c.disabled = true; if (c.textContent === q.by) c.classList.add("yes"); }); if (!ok) e.currentTarget.classList.add("no"); tell.textContent = x(ok ? "gr" : "gw", q); z.chime(ok ? [784, 988, 1319] : [392, 330]); next.hidden = false; next.focus(); } }, m); })), tell, next);
      })();
      z.add("s-game", [["spark", x("ggo")]], box, { stay: true });
    }
    function scratch(z) {
      var h = z.h, g = b.gift, host = ""; try { host = g.link ? new URL(g.link).hostname : ""; } catch (e) {}
      var under = h("div", { class: "bk-gift" }, z.img("spark"), h("h2", { text: g.title }), g.text ? h("p", { text: g.text }) : null, host ? h("a", { class: "btn spark", href: g.link, target: "_blank", rel: "noopener noreferrer" }, x("goTo")) : null, host ? h("small", { text: x("leads", { h: host }) }) : null), c = h("canvas", { "aria-hidden": "true" }), show = h("button", { type: "button", class: "lt-small", onclick: open }, x("scrB")), card = h("div", { class: "bk-card" }, under, c), hint = h("p", { text: x("scr") }), done = false, drawn = false, down = false, was = null, k;
      under.inert = true;
      function gold() {
        var r = card.getBoundingClientRect(); if (!r.width) return; var d = Math.min(2, window.devicePixelRatio || 1); c.width = r.width * d; c.height = r.height * d; k = c.getContext("2d"); k.scale(d, d);
        var q = k.createLinearGradient(0, 0, r.width, r.height); ["#f3cf73", "#d99b2b", "#ffe9ad", "#c98618", "#f5d684"].forEach(function (v, i) { q.addColorStop(i / 4, v); }); k.fillStyle = q; k.fillRect(0, 0, r.width, r.height); k.fillStyle = "rgba(255,255,255,.5)"; for (var i = 0; i < 90; i++) k.fillRect((i * 137.5) % r.width, (i * 71.3) % r.height, 3, 3);
        k.globalCompositeOperation = "destination-out"; k.lineWidth = 46; k.lineCap = k.lineJoin = "round"; drawn = true;
      }
      function open() { if (done) return; done = true; c.classList.add("off"); under.inert = false; show.hidden = hint.hidden = true; z.pop(); z.chime([523, 659, 784, 1047, 1319]); z.talk([["spark", g.title + ". " + g.text]]); }
      function at(e) { var r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
      c.addEventListener("pointerdown", function (e) { if (!drawn) return; down = true; was = at(e); c.setPointerCapture(e.pointerId); });
      c.addEventListener("pointermove", function (e) { if (!down || done) return; var p = at(e); k.beginPath(); k.moveTo(was[0], was[1]); k.lineTo(p[0], p[1]); k.stroke(); was = p; });
      c.addEventListener("pointerup", function () { down = false; if (done || !drawn) return; var a = k.getImageData(0, 0, c.width, c.height).data, n = 0, m = 0; for (var i = 3; i < a.length; i += 400) { m++; if (a[i] < 60) n++; } if (n / m > .42) open(); });
      if (window.ResizeObserver) new ResizeObserver(function () { if (!done) gold(); }).observe(card); else setTimeout(gold, 800);
      z.add("s-gift", [["spark", x("scrS")]], [hint, card, show], { stay: true });
    }
  }
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), q = a[i]; a[i] = a[j]; a[j] = q; } return a; }
  function example() {
    var es = ui() === "es", P = es ? [["Tía Marta", "¿Te acuerdas del pastel que se cayó en la fiesta? Nos lo comimos igual, con cucharas y en el piso. Fue el mejor cumpleaños."], ["Diego", "Gracias por enseñarme a montar en bicicleta. Todavía freno con los pies."], ["Abuelo Luis", "Desde el día en que naciste, la casa suena más alegre. Te quiero mucho."]] : [["Aunt Martha", "Remember the cake that fell at the party? We ate it anyway, with spoons, on the floor. Best birthday ever."], ["Diego", "Thank you for teaching me to ride a bike. I still brake with my feet."], ["Grandpa Luis", "Since the day you were born, the house sounds happier. I love you very much."]];
    play({ id: "", to: "Rosa", from: es ? "toda la familia" : "the whole family", lang: ui(), color: "lilac", game: true, gift: { title: es ? "¡Cena para dos el sábado!" : "Dinner for two on Saturday!", text: es ? "Nosotros cuidamos a los niños." : "We'll watch the kids.", link: "" }, pages: P.map(function (p, i) { return { id: "e" + i, by: p[0], text: p[1], photo: false, voice: "" }; }) }, "", { preview: true });
  }

  // ---------- Plans ----------
  function plans() {
    var c = null; wait(); api({ op: "hit", what: "plans" }).catch(function () {});
    api({ op: "plans" }).then(function (r) { c = r; page(t("plT"), draw); }, function (e) { page(t("plT"), function () { oops(e, t("plT")); }); });
    function draw() {
      var cur = c.currency, curs = Object.keys(c.prices), R = t("r");
      function yes(v) { return v ? h("span", { class: "yes", "aria-label": ui() === "es" ? "Sí" : "Yes", text: "✓" }) : h("span", { class: "no", "aria-label": "No", text: "–" }); }
      var sel = curs.length > 1 ? h("select", { id: "bk-cur", onchange: function (e) { c.currency = e.target.value; draw(); } }, curs.map(function (k) { return h("option", { value: k }, k.toUpperCase()); })) : null; if (sel) sel.value = cur;
      X.render(top([h("h1", { text: t("plT") }), h("p", { class: "lead", text: t("plS") }), sel ? h("label", { class: "bk-cur" }, t("cur"), sel) : null, c.mode === "off" ? h("p", { class: "bk-soon", text: t("soon") }) : null,
        h("div", { class: "bk-plans" }, RANK.map(function (k) { var p = c.plans[k]; return h("section", { class: "bk-plan p-" + k }, h("h2", { text: t("P")[k] }), h("strong", { text: k === "free" ? money(0, cur) : money(c.prices[cur][k], cur) }), h("p", { text: t("pf")[k] }), h("dl", null, [[R[0], t("upTo", { n: p.pages })], [R[1], yes(1)], [R[2], yes(1)], [R[3], yes(p.date)], [R[4], yes(p.gift)], [R[5], yes(p.game)], [R[6], p.days > 700 ? t("y2") : p.days > 300 ? t("y1") : t("d90")]].map(function (q) { return h("div", null, h("dt", { text: q[0] }), h("dd", null, q[1])); })), link(k === "free" ? "ghost" : "spark", t("start"), "#/book/new")); })),
        h("div", { class: "card stack" }, h("h2", { text: t("always") }), h("p", { text: t("alwaysT") })), h("p", { class: "small muted", text: t("payNote") + " " + t("trial") }), h("div", { class: "row" }, btn("ghost", t("example"), example))], true));
    }
  }
  function practice(oid) {
    wait();
    api({ op: "practice", order: oid }).then(function (r) {
      page(t("prT"), function () { var go; X.render(top([h("div", { class: "bk-test", text: t("prS") }), h("h1", { text: t("prT") }), h("div", { class: "card stack" }, h("p", null, "Homfetti: " + t("P")[r.order.plan]), h("p", { class: "bk-big", text: money(r.order.amount, r.order.currency) }), h("div", { class: "row" }, go = btn("spark", t("prY"), function () { go.disabled = true; api({ op: "practicePay", order: oid }).then(function () { X.go("#/" + r.back + "/" + r.book + "/paid/" + oid); }, function (e) { go.disabled = false; X.toast(e.message); }); }), link("ghost", t("prN"), "#/" + r.back + "/" + r.book)))])); });
    }, function (e) { page(t("prT"), function () { oops(e, t("prT")); }); });
  }

  // ---------- The owner page (English: only Hommely sees it) ----------
  function owner() {
    var key = ""; try { key = sessionStorage.getItem("homfetti:boss") || ""; } catch (e) {}
    X.title("Owner");
    function ask(msg) { var i, err = h("p", { class: "err", role: "alert", text: msg || "" }); X.render(h("div", { class: "wrap pad narrow stack" }, h("h1", { text: "Owner page" }), h("form", { class: "card stack", onsubmit: function (e) { e.preventDefault(); key = i.value; open(); } }, h("label", null, "Owner password", i = h("input", { id: "bk-boss", type: "password", required: true, autocomplete: "current-password" })), err, h("div", { class: "row" }, h("button", { class: "btn flit", type: "submit" }, "Open"))))); }
    function open() { api({ op: "boss", key: key }).then(function (r) { try { sessionStorage.setItem("homfetti:boss", key); } catch (e) {} show(r); }, function (e) { ask(e.message); }); }
    function show(r) {
      var s = r.sum, P = T.en.P, MODE = { live: "Real payments are on.", test: "Test mode: Stripe's test cards only.", demo: "Practice mode: no Stripe key here, so no money moves.", off: "Payments are off on the public site." };
      function stat(n, v) { return h("div", { class: "bk-stat" }, h("b", { text: String(v) }), h("span", { text: n })); }
      function priceTable(name, kind, plans, set) {
        var f = {}, err = h("p", { class: "err", role: "alert" });
        return h("section", { class: "card stack" }, h("h2", { text: name }), h("p", { class: "small muted", text: "CAD is used everywhere, unless you add a price in the visitor's own currency. Leave a row empty to not offer it." }), h("div", { class: "bk-scroll" }, h("table", null, h("thead", null, h("tr", null, [""].concat(plans.map(function (p) { return P[p]; })).map(function (q) { return h("th", { text: q }); }))), h("tbody", null, r.currencies.map(function (c) { return h("tr", null, h("th", { text: c.toUpperCase() }), plans.map(function (p) { var i = h("input", { inputmode: "decimal", "aria-label": c.toUpperCase() + " " + P[p] }); i.value = set.prices[c] ? (set.prices[c][p] / 100).toString() : ""; (f[c] = f[c] || {})[p] = i; return h("td", null, i); })); })))), err,
          h("div", { class: "row" }, btn("teal", "Save prices", function () { err.textContent = ""; var out = {}; Object.keys(f).forEach(function (c) { var v = plans.map(function (p) { return f[c][p].value.trim().replace(",", "."); }); if (v.join("")) { out[c] = {}; plans.forEach(function (p, n) { out[c][p] = Math.round(v[n] * 100); }); } }); api({ op: "boss", key: key, what: "prices", kind: kind, prices: { prices: out } }).then(function () { X.toast("Prices saved."); }, function (e) { err.textContent = e.message; }); })));
      }
      var conv = s.seen.created ? Math.round(s.count / s.seen.created * 100) + "%" : "–";
      X.render(h("div", { class: "wrap pad stack bk" }, h("h1", { text: "Sales" }), h("p", { class: r.mode === "live" ? "bk-soon" : "bk-test", text: MODE[r.mode] }), h("h2", { text: "Last 30 days" }),
        h("div", { class: "bk-stats" }, s.totals.map(function (z) { return stat("Sales after refunds", money(z.net, z.currency)); }), s.totals.map(function (z) { return stat("Average order", money(z.average, z.currency)); }), stat("Paid orders", s.count), stat("Refunds", s.refunds), stat("Orders per book started", conv), stat("Repeat customers", s.repeat), stat("Visits (once per browser session)", s.seen.visits), stat("Looked at prices", s.seen.plans), stat("Books started", s.seen.created), stat("Pages added", s.seen.pages), stat("Checkouts opened", s.seen.checkout), stat("Books sent", s.seen.sent), stat("Books opened", s.seen.opened)),
        s.rows.length ? h("div", { class: "bk-scroll" }, h("table", null, h("thead", null, h("tr", null, ["Plan", "Country", "Orders", "Sales", "Refunds"].map(function (q) { return h("th", { text: q }); }))), h("tbody", null, s.rows.map(function (q) { return h("tr", null, [P[q.plan], q.country, q.orders, money(q.sales, q.currency), money(q.refunds, q.currency)].map(function (v) { return h("td", { text: String(v) }); })); })))) : h("p", { class: "muted", text: "No paid orders yet." }),
        priceTable("Prices of the books", "book", ["card", "party", "group"], r.prices), priceTable("Prices of A Voice from Home", "home", ["letter", "family", "memory"], r.homePrices), priceTable("Prices of Memory Lane", "memory", ["lane", "laneplus"], r.memoryPrices), priceTable("Prices of Together, Anywhere", "tg", ["voices", "capsule", "film", "chronicle"], r.tg.prices), priceTable("Prices of the invitations", "invite", ["ipremium", "iparty", "ifull"], r.invitePrices),
        h("section", { class: "card stack" }, h("h2", { text: "What Together, Anywhere costs to run" }), h("p", { class: "small muted", text: "Last 30 days. Estimated from Netlify's published rates for computing and data sent. Storage and AI are not in the dollar figure." }), h("div", { class: "bk-stats" }, stat("Started", r.tg.cost.created), stat("Messages added", r.tg.cost.pieces), stat("Films made", r.tg.cost.films), stat("Minutes of computing", Math.round(r.tg.cost.seconds / 60)), stat("MB kept (added)", Math.round(r.tg.cost.stored)), stat("MB watched", Math.round(r.tg.cost.out)), stat("Translations", r.tg.cost.translations), stat("Netlify credits", r.tg.cost.credits), stat("About, in US dollars", "$" + r.tg.cost.usd))),
        h("section", { class: "card stack" }, h("h2", { text: "Orders" }), r.orders.length ? h("ul", { class: "people" }, r.orders.map(function (o) { return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: P[o.plan] + " · " + money(o.amount, o.currency) }), h("div", { class: "small muted", text: T.en.st[o.status] + " · " + dayOf(o.at) + (o.country ? " · " + o.country : "") + " · " + o.id + (o.extra ? " · PAID TWICE, refund this one" : "") })), o.status === "paid" && o.mode === r.mode ? sure(btn("sm danger", "Refund"), "Give the money back?", function (b) { b.disabled = true; api({ op: "boss", key: key, what: "refund", order: o.id }).then(function () { X.toast("Refunded."); open(); }, function (e) { b.disabled = false; X.toast(e.message); }); }) : null); })) : h("p", { class: "muted", text: "None yet." }))));
    }
    if (key) open(); else ask();
  }

  setTimeout(function () { try { if (!sessionStorage.getItem("homfetti:hit")) { sessionStorage.setItem("homfetti:hit", "1"); fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: '{"op":"hit","what":"visits"}' }).catch(function () {}); } } catch (e) {} }, 3000);
  window.HomfettiBooks = {
    door: door,
    mine: function () { return mineAll(); },
    take: function (all, sentUp) {
      if (!all) return false; var now = mineAll(), out = {}, k; for (k in all) out[k] = all[k]; for (k in now) if (!all[k] && !sentUp[k]) out[k] = now[k];
      var changed = Object.keys(out).sort().join() !== Object.keys(now).sort().join(); if (changed) store(STORE, out); return changed;
    },
    route: function (p, x) {
      X = x; clearInterval(ticker); ticker = null;
      if (p[0] === "book") return !p[1] || p[1] === "new" ? create() : manage(p[1], p.slice(2));
      if (p[0] === "add" && p[1]) return guest(p[1]);
      if (p[0] === "b" && p[1]) return reader(p[1]);
      if (p[0] === "plans") return plans();
      if (p[0] === "pay" && p[1]) return practice(p[1]);
      if (p[0] === "owner") return owner();
      home();
    }
  };
})();
