/* Homfetti: "Plans and prices" for every product on one page. What each free plan includes and what each one-time upgrade costs.
   The numbers come from the server (op "allPlans"), so they always match what the products really allow and what the owner set as prices. */
(function () {
  var UI = "homfetti:ui", API = "/api/homfetti-books";
  function store(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function ui() { var u = store(UI); return u === "es" || u === "en" ? u : /^es/.test(navigator.language || "") ? "es" : "en"; }
  function setUi(l) { try { localStorage.setItem(UI, JSON.stringify(l)); } catch (e) {} }
  function money(n, cur) { try { var whole = n % 100 === 0; return cur.toUpperCase() + " " + new Intl.NumberFormat("en", { style: "currency", currency: cur.toUpperCase(), currencyDisplay: "narrowSymbol", minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(n / 100); } catch (e) { return cur.toUpperCase() + " " + (n / 100).toFixed(2); } }
  function api(body) {
    return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "x"); return j; }); });
  }
  function kept(days, L) { return days > 1000 ? L.y3 : days > 700 ? L.y2 : days > 300 ? L.y1 : days > 150 ? L.m6 : L.d90; }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }

  var T = {
    en: {
      title: "Our plans", lead: "Every Homfetti product starts free. If what you make needs more, you pay once for that one thing. No subscription, no card to start.",
      free: "Free includes", addons: "Add-ons, paid once", open: "Open", cur: "Currency",
      off: "Paid upgrades aren't open yet, so nothing can be bought today. Everything you make on the free plan is saved.",
      signT: "Sign in, free", signS: "Sign in with your email to keep everything on every phone and computer. No password: we email you a code. You can also use Homfetti without signing in.", sign: "Sign in", mine: "My stuff",
      alwaysT: "Always free", alwaysS: "Letters, Help me say something, the games, and gift-exchange events with Secret Santa are free, with no paid version.",
      note: "Prices include the plan's features for the time shown. Upgrading later costs only the difference.",
      y3: "kept 3 years", y2: "kept 2 years", y1: "kept 1 year", m6: "kept 6 months", d90: "kept 90 days",
      k: {
        invite: { name: "Interactive invitations", at: "#/invites", free: function (p) { return ["2 designs plus gift cards", "Up to " + p.guests + " guests who can reply", p.photos + " photos"]; },
          P: { ipremium: "Premium invitation", iparty: "Interactive celebration", ifull: "Full event package" },
          d: { ipremium: function (p) { return "All designs, " + p.guests + " guests, voice, music and two languages"; }, iparty: function (p) { return p.guests + " guests, plus wishes, photos and voice greetings"; }, ifull: function (p) { return p.guests + " guests, plus videos, party games and a memory album"; } } },
        book: { name: "Celebration Book", at: "#/books", free: function (p) { return ["Up to " + p.pages + " pages from the closest ones"]; },
          P: { card: "Premium card", party: "Interactive celebration", group: "Group celebration" },
          d: { card: function (p) { return "Up to " + p.pages + " pages, a scratch-off gift and a delivery date"; }, party: function (p) { return "Up to " + p.pages + " pages, plus a family game"; }, group: function (p) { return "Up to " + p.pages + " pages: school, work, big families"; } } },
        home: { name: "A Voice from Home", at: "#/voice-from-home", free: function (p) { return [p.msgs + " voice message of up to " + Math.round(p.secs / 60) + " minute"]; },
          P: { letter: "Premium audio letter", family: "Family voice collection", memory: "Interactive family memories" },
          d: { letter: function (p) { return "A " + Math.round(p.secs / 60) + "-minute letter with " + p.photos + " photos, a video and music"; }, family: function (p) { return p.msgs + " voices, " + p.films + " videos and music"; }, memory: function (p) { return p.msgs + " voices, " + p.films + " videos and a memory wall"; } } },
        memory: { name: "Memory Lane", at: "#/family", free: function (p) { return [p.memories + " family memories", p.members + " family members", p.games + " guessing game"]; },
          P: { lane: "Memory Lane", laneplus: "Family Memories" },
          d: { lane: function (p) { return p.memories + " memories, " + p.films + " videos, " + p.members + " family members"; }, laneplus: function (p) { return p.memories + " memories, " + p.films + " videos, " + p.members + " family members and a printable album"; } } },
        tg: { name: "Together, Anywhere", at: "#/together", free: function (p) { return [p.pieces + " messages from friends and family", p.videos + " short video"]; },
          P: { voices: "Voice collection", capsule: "Future memory capsule", film: "Group celebration video", chronicle: "Family chronicle" },
          d: { voices: function (p) { return p.pieces + " voice and written messages"; }, capsule: function (p) { return p.videos + " videos, opened on a date up to 2 years ahead"; }, film: function (p) { return p.videos + " videos made into one celebration film"; }, chronicle: function (p) { return p.videos + " videos and messages for the whole family"; } } },
      },
    },
    es: {
      title: "Nuestros planes", lead: "Cada producto de Homfetti empieza gratis. Si lo que haces necesita más, pagas una sola vez por eso. Sin suscripción y sin tarjeta para empezar.",
      free: "El plan gratis incluye", addons: "Complementos, pago único", open: "Abrir", cur: "Moneda",
      off: "Los complementos de pago todavía no están abiertos, así que hoy no se puede comprar nada. Todo lo que hagas con el plan gratis queda guardado.",
      signT: "Entra gratis", signS: "Entra con tu correo para tener todo en cada teléfono y computador. Sin contraseña: te enviamos un código. También puedes usar Homfetti sin entrar.", sign: "Entrar", mine: "Lo mío",
      alwaysT: "Siempre gratis", alwaysS: "Las cartas, Ayúdame a decir algo, los juegos y los intercambios de regalos con amigo secreto son gratis, sin versión de pago.",
      note: "Cada precio incluye las funciones del plan por el tiempo indicado. Si cambias de plan después, pagas solo la diferencia.",
      y3: "se guarda 3 años", y2: "se guarda 2 años", y1: "se guarda 1 año", m6: "se guarda 6 meses", d90: "se guarda 90 días",
      k: {
        invite: { name: "Invitaciones interactivas", at: "#/invites", free: function (p) { return ["2 diseños y tarjetas de regalo", "Hasta " + p.guests + " invitados que pueden responder", p.photos + " fotos"]; },
          P: { ipremium: "Invitación premium", iparty: "Celebración interactiva", ifull: "Paquete completo" },
          d: { ipremium: function (p) { return "Todos los diseños, " + p.guests + " invitados, voz, música y dos idiomas"; }, iparty: function (p) { return p.guests + " invitados, más deseos, fotos y saludos de voz"; }, ifull: function (p) { return p.guests + " invitados, más videos, juegos y un álbum de recuerdos"; } } },
        book: { name: "Libro de celebración", at: "#/books", free: function (p) { return ["Hasta " + p.pages + " páginas de los más cercanos"]; },
          P: { card: "Tarjeta premium", party: "Celebración interactiva", group: "Celebración en grupo" },
          d: { card: function (p) { return "Hasta " + p.pages + " páginas, un regalo para raspar y fecha de entrega"; }, party: function (p) { return "Hasta " + p.pages + " páginas, más un juego familiar"; }, group: function (p) { return "Hasta " + p.pages + " páginas: escuela, trabajo, familias grandes"; } } },
        home: { name: "Una voz desde casa", at: "#/voice-from-home", free: function (p) { return [p.msgs + " mensaje de voz de hasta " + Math.round(p.secs / 60) + " minuto"]; },
          P: { letter: "Carta de voz premium", family: "Colección de voces de la familia", memory: "Recuerdos interactivos de la familia" },
          d: { letter: function (p) { return "Una carta de " + Math.round(p.secs / 60) + " minutos con " + p.photos + " fotos, un video y música"; }, family: function (p) { return p.msgs + " voces, " + p.films + " videos y música"; }, memory: function (p) { return p.msgs + " voces, " + p.films + " videos y un muro de recuerdos"; } } },
        memory: { name: "Memory Lane", at: "#/family", free: function (p) { return [p.memories + " recuerdos de la familia", p.members + " familiares", p.games + " juego de adivinar"]; },
          P: { lane: "Memory Lane", laneplus: "Recuerdos de la familia" },
          d: { lane: function (p) { return p.memories + " recuerdos, " + p.films + " videos, " + p.members + " familiares"; }, laneplus: function (p) { return p.memories + " recuerdos, " + p.films + " videos, " + p.members + " familiares y un álbum para imprimir"; } } },
        tg: { name: "Juntos, donde sea", at: "#/together", free: function (p) { return [p.pieces + " mensajes de amigos y familia", p.videos + " video corto"]; },
          P: { voices: "Colección de voces", capsule: "Cápsula de recuerdos", film: "Video de celebración en grupo", chronicle: "Crónica familiar" },
          d: { voices: function (p) { return p.pieces + " mensajes de voz y escritos"; }, capsule: function (p) { return p.videos + " videos, para abrir en una fecha hasta 2 años después"; }, film: function (p) { return p.videos + " videos en una sola película de celebración"; }, chronicle: function (p) { return p.videos + " videos y mensajes para toda la familia"; } } },
      },
    },
  };
  var ORDER = ["invite", "book", "home", "memory", "tg"];

  function route(p, X) {
    var h = X.h, L = T[ui()], data = null;
    X.title(L.title);
    X.render(h("div", { class: "wrap pad narrow stack" }, h("h1", { text: L.title }), h("p", { class: "muted", text: "…" })));
    api({ op: "allPlans" }).then(function (r) { data = r; draw(); }, function (e) { X.render(h("div", { class: "wrap pad narrow stack" }, h("h1", { text: L.title }), h("p", { class: "err", text: e.message }), h("button", { class: "btn ghost", onclick: function () { route(p, X); } }, ui() === "es" ? "Intentar otra vez" : "Try again"))); });
    function draw() {
      L = T[ui()]; X.title(L.title);
      var cur = data.currency, curs = Object.keys(data.kinds.book.prices), signed = false;
      try { signed = !!JSON.parse(localStorage.getItem("homfetti:me")); } catch (e) {}
      var sel = curs.length > 1 ? h("select", { onchange: function (e) { data.currency = e.target.value; draw(); } }, curs.map(function (k) { return h("option", { value: k }, k.toUpperCase()); })) : null; if (sel) sel.value = cur;
      var langBtn = h("button", { class: "btn ghost sm", type: "button", onclick: function () { setUi(ui() === "es" ? "en" : "es"); draw(); } }, ui() === "es" ? "English" : "Español");
      X.render(h("div", { class: "wrap pad stack hp-plans" },
        h("div", { class: "row", style: "justify-content:space-between;align-items:flex-start" }, h("div", { class: "stack", style: "flex:1 1 300px" }, h("h1", { text: L.title }), h("p", { class: "lead", text: L.lead })), langBtn),
        data.mode === "off" ? h("p", { class: "bk-soon", text: L.off }) : null,
        h("div", { class: "card row hp-sign" }, h("div", { style: "flex:1 1 240px" }, h("h2", { text: L.signT }), h("p", { style: "margin:0", text: L.signS })), h("a", { class: "btn flit", href: "#/me" }, signed ? L.mine : L.sign)),
        sel ? h("label", { class: "bk-cur" }, L.cur + " ", sel) : null,
        h("div", { class: "hp-grid" }, ORDER.map(function (k) {
          var K = L.k[k], d = data.kinds[k], ranks = Object.keys(d.plans), free = d.plans.free, row = d.prices[cur] || d.prices.cad || {}, c = d.prices[cur] ? cur : "cad";
          return h("section", { class: "card stack hp-kind" }, h("h2", { text: K.name }),
            h("h3", { text: L.free }), h("ul", { class: "hp-list" }, K.free(free).concat([kept(free.days, L)]).map(function (x) { return h("li", { text: x }); })),
            h("h3", { text: L.addons }), h("ul", { class: "hp-list hp-add" }, ranks.filter(function (r) { return r !== "free"; }).map(function (r) {
              return h("li", null, h("span", null, h("b", { text: K.P[r] || r }), h("small", { text: (K.d[r] ? K.d[r](d.plans[r]) : "") + " · " + kept(d.plans[r].days, L) })), h("strong", { text: row[r] ? money(row[r], c) : "–" }));
            })),
            h("a", { class: "btn ghost sm", href: K.at }, L.open + " " + K.name));
        })),
        h("div", { class: "card stack" }, h("h2", { text: L.alwaysT }), h("p", { style: "margin:0", text: L.alwaysS })),
        h("p", { class: "small muted", text: L.note })));
    }
  }
  window.HomfettiPlans = { route: route };
})();
