/* Hommely homepage: Spark, Pip, Flit and Nook in the living-room scene. Small, calm and optional:
   - every character is a real button with a short message and a link to the right place;
   - nothing covers the page's buttons or text (bubbles stay inside the scene);
   - "Pause animation" stops all motion and is remembered; reduced-motion settings are respected;
   - no sound, no repeated pop-ups (the welcome bubble shows once per visit). */
(function () {
  "use strict";
  if (window.__hmWorld) return; window.__hmWorld = true;
  var scene = document.getElementById("hw-scene"); if (!scene) return;
  var root = scene.closest(".hw") || document.body;
  var es = (document.documentElement.lang || "").toLowerCase().indexOf("es") === 0;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && matchMedia("(pointer: fine)").matches;
  var S = { get: function (k) { try { return localStorage.getItem("hm_" + k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem("hm_" + k, v); } catch (e) {} } };
  var once = function (k) { try { if (sessionStorage.getItem("hm_" + k)) return false; sessionStorage.setItem("hm_" + k, "1"); } catch (e) {} return true; };
  var track = function (what) { try { if (window.gtag) gtag("event", "hw_character", { character: what }); } catch (e) {} };

  var SAY = es ? {
    welcome: ["¡Hola, soy Spark!", "Bienvenido a Hommely. Creamos herramientas y soluciones para tu hogar y tu familia. Toca a cualquiera de nosotros.", null, null],
    spark: ["Spark, tu guía", "Hommely crea herramientas y soluciones: Estrena tu Casa, Home Passport y Hommely Abroad. Están en desarrollo.", "Ver herramientas y soluciones", "#hw-products"],
    pip: ["Pip, de Homfetti", "Homfetti es la app de celebraciones de Hommely: invitaciones, juegos, cartas de voz y amigo secreto. Empezar es gratis.", "Abrir la app Homfetti", "https://hommely.co/homfetti/"],
    env: ["¡Una carta para ti!", "En Homfetti puedes grabar tu voz y enviarla como una carta que suena al abrirla.", "Enviar una carta", "https://hommely.co/homfetti/#/letters"],
    flit: ["Flit, el explorador", "¿Vives entre países? Hommely Abroad te ayudará a administrar un hogar a distancia. Todavía está en desarrollo.", "Ver Hommely Abroad", "#hw-products"],
    nook: ["Nook, de Knook Hub", "Knook Hub es la app de Hommely para encontrar proveedores independientes de servicios para el hogar.", "Abrir la app Knook Hub", "https://hommelyhub.com/es/"],
    lamp: ["Mucho mejor.", "Una buena luz cambia una habitación. Hay más ideas en la revista.", "Leer la revista", "https://hommely.co/guides"],
    pause: "Pausar animación", play: "Reanudar animación", close: "Cerrar", hint: "Toca a los personajes",
  } : {
    welcome: ["Hi, I'm Spark!", "Welcome to Hommely. We make tools and solutions for home and family. Tap any of us to explore.", null, null],
    spark: ["Spark, your guide", "Hommely makes tools and solutions: the Move-In Kit, Home Passport and Hommely Abroad. They're in development.", "See Tools & Solutions", "#hw-products"],
    pip: ["Pip, from Homfetti", "Homfetti is Hommely's celebration app: invitations, games, Voice Letters and Secret Santa. Free to start.", "Open the Homfetti app", "https://hommely.co/homfetti/"],
    env: ["A letter for you!", "With Homfetti you can record your voice and send it as a letter that plays when it's opened.", "Send a letter", "https://hommely.co/homfetti/#/letters"],
    flit: ["Flit, the explorer", "Living between countries? Hommely Abroad will help you run a home from far away. It's still in development.", "See Hommely Abroad", "#hw-products"],
    nook: ["Nook, from Knook Hub", "Knook Hub is Hommely's marketplace app for independent home service providers.", "Open the Knook Hub app", "https://hommelyhub.com/en/"],
    lamp: ["Much better.", "Good light changes a room. There are more ideas in the magazine.", "Read the magazine", "https://hommely.co/guides"],
    pause: "Pause animation", play: "Play animation", close: "Close", hint: "Tap the characters",
  };

  // ---- Speech bubble (one at a time, inside the scene) ----
  var bub = document.createElement("div"); bub.className = "hw-say"; bub.setAttribute("role", "status"); bub.setAttribute("aria-live", "polite");
  scene.appendChild(bub);
  // On phones the message sits under the room instead of over it, and always shows something, so nothing jumps.
  var phone = window.matchMedia ? matchMedia("(max-width:620px)") : { matches: false };
  function dock() {
    if (phone.matches) { bub.classList.add("below"); bub.style.cssText = ""; scene.after(bub); if (!bub.firstChild) fill("welcome"); }
    else { bub.classList.remove("below"); scene.appendChild(bub); hide(); }
  }
  var hideT = 0, current = null;
  function fill(key) {
    var m = SAY[key]; bub.textContent = "";
    var b = document.createElement("b"); b.textContent = m[0]; bub.appendChild(b);
    bub.appendChild(document.createTextNode(m[1]));
    if (m[2]) { bub.appendChild(document.createElement("br")); var a = document.createElement("a"); a.href = m[3]; a.textContent = m[2] + " →"; if (/^https?:/.test(m[3]) && m[3].indexOf("hommely.co") < 0) { a.target = "_blank"; a.rel = "noopener"; } else a.target = "_top"; bub.appendChild(a); }
    var x = document.createElement("button"); x.type = "button"; x.className = "x"; x.setAttribute("aria-label", SAY.close); x.textContent = "×"; x.onclick = hide; bub.appendChild(x);
  }
  function say(key, from, auto) {
    if (!SAY[key]) return;
    clearTimeout(hideT); fill(key);
    if (phone.matches) { current = key; return; }
    place(from); bub.classList.add("on"); current = key;
    if (auto) hideT = setTimeout(hide, 6500);
  }
  function hide() { bub.classList.remove("on"); current = null; }
  dock(); if (phone.addEventListener) phone.addEventListener("change", dock);
  function place(el) {
    var sr = scene.getBoundingClientRect(), r = (el || scene).getBoundingClientRect();
    bub.style.left = "0px"; bub.style.top = "0px"; bub.style.visibility = "hidden"; bub.classList.add("on");
    var bw = bub.offsetWidth, bh = bub.offsetHeight; bub.classList.remove("on"); bub.style.visibility = "";
    var cx = r.left - sr.left + r.width / 2, x = Math.max(10, Math.min(sr.width - bw - 10, cx - bw / 2));
    var y = r.top - sr.top - bh - 10; if (y < 10) y = Math.min(sr.height - bh - 50, r.bottom - sr.top + 10);
    bub.style.left = x + "px"; bub.style.top = Math.max(10, y) + "px";
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && current) hide(); });
  document.addEventListener("click", function (e) { if (current && !bub.contains(e.target) && !e.target.closest(".hw-char,.hw-env,.hw-lamp,.hw-chips a")) hide(); });

  // ---- Motion on/off ----
  var paused = S.get("motion") === "off" || reduce;
  var tools = scene.querySelector(".hw-tools button");
  function setPaused(p, save) {
    paused = p; root.classList.toggle("hw-paused", p); document.querySelectorAll(".hw-sec").forEach(function (s) { s.classList.toggle("hw-paused", p); });
    if (tools) { tools.setAttribute("aria-pressed", p ? "true" : "false"); tools.textContent = (p ? "▶ " : "❚❚ ") + (p ? SAY.play : SAY.pause); }
    if (p) { layers.forEach(function (l) { l.style.transform = ""; }); home(); }
    if (save) S.set("motion", p ? "off" : "on");
  }
  if (tools) tools.addEventListener("click", function () { setPaused(!paused, true); });

  // ---- Depth: layers drift a little with the pointer (mouse only) ----
  var layers = [].slice.call(scene.querySelectorAll(".hw-layer[data-depth]"));
  var flit = scene.querySelector(".hw-flit");
  scene.addEventListener("pointermove", function (e) {
    var r = scene.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
    if (flit && e.pointerType === "mouse") { var fr = flit.getBoundingClientRect(); flit.classList.toggle("left", e.clientX < fr.left + fr.width / 2); }
    if (paused || !fine) return;
    layers.forEach(function (l) { var d = Number(l.getAttribute("data-depth")) || 0; l.style.transform = "translate3d(" + (-dx * d).toFixed(1) + "px," + (-dy * d * .6).toFixed(1) + "px,0)"; });
  });
  scene.addEventListener("pointerleave", function () { layers.forEach(function (l) { l.style.transform = ""; }); });

  // ---- Characters ----
  function react(el, cls, ms) { if (!el || paused) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, ms || 1800); }
  var spark = scene.querySelector(".hw-spark"), pip = scene.querySelector(".hw-pip"), nook = scene.querySelector(".hw-nook");
  var env = scene.querySelector(".hw-env"), lamp = scene.querySelector(".hw-lamp"), plant = scene.querySelector(".hw-plant"), win = scene.querySelector(".hw-window");
  if (spark) spark.addEventListener("click", function () { react(spark, "wave"); say("spark", spark); track("spark"); });
  if (pip) pip.addEventListener("click", function () { react(pip, "happy", 1400); say("pip", pip); track("pip"); });
  if (nook) nook.addEventListener("click", function () { nook.classList.add("peek"); say("nook", nook); track("nook"); setTimeout(function () { if (current !== "nook") nook.classList.remove("peek"); }, 5000); });
  if (flit) flit.addEventListener("click", function () { react(flit, "loop", 900); say("flit", flit); track("flit"); });
  if (lamp) lamp.addEventListener("click", function () { var on = !scene.classList.contains("lit"); scene.classList.toggle("lit", on); lamp.setAttribute("aria-pressed", on ? "true" : "false"); if (on) say("lamp", lamp, true); track("lamp"); });
  if (plant) plant.addEventListener("click", function () { react(plant, "sway", 1600); });
  if (env) {
    var pop = env.querySelector(".pop"), colors = ["#b8955a", "#8e1f2e", "#1d3b2f", "#e9d6a8", "#c46a56", "#7a5bbf"];
    for (var i = 0; i < 12; i++) { var c = document.createElement("i"), ang = (i / 12) * Math.PI * 2; c.style.setProperty("--c", colors[i % colors.length]); c.style.setProperty("--x", Math.round(Math.cos(ang) * 46) + "px"); c.style.setProperty("--y", Math.round(Math.sin(ang) * 30 - 34) + "px"); c.style.animationDelay = (i % 3) * 40 + "ms"; pop.appendChild(c); }
    var openEnv = function () { if (env.classList.contains("open")) return; env.classList.add("open"); react(pip, "happy", 1400); setTimeout(function () { env.classList.remove("open"); }, 2600); };
    env.addEventListener("mouseenter", openEnv);
    env.addEventListener("click", function () { openEnv(); say("env", env); track("envelope"); });
  }

  // ---- Flit flies between a few resting spots, then comes home ----
  var SPOTS = [{ l: 14, t: 16 }, { l: 46, t: 6 }, { l: 66, t: 36 }, { l: 28, t: 30 }, { l: 8, t: 46 }], spot = 0, flyT = 0, homeT = 0;
  function moveFlit(s) { if (!flit) return; var cur = parseFloat(flit.style.left || "14"); flit.classList.toggle("left", s.l < cur); flit.style.left = s.l + "%"; flit.style.top = s.t + "%"; }
  function home() { clearTimeout(homeT); moveFlit(SPOTS[0]); spot = 0; }
  function fly() {
    clearTimeout(flyT);
    flyT = setTimeout(function () {
      if (!paused && visible && !current && window.innerWidth > 520 && document.visibilityState === "visible") { spot = 1 + Math.floor(Math.random() * (SPOTS.length - 1)); moveFlit(SPOTS[spot]); homeT = setTimeout(home, 4200); }
      fly();
    }, 9000 + Math.random() * 6000);
  }
  if (win && flit) win.addEventListener("click", function () { if (paused) return; moveFlit(SPOTS[1]); react(flit, "loop", 900); clearTimeout(homeT); homeT = setTimeout(home, 4000); });

  // ---- Nook peeks in now and then ----
  var peekT = 0;
  function peek() { clearTimeout(peekT); peekT = setTimeout(function () { if (!paused && visible && nook && current !== "nook") { nook.classList.add("peek"); setTimeout(function () { if (current !== "nook") nook.classList.remove("peek"); }, 2600); } peek(); }, 11000 + Math.random() * 7000); }

  // ---- "Where do you want to start?" chips: the matching character reacts ----
  document.querySelectorAll(".hw-chips a[data-who]").forEach(function (a) {
    a.addEventListener("click", function () { var who = a.getAttribute("data-who"); react({ spark: spark, pip: pip, flit: flit, nook: nook }[who], who === "spark" ? "wave" : who === "flit" ? "loop" : "happy", 1200); track("chip-" + who); });
  });

  // ---- Tools & Solutions: open details where there's room; "Tell me" ticks that tool in the form ----
  if (!window.matchMedia || matchMedia("(min-width:621px)").matches) document.querySelectorAll(".hw-more").forEach(function (d) { d.open = true; });
  document.querySelectorAll(".hw-tell").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var form = document.getElementById("hw-notify"), box = form && form.querySelector('input[name="' + a.getAttribute("data-tool") + '"]'); if (!box) return;
      e.preventDefault(); box.checked = true;
      form.scrollIntoView({ behavior: paused ? "auto" : "smooth", block: "center" });
      form.querySelector("input[type=email]").focus({ preventScroll: true });
    });
  });

  // Only move while the scene is on screen
  var visible = true;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: .2 }).observe(scene);

  setPaused(paused, false);
  fly(); peek();
  if (once("welcome") && spark) setTimeout(function () { if (!current) { react(spark, "wave"); say("welcome", spark, true); } }, 1400);
})();
