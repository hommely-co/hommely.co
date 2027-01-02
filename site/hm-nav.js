/* Hommely header: switches to a "Menu" button whenever the links don't fit next to the logo (any language, any width),
   so nothing ever overlaps. Dropdowns (details/summary) work with mouse, keyboard and touch; one open at a time. */
(function () {
  "use strict";
  if (window.__hmNav) return; window.__hmNav = true;
  var bar = document.querySelector(".topbar"), nav = document.getElementById("hm-nav"), btn = bar && bar.querySelector(".hm-burger");
  if (!bar || !nav || !btn) return;
  var wrap = bar.querySelector(".wrap"), brand = bar.querySelector(".brand");
  // "Sign in" on every page: opens hommely.co/signin, where the customer picks the app to sign in to.
  if (!nav.querySelector(".hm-signin")) {
    var es = /^es/i.test(document.documentElement.lang || "");
    var st = document.createElement("style");
    st.textContent = ".nav a.hm-signin{background:#e2cfa2;color:#2b3a45;font-weight:700;margin-left:6px}.nav a.hm-signin:hover,.nav a.hm-signin:focus-visible{background:#fff;color:#2b3a45}.hm-signin-c{display:none}.topbar.hm-compact .nav a.hm-signin{display:none}.topbar.hm-compact .hm-signin-c{display:inline-flex;align-items:center;order:2;white-space:nowrap;text-decoration:none;font-weight:700;font-size:.9rem;padding:8px 14px;border-radius:999px;background:#e2cfa2;color:#2b3a45;margin:0 4px}";
    document.head.appendChild(st);
    var si = document.createElement("a");
    si.className = "hm-signin"; si.target = "_top"; si.href = es ? "/signin?lang=es" : "/signin";
    si.textContent = es ? "Iniciar sesión" : "Sign in";
    if (location.pathname.replace(/\/$/, "") === "/signin") si.setAttribute("aria-current", "page");
    nav.appendChild(si);
    var sc = si.cloneNode(true); sc.className = "hm-signin-c"; if (es) sc.textContent = "Entrar"; wrap.insertBefore(sc, btn); // phones: always visible next to Menu
  }
  // Lay the bar out in full, check it, and fall back to the Menu button if anything wraps or touches the logo.
  // All of this happens before the browser paints, so there's no flicker.
  function fit() {
    if (window.innerWidth <= 900) { bar.classList.add("hm-compact"); return; }
    var wasCompact = bar.classList.contains("hm-compact");
    bar.classList.remove("hm-compact");
    var b = brand.getBoundingClientRect(), bad = false, items = [].slice.call(nav.children), s = document.getElementById("hms-btn");
    if (s) items.push(s);
    items.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top > b.top + b.height / 2 || r.left < b.right + 4) bad = true; });
    if (bad) bar.classList.add("hm-compact"); else if (wasCompact) close();
  }
  function measure() {}
  function open() { bar.classList.add("open"); btn.setAttribute("aria-expanded", "true"); }
  function close() { bar.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); nav.querySelectorAll("details[open]").forEach(function (d) { d.removeAttribute("open"); }); }
  btn.addEventListener("click", function () { bar.classList.contains("open") ? close() : open(); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var d = nav.querySelector("details[open]");
    if (d) { d.removeAttribute("open"); d.querySelector("summary").focus(); return; }
    if (bar.classList.contains("open")) { close(); btn.focus(); }
  });
  document.addEventListener("click", function (e) {
    if (bar.classList.contains("open") && !bar.contains(e.target)) close();
    nav.querySelectorAll("details[open]").forEach(function (d) { if (!d.contains(e.target)) d.removeAttribute("open"); });
  });
  // one dropdown at a time
  nav.querySelectorAll("details").forEach(function (d) { d.addEventListener("toggle", function () { if (d.open) nav.querySelectorAll("details[open]").forEach(function (o) { if (o !== d) o.removeAttribute("open"); }); }); });
  // a link inside the open menu that only jumps on this page closes the menu
  nav.addEventListener("click", function (e) { var a = e.target.closest("a"); if (a && bar.classList.contains("open") && a.hash && a.pathname === location.pathname) close(); });
  measure(); fit();
  window.addEventListener("resize", fit);
  // the search button is added by another script; measure again once it's there and the fonts have loaded
  window.addEventListener("load", function () { measure(); fit(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); fit(); });
  setTimeout(function () { measure(); fit(); }, 600);
})();
