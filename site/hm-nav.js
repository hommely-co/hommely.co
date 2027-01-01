/* Hommely header: switches to a "Menu" button whenever the links don't fit next to the logo (any language, any width),
   so nothing ever overlaps. Dropdowns (details/summary) work with mouse, keyboard and touch; one open at a time. */
(function () {
  "use strict";
  if (window.__hmNav) return; window.__hmNav = true;
  var bar = document.querySelector(".topbar"), nav = document.getElementById("hm-nav"), btn = bar && bar.querySelector(".hm-burger");
  if (!bar || !nav || !btn) return;
  var wrap = bar.querySelector(".wrap"), brand = bar.querySelector(".brand");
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
