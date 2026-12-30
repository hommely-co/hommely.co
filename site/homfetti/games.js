/* Homfetti family games: what each phone shows. The rules live on the server (netlify/lib/homfetti-games.mjs);
   this asks it every couple of seconds what's going on and draws the right screen. */
(function () {
  "use strict";
  var INFO = {
    draw: { name: "Draw It!", who: "flit", blurb: "One person draws, everyone races to guess.", min: 2, steps: ["One person gets a secret word and draws it on their phone.", "Everyone else types what they think it is.", "The first to guess gets the most points. Then the next person draws."] },
    wrote: { name: "Who Wrote That?", who: "nook", blurb: "Everyone answers the same question. Guess who wrote which.", min: 3, steps: ["Everyone answers the same question in secret.", "The answers appear one by one, with no name.", "Tap who you think wrote it. A right guess is 100 points."] },
    likely: { name: "Most Likely To...", who: "spark", blurb: "Vote for the family member who fits.", min: 3, steps: ["Read the question, like \"Who is most likely to fall asleep in a movie?\"", "Tap the person who fits best.", "If you pick the same person as most of the family, you get points."] },
    quiz: { name: "Pip's Quiz Show", who: "pip", blurb: "Quick questions for all ages.", min: 2, steps: ["A question appears on every phone at the same time.", "Tap the answer you think is right. You get one try.", "Right answers get points, and fast ones get extra."] },
    said: { name: "Guess Who Said It?", who: "pip", blurb: "Share funny memories in secret, then guess whose they are.", min: 3, steps: ["Everyone sends funny memories or short messages. No names are shown.", "They appear one by one, all mixed up.", "Tap who you think sent it. A right guess is 100 points, and fooling people earns points too."] },
    that: { name: "This or That?", who: "spark", blurb: "Two choices, one tap. See who agrees with you.", min: 2, steps: ["Two choices appear, like \"Beach\" or \"Mountains\".", "Tap the one you like best. There's no wrong answer.", "See who picked the same. You get 20 points for each person who agrees with you."] }
  };
  var KINDS = ["said", "that", "draw", "wrote", "likely", "quiz"];
  var INK = ["#2c2433", "#e8443a", "#f28c28", "#f7c531", "#2f9e5b", "#2f7de1", "#7b5cc4", "#ffffff"];
  var INKNAMES = ["Black", "Red", "Orange", "Yellow", "Green", "Blue", "Purple", "Eraser"];
  var WIDTH = [7, 18, 44];

  function shelf(h, img, pick) {
    return h("div", { class: "gshelf" }, KINDS.map(function (k) {
      var i = INFO[k];
      return h("button", { type: "button", class: "gcard g-" + k, onclick: function () { pick(k); } },
        img(i.who), h("div", null, h("b", { text: i.name }), h("span", { text: i.blurb })), h("em", { text: i.min + " or more players" }));
    }), window.HomfettiMemory ? window.HomfettiMemory.cards(h, img) : null);
  }

  function steps(h, k) { return h("ol", { class: "gsteps" }, INFO[k].steps.map(function (t) { return h("li", { text: t }); })); }
  function howTo(h) {
    return h("section", { class: "ghow" }, h("h3", { text: "How to play" }), h("div", { class: "ghow-grid" }, KINDS.map(function (k) {
      return h("div", { class: "card" }, h("h4", { text: INFO[k].name }), steps(h, k));
    })));
  }

  // "Game night!" sign with three tiny instructions for the guests.
  var READY = ["Keep your phone in your hand.", "Tap Join when a game opens.", "Watch your screen and have fun!"];
  function night(h, img, lines, action) {
    return h("section", { class: "gnight" },
      h("div", { class: "gn-crew", "aria-hidden": "true" }, img("flit"), img("pip"), img("spark")),
      h("h2", null, "Game night! ", h("span", { text: "Get ready" })),
      h("ol", null, (lines || READY).map(function (t) { return h("li", { text: t }); })),
      action || null);
  }

  function Games(x) {
    var h = x.h, img = x.img, say = x.say, toast = x.toast;
    var root = h("div", { class: "stack" }, h("p", { class: "muted", text: "Setting up the game table..." }));
    var st = null, offset = 0, screenKey = null, patch = null, timer = null, busy = false, lastRev = null, quietSince = Date.now(), wasOn = false, sent = 0;
    var inkHave = null, sketch = null;
    var draft = { key: "", text: "" };

    function now() { return Date.now() + offset; }
    function g() { return st && st.game; }

    // ---------- Talking to the server ----------
    function take(r, stamp) {
      if (stamp < take.last) return; // an older answer arrived late
      take.last = stamp;
      offset = r.now - Date.now();
      if (r.rev !== lastRev) { lastRev = r.rev; quietSince = Date.now(); }
      st = r;
      paint();
      if (r.ink && sketch) sketch.receive(r.ink);
    }
    take.last = 0;
    function sync() {
      clearTimeout(timer);
      if (wasOn && !root.isConnected) return; // left the tab
      if (root.isConnected) wasOn = true;
      if (document.hidden || busy) return again();
      busy = true;
      var stamp = ++sent;
      x.call({ op: "play", ink: inkHave }).then(function (r) { take(r, stamp); }, function (e) { if (!st) root.replaceChildren(say("pip", e.message)); })
        .then(function () { busy = false; again(); });
    }
    function again() {
      clearTimeout(timer);
      var q = g(), idle = Date.now() - quietSince, ms = 2000;
      if (!q || q.phase === "done") ms = idle > 180000 ? 20000 : 6000;
      else if (q.phase === "lobby") ms = idle > 180000 ? 10000 : 2500;
      else if (q.phase === "draw" && !q.isMine) ms = 1300;
      if (q && q.endsAt) { var left = q.endsAt + 1550 - now(); if (left > 0 && left < ms) ms = Math.max(250, left); }
      timer = setTimeout(sync, ms);
    }
    document.addEventListener("visibilitychange", function wake() {
      if (wasOn && !root.isConnected) return document.removeEventListener("visibilitychange", wake);
      if (!document.hidden) sync();
    });
    function act(body, tries) {
      body.op = "playAct"; body.ink = inkHave;
      var stamp = ++sent;
      return x.call(body).then(function (r) { take(r, stamp); again(); return r.result || {}; }, function (e) {
        if (e.status === 409 && (tries || 0) < 2) return act(body, (tries || 0) + 1);
        toast(e.message); return null;
      });
    }
    function button(label, body, cls) {
      return h("button", { type: "button", class: "btn " + (cls || ""), onclick: function (e) { var b = e.currentTarget; b.disabled = true; act(body()).then(function () { b.disabled = false; }); } }, label);
    }

    // ---------- Screens ----------
    function paint() {
      var q = g();
      var key = !q ? "none" : [q.id, q.turn, q.playing, q.boss].join("|");
      if (key !== screenKey) {
        screenKey = key; patch = null; sketch = null; inkHave = null;
        root.replaceChildren.apply(root, !q ? table() : q.phase === "lobby" ? lobby(q) : q.phase === "done" ? done(q) : play(q));
        // New round: bring the game to the top of the phone, under the sticky header and tabs.
        if (q) { var y = root.getBoundingClientRect().top + window.scrollY - 128; if (Math.abs(window.scrollY - y) > 24) window.scrollTo(0, Math.max(0, y)); }
      }
      if (patch) patch(g());
    }

    function table() {
      var today = new Date(), holiday = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() < 7);
      var rows = h("div");
      patch = function () { rows.replaceChildren(trophies() || ""); };
      return [
        night(h, img),
        h("h3", { text: "Pick a game to open the table" }),
        shelf(h, img, function (k) { act({ action: "open", kind: k, theme: holiday ? "holiday" : "mix" }); }),
        howTo(h),
        rows
      ];
    }
    function trophies() {
      if (!st.totals.length) return null;
      return h("div", { class: "card" }, h("h3", { text: "Family trophy shelf" }), st.totals.slice(0, 10).map(function (t) {
        return h("div", { class: "shelfrow" }, h("b", { text: t.name }), h("span", { class: "muted", text: t.wins + (t.wins === 1 ? " win" : " wins") + " · " + t.pts + " points" }));
      }));
    }

    function crowd(q, showPts) {
      return h("ul", { class: "crowd", "aria-label": "Players" }, q.players.map(function (p) {
        return h("li", { class: p.in ? "in" : null }, p.name + (p.id === st.me ? " (you)" : ""), showPts ? h("b", { text: p.won ? "+" + p.won : p.pts }) : null, p.in ? h("span", { class: "sr", text: "ready" }) : null);
      }));
    }

    function lobby(q) {
      var i = INFO[q.kind], list = h("div"), foot = h("p", { class: "hint", role: "status" }), start;
      var themes = h("div", { class: "row" });
      patch = function (q) {
        var need = q.min - q.players.length;
        list.replaceChildren(crowd(q));
        if (start) start.disabled = need > 0;
        foot.textContent = need > 0 ? "Waiting for " + need + " more " + (need === 1 ? "player" : "players") + "..." : q.boss ? "Everyone here? Press start!" : "Ready! " + q.host + " can start the game.";
        themes.replaceChildren.apply(themes, [["mix", "Everyday"], ["holiday", "Holidays"]].filter(function (t) { return q.boss || t[0] === q.theme; }).map(function (t) {
          var b = button(t[1], function () { return { action: "theme", theme: t[0] }; }, "sm" + (t[0] === q.theme ? "" : " line"));
          b.setAttribute("aria-pressed", String(t[0] === q.theme)); if (!q.boss) b.disabled = true; return b;
        }));
      };
      return [
        h("section", { class: "stage g-" + q.kind },
          h("div", { class: "sthead" }, h("span", { text: q.host + " opened a game" }), themes),
          h("h2", { class: "ask", text: i.name }),
          steps(h, q.kind),
          list, foot,
          h("div", { class: "row" },
            q.playing ? null : button("Join the game", function () { return { action: "join" }; }),
            q.boss ? start = button("Start", function () { return { action: "start" }; }) : null,
            q.playing && !q.boss ? button("Leave", function () { return { action: "leave" }; }, "line") : null,
            q.boss ? button("Close this game", function () { return { action: "end" }; }, "line") : null)),
        h("div", { class: "card stack" }, h("h3", { text: "Call the family" }), h("p", { class: "muted", text: "Send this link. New people type their name and land right at this table." }), x.share())
      ];
    }

    function done(q) {
      var list = q.players.slice().sort(function (a, b) { return b.pts - a.pts; }), best = list.length ? list[0].pts : 0;
      var champs = list.filter(function (p) { return best && p.pts === best; });
      if (champs.length) confetti();
      var i = INFO[q.kind], title = champs.length ? champs.map(function (p) { return p.name; }).join(" and ") + (champs.length > 1 ? " win!" : " wins!") : "Good game, everyone!";
      if (q.pair) title = q.pair.names.join(" and ") + " agree the most!";
      return [
        h("section", { class: "stage g-" + q.kind },
          h("div", { class: "sthead" }, h("span", { text: i.name }), h("span", { text: "Final scores" })),
          h("h2", { class: "ask", text: title }),
          q.pair ? h("p", { class: "hint", text: "They picked the same " + q.pair.n + " out of " + q.pair.of + " times." + (q.match ? " Your best match is " + q.match.name + ", with " + q.match.n + " out of " + q.match.of + "." : "") }) : null,
          h("ol", { class: "podium" }, list.map(function (p) { return h("li", { class: best && p.pts === best ? "win" : null }, h("span", { text: p.name }), h("span", { text: p.pts })); })),
          h("div", { class: "row" }, button("Play again", function () { return { action: "open", kind: q.kind, theme: q.theme }; }))),
        h("h3", { text: "Or try another one" }),
        shelf(h, img, function (k) { act({ action: "open", kind: k, theme: q.theme }); }),
        trophies() || ""
      ];
    }
    function confetti() {
      var c = ["#f5ba45", "#e8664f", "#7b5cc4", "#2a9d8f"], box = h("div", { class: "pop", "aria-hidden": "true" });
      for (var i = 0; i < 60; i++) box.appendChild(h("i", { style: "left:" + Math.random() * 100 + "%;background:" + c[i % 4] + ";animation-delay:" + Math.random() * 1.2 + "s" }));
      document.body.appendChild(box); setTimeout(function () { box.remove(); }, 5000);
    }

    // ---------- Rounds ----------
    function play(q) {
      var clock = h("span", { class: "clock", role: "timer" }), fill = h("i"), people = h("div");
      var body = h("div", { class: "stack" });
      var over = q.phase === "reveal", spectator = !q.playing;
      var part = ({ quiz: quiz, likely: likely, wrote: wrote, draw: draw, said: said, that: that })[q.kind](q, body, over) || function () {};
      patch = function (q) { people.replaceChildren(crowd(q, true)); part(q); };
      var myKey = screenKey, total = q.endsAt - q.opensAt;
      (function beat() {
        if (myKey !== screenKey || (wasOn && !root.isConnected)) return;
        var left = Math.max(0, q.endsAt - Math.max(now(), q.opensAt));
        clock.textContent = over ? "" : Math.ceil(left / 1000);
        fill.style.transform = "scaleX(" + (total ? left / total : 0) + ")";
        setTimeout(beat, 200);
      })();
      var turn = q.turn;
      return [
        h("section", { class: "stage g-" + q.kind },
          h("div", { class: "sthead" }, h("span", { text: INFO[q.kind].name + (q.phase === "gather" ? "" : q.kind === "said" ? " · memory " + q.round + " of " + q.rounds : " · round " + q.round + " of " + q.rounds) }), clock),
          h("div", { class: "bar", "aria-hidden": "true" }, fill),
          spectator ? h("div", { class: "row" }, h("p", { class: "hint", text: "You're watching." }), button("Join in", function () { return { action: "join" }; }, "sm")) : null,
          body, people),
        h("div", { class: "row" },
          q.boss ? button(over ? "Next" : "Skip ahead", function () { return { action: "next", turn: turn }; }, "sm ghost") : null,
          q.boss ? button("End game", function () { return { action: "end" }; }, "sm ghost") : null,
          q.playing ? button("Leave game", function () { return { action: "leave" }; }, "sm ghost") : null)
      ];
    }
    function pickGrid(q, list, many, onpick) {
      var chosen = q.mine, btns = list.map(function (o) {
        return h("button", { type: "button", class: "pickbtn", "aria-pressed": String(chosen === o.id), disabled: !q.playing, onclick: function () {
          chosen = o.id; btns.forEach(function (b, i) { b.setAttribute("aria-pressed", String(list[i].id === chosen)); });
          onpick(o.id);
        } }, o.name);
      });
      return h("div", { class: "picks" + (many ? " many" : "") }, btns);
    }
    function answer(q) { return function (v) { act({ action: "answer", turn: q.turn, pick: v }); }; }

    function quiz(q, body, over) {
      if (over) {
        body.append(h("h2", { class: "ask", text: q.q }), h("div", { class: "picks" }, q.choices.map(function (c, i) {
          return h("div", { class: "pickbtn " + (i === q.right ? "right" : "dim") }, c, q.picks[i].length ? h("small", { text: q.picks[i].join(", ") }) : null);
        })), h("p", { class: "hint", role: "status", text: q.mine === null ? "The answer: " + q.choices[q.right] + "." : q.mine === q.right ? "You got it!" : "Not this time. It's " + q.choices[q.right] + "." }));
        return;
      }
      // Show the question to everybody at the same moment.
      var key = screenKey, wait = q.opensAt - now();
      function show() {
        if (key !== screenKey) return;
        var sentOne = q.mine !== null;
        var grid = pickGrid(q, q.choices.map(function (c, i) { return { id: i, name: c }; }), false, function (v) {
          if (sentOne) return; sentOne = true;
          grid.querySelectorAll("button").forEach(function (b, i) { b.disabled = true; if (i !== v) b.classList.add("dim"); });
          answer(q)(v);
        });
        body.replaceChildren(h("h2", { class: "ask", text: q.q }), h("p", { class: "hint", text: "Tap the right answer. Faster is worth more!" }), grid);
      }
      if (wait > 0) { body.append(h("h2", { class: "ask", text: "Get ready..." }), h("p", { class: "hint", text: "Question " + q.round + " is coming up." })); setTimeout(show, wait); } else show();
    }

    function likely(q, body, over) {
      body.append(h("p", { class: "hint", text: "Who is most likely to..." }), h("h2", { class: "ask", text: q.q + (over ? "" : "?") }));
      if (!over) { body.append(pickGrid(q, q.people, true, answer(q)), h("p", { class: "hint", text: "Tap one person. You can change your vote until everyone is in, and you can vote for yourself." })); return; }
      var most = q.votes.length ? q.votes[0].n : 1;
      body.append(q.votes.length ? h("div", { class: "votes" }, q.votes.map(function (v) {
        return h("div", { class: "vote" + (v.top ? " lead" : "") }, h("span", { text: v.name }), h("i", { style: "width:" + v.n / most * 100 + "%" }), h("span", { text: v.n }));
      })) : h("p", { class: "hint", text: "Nobody voted. Mysterious!" }));
    }

    function wrote(q, body, over) {
      if (q.phase === "write") {
        var ta, key = q.id + q.turn, status = h("p", { class: "hint", role: "status" }), saved = !!q.mine;
        body.append(h("h2", { class: "ask", text: q.q }), h("p", { class: "hint", text: "Write your answer. Your family will try to guess it's yours." }));
        if (!q.playing) return;
        if (draft.key !== key) draft = { key: key, text: q.mine };
        var send = function () { return act({ action: "write", turn: q.turn, text: ta.value }).then(function (r) { if (r) { saved = true; status.textContent = "Locked in. You can still change it until everyone is done."; } }); };
        body.append(h("form", { class: "stack", onsubmit: function (e) { e.preventDefault(); if (ta.value.trim()) send(); } },
          h("label", null, h("span", { text: "Your secret answer" }), ta = h("input", { id: "g-write", maxlength: 140, autocomplete: "off", placeholder: "Nobody will see your name", oninput: function () { draft.text = ta.value; saved = false; } })),
          h("div", { class: "row" }, h("button", { class: "btn", type: "submit" }, "Send")), status));
        ta.value = draft.text;
        // Time's nearly up: send what's there rather than lose it.
        setTimeout(function () { if (screenKey.indexOf(q.id + "|" + q.turn + "|") === 0 && !saved && ta.value.trim() && root.isConnected) send(); }, Math.max(0, q.endsAt - now() - 300));
        return;
      }
      body.append(h("p", { class: "hint", text: q.q }), h("div", { class: "quote", text: q.text }));
      if (over) {
        body.append(h("h2", { class: "ask", text: "It was " + q.author + "!" }), h("p", { class: "hint", role: "status", text: q.fooled ? q.author + " fooled " + q.fooled + (q.fooled === 1 ? " person." : " people.") : "Nobody was fooled." }));
      } else if (q.isMine) body.append(h("p", { class: "hint", text: "This one's yours. Shh, keep a straight face!" }));
      else body.append(h("p", { class: "hint", text: "Who wrote it? Tap a name." }), pickGrid(q, q.people, true, answer(q)));
    }

    function said(q, body, over) {
      if (q.phase === "gather") return gather(q, body);
      body.append(h("p", { class: "hint", text: "Who said it?" }), h("div", { class: "quote", text: q.text }));
      if (over) {
        body.append(h("h2", { class: "ask", text: "It was " + q.author + "!" }), h("p", { class: "hint", role: "status", text: q.right.length ? "Guessed by " + q.right.join(", ") + "." : "Nobody guessed it!" }));
      } else if (q.isMine) body.append(h("p", { class: "hint", text: "This one's yours. Shh, keep a straight face!" }));
      else body.append(pickGrid(q, q.people, true, answer(q)));
    }
    // Everyone sends up to three memories; only their own phone lists them.
    function gather(q, body) {
      body.append(h("h2", { class: "ask", text: "Share a funny memory or a short message" }), h("p", { class: "hint", text: "Send up to " + q.max + ". Your family will guess who said it, so don't write your name!" }));
      if (!q.playing) return;
      var key = q.id + q.turn, ta, form, field, sendBtn, doneBtn, ideas, list = h("ul", { class: "notes" }), status = h("p", { class: "hint", role: "status" }), sending = false;
      if (draft.key !== key) draft = { key: key, text: "" };
      function send() {
        var t = ta.value.trim();
        if (!t || sending) return;
        sending = true;
        act({ action: "note", turn: q.turn, text: t }).then(function (r) { sending = false; if (r && ta.value.trim() === t) { ta.value = draft.text = ""; } });
      }
      doneBtn = button("I'm done", function () { return { action: "ready", turn: q.turn }; }, "line");
      form = h("form", { class: "stack", onsubmit: function (e) { e.preventDefault(); send(); } },
        field = h("label", null, h("span", { text: "Your secret memory" }), ta = h("textarea", { id: "g-note", rows: 3, maxlength: 200, placeholder: "The day I...", oninput: function () { draft.text = ta.value; } })),
        h("div", { class: "row" }, sendBtn = h("button", { class: "btn", type: "submit" }, "Send it"), doneBtn), status,
        ideas = h("div", { class: "gideas" }, h("p", { class: "hint", text: "Need an idea? Write about:" }), h("ul", null, q.ideas.map(function (t) { return h("li", { text: t }); }))));
      ta.value = draft.text;
      body.append(list, form);
      // Time's nearly up: send what's there rather than lose it.
      setTimeout(function () { if (screenKey.indexOf(q.id + "|" + q.turn + "|") === 0 && root.isConnected) send(); }, Math.max(0, q.endsAt - now() - 300));
      var shown = null;
      return function (q) {
        var full = q.mine.length >= q.max, was = JSON.stringify(q.mine);
        if (was !== shown) {
          shown = was;
          list.replaceChildren.apply(list, q.mine.map(function (t) { return h("li", null, h("span", { text: t }), button("Remove", function () { return { action: "unnote", turn: q.turn, text: t }; }, "sm line")); }));
        }
        list.hidden = !q.mine.length; field.hidden = sendBtn.hidden = ideas.hidden = full || q.ready; doneBtn.hidden = !q.mine.length || q.ready;
        status.textContent = q.ready ? "All set! Waiting for the others..." : full ? "That's " + q.max + ". Tap I'm done when you're happy with them." : q.mine.length ? "Sent! Add another, or tap I'm done." : "";
      };
    }

    function that(q, body, over) {
      if (!over) {
        var grid = pickGrid(q, q.pair.map(function (c, i) { return { id: i, name: c }; }), false, answer(q));
        grid.classList.add("versus");
        body.append(h("h2", { class: "ask", text: "This or that?" }), grid, h("p", { class: "hint", text: "Tap your favourite. You can change it until everyone is in." }));
        return;
      }
      var total = q.sides[0].length + q.sides[1].length, same = q.mine === null ? [] : q.sides[q.mine];
      body.append(h("div", { class: "picks versus" }, q.pair.map(function (c, i) {
        var n = q.sides[i].length;
        return h("div", { class: "pickbtn" + (n >= q.sides[1 - i].length && n ? " most" : "") }, h("b", { text: (total ? Math.round(n / total * 100) : 0) + "%" }), c, h("small", { text: n ? q.sides[i].join(", ") : "Nobody" }));
      })), h("p", { class: "hint", role: "status", text: !total ? "Nobody voted. Mysterious!" : q.sides[0].length === 0 || q.sides[1].length === 0 ? (total > 1 ? "Everyone agrees!" : "Only one vote this time.") : q.mine === null ? "The votes are in!" : same.length === 1 ? "You're one of a kind on this one!" : "You agree with " + (same.length - 1) + (same.length === 2 ? " person" : " people") + "." }));
    }

    function draw(q, body, over) {
      if (q.phase === "pick") {
        if (!q.isMine) { body.append(h("h2", { class: "ask", text: q.drawer + " is picking a word..." }), h("p", { class: "hint", text: "Get your guessing fingers ready." })); return; }
        body.append(h("h2", { class: "ask", text: "Your turn to draw! Pick a word:" }), pickGrid({ mine: null, playing: true }, q.options.map(function (w, i) { return { id: i, name: w }; }), true, function (i) { act({ action: "pick", turn: q.turn, pick: i }); }));
        return;
      }
      var mine = q.isMine && !over;
      var word = h("div", { class: "word" }), feed = h("div", { class: "feed", "aria-live": "polite" }), who = h("p", { class: "hint" }), bar = null, gi;
      sketch = board(mine, q);
      body.append(who, word, sketch.el);
      if (mine) body.append(sketch.tools);
      else if (!over && q.playing) {
        bar = h("form", { class: "guessbar", onsubmit: function (e) {
          e.preventDefault(); var t = gi.value.trim(); if (!t) return; gi.value = ""; gi.focus();
          act({ action: "guess", turn: q.turn, text: t }).then(function (r) { if (r && r.close) toast("So close! Check your spelling."); });
        } }, gi = h("input", { id: "g-guess", maxlength: 40, autocomplete: "off", autocapitalize: "off", enterkeyhint: "send", "aria-label": "Your guess", placeholder: "Type your guess" }), h("button", { class: "btn", type: "submit" }, "Guess"));
        body.append(bar);
      }
      body.append(feed);
      return function (q) {
        who.textContent = over ? "The word was" : q.isMine ? "Draw this with your finger. No letters!" : q.got ? "You got it! Shh, don't tell." : q.drawer + " is drawing. What is it? Type your guess below.";
        word.textContent = q.word || q.hint.split("").join(" "); word.classList.toggle("known", !!q.word);
        if (!q.word) word.setAttribute("aria-label", "The word has " + q.hint.replace(/ /g, "").length + " letters");
        if (bar && q.got) { bar.remove(); bar = null; }
        feed.replaceChildren.apply(feed, q.feed.map(function (f) { return h("span", { class: f.ok ? "ok" : null, text: f.ok ? f.name + " got it!" : f.name + ": " + f.t }); }));
      };
    }

    // ---------- The drawing board (1000 x 750 units on every phone) ----------
    function board(mine, q) {
      var cv = h("canvas", { width: 1000, height: 750, class: mine ? "mine" : null, role: "img", "aria-label": mine ? "Your drawing board" : q.drawer + "'s drawing" });
      var c = cv.getContext("2d"), strokes = [], colour = 0, size = 0, line = null, out = [], sending = false, flushAt = null, loaded = !mine, wiped = false;
      c.lineCap = c.lineJoin = "round";
      function one(s, prev) {
        var p = s.p, from = s.k && prev ? prev.p.slice(-2) : null;
        c.strokeStyle = c.fillStyle = INK[s.c]; c.lineWidth = WIDTH[s.w];
        c.beginPath();
        if (from) c.moveTo(from[0], from[1] * .75); else c.moveTo(p[0], p[1] * .75);
        for (var i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1] * .75);
        if (p.length === 2 && !from) { c.beginPath(); c.arc(p[0], p[1] * .75, WIDTH[s.w] / 2, 0, 7); c.fill(); } else c.stroke();
      }
      function all() { c.clearRect(0, 0, 1000, 750); strokes.forEach(function (s, i) { one(s, strokes[i - 1]); }); }
      all();

      function flush() {
        clearTimeout(flushAt); flushAt = null;
        if (sending || !root.isConnected) return;
        if (line && line.p.length > 2) { // send the line so far and keep going
          out.push({ strokes: [line] }); strokes.push(line);
          line = { c: line.c, w: line.w, p: [], k: 1 };
        }
        if (!out.length) return;
        // Join queued strokes into one request, up to an undo or clear.
        var job = out.shift(), pts = job.strokes ? job.strokes[0].p.length : 0;
        while (job.strokes && out.length && out[0].strokes && pts + out[0].strokes[0].p.length < 2400) { pts += out[0].strokes[0].p.length; job.strokes.push(out.shift().strokes[0]); }
        sending = true;
        var tries = 0;
        (function send() {
          var body = { op: "ink", turn: q.turn }; for (var k in job) body[k] = job[k];
          x.call(body).then(ok, function () { if (++tries < 4) setTimeout(send, 500); else ok(); });
        })();
        function ok() { sending = false; if (out.length || line) soon(); }
      }
      function soon() { if (!flushAt) flushAt = setTimeout(flush, 700); }
      function at(e) {
        var r = cv.getBoundingClientRect();
        return [Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 1000), Math.round(Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * 1000)];
      }
      function move(e) {
        if (!line) return;
        (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (ev) {
          var a = at(ev), last = line.p.length ? line.p.slice(-2) : strokes[strokes.length - 1].p.slice(-2);
          if (Math.abs(a[0] - last[0]) + Math.abs(a[1] - last[1]) < 6) return;
          line.p.push(a[0], a[1]);
          one({ c: line.c, w: line.w, p: [last[0], last[1], a[0], a[1]] });
          if (line.p.length >= 1000) flushLine();
        });
        soon();
      }
      function flushLine() { strokes.push(line); out.push({ strokes: [line] }); line = { c: line.c, w: line.w, p: [], k: 1 }; }
      function up() { if (!line) return; if (line.p.length) { strokes.push(line); out.push({ strokes: [line] }); } line = null; soon(); }
      var tools = null;
      if (mine) {
        cv.addEventListener("pointerdown", function (e) { if (line) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (z) {} line = { c: colour, w: size, p: at(e) }; one(line); soon(); });
        cv.addEventListener("pointermove", move);
        cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
        var cb = INK.map(function (v, i) { return h("button", { type: "button", class: "tool", title: INKNAMES[i], "aria-label": INKNAMES[i], "aria-pressed": String(i === 0), style: "background:" + v + (i === 7 ? ";border-color:#2c2433" : ""), onclick: function () { colour = i; if (i === 7 && size === 0) setSize(2); mark(cb, i); } }); });
        var sb = WIDTH.map(function (v, i) { return h("button", { type: "button", class: "tool", "aria-label": ["Thin", "Medium", "Thick"][i] + " line", "aria-pressed": String(i === 0), onclick: function () { setSize(i); } }, h("i", { style: "width:" + [6, 14, 26][i] + "px;height:" + [6, 14, 26][i] + "px" })); });
        var mark = function (list, i) { list.forEach(function (b, n) { b.setAttribute("aria-pressed", String(n === i)); }); };
        var setSize = function (i) { size = i; mark(sb, i); };
        tools = h("div", { class: "stack" }, h("div", { class: "tools" }, cb), h("div", { class: "tools" }, sb,
          h("button", { type: "button", class: "btn sm line", onclick: function () { while (strokes.length) { if (!strokes.pop().k) break; } all(); out.push({ undo: 1 }); soon(); } }, "Undo"),
          h("button", { type: "button", class: "btn sm line", onclick: function () { strokes = []; all(); out.push({ clear: 1 }); soon(); } }, "Clear")));
      }
      return {
        el: h("div", { class: "board" }, cv), tools: tools,
        receive: function (ink) {
          if (mine) { // the artist only needs it once, after reopening the page
            if (!loaded) { loaded = true; if (!strokes.length && !line && !out.length) { strokes = ink.strokes; all(); } }
          } else {
            if (ink.reset) { strokes = ink.strokes; all(); }
            else {
              // Two answers can cross on the way: add only what this phone doesn't have yet.
              if (!inkHave || ink.epoch !== inkHave.epoch) return;
              ink.strokes.slice(Math.max(0, strokes.length - (ink.n - ink.strokes.length))).forEach(function (s) { one(s, strokes[strokes.length - 1]); strokes.push(s); });
            }
          }
          inkHave = { key: ink.key, epoch: ink.epoch, n: ink.n };
        }
      };
    }

    setTimeout(sync, 0);
    return root;
  }
  Games.shelf = shelf;
  Games.night = night;
  Games.howTo = howTo;
  window.HomfettiGames = Games;
})();
