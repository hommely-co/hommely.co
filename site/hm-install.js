/* Hommely apps: makes the page installable as its own app and offers an "Install app" button.
   Use: <script src="/hm-install.js" data-sw="/passport/sw.js" data-name="Home Passport" data-icon="/passport/img/icon-192.png" defer></script>
   Opening the app with ?install=1 shows the install steps straight away (the homepage's "Install" links do this). */
(function () {
  "use strict";
  var me = document.currentScript; if (!me) return;
  var cfg = { sw: me.dataset.sw, name: me.dataset.name || "Hommely", icon: me.dataset.icon || "/icon-192.png" };
  var qs = new URLSearchParams(location.search);
  var asked = qs.get("install") === "1";
  var key = "hm-install-hide:" + (cfg.sw || location.pathname);

  if (cfg.sw && "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register(cfg.sw, { updateViaCache: "none" }).catch(function () {});
  }

  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  if (standalone) return;

  var ua = navigator.userAgent;
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var iosOther = ios && /CriOS|FxiOS|EdgiOS/.test(ua); // Chrome, Firefox, Edge on iPhone (iOS 16.4+ can add from their share menu too)
  var inApp = /FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly/.test(ua);
  var macSafari = !ios && /Macintosh/.test(ua) && /Version\/(\d+).*Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua) && +RegExp.$1 >= 17;

  function lang() {
    var l = qs.get("lang") || document.documentElement.lang || navigator.language || "en";
    try { var s = localStorage.getItem("hommely-lang") || localStorage.getItem("pp-lang"); if (s && !qs.get("lang")) l = s; } catch (e) {}
    return /^es/i.test(l) ? "es" : "en";
  }
  var W = {
    en: { pill: "Install app", close: "Not now", title: "Install " + cfg.name, sub: "Its own icon on your phone or computer. Opens straight into the app.",
      go: "Install", done: "OK", inapp: "Open this page in Safari or Chrome first (menu ⋯ then Open in browser), then install it from there.",
      ios: ["Tap the Share button (the square with an arrow) at the bottom or top of the screen.", "Scroll down and tap <b>Add to Home Screen</b>.", "Tap <b>Add</b>. " + cfg.name + " now has its own icon."],
      mac: ["In the menu bar, choose <b>File</b> then <b>Add to Dock</b>.", "Click <b>Add</b>. " + cfg.name + " opens from your Dock like any app."],
      other: ["Open the browser menu (⋮ or ⋯).", "Choose <b>Install app</b> or <b>Add to Home screen</b>."],
      note: "Free to install. Your sign-in and records stay the same on every device." },
    es: { pill: "Instalar app", close: "Ahora no", title: "Instala " + cfg.name, sub: "Su propio ícono en tu teléfono o computadora. Se abre directo en la app.",
      go: "Instalar", done: "Listo", inapp: "Primero abre esta página en Safari o Chrome (menú ⋯ y Abrir en el navegador) y luego instálala desde ahí.",
      ios: ["Toca el botón Compartir (el cuadrado con una flecha) abajo o arriba de la pantalla.", "Desliza y toca <b>Agregar a inicio</b>.", "Toca <b>Agregar</b>. " + cfg.name + " ya tiene su propio ícono."],
      mac: ["En la barra de menú, elige <b>Archivo</b> y luego <b>Agregar al Dock</b>.", "Haz clic en <b>Agregar</b>. " + cfg.name + " se abre desde el Dock como cualquier app."],
      other: ["Abre el menú del navegador (⋮ o ⋯).", "Elige <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>."],
      note: "Instalarla es gratis. Tu cuenta y tus datos son los mismos en todos tus dispositivos." }
  };

  var deferred = null, pill = null, sheet = null;
  function hidden() { try { return +localStorage.getItem(key) > Date.now(); } catch (e) { return false; } }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }

  function css() {
    if (document.querySelector('link[href="/hm-install.css"]')) return;
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/hm-install.css"; document.head.appendChild(l);
  }
  function showPill() {
    if (pill || hidden() || inApp) { if (pill) pill.hidden = false; return; }
    css(); var t = W[lang()];
    pill = el("div", "hmi-pill"); pill.setAttribute("role", "region"); pill.setAttribute("aria-label", t.pill);
    var b = el("button", "hmi-go"); b.type = "button";
    var i = document.createElement("img"); i.src = cfg.icon; i.alt = ""; b.appendChild(i); b.appendChild(document.createTextNode(t.pill));
    var x = el("button", "hmi-x", "×"); x.type = "button"; x.setAttribute("aria-label", t.close);
    b.addEventListener("click", start);
    x.addEventListener("click", function () { pill.hidden = true; try { localStorage.setItem(key, String(Date.now() + 30 * 864e5)); } catch (e) {} });
    pill.appendChild(b); pill.appendChild(x); document.body.appendChild(pill);
  }
  function start() {
    if (deferred) {
      var d = deferred; deferred = null; d.prompt();
      d.userChoice.then(function (c) { if (c && c.outcome === "accepted" && pill) pill.hidden = true; }).catch(function () {});
      if (sheet) sheet.hidden = true;
      return;
    }
    help();
  }
  function help() {
    css(); var t = W[lang()];
    if (sheet) sheet.remove();
    sheet = el("div", "hmi-sheet"); sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true"); sheet.setAttribute("aria-label", t.title);
    var card = el("div", "hmi-card");
    var head = el("div", "hmi-head"); var i = document.createElement("img"); i.src = cfg.icon; i.alt = "";
    var txt = el("div"); var b = el("b"); b.textContent = t.title; var s = el("small"); s.textContent = t.sub; txt.appendChild(b); txt.appendChild(s);
    head.appendChild(i); head.appendChild(txt); card.appendChild(head);
    if (inApp) card.appendChild(el("p", null, t.inapp));
    else if (!deferred) {
      var steps = ios ? t.ios : macSafari ? t.mac : t.other;
      var ol = el("ol"); steps.forEach(function (h) { ol.appendChild(el("li", null, h)); }); card.appendChild(ol);
    }
    card.appendChild(el("p", null, t.note));
    var row = el("div", "hmi-row");
    var close = el("button", "hmi-ghost"); close.type = "button"; close.textContent = deferred ? t.close : t.done;
    close.addEventListener("click", function () { sheet.hidden = true; });
    row.appendChild(close);
    if (deferred) { var go = el("button"); go.type = "button"; go.textContent = t.go; go.addEventListener("click", start); row.appendChild(go); }
    card.appendChild(row); sheet.appendChild(card);
    sheet.addEventListener("click", function (e) { if (e.target === sheet) sheet.hidden = true; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet) sheet.hidden = true; });
    document.body.appendChild(sheet);
    (row.lastChild).focus();
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferred = e; showPill();
    if (asked && sheet && !sheet.hidden) help(); // refresh the open sheet with a real Install button
  });
  window.addEventListener("appinstalled", function () { if (pill) pill.hidden = true; if (sheet) sheet.hidden = true; });

  function ready() {
    if ((ios && !iosOther) || macSafari) showPill();
    if (asked) { try { localStorage.removeItem(key); } catch (e) {} setTimeout(help, deferred ? 0 : 900); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
