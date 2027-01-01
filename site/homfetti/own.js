/* Homfetti "Create your own invitation": start from a blank invitation, or use a finished design as a picture.
   The card and the small editor; app.js decides where they go and saves them. */
(function () {
  "use strict";
  var FONTS = { classic: "Classic", modern: "Modern", hand: "Handwritten", round: "Rounded" };
  var FRAMES = { line: "Thin line", double: "Double line", none: "No border" };
  var SIDES = { center: "In the middle", left: "On the left" };
  var PAPERS = [["#ffffff", "White"], ["#fbf7ec", "Ivory"], ["#f6e4df", "Blush"], ["#e3e9dd", "Sage"], ["#dfe7ef", "Pale blue"], ["#14213d", "Navy"], ["#1f4634", "Dark green"], ["#17161a", "Black"]];
  var INKS = [["#1b1b1f", "Black"], ["#14213d", "Navy"], ["#1f4634", "Dark green"], ["#7a2e3a", "Wine"], ["#7d5a1c", "Gold"], ["#e0bd68", "Light gold"], ["#fbf7ec", "Ivory"], ["#ffffff", "White"]];
  var START = { top: "", paper: "#ffffff", ink: "#1b1b1f", font: "classic", frame: "line", side: "center", details: true };
  var HEX = /^#[0-9a-f]{6}$/i;
  function fill(o) { var r = {}; for (var k in START) r[k] = o && o[k] !== undefined ? o[k] : START[k]; return r; }
  function light(c) { return [1, 3, 5].map(function (i) { var v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [.2126, .7152, .0722][i]; }, 0); }
  function contrast(a, b) { a = light(a); b = light(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }

  // o: { h, g: the event, organizer, when: the date in words, pic: address of the picture, tail: the code to scan }
  function card(o) {
    var h = o.h, g = o.g, el;
    if (g.look === "upload") {
      return h("div", { class: "invite look-upload" },
        h("img", { class: "own-pic", src: o.pic, alt: ["Invitation: " + g.name, o.when, g.place].filter(Boolean).join(", ") }),
        o.tail ? null : h("div", { class: "own-cap" }, h("b", { text: g.name }), h("span", { class: "small", text: [o.when, g.place].filter(Boolean).join(" · ") }), g.note ? h("p", { class: "small", text: g.note }) : null),
        o.tail);
    }
    var w = fill(g.own);
    el = h("div", { class: "invite look-own of-" + w.font + " ob-" + w.frame + " os-" + w.side },
      o.pic ? h("img", { class: "own-pic", src: o.pic, alt: "" }) : null,
      w.top ? h("div", { class: "own-top", text: w.top }) : null,
      h("h2", { text: g.name || "Your title" }),
      w.details && o.when ? h("div", { class: "when", text: o.when }) : null,
      w.details && g.place ? h("div", { text: g.place }) : null,
      g.note ? h("p", { class: "own-text", text: g.note }) : null,
      o.tail);
    if (HEX.test(w.paper)) el.style.setProperty("--op", w.paper);
    if (HEX.test(w.ink)) el.style.setProperty("--oi", w.ink);
    return el;
  }

  // o: { h, mode: "own" | "upload", own, url: picture address or "", preview(): the card, pick(blob, url), drop(), change() }
  // words: the title and message boxes, shown inside the blank invitation's editor
  function editor(o, words) {
    var h = o.h, own = o.own, view = h("div", { class: "own-view", "aria-label": "Your invitation" }), err = h("p", { class: "err", role: "alert" }), warn = h("p", { class: "own-warn", role: "status" }), pics = h("div", { class: "row" });
    function show() {
      view.replaceChildren(o.mode === "upload" && !o.url ? h("p", { class: "own-empty muted", text: "Your design will appear here." }) : o.preview());
      warn.textContent = o.mode === "own" && contrast(own.paper, own.ink) < 3.5 ? "These two colours are hard to read together. Try a darker or lighter lettering colour." : "";
    }
    function changed() { show(); if (o.change) o.change(); }
    function paintPics() {
      var file = h("input", { type: "file", accept: "image/*", class: "own-file", "aria-label": o.mode === "upload" ? "Choose your design" : "Choose a photo", onchange: function () {
        var f = file.files[0]; if (!f) return;
        err.textContent = "";
        if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) { err.textContent = "That's a PDF. Save your design as a picture (PNG or JPG) and add it again. In Canva: Share, Download, PNG."; file.value = ""; return; }
        window.HomfettiLetters.shrink(f, 1800).then(function (b) { o.url = URL.createObjectURL(b); o.pick(b, o.url); paintPics(); changed(); }, function () { err.textContent = "That file can't be opened as a picture. Save it as PNG or JPG and try again."; file.value = ""; });
      } });
      pics.replaceChildren(h("label", { class: "btn sm " + (o.mode === "upload" && !o.url ? "spark" : "ghost") + " own-up" }, file, o.mode === "upload" ? (o.url ? "Change the picture" : "Choose your design") : (o.url ? "Change the photo" : "Add a photo (optional)")));
      if (o.url && o.mode === "own") pics.append(h("button", { type: "button", class: "btn ghost sm", onclick: function () { o.url = ""; o.drop(); paintPics(); changed(); } }, "Remove the photo"));
    }
    function choice(key, names, label) {
      var row = h("div", { class: "typepick", role: "group", "aria-label": label });
      Object.keys(names).forEach(function (k) { row.append(h("button", { type: "button", class: "chip" + (key === "font" ? " own-f of-" + k : ""), "aria-pressed": String(own[key] === k), onclick: function () { own[key] = k; press(row, this); changed(); } }, names[k])); });
      return h("div", { class: "stack own-set" }, h("b", { text: label }), row);
    }
    function press(row, on) { [].forEach.call(row.children, function (b) { if (b.tagName === "BUTTON") b.setAttribute("aria-pressed", String(b === on)); }); }
    function colour(key, list, label) {
      var row = h("div", { class: "own-dots", role: "group", "aria-label": label });
      list.forEach(function (c) { row.append(h("button", { type: "button", class: "own-dot", style: "background:" + c[0], title: c[1], "aria-label": c[1], "aria-pressed": String(own[key] === c[0]), onclick: function () { own[key] = c[0]; any.value = c[0]; press(row, this); changed(); } })); });
      var any = h("input", { type: "color", value: own[key], "aria-label": label + ": any other colour", oninput: function () { own[key] = any.value; press(row, null); changed(); } });
      row.append(h("label", { class: "own-any" }, any, h("span", { text: "Any colour" })));
      return h("div", { class: "stack own-set" }, h("b", { text: label }), row);
    }
    paintPics(); show();
    var box = o.mode === "upload" ? h("div", { class: "own-ed stack" },
      h("p", { class: "small muted", text: "Made it in Canva, or have a photo of a paper invitation? Add it as a picture (PNG or JPG). Guests see it just as you made it, with the event's name, date and place underneath." }),
      pics, err, view, h("p", { class: "small muted", text: "Use pictures you made or have permission to use." }))
      : h("div", { class: "own-ed stack" },
        h("label", null, h("span", null, "Small line at the top ", h("small", { text: "(optional)" })), h("input", { maxlength: 80, value: own.top, autocomplete: "off", placeholder: "Save the date", oninput: function () { own.top = this.value; changed(); } })),
        words, view, warn,
        colour("paper", PAPERS, "Paper colour"), colour("ink", INKS, "Lettering colour"),
        choice("font", FONTS, "Lettering"), choice("frame", FRAMES, "Border"), choice("side", SIDES, "Where the words go"),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: own.details, onchange: function () { own.details = this.checked; changed(); } }), h("span", { text: "Show the event's date and place" })),
        pics, err);
    box.show = show;
    return box;
  }
  window.HomfettiOwn = { card: card, editor: editor, fill: fill, names: { own: "your own", upload: "your own design" } };
})();
