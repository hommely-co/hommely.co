/* Homfetti by Hommely: gift draws, wish lists and invitations for every celebration.
   No accounts: each person gets a private link. Links and keys stay on this device (localStorage). */
(function () {
  "use strict";
  var API = "/api/homfetti";
  var STORE = "homfetti:groups";
  var AMAZON_TAG = "hommely-20";
  var app = document.getElementById("app");

  // ---------- Event types ----------
  var T = {
    "secret-santa": { label: "Secret Santa", color: "var(--spark)", draw: true, blurb: "Draw names, share lists, keep it secret.", name: "Our Secret Santa", say: "Everyone gets one name and nobody knows who has theirs. I'll keep every secret, promise." },
    "secret-friend": { label: "Secret Friend", color: "var(--teal)", draw: true, blurb: "Amigo secreto for friends, office or class.", name: "Secret Friend exchange", say: "A Secret Friend swap is my favourite game. Draw a name, find the perfect gift, then guess who had you!" },
    "valentines": { label: "Valentine's & friendship", color: "#d9467a", draw: true, blurb: "Love and friendship swaps, all February long.", name: "Love & friendship swap", say: "Little notes, sweet gifts and a secret friend to spoil. Let's make it a happy one." },
    "white-elephant": { label: "White Elephant swap", color: "var(--flit)", order: true, blurb: "Yankee swap with a fair random turn order.", name: "White Elephant swap", say: "Everyone brings one wrapped gift, I pick a fair turn order, and the stealing begins. Shh, I'm rooting for the funny ones." },
    "christmas-family": { label: "Family Christmas lists", color: "var(--teal)", blurb: "Everyone shares a list. No draw needed.", name: "Family Christmas", say: "Everybody makes a list, everybody can peek at the others, and nobody gets two of the same thing." },
    "nino-dios": { label: "Letters to Niño Dios", color: "var(--pip)", kids: true, blurb: "The little ones write their wishes.", name: "Letters to Niño Dios", say: "The little ones tell me their wishes, and the grown-ups quietly mark what's already taken." },
    "santa-letter": { label: "Letters to Santa", color: "var(--spark)", kids: true, blurb: "Kids' wish lists, grown-ups keep the magic.", name: "Letters to Santa", say: "Kids write their letters here. Grown-ups see what's taken, and the kids never do." },
    "birthday": { label: "Birthday", color: "var(--flit)", honoree: true, blurb: "Invitations, RSVPs and a gift list.", name: "Birthday party", say: "Who's turning a year more fabulous? Let's send the invitations and make a gift list." },
    "baby-shower": { label: "Baby shower", color: "var(--teal)", honoree: true, blurb: "A registry guests can split and share.", name: "Baby shower", say: "Tiny socks, big love. Guests pick from the registry, and nobody brings the same stroller twice." },
    "wedding": { label: "Wedding", color: "var(--pip)", honoree: true, blurb: "Registry, RSVPs and invitations.", name: "Our wedding", say: "A registry for the big day: from teaspoons to big-ticket items guests can share." },
    "new-home": { label: "New home", color: "var(--teal)", honoree: true, blurb: "Housewarming list and invitations.", name: "Housewarming", say: "New keys, new nest! Let's make a housewarming list so friends know what you really need." },
    "new-years-eve": { noBudget: true, label: "New Year's Eve party", color: "var(--pip)", blurb: "Invitations, RSVPs and who brings what.", name: "New Year's Eve party", say: "Three, two, one, confetti! Let's invite everyone and make a list of what the party needs, so friends can say \"I'll bring that\"." },
    "family": { label: "Family wish lists all year", color: "var(--flit)", blurb: "A private family group for every occasion.", name: "Our family", say: "One private place for the whole family's wish lists, all year long. Birthdays, holidays, just because." },
    "game-night": { game: true, noBudget: true, label: "Family game night", color: "var(--flit)", blurb: "Live party games, everyone on their own phone.", name: "Family game night", say: "Type your name, tap the button, and I'll take you straight to the games. No gifts, no lists, just fun!" },
    "get-together": { noBudget: true, label: "Party & get-together", color: "var(--spark)", tpl: true, blurb: "Invitations, updates and who brings what.", name: "Our get-together", say: "Pick a template and I'll fill in the invitation, what to wear and the food list. You can change anything." },
    "work-event": { noBudget: true, label: "Work event", color: "var(--teal)", tpl: true, blurb: "Office parties, team lunches and potlucks.", name: "Office party", say: "Office party, team lunch or potluck: I'll send the invitation, the dress code and who brings what to the whole team." },
    "other": { label: "Something else", color: "var(--pip)", tpl: true, blurb: "Start from a template or from scratch.", name: "Our celebration", say: "Any reason is a good reason to celebrate! Start from a template below, or from scratch, and make it yours." }
  };
  var ORDER = ["game-night", "secret-santa", "secret-friend", "white-elephant", "christmas-family", "nino-dios", "santa-letter", "valentines", "birthday", "baby-shower", "wedding", "new-home", "new-years-eve", "get-together", "work-event", "family", "other"];
  // Templates for "Something else", parties and work events: they fill in the invitation and,
  // once the group exists, post the first updates and the "who brings what" list.
  var TEMPLATES = [
    { id: "potluck", label: "Potluck dinner", name: "Potluck dinner", note: "Everyone brings a dish to share!", updates: [["food", "Please bring a dish to share. Check the list so we don't all bring dessert!"]], bring: [["Main dish", 2], ["Salad", 1], ["Side dish", 2], ["Dessert", 2], ["Drinks", 2]] },
    { id: "holiday-dinner", label: "Holiday dinner", name: "Holiday dinner", note: "Let's celebrate together around the table.", updates: [["dress", "Dress up a little!"]], bring: [["Side dish", 3], ["Dessert", 2], ["Wine or drinks", 2], ["Bread", 1]] },
    { id: "kids-party", label: "Kids' party", name: "Kids' party", note: "Games, cake and lots of fun!", updates: [["dress", "Comfy clothes for playing."]], bring: [["Juice boxes", 1], ["Snacks", 2], ["Paper plates and cups", 1], ["Party favours", 1]] },
    { id: "graduation", label: "Graduation", name: "Graduation party", note: "Let's celebrate our graduate!", updates: [["dress", "Smart casual."]], bring: [["Cake", 1], ["Snacks", 2], ["Drinks", 2]] },
    { id: "game-night", label: "Game night", name: "Game night", note: "Bring your competitive side!", updates: [], bring: [["Board or card game", 3], ["Snacks", 2], ["Drinks", 2]] },
    { id: "bbq", label: "BBQ", name: "Backyard BBQ", note: "Sun, grill and good company.", updates: [["dress", "Casual. Bring a sweater for the evening."]], bring: [["Burgers or sausages", 2], ["Salad", 2], ["Chips and dips", 2], ["Drinks", 3], ["Dessert", 1]] },
    { id: "office-party", label: "Office party", name: "Office holiday party", note: "Time to celebrate the team!", updates: [["dress", "Festive or ugly sweater welcome!"]], bring: [["Snacks", 3], ["Drinks", 2], ["Desserts", 2], ["Decorations", 1]], work: true },
    { id: "team-lunch", label: "Team lunch", name: "Team lunch", note: "A potluck lunch for the team.", updates: [["food", "Each person brings one dish. Please note any allergies."]], bring: [["Main dish", 3], ["Salad", 2], ["Dessert", 2], ["Drinks", 2], ["Plates and cutlery", 1]], work: true },
    { id: "blank", label: "Start from scratch", name: "", note: "", updates: [], bring: [] }
  ];
  var UPD = { news: "News", dress: "What to wear", food: "Food to bring", time: "Time change", place: "Place change" };
  var UPD_ICON = { news: "📣", dress: "👗", food: "🍲", time: "⏰", place: "📍" };
  var KINDS = { gift: "Gift", favor: "Favour", chore: "Chore", experience: "Experience" };

  // Spark's ideas (Amazon.ca searches; prices are rough guides).
  var IDEAS = {
    _all: [["Cozy heated throw blanket", 60], ["Candle warmer lamp", 40], ["Insulated travel mug", 30], ["Personalized photo book", 45], ["Board game for family nights", 35], ["Plush slippers", 30], ["Cookbook with a great story", 30], ["Mini waffle maker", 30], ["LED string lights", 20], ["Scented candle set", 25]],
    "secret-santa": [["Fuzzy socks + hot cocoa kit", 20], ["Desk plant in a cute pot", 20], ["Portable phone charger", 30], ["Funny mug", 15], ["Card game for parties", 20], ["Hand cream gift set", 20]],
    "secret-friend": [["Gourmet chocolate box", 20], ["Notebook and nice pen set", 20], ["Mini bluetooth speaker", 30], ["Desk organizer", 25], ["Reusable water bottle", 25]],
    "white-elephant": [["Giant gummy bear", 20], ["Funny novelty mug", 15], ["Mini desk vacuum", 20], ["Lottery tickets bouquet", 20], ["Ugly sweater for pets", 20], ["Hot sauce sampler", 25]],
    "valentines": [["Heart-shaped chocolate box", 20], ["Instant camera film", 25], ["Couples' question card game", 20], ["Bath bomb set", 20], ["Fresh-flower subscription", 50]],
    "nino-dios": [["LEGO building set", 40], ["Art supplies kit", 25], ["Kids' bike helmet", 35], ["Picture books set", 25], ["Remote control car", 40]],
    "santa-letter": [["LEGO building set", 40], ["Plush toy", 20], ["Science experiment kit", 30], ["Kids' headphones", 30], ["Puzzle 100 pieces", 15]],
    "christmas-family": [["Matching family pajamas", 40], ["Christmas cookie cutter set", 15], ["Smart speaker", 60], ["Robot vacuum", 250]],
    "birthday": [["Birthday experience gift card", 50], ["Perfume discovery set", 40], ["Wireless earbuds", 60], ["Personalized jewellery", 45]],
    "baby-shower": [["Baby monitor", 80], ["Swaddle blanket set", 30], ["Diaper bag backpack", 50], ["Baby carrier", 70], ["Stroller", 300], ["Bottle warmer", 40]],
    "wedding": [["Stand mixer", 400], ["Dutch oven", 120], ["Bedding set", 150], ["Knife block set", 120], ["Espresso machine", 300], ["Towel set", 60]],
    "new-home": [["Cordless stick vacuum", 200], ["Tool kit", 50], ["Kitchen knife set", 80], ["Doormat", 30], ["Air fryer", 120], ["Houseplant set", 40]],
    "new-years-eve": [["Party decorations kit", 30], ["Confetti poppers", 25], ["Champagne flutes", 40], ["Snacks and dips", 25]],
    "family": [["Family photo frame", 30], ["Weekend getaway voucher", 150], ["Streaming subscription", 20]],
    "get-together": [["Hostess gift basket", 30], ["Bottle of wine", 25], ["Fresh flowers", 30], ["Board game", 35]],
    "work-event": [["Coffee gift card", 15], ["Desk plant", 20], ["Insulated travel mug", 30], ["Gourmet chocolate box", 20]],
    "other": [["Experience gift card", 50], ["Fresh flowers", 40], ["Spa set", 35]]
  };
  var FAQ = [
    ["How does the Secret Santa generator work?", "Start a group, invite everyone with a link, and when everybody has joined, tap Draw names. Each person sees only their own match on their phone. Not even the organizer can see who has whom."],
    ["Can I set exclusions so couples don't draw each other?", "Yes. Before the draw, the organizer adds rules like \"Ana and Luis can't draw each other\". Rules work both ways, and Pip finds a fair match that respects all of them."],
    ["Do people need an email or an account?", "No. Everyone joins from the invitation link and gets their own private link. You can email the link to yourself to open it on another device."],
    ["How do wish lists stay a surprise?", "When someone marks a gift as bought, it disappears for the person who asked for it, while everyone else sees it's taken. No doubles, no spoilers."],
    ["Is it only for Christmas?", "Not at all. Use it for Secret Friend (amigo secreto), White Elephant, Valentine's, birthdays, baby showers, weddings, housewarmings, Niño Dios letters or a family wish list all year."],
    ["Can kids join?", "Yes. Parents add their kids, manage their wish lists, and can give them their own link. Kids never see what's been bought for them."],
    ["Is Homfetti free?", "Yes, Homfetti is free to use."]
  ];

  // Spark's shopping lists: real, well-known products. Links open an Amazon.ca search for that exact product.
  var SETS = [
    { id: "baby-shower", title: "Baby shower gift ideas", say: "Tiny humans need a surprising amount of stuff! These are the baby shower gifts parents actually use, from little extras to big registry items.", items: [
      ["Hatch Rest sound machine & night light", 90, "Hatch Rest 2nd gen sound machine night light", "Night light, white noise and an okay-to-wake clock in one."],
      ["Frida Baby Baby Basics kit", 35, "Frida Baby basics kit NoseFrida", "The famous NoseFrida plus nail and gum care in one box."],
      ["HALO SleepSack swaddle", 35, "HALO SleepSack swaddle", "A wearable blanket that makes night swaddles easy."],
      ["Boppy nursing pillow", 55, "Boppy original nursing pillow", "Comfy support for feeding and tummy time."],
      ["Skip Hop diaper bag backpack", 90, "Skip Hop Forma diaper bag backpack", "Hands-free, with pockets for everything."],
      ["Ergobaby Omni 360 carrier", 230, "Ergobaby Omni 360 baby carrier", "A carrier that grows from newborn to toddler. Great to split as a group gift."],
      ["Baby Brezza Formula Pro", 280, "Baby Brezza Formula Pro Advanced", "Makes a warm bottle at the push of a button. A big-ticket registry star."],
      ["Munchkin bottle drying rack", 25, "Munchkin bottle drying rack", "A small gift parents use every single day."],
      ["Infant Optics video baby monitor", 230, "Infant Optics DXR-8 Pro baby monitor", "A private monitor with no Wi-Fi or app needed."],
      ["Aden + Anais muslin swaddle set", 60, "aden + anais muslin swaddle blankets 4 pack", "Soft, breathable and good for a hundred uses."]
    ]},
    { id: "boxing-day", title: "Boxing Day deals worth watching", say: "Boxing Day on December 26 is the big one! These are the brands that usually see the deepest Boxing Day markdowns. Add them to your list now and check the price on the day.", items: [
      ["Dyson V15 Detect cordless vacuum", 900, "Dyson V15 Detect cordless vacuum", "The laser shows the dust you'd never see. Often one of the biggest Boxing Day drops."],
      ["Smeg 50's style electric kettle", 230, "Smeg electric kettle 50s style", "Retro colour that makes the counter smile."],
      ["Ninja Air Fryer Pro XL 6-in-1", 160, "Ninja Air Fryer Pro XL AF181C", "6.5 qt, six modes, crispy everything."],
      ["Ninja CREAMi ice cream maker", 250, "Ninja CREAMi ice cream maker", "Ice cream, sorbet and protein treats at home."],
      ["Apple AirPods Pro 2", 330, "Apple AirPods Pro 2", "Noise cancelling that's hard to beat."],
      ["Kindle Paperwhite", 200, "Kindle Paperwhite", "A glare-free reader for all those holiday books."],
      ["Nespresso Vertuo Pop", 130, "Nespresso Vertuo Pop", "One-touch coffee in fun colours."],
      ["iRobot Roomba robot vacuum", 400, "iRobot Roomba robot vacuum", "Let the robot handle the after-holiday crumbs."],
      ["Instant Pot Duo 7-in-1", 120, "Instant Pot Duo 7-in-1 6 quart", "Pressure cooker, slow cooker, rice cooker and more."],
      ["Bose QuietComfort headphones", 400, "Bose QuietComfort headphones", "Comfy over-ear noise cancelling."],
      ["Fire TV Stick 4K", 70, "Fire TV Stick 4K", "Makes any TV smart in two minutes."],
      ["Shark FlexStyle air styler", 350, "Shark FlexStyle air styling drying system", "Dry, curl and smooth with one tool."]
    ]},
    { id: "new-years-eve", title: "New Year's Eve party shopping", say: "Three, two, one... confetti! (My favourite word.) Here's everything for a sparkly New Year's Eve at home.", items: [
      ["Happy New Year party decorations kit", 30, "happy new year party decorations kit 2027", "Banner, balloons and fringe in one box."],
      ["Confetti poppers", 25, "confetti cannon poppers new year", "The midnight moment, with less clean-up than glitter."],
      ["Champagne flutes set", 40, "champagne flutes set of 6", "For the toast at midnight."],
      ["Photo booth props", 15, "new years eve photo booth props 2027", "Silly glasses and signs for the best photos."],
      ["Sparkling cider", 20, "sparkling cider non alcoholic", "A bubbly toast everyone can enjoy, kids too."],
      ["LED fairy curtain lights", 30, "LED curtain fairy lights", "Turns any wall into a party backdrop."],
      ["Countdown party games", 25, "new years eve party games", "Games to keep everyone laughing until midnight."],
      ["Cocktail shaker set", 35, "cocktail shaker set bartender kit", "For mocktails and cocktails."]
    ]},
    { id: "new-year-goals", title: "New year, fresh start", say: "New year, new goals! These help with the most popular resolutions: getting active, getting organized and feeling good at home.", items: [
      ["2027 weekly planner", 25, "2027 weekly planner", "A fresh page for every week."],
      ["Fitbit fitness tracker", 130, "Fitbit Inspire 3 fitness tracker", "Steps, sleep and heart rate on your wrist."],
      ["Resistance bands set", 30, "resistance bands set with handles", "A full workout that fits in a drawer."],
      ["Extra-thick yoga mat", 40, "extra thick yoga mat", "Comfy for stretching, yoga and floor workouts."],
      ["Smart bathroom scale", 40, "smart scale body fat bluetooth", "Tracks progress on your phone."],
      ["Motivational water bottle", 25, "motivational water bottle time marker", "Time markers that keep you sipping."],
      ["Brother label maker", 50, "Brother P-touch label maker", "Organizing goals, done one label at a time."],
      ["Clear stackable storage bins", 45, "clear stackable storage bins pantry", "A tidy pantry and closet for the new year."],
      ["Ninja Professional blender", 120, "Ninja Professional blender", "Smoothies for those healthy mornings."],
      ["Meal prep containers", 30, "glass meal prep containers", "Lunches sorted for the week."]
    ]}
  ];
  var GUIDES = [["Christmas gift guide", "/christmas-gifts"], ["Secret Santa gifts under $30", "/secret-santa-gifts-under-30"], ["Gifts under $50", "/gifts-under-50-canada"], ["For her", "/for-her"], ["For him", "/for-him"], ["For the home", "/for-home"]];

  // ---------- Tiny helpers ----------
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "style") el.setAttribute("style", v);
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    }
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === "object" ? c : document.createTextNode(String(c)));
  }
  function img(name, cls) { return h("img", { src: "img/" + name + ".svg", alt: "", class: cls || null, width: 240, height: 240 }); }
  function say(who, text, size) {
    var names = { pip: "Pip", flit: "Flit", spark: "Spark" };
    return h("div", { class: "say " + who, style: size ? "--sz:" + size + "px" : null }, img(who), h("div", { class: "bubble" }, h("b", { class: "who", text: names[who] }), text));
  }
  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("on"); }, 2600);
  }
  function money(n, cur) { if (n === null || n === undefined || n === "") return ""; return (cur || "$") + (Math.round(n * 100) / 100).toLocaleString("en", { maximumFractionDigits: 2 }); }
  function niceDate(d) {
    if (!d) return "";
    var x = new Date(d + "T12:00:00");
    return x.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  }
  function daysTo(d) {
    if (!d) return null;
    var now = new Date(); now.setHours(12, 0, 0, 0);
    return Math.round((new Date(d + "T12:00:00") - now) / 864e5);
  }
  function countdown(d) {
    var n = daysTo(d);
    if (n === null) return "";
    if (n > 1) return n + " days to go";
    if (n === 1) return "Tomorrow!";
    if (n === 0) return "Today!";
    return "Already celebrated";
  }
  function copy(text, msg) {
    var done = function () { toast(msg || "Copied!"); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() {
      var ta = h("textarea", { style: "position:fixed;opacity:0" }); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("Press and hold to copy the link"); }
      ta.remove();
    }
  }
  function base() { return location.origin + location.pathname; }
  function inviteUrl(gid) { var s = saved()[gid] || {}; return base() + "#/g/" + gid + (s.type === "game-night" ? "/games" : ""); }
  function personalUrl(gid, mid, key) { return base() + "#/g/" + gid + "/k/" + mid + "." + key; }
  function amazon(q) { return "https://www.amazon.ca/s?k=" + encodeURIComponent(q) + "&tag=" + AMAZON_TAG; }
  function compare(q) { return "https://www.google.com/search?tbm=shop&q=" + encodeURIComponent(q); }

  // ---------- Saved groups on this device ----------
  function saved() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  function save(gid, data) { var s = saved(); s[gid] = Object.assign({}, s[gid] || {}, data, { seen: Date.now() }); try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {} if (data.key) note("back", gid, 1); }
  function forget(gid) { var s = saved(), k = s[gid] && s[gid].key; if (k) note("gone", gid, k); delete s[gid]; try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {} }

  // ---------- API ----------
  function api(body) {
    return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var e = new Error(j.error || "Something went wrong. Please try again."); e.status = r.status; throw e; }
          return j;
        });
      }, function () { throw new Error("You seem to be offline. Check your connection and try again."); });
  }

  // ---------- Optional sign-in: the same groups in every browser and in the app ----------
  var ME = "homfetti:me";
  function meGet() { try { return JSON.parse(localStorage.getItem(ME)); } catch (e) { return null; } }
  function meSet(m) { try { if (m) localStorage.setItem(ME, JSON.stringify(m)); else localStorage.removeItem(ME); } catch (e) {} }
  var syncSoon = null;
  function note(kind, gid, v) { // remember what changed here until it reaches the account
    var m = meGet(); if (!m) return;
    (m[kind] = m[kind] || {})[gid] = v; delete (m[kind === "gone" ? "back" : "gone"] || {})[gid]; meSet(m);
    clearTimeout(syncSoon); syncSoon = setTimeout(sync, 400);
  }
  function takeGroups(groups, sent) {
    var s = saved(), changed = false, id;
    for (id in groups) {
      if (!s[id] && !sent[id] || s[id] && s[id].key !== groups[id].key && s[id].key === (sent[id] || {}).key) { s[id] = groups[id]; changed = true; }
    }
    for (id in s) if (sent[id] && !groups[id] && s[id].key === sent[id].key) { delete s[id]; changed = true; }
    if (changed) try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {}
    return changed;
  }
  function sync() {
    var m = meGet(); if (!m) return Promise.resolve();
    var groups = saved(), gone = m.gone || {}, back = m.back || {}, letters = window.HomfettiLetters.mine(), lgone = m.lgone || [], books = window.HomfettiBooks.mine(), bgone = m.bgone || [], homes = window.HomfettiHome.mine(), hgone = m.hgone || [], fams = window.HomfettiMemory.mine(), fgone = m.fgone || [];
    return api({ op: "sync", acct: m.acct, token: m.token, groups: groups, gone: gone, back: back, letters: letters, lettersGone: lgone, books: books, booksGone: bgone, homes: homes, homesGone: hgone, families: fams, familiesGone: fgone }).then(function (r) {
      var now = meGet(); if (!now || now.token !== m.token) return;
      Object.keys(gone).forEach(function (k) { if (now.gone && now.gone[k] === gone[k]) delete now.gone[k]; });
      Object.keys(back).forEach(function (k) { if (now.back) delete now.back[k]; });
      if (now.lgone) now.lgone = now.lgone.filter(function (k) { return lgone.indexOf(k) < 0; });
      if (now.bgone) now.bgone = now.bgone.filter(function (k) { return bgone.indexOf(k) < 0; });
      if (now.fgone) now.fgone = now.fgone.filter(function (k) { return fgone.indexOf(k) < 0; });
      if (now.hgone) now.hgone = now.hgone.filter(function (k) { return hgone.indexOf(k) < 0; });
      meSet(now);
      var newLetters = window.HomfettiLetters.take(r.letters, letters), newBooks = window.HomfettiBooks.take(r.books, books), newHomes = window.HomfettiHome.take(r.homes, homes), newFams = window.HomfettiMemory.take(r.families, fams);
      var a = document.activeElement, typing = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName);
      if ((takeGroups(r.groups, groups) || newLetters || newBooks || newHomes || newFams) && !typing && /^(#\/(mine|events|games|letters|books|voice-from-home|family|me)?)?$/.test(location.hash)) route();
    }, function (e) { if (e.status === 401) { meSet(null); if (location.hash === "#/me") route(); } });
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) sync(); });

  // Letters tell the account when one is sent or deleted.
  function letterGone(id) { var m = meGet(); if (!m) return; m.lgone = (m.lgone || []).concat(id); meSet(m); clearTimeout(syncSoon); syncSoon = setTimeout(sync, 400); }
  function bookGone(id) { var m = meGet(); if (!m) return; m.bgone = (m.bgone || []).concat(id); meSet(m); letterSent(); }
  function homeGone(id) { var m = meGet(); if (!m) return; m.hgone = (m.hgone || []).concat(id); meSet(m); letterSent(); }
  function familyGone(id) { var m = meGet(); if (!m) return; m.fgone = (m.fgone || []).concat(id); meSet(m); letterSent(); }
  function letterSent() { if (meGet()) { clearTimeout(syncSoon); syncSoon = setTimeout(sync, 400); } }

  // ---- Save link: keep everything without email ----
  function local() {
    var groups = saved(), back = {}; Object.keys(groups).forEach(function (k) { back[k] = 1; });
    return { groups: groups, back: back, letters: window.HomfettiLetters.mine(), books: window.HomfettiBooks.mine(), homes: window.HomfettiHome.mine(), families: window.HomfettiMemory.mine() };
  }
  function takeAll(r, L) { takeGroups(r.groups, L.groups); window.HomfettiLetters.take(r.letters, L.letters); window.HomfettiBooks.take(r.books, L.books); window.HomfettiHome.take(r.homes, L.homes); window.HomfettiMemory.take(r.families, L.families); }
  function keyUrl(acct, key) { return base() + "#/key/" + acct + "." + key; }
  function saveLinkBox(url) {
    var qr = null;
    if (window.qrcode) { try { var q = qrcode(0, "M"); q.addData(url); q.make(); qr = h("div", { class: "qr", style: "max-width:190px" }); qr.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { qr = null; } }
    return h("div", { class: "stack" },
      say("pip", "This is your save link. Open it on any phone or computer and all your letters, pictures and stories come back. Keep it safe and don't share it: anyone with it can see your things."),
      h("div", { class: "linkbox" }, h("input", { readonly: true, value: url, "aria-label": "Your save link", onfocus: function (e) { e.target.select(); } }), h("button", { class: "btn sm", onclick: function () { copy(url, "Save link copied. Keep it somewhere safe!"); } }, "Copy")),
      h("div", { class: "row" },
        h("a", { class: "btn ghost sm", href: "mailto:?subject=" + encodeURIComponent("My Homfetti save link") + "&body=" + encodeURIComponent("My Homfetti save link (don't share it):\n" + url) }, "Email it to myself"),
        h("a", { class: "btn ghost sm", target: "_blank", rel: "noopener", href: "https://wa.me/?text=" + encodeURIComponent("My Homfetti save link (don't share it): " + url) }, "Send to my WhatsApp")),
      qr ? h("div", { class: "stack", style: "gap:4px" }, h("p", { class: "small muted", text: "Or scan this with your other phone:" }), qr) : null);
  }
  function openKey(raw) {
    var i = raw.indexOf("."), acct = raw.slice(0, i), key = raw.slice(i + 1), L = local();
    history.replaceState(null, "", "#/me");
    render(h("div", { class: "wrap pad narrow stack" }, say("flit", "Bringing your things back...")));
    api(Object.assign({ op: "keyOpen", acct: acct, key: key }, L)).then(function (r) {
      meSet({ acct: r.acct, token: r.token, email: "", saveKey: key }); takeAll(r, L); toast("Welcome back! Everything is here."); route();
    }, function (e) { render(h("div", { class: "wrap pad narrow stack" }, say("pip", e.message), h("a", { class: "btn", href: "#/me" }, "OK"))); });
  }
  function signinCard() {
    var from = "";
    var box = h("div"), m = meGet(), email = "";
    function show() { box.replaceChildren(h.apply(null, ["div", { class: "card stack" }].concat([].slice.call(arguments)))); }
    if (m) {
      var out = h("button", { class: "btn ghost sm", onclick: function () { api({ op: "signout", acct: m.acct, token: m.token }).catch(function () {}); meSet(null); toast("Signed out. Everything stays on this device."); route(); } }, "Sign out");
      var linkArea = h("div");
      function newLink() { api({ op: "keyMake", acct: m.acct, token: m.token }).then(function (r) { m.saveKey = r.key; meSet(m); linkArea.replaceChildren(saveLinkBox(keyUrl(m.acct, r.key))); }, function (e) { toast(e.message); }); }
      if (m.saveKey) linkArea.append(saveLinkBox(keyUrl(m.acct, m.saveKey)));
      show(h("h3", { text: "You're saved" }), h("p", { text: m.email ? "Your letters, events and games are saved to " + m.email + " and show up wherever you sign in." : "Your letters, pictures, stories, events and games are saved. Use your save link to open them on another phone or computer." }),
        linkArea, h("div", { class: "row" }, m.saveKey ? null : h("button", { class: "btn sm", onclick: newLink }, "Get my save link"), m.saveKey ? h("button", { class: "btn ghost sm", onclick: function () { if (confirm("Make a new save link? The old one will stop working.")) newLink(); } }, "New save link") : null, out));
      return box;
    }
    function form(btnText, busyText, onsend, err, kids) {
      var b;
      return h("form", { class: "stack", onsubmit: function (e) {
        e.preventDefault(); err.textContent = ""; b.disabled = true; b.textContent = busyText;
        onsend().catch(function (x) { err.textContent = x.message; b.disabled = false; b.textContent = btnText; });
      } }, kids, err, h("div", { class: "row" }, b = h("button", { class: "btn flit", type: "submit" }, btnText)));
    }
    function start() { return api({ op: "signinStart", email: email }); }
    function askEmail() {
      var i, err = h("p", { class: "err", role: "alert" });
      show(h("h3", { text: "Or sign in with email" }), h("p", { text: "No password: we email you a code." }),
        form("Email me a code", "Sending...", function () { email = i.value.trim(); return start().then(askCode); }, err,
          h("label", null, "Your email", i = h("input", { id: "me-email", type: "email", required: true, maxlength: 200, autocomplete: "email", placeholder: "you@example.com", value: email || null }))));
    }
    function askCode() {
      var i, err = h("p", { class: "err", role: "alert" });
      show(h("h3", { text: "Check your email" }), h("p", { text: "We sent a 6-digit code to " + email + "." + (from ? " The email comes from " + from + "." : "") + " If you don't see it, look in your spam folder." }),
        form("Sign in", "Signing in...", function () {
          var groups = saved(), back = {}; Object.keys(groups).forEach(function (k) { back[k] = 1; });
          var letters = window.HomfettiLetters.mine(), books = window.HomfettiBooks.mine(), homes = window.HomfettiHome.mine(), fams = window.HomfettiMemory.mine();
          return api({ op: "signinCheck", email: email, code: i.value, groups: groups, back: back, letters: letters, books: books, homes: homes, families: fams }).then(function (r) {
            meSet({ acct: r.acct, token: r.token, email: email }); takeGroups(r.groups, groups); window.HomfettiLetters.take(r.letters, letters); window.HomfettiBooks.take(r.books, books); window.HomfettiHome.take(r.homes, homes); window.HomfettiMemory.take(r.families, fams);
            toast("You're signed in!"); route();
          });
        }, err, h("label", null, "Your code", i = h("input", { id: "me-code", required: true, inputmode: "numeric", autocomplete: "one-time-code", maxlength: 9, placeholder: "123456" }))),
        h("div", { class: "row" },
          h("button", { type: "button", class: "btn ghost sm", onclick: function () { err.textContent = ""; start().then(function () { toast("New code sent!"); }, function (x) { err.textContent = x.message; }); } }, "Send a new code"),
          h("button", { type: "button", class: "btn ghost sm", onclick: askEmail }, "Change email")));
      i.focus();
    }
    var linkCard = h("div", { class: "card stack" }, h("h3", { text: "Save everything with a link" }), h("p", { text: "No email needed. Get a private link that brings back your letters, pictures and stories on any phone or computer." }),
      h("div", { class: "row" }, h("button", { class: "btn flit", onclick: function (e) {
        var b = e.currentTarget, L = local(); b.disabled = true; b.textContent = "Saving...";
        api(Object.assign({ op: "keyStart" }, L)).then(function (r) { meSet({ acct: r.acct, token: r.token, email: "", saveKey: r.key }); takeAll(r, L); toast("Saved! Keep your save link safe."); route(); },
          function (x) { b.disabled = false; b.textContent = "Get my save link"; toast(x.message); });
      } }, "Get my save link")));
    var wrapAll = h("div", { class: "stack" }, linkCard, box);
    show(h("h3", { text: "Or sign in with email" }), h("p", { class: "muted", text: "One moment..." }));
    api({ op: "signinInfo" }).then(function (r) { from = r.from || ""; if (r.ready) askEmail(); else later("Email sign-in opens soon. The save link works now."); }).catch(function (e) { later(e.message); });
    function later(t) { show(h("h3", { text: "Or sign in with email" }), h("p", { text: t })); }
    return wrapAll;
  }

  // ---------- Router ----------
  var current = { gid: null, tab: "home", view: null };
  var poll = null;
  function route() {
    clearInterval(poll); poll = null; window.HomfettiLetters.close(); window.HomfettiInvites.close(); window.HomfettiHome.close();
    var p = (location.hash || "#/").slice(1).split("/").filter(Boolean);
    var here = !p.length ? "home" : /^(say|voice-from-home|letters|letter|l|story|books|book|b|add|plans|home|join|listen|family|together)$/.test(p[0]) ? "letters" : p[0] === "games" || (p[0] === "g" && p[2] === "games") || p[1] === "game-night" ? "games" : /^(mine|events|new|g|invites|invite|design)$/.test(p[0]) ? "events" : p[0] === "me" ? "me" : "";
    [].forEach.call(document.querySelectorAll("[data-nav]"), function (a) { if (a.getAttribute("data-nav") === here) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    document.getElementById("nav-me").textContent = meGet() ? "My stuff" : "Sign in";
    window.scrollTo(0, 0);
    if (!p.length) return home();
    if (p[0] === "new") return newGroup(p[1] === "own" ? "other" : p[1], p[1] === "own" ? (p[2] === "upload" ? "upload" : "own") : "");
    if (p[0] === "mine" || p[0] === "events") return mine();
    if (p[0] === "games") return gameTime();
    if (p[0] === "key" && p[1]) return openKey(p[1]);
    if (p[0] === "me") return myStuff();
    if (p[0] === "privacy") return privacy();
    if (p[0] === "letters" || p[0] === "letter" || p[0] === "l" || p[0] === "story") return window.HomfettiLetters.route(p, LX());
    if (/^(voice-from-home|home|join|listen)$/.test(p[0])) return window.HomfettiHome.route(p, LX());
    if (p[0] === "say") return window.HomfettiSay.route(LX());
    if (p[0] === "together") return window.HomfettiTogether.route(p, LX());
    if (p[0] === "plans" && !p[1]) return window.HomfettiPlans.route(p, LX());
    if (/^(books|book|b|add|plans|pay|owner)$/.test(p[0])) return window.HomfettiBooks.route(p, LX());
    if (p[0] === "family" || p[0] === "visit") return window.HomfettiMemory.route(p, LX());
    if (/^(invites|invite|design|i)$/.test(p[0])) return window.HomfettiInvites.route(p, LX());
    if (p[0] === "g" && p[1]) {
      var gid = p[1].toLowerCase();
      if (p[2] === "k" && p[3]) {
        var parts = p[3].split(".");
        save(gid, { memberId: parts[0], key: parts[1] });
        history.replaceState(null, "", "#/g/" + gid);
        return group(gid, "home");
      }
      if (p[2] === "print") return printInvite(gid, p[3] === "4" ? 4 : 1);
      if (p[2] === "design") return designPage(gid, p[3]);
      return group(gid, p[2] || "home");
    }
    home();
  }
  function LX() { return { h: h, img: img, say: say, toast: toast, copy: copy, sendButtons: sendButtons, render: render, go: go, title: title, base: base, letterGone: letterGone, letterSent: letterSent, bookGone: bookGone, homeGone: homeGone, familyGone: familyGone, signinHint: signinHint, saveGroup: save }; } // for letters.js
  window.addEventListener("hashchange", route);
  window.addEventListener("unhandledrejection", function (e) { if (e.reason && e.reason.handled) e.preventDefault(); });
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  function render(node) { app.replaceChildren(node); }
  function loading() { render(h("div", { class: "spin" }, img("pip"), h("p", { text: "Pip is fetching your confetti..." }))); }
  function title(t) { document.title = t ? t + " | Homfetti" : "Homfetti by Hommely | Gift draws, wish lists and invitations for every celebration"; }

  // ---------- Landing ----------
  function home() {
    title("");
    var tiles = ORDER.map(function (k) {
      return h("a", { class: "tile", href: "#/new/" + k, style: "--t:" + T[k].color }, h("i"), h("b", { text: T[k].label }), h("span", { text: T[k].blurb }));
    });
    var mineList = Object.keys(saved());
    render(h("div", null,
      h("section", { class: "wrap welcome stack" },
        h("h1", { text: "What would you like to do?" }),
        h("div", { class: "doors" },
          h("a", { class: "bigdoor", href: "#/letters", style: "--d:var(--flit-d)" }, img("flit"), h("b", { text: "Send a letter" }), h("span", { text: "Your memories, told like a story that opens with a press." })),
          h("a", { class: "bigdoor", href: "#/new", style: "--d:var(--spark-d)" }, img("spark"), h("b", { text: "Create an event" }), h("span", { text: "Invitations, wish lists and gift draws for any celebration." })),
          h("a", { class: "bigdoor", href: "#/games", style: "--d:var(--teal-d)" }, img("pip"), h("b", { text: "Play a game" }), h("span", { text: "Family games, everyone on their own phone." }))),
        window.HomfettiSay.door(LX()),
        window.HomfettiBooks.door(LX()),
        window.HomfettiInvites.door(LX()),
        window.HomfettiMemory.door(LX()),
        window.HomfettiTogether.door(LX()),
        h("div", { class: "row" }, mineList.length ? h("a", { class: "btn ghost sm", href: "#/events" }, "My events (" + mineList.length + ")") : null, Object.keys(window.HomfettiLetters.mine()).length ? h("a", { class: "btn ghost sm", href: "#/letters" }, "My letters (" + Object.keys(window.HomfettiLetters.mine()).length + ")") : null, h("a", { class: "btn ghost sm", href: "#/me" }, meGet() ? "My stuff" : "Sign in"))
      ),
      h("section", { class: "wrap hero" },
        h("div", null,
          h("p", { class: "kick", text: "Less gift stress. More confetti moments." }),
          h("h2", { class: "h1" }, "Free Secret Santa generator, wish lists ", h("em", { text: "& gift exchanges" })),
          h("p", { class: "lead", text: "Draw names online with exclusions, share wish lists from any store, keep gifts a surprise and send invitations, for Christmas and every celebration of the year. No email, no sign-up, works on any phone or computer." }),
          h("div", { class: "row" },
            h("a", { class: "btn spark", href: "#/new" }, "Create an event"),
            mineList.length ? h("a", { class: "btn ghost", href: "#/events" }, "My events (" + mineList.length + ")") : h("a", { class: "btn ghost", href: "#how" , onclick: function (e) { e.preventDefault(); document.getElementById("how").scrollIntoView({ behavior: "smooth" }); } }, "How it works")
          ),
          h("div", { style: "margin-top:26px" }, say("pip", "Hi, I'm Pip! I'm in charge around here. I keep the lists tidy, the draws fair and every surprise a surprise. Pick a celebration and I'll get the confetti ready."))
        ),
        h("div", { class: "crew", "aria-hidden": "true" }, img("flit", "c-flit"), img("spark", "c-spark"), img("pip", "c-pip"))
      ),
      h("section", { class: "wrap section" },
        h("h2", { text: "What are we celebrating?" }),
        h("p", { class: "muted", text: "Christmas and beyond: Homfetti works for every gift-giving moment of the year." }),
        h("div", { class: "tiles" }, tiles)
      ),
      h("section", { class: "wrap section", id: "letters" },
        h("h2", { text: "Send a letter that talks" }),
        h("p", { class: "muted", text: "Flit calls them by name, they press the envelope, and Pip reads your letter aloud. Perfect for little ones who can't read yet and for people who can't see." }),
        window.HomfettiLetters.shelf(LX())
      ),
      h("section", { class: "wrap section", id: "games" },
        h("h2", { text: "Family game night" }),
        h("p", { class: "muted", text: "Four games to play together, each person on their own phone, in the same room or far apart. Start a game night and share the link." }),
        window.HomfettiGames.shelf(h, img, function () { go("#/games"); }),
        window.HomfettiGames.howTo(h),
        mineList.length ? h("div", { class: "row", style: "margin-top:16px" }, h("a", { class: "btn flit", href: "#/games" }, "Play now")) : null
      ),
      h("section", { class: "wrap section", id: "ideas" },
        h("h2", { text: "Spark's shopping lists" }),
        h("p", { class: "muted", text: "Gift ideas and deals for what's coming up: Boxing Day, New Year's Eve, fresh-start goals and baby showers." }),
        shopSets(seasonOrder(), false)
      ),
      h("section", { class: "wrap section" },
        h("h2", { text: "Meet the crew" }),
        h("p", { class: "muted", text: "Three little storytellers, one big job: making gifting feel magical again." }),
        h("div", { class: "trio" },
          h("div", { class: "card" }, img("pip"), h("h3", { text: "Pip runs the party" }), h("p", { text: "\"I draw the names, keep the lists and hide what's been bought. Nobody peeks on my watch, not even the organizer.\"" })),
          h("div", { class: "card" }, img("flit"), h("h3", { text: "Flit brings the invitations" }), h("p", { text: "\"I fly your invitations anywhere: WhatsApp, email, text, or a pretty printed card with a code to scan.\"" })),
          h("div", { class: "card" }, img("spark"), h("h3", { text: "Spark has the ideas" }), h("p", { text: "\"Stuck on what to give? I sparkle up gift ideas for every budget and every occasion.\"" }))
        )
      ),
      h("section", { class: "wrap section", id: "how" },
        h("h2", { text: "How it works" }),
        h("p", { class: "muted", text: "Ready in two minutes. Friends join from their own phones." }),
        h("ol", { class: "steps" },
          h("li", null, h("b", { text: "Create an event." }), " Pick the celebration, the date and the budget."),
          h("li", null, h("b", { text: "Invite everyone." }), " Flit sends the link by WhatsApp, email or text, or prints an invitation."),
          h("li", null, h("b", { text: "Make wish lists." }), " Add gifts from any store, or favours and chores. Kids can have lists too."),
          h("li", null, h("b", { text: "Draw and give." }), " Pip draws names in secret, and bought gifts disappear from the owner's view.")
        )
      ),
      h("section", { class: "wrap section" },
        h("h2", { text: "Everything a gift group needs" }),
        h("div", { class: "features" },
          [["Secret Santa with exclusions", "Draw names fairly with rules, so couples or siblings never draw each other."],
           ["No email, no sign-up", "Everyone joins from a link on their own phone. Nothing to download."],
           ["White Elephant turn order", "Running a Yankee swap? Pip picks a fair random order for everyone."],
           ["Secret Santa questionnaire", "Favourite colours, sizes, likes and no-thank-yous, right next to each wish list."],
           ["Wish lists from any store", "Paste a link from any shop, add a price, mark the must-haves."],
           ["Surprises stay surprises", "When someone marks a gift as bought, it disappears for the person who asked for it."],
           ["Kids' lists", "Parents manage their kids' lists, or give them their own link."],
           ["Not just things", "Ask for favours, chores, experiences or time together."],
           ["Talking letters", "Video, voice, photo or story letters that open with a press and read themselves aloud."],
           ["Family games", "Draw and guess, secret answers, funny votes and a quiz, live on everyone's phone."],
           ["Registries", "Baby showers, weddings and new homes, with items guests can share."],
           ["Anonymous questions", "Ask your secret match about sizes or colours without giving yourself away."],
           ["Invitations online and on paper", "Share a link or print invitations with a scan code, one or four per page."],
           ["Compare prices", "One tap to compare a wished-for gift across stores before you buy."],
           ["Phone and computer", "Works in any browser. Add it to your home screen like an app."]
          ].map(function (f) { return h("div", null, h("b", { text: f[0] }), h("span", { text: f[1] })); })
        )
      ),
      h("section", { class: "wrap section" },
        h("h2", { text: "Questions people ask" }),
        h("div", { class: "faq" }, FAQ.map(function (q) { return h("details", null, h("summary", { text: q[0] }), h("p", { text: q[1] })); }))
      )
    ));
  }

  function seasonOrder(type) {
    var m = new Date().getMonth(), d = new Date().getDate();
    var o = (m === 11 && d <= 26) ? ["boxing-day", "new-years-eve", "new-year-goals", "baby-shower"]
      : (m === 11 || (m === 0 && d <= 1)) ? ["new-years-eve", "boxing-day", "new-year-goals", "baby-shower"]
      : (m === 0) ? ["new-year-goals", "baby-shower", "new-years-eve", "boxing-day"]
      : ["baby-shower", "new-year-goals", "boxing-day", "new-years-eve"];
    if (type && o.indexOf(type) > 0) { o.splice(o.indexOf(type), 1); o.unshift(type); }
    return o;
  }

  // ---------- Create ----------
  function newGroup(type, mode) { // mode: "own" or "upload" when they came to make their own invitation
    var ownFirst = !!mode;
    title(ownFirst ? "Create your own invitation" : "Create an event");
    var sel = T[type] ? type : null; // nothing picked until they choose: not every celebration is Secret Santa
    var err = h("p", { class: "err", role: "alert" });
    var f = {};
    var chips = h("div", { class: "typepick", role: "group", "aria-label": "Celebration" });
    var pipSay = h("div");
    var honoreeRow = h("label", { class: "check" }, f.honoree = h("input", { type: "checkbox" }), h("span", { text: "This celebration is for me (it's my registry or party)" }));
    var tpl = null, lastSel, look = "", lookNow = function () { return mode ? "" : look || LOOK_FOR[sel] || "playful"; }, looks = lookPick(lookNow, function (k) { look = k; mode = ""; paintOwn(); }), ways = ownWays(function () { return mode; }, function (k) { look = ""; mode = k; paintOwn(); }), ownBox = h("div"), ready = h("div", { class: "stack", style: "gap:8px" }, h("b", { text: "Or pick a ready design" }), looks),
      looksRow = h("div", { class: "stack", style: "gap:12px" }, ownFirst ? null : h("b", { text: "Choose your invitation" }), ways, ownBox, ownFirst ? null : ready, h("p", { class: "small muted", text: "You can change it later." }));
    var own = window.HomfettiOwn.fill(), pic = {}, picUrl = {}, ed = null, nameAt = h("div", { class: "own-at" }), noteAt = h("div", { class: "own-at" });
    function preview() { return inviteCard({ type: sel, name: f.name.value, date: f.date.value, place: f.place.value, note: f.note.value, look: mode, own: own }, f.me.value, "", false, picUrl[mode]); }
    function paintOwn() { // the title and the message are written right next to the blank invitation
      ways.mark(); looks.mark(); nameAt.append(f.nameLbl); noteAt.append(f.noteLbl); ed = null;
      if (!mode) { ownBox.replaceChildren(); return; }
      ed = window.HomfettiOwn.editor({ h: h, mode: mode, own: own, url: picUrl[mode] || "", preview: preview, pick: function (b, u) { pic[mode] = b; picUrl[mode] = u; err.textContent = ""; }, drop: function () { delete pic[mode]; delete picUrl[mode]; } }, mode === "own" ? h("div", { class: "stack" }, f.nameLbl, f.noteLbl) : null);
      ownBox.replaceChildren(ed);
    }
    var giftsRow = h("label", { class: "check" }, f.gifts = h("input", { type: "checkbox", checked: true, onchange: function () { paint(); } }), h("span", { text: "This event includes gifts (wish lists and a budget). Leave it off if it's just information." }));
    var tplRow = h("div", { class: "stack" }), lettersRow = h("div", { class: "stack" });
    function paintTpl() {
      tplRow.hidden = !(T[sel] && T[sel].tpl);
      if (tplRow.hidden) { tpl = null; return; }
      var list = TEMPLATES.filter(function (x) { return sel === "work-event" ? (x.work || x.id === "blank") : sel === "get-together" ? !x.work : true; });
      tplRow.replaceChildren(); add(tplRow, [h("b", { text: "Start from a template" }),
        h("div", { class: "typepick" }, list.map(function (x) {
          return h("button", { type: "button", class: "chip", "aria-pressed": String(tpl === x), onclick: function () {
            tpl = x;
            if (x.name) f.name.value = x.name; else if (x.id === "blank") f.name.value = "";
            f.note.value = x.note;
            paintTpl();
            if (ed) ed.show();
            if (x.id === "blank") f.name.focus();
          } }, x.label);
        })),
        tpl && (tpl.updates.length || tpl.bring.length) ? h("p", { class: "small muted", text: "After you create the group, " + [tpl.updates.length ? "the first update (" + tpl.updates.map(function (u) { return UPD[u[0]].toLowerCase(); }).join(", ") + ")" : "", tpl.bring.length ? "a list of what to bring (" + tpl.bring.map(function (b) { return b[0]; }).join(", ") + ")" : ""].filter(Boolean).join(" and ") + " will be ready. You can change or delete anything." }) : null]);
    }
    function paint() {
      chips.replaceChildren.apply(chips, [h("a", { class: "chip lchip", href: "#/letters" }, "Send a talking letter")].concat(ORDER.map(function (k) {
        return h("button", { type: "button", class: "chip", "aria-pressed": String(k === sel), onclick: function () {
          var wasDefault = !f.name.value || Object.keys(T).some(function (x) { return T[x].name === f.name.value; });
          if (k !== sel) tpl = null;
          sel = k; if (wasDefault) f.name.value = T[k].name; paint();
        } }, T[k].label);
      })));
      // Letters: the talking templates right here, before the wish-list group
      lettersRow.replaceChildren(); lettersRow.hidden = ["santa-letter", "nino-dios"].indexOf(sel) < 0;
      if (!lettersRow.hidden) add(lettersRow, [h("b", { text: "Pick a letter template" }), h("p", { class: "small muted", text: "It says their name, opens with a press and reads itself aloud. It can be from Santa or Niño Dios to a child, or from a child to them." }), window.HomfettiLetters.shelf(LX()), h("b", { text: "Or start a group with the children's wish lists" })]);
      var tt = T[sel] || {};
      pipSay.replaceChildren(say(tt.draw ? "pip" : (tt.honoree ? "flit" : "pip"), tt.say || "Pick your celebration above, or \"Something else\" to start from a template."));
      honoreeRow.hidden = !tt.honoree; looksRow.hidden = !sel || !!tt.game; looks.mark(); if (tt.game && mode) { mode = ""; paintOwn(); } if (ed) ed.show();
      paintTpl();
      // Gifts are optional: some events are just information (invitation, updates, who brings what).
      giftsRow.hidden = !sel || !!tt.game || !!tt.draw || !!tt.honoree || !!tt.kids || !!tt.order;
      if (sel !== lastSel) { f.gifts.checked = !tt.noBudget; lastSel = sel; }
      var gifts = !giftsRow.hidden ? f.gifts.checked : !tt.game;
      f.budgetLbl.hidden = !gifts;
      if (!gifts) f.budget.value = "";
      f.budgetLbl.firstChild.textContent = tt.draw ? "Gift budget per person " : "Gift budget ";
    }
    var form = h("form", { class: "card stack", onsubmit: function (e) {
      e.preventDefault(); err.textContent = "";
      if (!sel) { err.textContent = "Pick what you're celebrating first."; chips.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      if (mode === "upload" && !pic.upload) { err.textContent = "Add your design first, or pick another way to make your invitation."; looksRow.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
      var btn = form.querySelector("button[type=submit]"), file = pic[mode], slot = mode; btn.disabled = true; btn.textContent = "Getting the confetti ready...";
      api({ op: "create", type: sel, name: f.name.value, organizer: f.me.value, date: f.date.value, budget: f.budget.value, place: f.place.value, note: f.note.value, look: mode === "own" ? "own" : mode ? "modern" : lookNow(), own: mode === "own" ? own : undefined, honoree: f.honoree.checked ? "me" : "", gifts: giftsRow.hidden ? !T[sel].game : f.gifts.checked })
        .then(function (r) {
          save(r.groupId, { memberId: r.memberId, key: r.key, name: r.view.group.name, type: r.view.group.type, date: r.view.group.date, me: r.view.me.name, admin: true });
          current.fresh = r.groupId;
          // Template extras: first updates and the bring list, one at a time.
          var steps = [];
          if (tpl) {
            tpl.updates.forEach(function (u) { steps.push({ action: "postUpdate", kind: u[0], text: u[1] }); });
            tpl.bring.forEach(function (b) { steps.push({ action: "addBring", title: b[0], qty: b[1] }); });
          }
          var first = file ? sendPicture(r.groupId, slot, file).catch(function () { return sendPicture(r.groupId, slot, file); }).catch(function (x) { setTimeout(function () { toast("Your event is ready, but the picture didn't upload. Add it again under Change the design."); }, 600); }) : Promise.resolve();
          return steps.reduce(function (pr, st) {
            return pr.then(function () { st.op = "act"; st.groupId = r.groupId; st.memberId = r.memberId; st.key = r.key; return api(st).catch(function () {}); });
          }, first).then(function () { go("#/g/" + r.groupId + (T[sel].game ? "/games" : "")); });
        })
        .catch(function (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = "Create my event"; });
    } },
      ownFirst ? looksRow : null,
      h("div", { class: "stack", style: "gap:8px" }, h("b", { text: ownFirst ? "What are you celebrating?" : "Pick your celebration" }), chips),
      lettersRow,
      pipSay,
      tplRow,
      add2(nameAt, f.nameLbl = h("label", null, h("span", null, "Name on the invitation ", h("small", { text: "(write anything you like)" })), f.name = h("input", { required: true, maxlength: 70, value: sel ? T[sel].name : "", autocomplete: "off", placeholder: "e.g. The Garcia Game Night" }))),
      h("label", null, "Your name", f.me = h("input", { required: true, maxlength: 40, autocomplete: "given-name", placeholder: "e.g. Pilar" })),
      ownFirst ? null : looksRow,
      honoreeRow,
      giftsRow,
      h("div", { class: "grid2" },
        h("label", null, "Date ", h("small", { text: "(optional)" }), f.date = h("input", { type: "date" })),
        f.budgetLbl = h("label", null, "Gift budget per person ", h("small", { text: "(optional)" }), f.budget = h("input", { type: "number", min: 0, step: "1", inputmode: "decimal", placeholder: "30" }))
      ),
      h("label", null, "Where ", h("small", { text: "(optional)" }), f.place = h("input", { maxlength: 120, placeholder: "Grandma's house, or online" })),
      add2(noteAt, f.noteLbl = h("label", null, "A note for everyone ", h("small", { text: "(optional)" }), f.note = h("textarea", { maxlength: 600, placeholder: "Bring your ugliest sweater!" }))),
      err,
      h("button", { class: "btn spark", type: "submit" }, "Create my event"),
      h("p", { class: "small muted", text: "No account or password needed. You'll get a private link to come back to your event from any device." })
    );
    function add2(box, el) { box.append(el); return box; }
    form.addEventListener("input", function (e) { if (ed && !e.target.closest(".own-dots")) ed.show(); });
    paint(); paintOwn();
    render(h("div", { class: "wrap pad narrow stack" }, h("h1", { text: ownFirst ? "Create your own invitation" : "Create an event" }), form));
    if (sel && !ownFirst) f.me.focus(); // otherwise the phone scrolls past the choices
  }

  // ---------- My events, game time, my stuff ----------
  function groupRows(ids, open, tab) {
    var s = saved();
    return h("ul", { class: "people" }, ids.map(function (gid) {
      var g = s[gid];
      return h("li", { class: "person" },
        h("div", null, h("a", { class: "nm", href: "#/g/" + gid + tab, text: g.name || "Event" }), h("div", { class: "small muted", text: [T[g.type] ? T[g.type].label : "", g.date ? niceDate(g.date) : "", g.me ? "you're " + g.me : ""].filter(Boolean).join(" · ") })),
        h("a", { class: "btn sm", href: "#/g/" + gid + tab }, open));
    }));
  }
  function mineIds(games) { var s = saved(); return Object.keys(s).filter(function (k) { return games === undefined || (s[k].type === "game-night") === games; }).sort(function (a, b) { return (s[b].seen || 0) - (s[a].seen || 0); }); }
  function signinHint() { return meGet() ? null : h("div", { class: "card row", style: "justify-content:space-between" }, h("p", { style: "margin:0;flex:1 1 200px", text: "Save your letters, pictures, events and games on every device. No email needed." }), h("a", { class: "btn flit sm", href: "#/me" }, "Sign in")); }
  function mine() {
    title("Events");
    var ids = mineIds(false);
    render(h("div", { class: "wrap pad narrow stack" },
      h("h1", { text: "Events" }),
      h("p", { class: "muted", text: "Birthdays, Secret Santa, baby showers, dinners: send invitations, share wish lists and draw names." }),
      h("div", { class: "row" }, h("a", { class: "btn spark", href: "#/new" }, "Create an event"), h("a", { class: "btn ghost", href: "#/new/own" }, "Create your own invitation")),
      window.HomfettiInvites.door(LX()),
      h("h2", { text: "My events" }),
      ids.length ? groupRows(ids, "Open", "") : say("pip", "No events here yet. Create one, or open the invitation link a friend sent you."),
      signinHint()));
  }
  function gameTime() {
    title("Games");
    var nights = mineIds(true), others = mineIds(false), me, nm, s = saved(), last = mineIds()[0], err = h("p", { class: "err", role: "alert" });
    var form = h("form", { class: "card stack", onsubmit: function (e) {
      e.preventDefault(); err.textContent = ""; var b = form.querySelector("button"); b.disabled = true; b.textContent = "Setting up the table...";
      api({ op: "create", type: "game-night", name: nm.value.trim() || me.value.trim() + "'s game night", organizer: me.value, date: "", budget: "", place: "", note: "", honoree: "", gifts: false }).then(function (r) {
        save(r.groupId, { memberId: r.memberId, key: r.key, name: r.view.group.name, type: r.view.group.type, date: "", me: r.view.me.name, admin: true }); current.fresh = r.groupId; go("#/g/" + r.groupId + "/games");
      }).catch(function (x) { err.textContent = x.message; b.disabled = false; b.textContent = "Start playing"; });
    } }, h("h2", { text: "Start a new game" }),
      h("div", { class: "grid2" }, h("label", null, "Your name", me = h("input", { id: "gt-me", required: true, maxlength: 40, autocomplete: "given-name", placeholder: "Grandma" })), h("label", null, h("span", null, "Name of the game night ", h("small", { text: "(optional)" })), nm = h("input", { maxlength: 60, autocomplete: "off", placeholder: "Our Friday game night" }))),
      err, h("div", { class: "row" }, h("button", { class: "btn teal", type: "submit" }, "Start playing")), h("p", { class: "small muted", text: "Then share the link. Everyone joins from their own phone, with nothing to download." }));
    if (last && s[last].me) me.value = s[last].me;
    render(h("div", { class: "wrap pad stack" }, h("h1", { text: "Game time!" }), form,
      nights.length ? h("h2", { text: "My game nights" }) : null, nights.length ? groupRows(nights, "Play", "/games") : null,
      others.length ? h("h2", { text: "Play with my events" }) : null, others.length ? groupRows(others, "Play", "/games") : null,
      h("h2", { text: "The games" }), window.HomfettiGames.shelf(h, img, function () { form.scrollIntoView({ behavior: "smooth", block: "center" }); me.focus({ preventScroll: true }); }), window.HomfettiGames.howTo(h), signinHint()));
  }
  function myStuff() {
    var m = meGet(), n = Object.keys(window.HomfettiLetters.mine()).length, ev = mineIds(false).length, ga = mineIds(true).length;
    title(m ? "My stuff" : "Sign in");
    function go1(href, name, count, none) { return h("a", { class: "tile", href: href }, h("b", { text: name + (count ? " (" + count + ")" : "") }), h("span", { text: count ? "Open" : none })); }
    render(h("div", { class: "wrap pad narrow stack" }, h("h1", { text: m ? "My stuff" : "Sign in" }), m ? null : signinCard(),
      m ? null : h("h2", { text: "On this device" }),
      h("div", { class: "tiles" }, go1("#/letters", "My letters", n, "None yet. Send the first one."), go1("#/books", "My celebration books", Object.keys(window.HomfettiBooks.mine()).length, "None yet. Start one."), go1("#/family", "My family memories", Object.keys(window.HomfettiMemory.mine()).length, "None yet. Start one."), go1("#/events", "My events", ev, "None yet. Create one."), go1("#/games", "My games", ga, "None yet. Start playing.")),
      m ? signinCard() : null,
      h("p", { class: "small muted", text: "You can use everything without signing in. It's then remembered only on this device." })));
  }

  function privacy() {
    title("Your privacy");
    render(h("div", { class: "wrap pad narrow stack" },
      h("h1", { text: "Your privacy" }),
      say("pip", "Short version: I keep only what your group needs, and I never sell it."),
      h("div", { class: "card stack" },
        h("p", { text: "Homfetti stores each group's name, date, budget and note, the first names people choose, their wish-list items, who marked what as bought, the secret draw, anonymous questions, the picture of an invitation the organizer makes (anyone with the event's link can see it), and the latest game and family scores. That's it: no phone number or password, and no email address unless you choose to sign in." }),
        h("p", { text: "Each person gets a private link. Anyone who has your personal link can act as you in that group, so share only the group invitation link, never your personal one." }),
        h("p", { text: "Signing in is optional. If you do, we use your email only to send your sign-in code, through an email service (Bird or Resend), which may keep a record that a code was sent to it. Homfetti keeps a scrambled version of your address, and the list of your events, games and sent letters with their private links, so they show up wherever you sign in." }),
        h("p", { text: "Letters, with their photos, videos and recordings, are kept for 90 days so they can be opened, and then deleted. Anyone with the link can open them. If a letter is read by a cloned voice, its words are sent to a voice service called ElevenLabs to make the recording. If you use the story quiz, your answers and photo captions (never the photos) are sent to an AI service (Claude, by Anthropic, through Netlify) to write the story. If you choose Pip, Flit, Spark or another natural voice, the words of the letter and the names are sent to Google Cloud to make the recording. The Story time voice reads letters aloud, also while you are listening. When our natural narrator is on, the words it reads are sent to Google Cloud to make the sound; otherwise the voice is made on our own site. Whoever sent a letter can delete it at any time, and can see when it was opened and the reaction that was chosen." }),
        h("p", { text: "When you use Help me say something, your answers and the message are sent to an AI service (Claude, by Anthropic, through Netlify) to write it. Homfetti doesn't keep them. If you speak instead of typing, your browser turns your voice into words, and it may use its maker's service (such as Google or Apple) to do it." }),
        h("p", { text: "Celebration books keep the pages, photos and recordings that guests add. Only the organizer and the person with the book's link can open them. A free book is deleted 90 days after it's sent, a paid one after 1 or 2 years, and one that's never sent after 60 days (1 year if it was paid for). Guests can take their own page back from the phone they used, and the organizer can delete the whole book. Please ask a parent before adding a photo of someone else's child. Payments are made on Stripe's page: we never see or keep card numbers. We keep the order, its amount and country, and a scrambled version of the buyer's email." }),
        h("p", { text: "A Voice from Home collections keep the recordings, photos, short videos and words that the organizer and relatives add. Only the organizer, the person it's for and whoever the organizer gives the helper link can open them, and the organizer can turn off or replace any link. A relative's message is heard only after the organizer says yes. Whoever added a message can take it back from the phone they used, and the organizer can download or delete everything at any time. Recordings are kept for 90 days with the free offer, and for 1 to 3 years with a paid one, then deleted. Words read by a narrator are turned into sound on our own site, or by Google Cloud or ElevenLabs when one of those is set up, and the recording is marked as made by AI. We don't ask for health information; please don't add any." }),
        h("p", { text: "Memory Lane keeps a family's photos, recordings, videos, stories and names privately. Only the people the organizer invites can see them, and an adult approves anything that shows a child. Nothing there is shown publicly, used in advertising or used to recognize faces or voices. If someone uses the memory helper or a translation, the words of that memory (never the photos or recordings) are sent to an AI service (Claude, by Anthropic, through Netlify). If a written memory is read aloud, its words may be sent to Google Cloud to make the sound. A free family space is deleted 180 days after the last time someone in the family uses it; a paid one is kept for 1 or 3 years. Anyone can take back what they added or leave, and the organizer can save a copy of everything or delete it all at any time." }),
        h("p", { text: "Together, Anywhere keeps the videos, voices, photos and words that relatives send. Nobody can see them without the private link, and the organizer approves each one before it's shared. We make a lighter copy of every video and delete the original, together with the hidden location a phone writes in it. Written words are translated or read aloud by AI only if the person who wrote them said yes. Faces and voices are never copied or changed. Whoever sent a message can take it back at any time from the phone they used, and a film that had it inside is deleted too. A child may only appear with the permission of a parent or guardian. Something that's never sent is deleted after 90 days (1 year if it was paid for), a free one 90 days after it's sent or opens, and a paid one after 1 or 2 years." }),
        h("p", { text: "Interactive invitations keep the names, photos, recordings and details the organizer adds, the replies, and what guests share. Anyone with the private link can open the invitation. What a guest adds is shown to others only after the organizer says yes, and guests can take back their reply or what they added from the phone they used. A gift card keeps the gift's name, and its code and PIN if there are any, and anyone with its private link can see them. We don't sell the gift or check the code. One that's never shared is deleted after 60 days (later if it was paid for); a shared one is kept for 90 days to 3 years, depending on the plan, or longer if the event is further away. The organizer can delete everything at any time." }),
        h("p", { text: "Your personal links are remembered in this browser so you don't have to sign in. Clearing your browser data forgets them, so keep a copy of your personal link." }),
        h("p", { text: "When you tap a store or idea link, you leave Homfetti; some links are affiliate links that may earn Hommely a small commission at no cost to you." }),
        h("p", null, "Want your group deleted? The organizer can remove people anytime, or ", h("a", { href: "https://hommely.co/contact", text: "contact us" }), " and we'll delete the whole group.")
      )
    ));
  }

  // ---------- Group ----------
  function group(gid, tab) {
    current.gid = gid; current.tab = tab || "home";
    var cred = saved()[gid];
    if (!cred || !cred.key) return joinScreen(gid);
    if (!current.view || current.view.group.id !== gid) loading();
    api({ op: "view", groupId: gid, memberId: cred.memberId, key: cred.key })
      .then(function (r) { setView(r.view); startPoll(); })
      .catch(function (e) {
        if (e.status === 403) { forget(gid); toast("That personal link no longer works. Join again or ask the organizer for a new link."); return joinScreen(gid); }
        failed(e);
      });
  }
  function failed(e) {
    render(h("div", { class: "wrap pad narrow stack" }, say("pip", e.message || "Something went wrong."), h("div", { class: "row" }, h("a", { class: "btn", href: "#/" }, "Go home"), h("button", { class: "btn ghost", onclick: route }, "Try again"))));
  }
  function startPoll() {
    clearInterval(poll);
    poll = setInterval(function () {
      if (document.hidden || current.tab === "games") return; // the games keep themselves up to date
      var a = document.activeElement;
      if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
      if (document.querySelector("details.add[open]")) return;
      var cred = saved()[current.gid]; if (!cred) return;
      api({ op: "view", groupId: current.gid, memberId: cred.memberId, key: cred.key }).then(function (r) {
        if (JSON.stringify(r.view) !== JSON.stringify(current.view)) setView(r.view, true);
      }).catch(function () {});
    }, 30000);
  }
  function refresh() {
    var cred = saved()[current.gid]; if (!cred) return;
    api({ op: "view", groupId: current.gid, memberId: cred.memberId, key: cred.key }).then(function (r) {
      if (JSON.stringify(r.view) !== JSON.stringify(current.view)) setView(r.view, true);
    }).catch(function () {});
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && poll && current.tab !== "games") refresh(); });
  function setView(v, quiet) {
    current.view = v;
    var g = v.group;
    save(g.id, { name: g.name, type: g.type, date: g.date, me: v.me.name, admin: v.me.admin });
    title(g.name);
    var y = quiet ? window.scrollY : 0;
    render(groupPage(v));
    if (quiet) window.scrollTo(0, y);
  }
  // Run an action and redraw
  function act(body, msg) {
    var cred = saved()[current.gid];
    body.op = "act"; body.groupId = current.gid; body.memberId = cred.memberId; body.key = cred.key;
    return api(body).then(function (r) { setView(r.view, true); if (msg) toast(msg); return r; }, function (e) { toast(e.message); e.handled = true; throw e; });
  }

  function joinScreen(gid) {
    loading();
    api({ op: "peek", groupId: gid }).then(function (r) {
      var g = r.group, t = T[g.type] || T.other;
      title(g.name);
      var err = h("p", { class: "err", role: "alert" });
      var name;
      var form = h("form", { class: "card stack", onsubmit: function (e) {
        e.preventDefault(); err.textContent = "";
        var b = form.querySelector("button"); b.disabled = true;
        api({ op: "join", groupId: gid, name: name.value }).then(function (j) {
          save(gid, { memberId: j.memberId, key: j.key, name: g.name, type: g.type, date: g.date, me: j.view.me.name });
          current.fresh = gid; current.view = null;
          if (current.tab === "games") route(); else go("#/g/" + gid);
        }).catch(function (x) { err.textContent = x.message; b.disabled = false; });
      } },
        h("label", null, "Your name", name = h("input", { required: true, maxlength: 40, autocomplete: "given-name", placeholder: "First name (add an initial if it's common)" })),
        err,
        h("button", { class: "btn spark", type: "submit" }, "Join " + (r.organizer ? r.organizer + "'s group" : "the group")),
        g.drawn ? h("p", { class: "small muted", text: "Names were already drawn, so you'll join for the wish lists. The organizer can redo the draw to include you." }) : null,
        h("p", { class: "small muted", text: "Already joined on another device? Open the personal link you saved instead." })
      );
      render(h("div", { class: "wrap pad narrow stack" },
        current.tab === "games" ? window.HomfettiGames.night(h, img, ["Type your name below.", "Tap Join when a game opens.", "Watch your screen and have fun!"]) : inviteCard(g, r.organizer, inviteUrl(gid), false),
        say("flit", "Special delivery! " + (r.organizer ? r.organizer + " invited you. " : "") + r.count + (r.count === 1 ? " person has" : " people have") + " joined so far. Tell me your name and you're in."),
        form
      ));
      name.focus();
    }).catch(failed);
  }

  // The looks of an event's invitation. Grown-up ones come first; the playful one is for children and silly parties.
  var LOOKS = { gold: "Classic gold", navy: "Midnight and gold", leaves: "Garden leaves", modern: "Modern", blush: "Soft blush", black: "Black and white", winter: "Winter green", playful: "Playful" };
  var LOOK_FOR = { "wedding": "gold", "birthday": "gold", "baby-shower": "blush", "new-home": "leaves", "new-years-eve": "navy", "work-event": "modern", "christmas-family": "winter", "get-together": "leaves", "family": "modern", "other": "gold" };
  function lookPick(get, set) {
    var box = h("div", { class: "env-pick look-pick", role: "group", "aria-label": "Invitation design" });
    Object.keys(LOOKS).forEach(function (k) {
      box.append(h("button", { type: "button", "data-look": k, onclick: function () { set(k); mark(); } }, h("span", { class: "look-mini look-" + k, "aria-hidden": "true" }, k === "playful" ? img("flit") : h("i"), h("b", { text: "You're invited" }), h("s")), h("span", { text: LOOKS[k] })));
    });
    function mark() { [].forEach.call(box.children, function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-look") === get())); }); }
    mark(); box.mark = mark; return box;
  }
  // Two ways to make your own: the same two buttons when creating, on the event, and on its design page.
  function ownWays(get, set) {
    var box = h("div", { class: "own-ways", role: "group", "aria-label": "Create your own invitation" }, [["own", "Start from a blank invitation", "Your words, colours and lettering."], ["upload", "Upload your own design", "A picture you already made."]].map(function (x) {
      return h("button", { type: "button", "data-way": x[0], onclick: function () { set(x[0]); } }, h("b", { text: x[1] }), h("span", { text: x[2] }));
    }));
    var all = h("div", { class: "stack", style: "gap:8px" }, h("b", { text: "Create your own invitation" }), box);
    all.mark = function () { [].forEach.call(box.children, function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-way") === get())); }); };
    all.mark(); return all;
  }
  function picAddress(g) { return g.pic ? API + "?g=" + g.id + "&pic=" + g.pic : ""; }
  function sendPicture(gid, slot, blob) {
    var cred = saved()[gid];
    return fetch(API + "?g=" + gid + "&as=" + slot, { method: "PUT", headers: { "content-type": "image/jpeg", "x-hf-member": cred.memberId + "." + cred.key }, body: blob }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "The picture didn't upload. Please try again."); return j; });
    }, function () { throw new Error("You seem to be offline. Check your connection and try again."); });
  }
  // The organizer's page for an invitation of their own, once the event exists.
  function designPage(gid, mode) {
    var cred = saved()[gid];
    if (!cred || !cred.key) return joinScreen(gid);
    loading();
    api({ op: "view", groupId: gid, memberId: cred.memberId, key: cred.key }).then(function (r) {
      var g = r.view.group, boss = (r.view.members.filter(function (m) { return m.admin; })[0] || {}).name || "";
      if (!r.view.me.admin) return go("#/g/" + gid);
      title("Create your own invitation");
      mode = mode === "upload" || mode === "own" ? mode : g.look === "upload" ? "upload" : "own";
      var own = window.HomfettiOwn.fill(g.own), blob = {}, url = {}, drop = false, f = {}, err = h("p", { class: "err", role: "alert" }), box = h("div"), ed;
      if (g.pic) url[g.look] = picAddress(g);
      var words = h("div", { class: "stack" },
        h("label", null, "Name on the invitation", f.name = h("input", { required: true, maxlength: 70, value: g.name, autocomplete: "off" })),
        h("label", null, "A note for everyone ", h("small", { text: "(optional)" }), f.note = h("textarea", { maxlength: 600 })));
      f.note.value = g.note || "";
      var ways = ownWays(function () { return mode; }, function (k) { mode = k; paint(); });
      function paint() {
        ways.mark();
        ed = window.HomfettiOwn.editor({ h: h, mode: mode, own: own, url: url[mode] || "",
          preview: function () { return inviteCard(Object.assign({}, g, { look: mode, own: own, name: f.name.value, date: f.date.value, place: f.place.value, note: f.note.value }), boss, "", false, url[mode] || ""); },
          pick: function (b, u) { blob[mode] = b; url[mode] = u; err.textContent = ""; }, drop: function () { delete blob.own; delete url.own; drop = true; } }, words);
        if (mode === "upload") ed.append(words);
        box.replaceChildren(ed);
      }
      var form = h("form", { class: "card stack", onsubmit: function (e) {
        e.preventDefault(); err.textContent = "";
        if (mode === "upload" && !url.upload) { err.textContent = "Add your design first."; return; }
        var b = form.querySelector("button[type=submit]"); b.disabled = true; b.textContent = "Saving...";
        (blob[mode] ? sendPicture(gid, mode, blob[mode]) : Promise.resolve()).then(function () {
          delete blob[mode];
          return api({ op: "act", action: "editGroup", groupId: gid, memberId: cred.memberId, key: cred.key, look: mode, own: mode === "own" ? own : undefined, dropPic: mode === "own" && drop && !url.own, name: f.name.value, date: f.date.value, place: f.place.value, note: f.note.value });
        }).then(function () { toast("Your invitation is saved."); go("#/g/" + gid); }, function (x) { err.textContent = x.message; b.disabled = false; b.textContent = "Save my invitation"; });
      }, oninput: function (e) { if (!e.target.closest(".own-dots")) ed.show(); } },
        ways, box,
        h("div", { class: "grid2" }, h("label", null, "Date", f.date = h("input", { type: "date", value: g.date || "" })), h("label", null, "Where", f.place = h("input", { maxlength: 120, value: g.place || "" }))),
        err, h("div", { class: "row" }, h("button", { class: "btn spark", type: "submit" }, "Save my invitation"), h("a", { class: "btn ghost", href: "#/g/" + gid }, "Cancel")));
      paint();
      render(h("div", { class: "wrap pad narrow stack" }, h("h1", { text: "Create your own invitation" }), form));
    }).catch(failed);
  }
  function inviteCard(g, organizer, url, withQr, pic) { // pic: a picture not saved yet
    var t = T[g.type] || T.other;
    var qr = null;
    if (withQr && window.qrcode) {
      try { var q = qrcode(0, "M"); q.addData(url); q.make(); qr = h("div", { class: "qr" }); qr.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { qr = null; }
    }
    if (pic === undefined) pic = picAddress(g);
    if (g.look === "own" || (g.look === "upload" && pic)) return window.HomfettiOwn.card({ h: h, g: g, organizer: organizer, when: niceDate(g.date), pic: pic,
      tail: withQr ? [qr, h("div", { class: "small", text: "Scan to join and RSVP" }), h("div", { class: "url", text: url.replace(/^https?:\/\//, "") })] : null });
    var look = LOOKS[g.look] ? g.look : g.look === "upload" ? "modern" : "playful";
    return h("div", { class: "invite look-" + look },
      look !== "playful" ? h("i", { class: "orn", "aria-hidden": "true" }) : img(g.type === "secret-santa" || g.type === "secret-friend" || g.type === "valentines" ? "pip" : "flit", "m"),
      h("div", { class: "who", text: organizer ? organizer + " invites you to" : "You're invited to" }),
      h("h2", { text: g.name }),
      g.type === "other" ? null : h("div", { class: "small", text: t.label }),
      g.date ? h("div", { class: "when", text: niceDate(g.date) }) : null,
      g.place ? h("div", { text: g.place }) : null,
      g.budget ? h("div", { class: "small", text: "Gift budget: " + money(g.budget, g.currency) }) : null,
      g.note ? h("p", { class: "note small", text: g.note }) : null,
      qr,
      withQr ? h("div", { class: "small", text: t.game ? "Scan to join the games" : "Scan to join, add your wish list and RSVP" }) : null,
      withQr ? h("div", { class: "url", text: url.replace(/^https?:\/\//, "") }) : null
    );
  }

  function groupPage(v) {
    var g = v.group, t = T[g.type] || T.other, me = v.me;
    var tabs = g.gifts === false ? [["home", "Home"], ["games", "Games"], ["people", "People (" + v.members.length + ")"]]
      : [["home", "Home"], ["lists", t.honoree ? "Registry & lists" : "Wish lists"], ["games", "Games"], ["people", "People (" + v.members.length + ")"], ["ideas", "Ideas"]];
    if (g.gifts === false && (current.tab === "lists" || current.tab === "ideas")) current.tab = "home";
    var unanswered = v.questions.filter(function (q) { return !q.mineAsked && !q.a; }).length;
    var tabbar = h("div", { class: "tabs", role: "tablist" }, tabs.map(function (x) {
      return h("button", { class: "tab", role: "tab", "aria-selected": String(current.tab === x[0]), onclick: function () { current.tab = x[0]; history.replaceState(null, "", "#/g/" + g.id + (x[0] === "home" ? "" : "/" + x[0])); render(groupPage(current.view)); if (x[0] !== "games") refresh(); } },
        x[1], x[0] === "home" && unanswered ? h("span", { class: "dot", text: unanswered }) : null);
    }));
    var panel = { home: homePanel, lists: listsPanel, people: peoplePanel, ideas: ideasPanel, games: gamesPanel }[current.tab] || homePanel;
    return h("div", { class: "wrap" },
      h("div", { class: "ghead" },
        h("div", null,
          h("div", { class: "eyebrow", text: g.type === "other" ? "Celebration" : t.label }),
          h("h1", { text: g.name }),
          h("div", { class: "meta" },
            g.date ? h("span", { text: niceDate(g.date) + " · " + countdown(g.date) }) : null,
            g.budget ? h("span", { text: "Budget " + money(g.budget, g.currency) }) : null,
            g.place ? h("span", { text: g.place }) : null,
            h("span", { text: "You're " + me.name + (me.admin ? " (organizer)" : "") })
          )
        ),
        h("div", { class: "row noprint" },
          h("button", { class: "btn sm " + (current.tab === "games" ? "ghost" : "spark"), onclick: function () {
            if (current.tab !== "home") { current.tab = "home"; history.replaceState(null, "", "#/g/" + g.id); render(groupPage(current.view)); }
            var el = document.getElementById("invite"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
          } }, "Send invitations"),
          h("a", { class: "btn sm " + (current.tab === "games" ? "ghost" : "flit"), href: "#/g/" + g.id + "/print" }, "Print invitations"))
      ),
      tabbar,
      h("div", { class: "panel", role: "tabpanel" }, panel(v))
    );
  }

  function nameOf(v, id) { var m = v.members.find(function (x) { return x.id === id; }); return m ? m.name : "Someone"; }
  function memberOf(v, id) { return v.members.find(function (x) { return x.id === id; }); }

  // ----- Games tab (games.js) -----
  function gamesPanel(v) {
    var cred = saved()[v.group.id], url = base() + "#/g/" + v.group.id + "/games";
    return window.HomfettiGames({
      h: h, img: img, say: say, toast: toast,
      call: function (body) { body.groupId = v.group.id; body.memberId = cred.memberId; body.key = cred.key; return api(body); },
      share: function () { return sendButtons("Game time in " + v.group.name + "!", "Game time! Join " + v.group.name + " on Homfetti and play with us: " + url); }
    });
  }

  // ----- Home tab -----
  function homePanel(v) {
    var g = v.group, t = T[g.type] || T.other, me = v.me, out = [];
    var cred = saved()[g.id];
    if (current.fresh === g.id) {
      out.push(say("pip", me.admin ? "Your group is ready, " + me.name + "! First, let Flit send the invitation below. Then add your wish list." : "Welcome in, " + me.name + "! Add your wish list so everyone knows what makes you smile, and save your personal link below."));
      current.fresh = null;
    }
    var topAt = out.length;
    // Secret draw
    if (t.draw) {
      var mine = Object.keys(v.giftees);
      if (g.draw) {
        if (!mine.length) out.push(h("div", { class: "card" }, say("pip", "Names were drawn before you joined, so you're not in this draw. You can still share your list, and the organizer can redo the draw to include you.")));
        mine.forEach(function (giverId) {
          var to = v.giftees[giverId];
          var who = giverId === me.id ? "You are" : nameOf(v, giverId) + " is";
          var shown = sessionStorage.getItem("hf:rev:" + g.id + ":" + giverId) === "1";
          var box = h("div", { class: "card giftee" }, img("pip"),
            h("div", { class: "stack", style: "gap:8px" },
              h("div", { class: "small", text: who + " the Secret " + (g.type === "secret-santa" ? "Santa" : "Friend") + " for" }),
              shown ? h("div", { class: "name", text: nameOf(v, to) }) :
                h("button", { class: "reveal", onclick: function () { sessionStorage.setItem("hf:rev:" + g.id + ":" + giverId, "1"); render(groupPage(current.view)); } }, "Tap to reveal (make sure nobody's peeking!)"),
              shown ? h("div", { class: "row" },
                h("button", { class: "btn sm", onclick: function () { current.tab = "lists"; current.focus = to; render(groupPage(current.view)); } }, "See " + nameOf(v, to) + "'s list"),
                h("button", { class: "btn ghost sm", onclick: function () { sessionStorage.removeItem("hf:rev:" + g.id + ":" + giverId); render(groupPage(current.view)); } }, "Hide")
              ) : null
            )
          );
          out.push(box);
          if (shown) out.push(askBox(v, giverId, to));
        });
      } else {
        var inDraw = v.members.filter(function (m) { return m.inDraw && m.rsvp !== "no"; }).length;
        out.push(h("div", { class: "card stack" },
          say("pip", "I haven't drawn names yet. " + inDraw + (inDraw === 1 ? " person is" : " people are") + " in so far. " + (me.admin ? "When everyone has joined, head to People to set any rules (like couples) and draw." : "When everyone's in, the organizer will ask me to draw. I'll keep your match secret, even from them.")),
          me.admin ? h("div", { class: "row" }, h("button", { class: "btn pip", onclick: function () { current.tab = "people"; render(groupPage(current.view)); } }, "Set rules and draw names")) : null
        ));
      }
    }
    if (t.order) {
      var ord = v.order;
      out.push(h("div", { class: "card stack" },
        h("h3", { text: "White Elephant turn order" }),
        ord ? h("ol", { class: "order" }, ord.ids.map(function (id) { return h("li", { class: id === me.id || me.kids.indexOf(id) >= 0 ? "me" : null, text: nameOf(v, id) }); }))
            : say("pip", "When everyone's in, " + (me.admin ? "tap the button and I'll" : "the organizer will ask me to") + " pick a fair random turn order. Number 1 opens first, and the last one gets the final steal!"),
        me.admin ? h("div", { class: "row" }, h("button", { class: "btn pip", onclick: function () { act({ action: "drawOrder" }, "Turn order picked!"); } }, ord ? "Shuffle again" : "Pick the turn order")) : null,
        h("details", null, h("summary", { class: "small", text: "How a White Elephant swap works" }),
          h("p", { class: "small muted", text: "Everyone brings one wrapped gift within the budget. Player 1 opens a gift. Each next player either opens a new gift or steals one already opened; whoever is stolen from picks again. A gift can usually be stolen only 3 times. Player 1 gets one last chance to swap at the end." }))
      ));
    }
    // Questions people asked me (anonymously)
    var asked = v.questions.filter(function (q) { return !q.mineAsked; });
    if (asked.length) out.push(h("div", { class: "card stack" },
      h("h3", { text: "Questions from your secret giver" }),
      h("div", { class: "qa" }, asked.map(function (q) {
        var input;
        return h("div", { class: "q" }, h("div", null, h("b", { text: (v.me.kids.indexOf(q.to) >= 0 ? "For " + nameOf(v, q.to) + ": " : "") }), q.q),
          q.a ? h("div", { class: "a", text: q.a }) :
            h("form", { class: "row", style: "margin-top:8px", onsubmit: function (e) { e.preventDefault(); act({ action: "answer", questionId: q.id, a: input.value }, "Answer sent, anonymously delivered!"); } },
              input = h("input", { required: true, maxlength: 300, placeholder: "Your answer", style: "flex:1;min-width:180px" }), h("button", { class: "btn sm" }, "Answer")));
      }))
    ));
    // RSVP
    if (!t.draw || !g.draw) out.push(rsvpBox(v));
    // Invite (organizers see it first, right at the top)
    var newName;
    var nameForm = me.admin ? h("form", { class: "stack", style: "gap:8px", onsubmit: function (e) { e.preventDefault(); var n = newName.value.trim(); newName.blur(); act({ action: "editGroup", name: n }, "The invitation now says " + n); } },
      h("label", null, "Name on the invitation", newName = h("input", { id: "invite-name", required: true, maxlength: 70, value: g.name, autocomplete: "off" })),
      h("div", { class: "row" }, h("button", { class: "btn sm", type: "submit" }, "Save name"))) : null;
    var inviteBlock = h("div", { class: "card stack", id: "invite" },
      h("h3", { text: "Send invitations" }),
      nameForm,
      t.game ? null : inviteCard(g, (v.members.filter(function (m) { return m.admin; })[0] || {}).name || "", "", false),
      me.admin && !t.game ? h("details", { class: "add" }, h("summary", { text: "Change the design" }), h("div", { class: "stack" }, ownWays(function () { return g.look; }, function (k) { go("#/g/" + g.id + "/design/" + k); }), h("b", { text: "Or pick a ready design" }), lookPick(function () { return g.look || "playful"; }, function (k) { act({ action: "editGroup", look: k }, "Your invitation is now " + LOOKS[k]).catch(function () {}); }))) : null,
      say("flit", me.admin ? "I'll fly your invitation anywhere! Send this link to everyone: WhatsApp, email, text, or print it. They join from their own phone, no app or account needed." : "Know someone who should join? Send them the group invitation link."),
      shareButtons(g, inviteUrl(g.id))
    );
    if (me.admin) out.splice(topAt, 0, inviteBlock); else out.push(inviteBlock);
    // Event updates (near the top so nobody misses them) and who brings what
    if (me.admin || v.updates.length) out.splice(topAt + (me.admin ? 1 : 0), 0, updatesBox(v));
    if (me.admin || v.bring.length) out.push(bringBox(v));
    // Game night sign, at the top for celebrations where people play
    if (["baby-shower", "wedding", "new-home", "nino-dios", "santa-letter"].indexOf(g.type) < 0) out.splice(topAt, 0,
      window.HomfettiGames.night(h, img, null, h("a", { class: "btn pip", href: "#/g/" + g.id + "/games" }, "Go to the games")));
    // Letters to Santa and Niño Dios: the crew can answer with a talking letter
    if (["nino-dios", "santa-letter"].indexOf(g.type) >= 0) out.splice(topAt, 0, h("div", { class: "card stack" }, say("flit", "Want to surprise the little ones? Send a letter that says their name and reads itself aloud."), h("div", { class: "row" }, h("a", { class: "btn flit", href: "#/letters" }, "Send a talking letter"))));
    // Personal link
    if (cred) {
      var pl = personalUrl(g.id, cred.memberId, cred.key);
      out.push(h("div", { class: "card stack" },
        say("pip", "This is your personal link, just for you. Save it to open your group on another phone or computer. Don't share it: anyone with it can act as you."),
        h("div", { class: "linkbox" }, h("input", { readonly: true, value: pl, "aria-label": "Your personal link", onfocus: function (e) { e.target.select(); } }), h("button", { class: "btn sm", onclick: function () { copy(pl, "Personal link copied. Keep it somewhere safe!"); } }, "Copy")),
        h("div", { class: "row" }, h("a", { class: "btn ghost sm", href: "mailto:?subject=" + encodeURIComponent("My Homfetti link for " + g.name) + "&body=" + encodeURIComponent("My personal Homfetti link (don't share it):\n" + pl) }, "Email it to myself"))
      ));
    }
    // Details
    if (g.note || g.place) out.push(h("div", { class: "card stack" }, h("h3", { text: "Details" }), g.place ? h("p", null, h("b", { text: "Where: " }), g.place) : null, g.note ? h("p", { text: g.note, style: "white-space:pre-line" }) : null));
    return out;
  }

  function askBox(v, giverId, to) {
    var mine = v.questions.filter(function (q) { return q.mineAsked && q.asker === giverId; });
    var input;
    return h("div", { class: "card stack" },
      h("h3", { text: "Ask " + nameOf(v, to) + " anonymously" }),
      h("p", { class: "small muted", text: "Need a size, a colour or a hint? " + nameOf(v, to) + " sees the question but never who asked." }),
      mine.length ? h("div", { class: "qa" }, mine.map(function (q) { return h("div", { class: "q" }, q.q, q.a ? h("div", { class: "a", text: q.a }) : h("div", { class: "small muted", text: "Waiting for an answer..." })); })) : null,
      h("form", { class: "row", onsubmit: function (e) { e.preventDefault(); act({ action: "ask", asId: giverId, q: input.value }, "Question sent! Your secret is safe."); } },
        input = h("input", { required: true, maxlength: 300, placeholder: "What's your shoe size?", style: "flex:1;min-width:200px" }),
        h("button", { class: "btn sm" }, "Ask"))
    );
  }

  function rsvpBox(v) {
    var meM = memberOf(v, v.me.id);
    var opts = [["yes", "I'm in!"], ["maybe", "Maybe"], ["no", "Can't make it"]];
    var going = v.members.filter(function (m) { return m.rsvp === "yes"; }).length;
    return h("div", { class: "card stack" },
      h("h3", { text: "Are you coming?" }),
      h("div", { class: "typepick" }, opts.map(function (o) {
        return h("button", { class: "chip", "aria-pressed": String(meM.rsvp === o[0]), onclick: function () { act({ action: "rsvp", rsvp: o[0] }, o[0] === "yes" ? "Yay! See you there." : "Got it, thanks for letting us know."); } }, o[1]);
      })),
      h("p", { class: "small muted", text: going + " going so far." })
    );
  }

  // Send any message to the group: WhatsApp, Gmail, Outlook, text, or copy.
  function sendButtons(subject, text) {
    function e(x) { return encodeURIComponent(x); }
    function open(link) { window.open(link, "_blank", "noopener"); }
    return h("div", { class: "share" },
      h("a", { class: "btn teal sm", target: "_blank", rel: "noopener", href: "https://wa.me/?text=" + e(text) }, "WhatsApp"),
      h("button", { type: "button", class: "btn spark sm", onclick: function () { open("https://mail.google.com/mail/?view=cm&fs=1&su=" + e(subject) + "&body=" + e(text)); } }, "Gmail"),
      h("button", { type: "button", class: "btn sm", onclick: function () { open("https://outlook.live.com/mail/0/deeplink/compose?subject=" + e(subject) + "&body=" + e(text)); } }, "Outlook"),
      h("a", { class: "btn ghost sm", href: "sms:?&body=" + e(text) }, "Text"),
      h("button", { type: "button", class: "btn ghost sm", onclick: function () { copy(text, "Copied! Paste it anywhere."); } }, "Copy")
    );
  }

  function updateMsg(g, u) {
    return "Update for " + g.name + (g.date ? " (" + niceDate(g.date) + ")" : "") + "\n" + UPD_ICON[u.kind] + " " + UPD[u.kind] + ": " + u.text + "\n\nAll the details: " + inviteUrl(g.id);
  }

  function updatesBox(v) {
    var g = v.group, me = v.me, f = {};
    var kinds = ["dress", "food", "time", "place", "news"];
    var sendOut = h("div");
    var items = v.updates.map(function (u) {
      var tools = me.admin ? h("div", { class: "row" },
        h("button", { class: "btn ghost xs", onclick: function () { sendOut.replaceChildren(h("div", { class: "card stack sendbox" }, h("b", { text: "Send this update to everyone" }), sendButtons("Update: " + g.name, updateMsg(g, u)))); sendOut.scrollIntoView({ behavior: "smooth", block: "center" }); } }, "Send to everyone"),
        h("button", { class: "btn danger xs", onclick: function (ev) { var b = ev.currentTarget; if (b.dataset.sure) act({ action: "deleteUpdate", updateId: u.id }, "Update removed."); else { b.dataset.sure = "1"; b.textContent = "Tap again to delete"; } } }, "Delete")) : null;
      return h("li", { class: "upd" }, h("span", { class: "ic", text: UPD_ICON[u.kind] }),
        h("div", null, h("b", { text: UPD[u.kind] }), h("span", { class: "small muted", text: " · " + new Date(u.at).toLocaleDateString(undefined, { month: "short", day: "numeric" }) }), h("p", { text: u.text, style: "white-space:pre-line;margin:2px 0 0" }), tools));
    });
    var form = me.admin ? h("form", { class: "stack", onsubmit: function (e) {
      e.preventDefault();
      var kind = f.kind, text = f.text.value;
      act({ action: "postUpdate", kind: kind, text: text }, "Update posted! Now send it to everyone.").then(function () {
        f.text.value = "";
        var u = { kind: kind, text: text };
        var box = document.getElementById("updsend");
        if (box) { box.replaceChildren(h("div", { class: "card stack sendbox" }, h("b", { text: "Send this update to everyone" }), sendButtons("Update: " + g.name, updateMsg(g, u)))); box.scrollIntoView({ behavior: "smooth", block: "center" }); }
      });
    } },
      h("b", { text: "Post an update" }),
      f.pick = h("div", { class: "typepick" }),
      f.text = h("textarea", { required: true, maxlength: 600, rows: 2, placeholder: "Wear something red! / Please bring a salad. / We start at 7 pm now." }),
      h("button", { class: "btn flit sm" }, "Post update")) : null;
    if (form) {
      f.kind = "dress";
      var paintK = function () { f.pick.replaceChildren.apply(f.pick, kinds.map(function (k) { return h("button", { type: "button", class: "chip", "aria-pressed": String(f.kind === k), onclick: function () { f.kind = k; paintK(); } }, UPD_ICON[k] + " " + UPD[k]); })); };
      paintK();
    }
    return h("div", { class: "card stack", id: "updates" },
      h("h3", { text: "Event updates" }),
      me.admin && !v.updates.length ? say("flit", "Tell everyone what to wear, what food to bring or any change of time or place. Post it here, then I'll fly it to everyone by WhatsApp, email or text.") : null,
      v.updates.length ? h("ul", { class: "upds" }, items) : null,
      sendOut,
      form,
      h("div", { id: "updsend" })
    );
  }

  function bringBox(v) {
    var g = v.group, me = v.me, f = {};
    var rows = v.bring.map(function (b) {
      var taken = b.takers.reduce(function (a, c) { return a + c.qty; }, 0), left = b.qty - taken;
      var mineQ = b.takers.filter(function (c) { return c.id === me.id; }).length;
      var who = b.takers.map(function (c) { return c.name + (c.qty > 1 ? " ×" + c.qty : ""); }).join(", ");
      return h("li", { class: "item" + (left <= 0 ? " taken" : "") },
        h("div", null, h("span", { class: "t", text: b.title + (b.qty > 1 ? " (" + b.qty + ")" : "") }),
          h("div", { class: "small muted", text: who ? "Bringing: " + who + (left > 0 ? " · " + left + " still needed" : "") : (b.qty > 1 ? b.qty + " needed" : "Nobody yet") })),
        h("div", { class: "acts" },
          left > 0 ? h("button", { class: "btn teal xs", onclick: function () { act({ action: "takeBring", bringId: b.id }, "Thank you! You're bringing " + b.title + "."); } }, "I'll bring it") : null,
          mineQ ? h("button", { class: "btn ghost xs", onclick: function () { act({ action: "untakeBring", bringId: b.id }, "Okay, you're off " + b.title + "."); } }, "Not me") : null,
          me.admin ? h("button", { class: "btn danger xs", onclick: function () { act({ action: "deleteBring", bringId: b.id }, "Removed."); } }, "×") : null));
    });
    return h("div", { class: "card stack", id: "bring" },
      h("h3", { text: "What to bring" }),
      rows.length ? h("ul", { class: "items" }, rows) : say("pip", me.admin ? "Add what the party needs: dishes, drinks, plates... Guests tap \"I'll bring it\" and everyone sees who's bringing what." : "Nothing on the list yet."),
      h("form", { class: "row", onsubmit: function (e) {
        e.preventDefault();
        act({ action: "addBring", title: f.t.value, qty: me.admin ? f.q.value : 1 }, me.admin ? "Added to the list." : "Thanks! Everyone can see you're bringing it.").then(function () { f.t.value = ""; if (f.q) f.q.value = "1"; });
      } },
        f.t = h("input", { required: true, maxlength: 120, placeholder: me.admin ? "Salad, drinks, plates..." : "Bringing something else? Add it", style: "flex:1;min-width:180px" }),
        me.admin ? (f.q = h("input", { type: "number", min: 1, max: 99, value: 1, "aria-label": "How many", style: "width:80px;flex:0 0 80px" })) : null,
        h("button", { class: "btn sm" }, me.admin ? "Add" : "I'll bring it"))
    );
  }

  function shareButtons(g, url) {
    var t = T[g.type] || T.other;
    var msg = "You're invited to " + g.name + (g.date ? " on " + niceDate(g.date) : "") + "! Join our " + (g.type === "other" ? "" : t.label + " ") + "group on Homfetti to add your wish list" + (t.draw ? " and be in the name draw" : "") + ":";
    if (t.game) msg = "You're invited to " + g.name + (g.date ? " on " + niceDate(g.date) : "") + "! Fun games to play together. Tap the link, type your name and get your phone ready:";
    var btns = [];
    if (navigator.share) btns.push(h("button", { class: "btn flit sm", onclick: function () { navigator.share({ title: g.name, text: msg, url: url }).catch(function () {}); } }, "Share"));
    btns.push(h("a", { class: "btn teal sm", target: "_blank", rel: "noopener", href: "https://wa.me/?text=" + encodeURIComponent(msg + " " + url) }, "WhatsApp"));
    btns.push(h("a", { class: "btn ghost sm", href: "sms:?&body=" + encodeURIComponent(msg + " " + url) }, "Text"));
    btns.push(h("button", { class: "btn ghost sm", onclick: function () { copy(url, "Invitation link copied!"); } }, "Copy link"));
    btns.push(h("a", { class: "btn ghost sm", href: "#/g/" + g.id + "/print" }, "Print"));
    return h("div", { class: "stack" }, h("div", { class: "linkbox" }, h("input", { readonly: true, value: url, "aria-label": "Invitation link", onfocus: function (e) { e.target.select(); } })), h("div", { class: "share" }, btns), emailInvite(g, msg, url));
  }

  // Email invitations: Gmail and Outlook open in the browser, so they work even without a mail app on the computer.
  function emailInvite(g, msg, url) {
    var subject = "You're invited: " + g.name;
    var body = msg + "\n\n" + url + "\n\nNo app or account needed. See you there!";
    var to = h("input", { type: "text", inputmode: "email", autocomplete: "off", placeholder: "ana@gmail.com, luis@outlook.com", "aria-label": "Guests' email addresses (optional)" });
    function list() { return to.value.split(/[\s,;]+/).filter(function (s) { return s.indexOf("@") > 0; }).join(","); }
    function open(link) { window.open(link, "_blank", "noopener"); }
    function e(s) { return encodeURIComponent(s); }
    return h("div", { class: "emailbox stack" },
      h("b", { text: "Send by email" }),
      h("label", { class: "hint", text: "Guests' emails (optional, separate with commas). They'll go in Bcc so guests don't see each other's addresses." }),
      to,
      h("div", { class: "share" },
        h("button", { type: "button", class: "btn spark sm", onclick: function () { open("https://mail.google.com/mail/?view=cm&fs=1&bcc=" + e(list()) + "&su=" + e(subject) + "&body=" + e(body)); } }, "Gmail"),
        h("button", { type: "button", class: "btn sm", onclick: function () { open("https://outlook.live.com/mail/0/deeplink/compose?bcc=" + e(list()) + "&subject=" + e(subject) + "&body=" + e(body)); } }, "Outlook / Hotmail"),
        h("button", { type: "button", class: "btn ghost sm", onclick: function () { location.href = "mailto:?bcc=" + list() + "&subject=" + e(subject) + "&body=" + e(body); } }, "Mail app"),
        h("button", { type: "button", class: "btn ghost sm", onclick: function () { copy(subject + "\n\n" + body, "Invitation copied! Paste it into any email."); } }, "Copy email text")
      )
    );
  }

  // ----- Lists tab -----
  function listsPanel(v) {
    var g = v.group, t = T[g.type] || T.other, me = v.me, out = [];
    var mineIds = [me.id].concat(me.kids);
    var giftees = Object.keys(v.giftees).map(function (k) { return v.giftees[k]; });
    var others = v.members.filter(function (m) { return mineIds.indexOf(m.id) < 0; });
    others.sort(function (a, b) {
      var s = function (m) { return (giftees.indexOf(m.id) >= 0 ? 0 : 2) + (m.honoree ? 0 : 1); };
      return s(a) - s(b) || a.name.localeCompare(b.name);
    });
    if (t.honoree && !v.members.some(function (m) { return m.honoree; }))
      out.push(say("flit", v.me.admin ? "Tip: on the People tab, mark who the celebration is for. Their registry will show first for everyone." : "The organizer hasn't marked who this celebration is for yet, so here are everyone's lists."));
    out.push(h("h2", { text: "Your list" + (me.kids.length ? "s" : "") }));
    mineIds.forEach(function (id) { out.push(myList(v, memberOf(v, id))); });
    if (others.length) {
      out.push(h("h2", { text: t.honoree ? "Registry and lists" : "Everyone else", style: "margin-top:14px" }));
      out.push(h("p", { class: "small muted", text: "Mark a gift as bought and it disappears for the person who wished for it. Everyone else sees it's taken, so nobody doubles up." }));
      others.forEach(function (m) { out.push(otherList(v, m, giftees.indexOf(m.id) >= 0)); });
    }
    if (current.focus) { var f = current.focus; current.focus = null; setTimeout(function () { var el = document.getElementById("list-" + f); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50); }
    return out;
  }

  function myList(v, m) {
    var items = v.items.filter(function (i) { return i.ownerId === m.id; });
    var isMe = m.id === v.me.id;
    return h("div", { class: "card", id: "list-" + m.id },
      h("div", { class: "listhead" }, h("h3", null, (isMe ? "My " : m.name + "'s ") + (m.honoree && (T[v.group.type] || {}).honoree ? "registry" : isMe ? "wish list" : "list"), m.kid ? h("span", { class: "tag kid", text: "kid" }) : null), h("span", { class: "small muted", text: items.length + (items.length === 1 ? " wish" : " wishes") })),
      items.length ? h("ul", { class: "items" }, items.map(function (it) { return itemRow(v, it, true); })) : h("div", { class: "empty", text: isMe ? "Your list is empty. What would make you smile?" : "No wishes yet." }),
      h("div", { style: "margin-top:12px" }, itemForm(v, m.id, isMe ? "Add a wish" : "Add a wish for " + m.name)),
      h("div", { style: "margin-top:8px" }, aboutForm(v, m)),
      h("p", { class: "small muted", style: "margin-top:8px", text: "You won't see what's been bought from " + (isMe ? "your" : "this") + " list. That's the magic." })
    );
  }

  function otherList(v, m, isGiftee) {
    var items = v.items.filter(function (i) { return i.ownerId === m.id; });
    var own = items.filter(function (i) { return !i.secret; });
    var secret = items.filter(function (i) { return i.secret; });
    return h("div", { class: "card", id: "list-" + m.id, style: isGiftee ? "border:2px solid var(--pip)" : null },
      h("div", { class: "listhead" },
        h("h3", null, m.name, m.honoree ? h("span", { class: "tag hon", text: "celebrating" }) : null, m.kid ? h("span", { class: "tag kid", text: "kid" }) : null, isGiftee ? h("span", { class: "tag", text: "your match" }) : null),
        h("span", { class: "small muted", text: own.length + (own.length === 1 ? " wish" : " wishes") })
      ),
      aboutView(m),
      own.length ? h("ul", { class: "items" }, own.map(function (it) { return itemRow(v, it, false); })) : h("div", { class: "empty", text: m.name + " hasn't added wishes yet. Ask Spark for ideas, or nudge them!" }),
      secret.length ? h("div", { style: "margin-top:12px" }, h("div", { class: "small muted", style: "margin-bottom:6px", text: "Secret ideas from the group (" + m.name + " can't see these)" }), h("ul", { class: "items" }, secret.map(function (it) { return itemRow(v, it, false); }))) : null,
      h("div", { style: "margin-top:12px" }, itemForm(v, m.id, "Suggest a secret gift idea for " + m.name))
    );
  }

  var ABOUT = [["likes", "Loves", "coffee, gardening, cozy socks"], ["dislikes", "No thank you", "candles, clutter"], ["colours", "Favourite colours", "sage green, gold"], ["sizes", "Sizes", "shirt M, shoes 8, ring 6"], ["hobbies", "Hobbies", "baking, hiking"], ["treats", "Favourite treats", "dark chocolate, chai"], ["stores", "Favourite stores", "Hommely, Indigo"]];
  function aboutView(m) {
    var a = m.about || {}, rows = ABOUT.filter(function (x) { return a[x[0]]; });
    if (!rows.length) return null;
    return h("dl", { class: "about" }, rows.map(function (x) { return [h("dt", { text: x[1] }), h("dd", { text: a[x[0]] })]; }));
  }
  function aboutForm(v, m) {
    var a = m.about || {}, f = {};
    var filled = ABOUT.some(function (x) { return a[x[0]]; });
    var d = h("details", { class: "add" }, h("summary", { text: (filled ? "Edit " : "+ Fill in ") + (m.id === v.me.id ? "my" : m.name + "'s") + ((T[v.group.type] || {}).draw || v.group.type === "white-elephant" ? " Secret Santa questionnaire" : " sizes & favourites") }),
      h("form", { class: "stack", onsubmit: function (e) {
        e.preventDefault(); var about = {}; ABOUT.forEach(function (x) { about[x[0]] = f[x[0]].value; });
        act({ action: "about", memberId: m.id, about: about }, "Saved! Your gift-giver says thanks.");
      } },
        h("p", { class: "small muted", text: "Help your gift-giver out. Everyone in the group can see this." }),
        h("div", { class: "grid2" }, ABOUT.map(function (x) { var i = h("input", { maxlength: 200, placeholder: x[2] }); i.value = a[x[0]] || ""; f[x[0]] = i; return h("label", null, x[1], i); })),
        h("div", { class: "row" }, h("button", { class: "btn flit sm" }, "Save"))
      ));
    return [aboutView(m), d];
  }

  function itemRow(v, it, own) {
    var g = v.group;
    var left = own ? null : it.qty - (it.taken || 0);
    var taken = !own && left <= 0;
    var acts = [];
    if (!own) {
      if (it.myClaim) acts.push(h("button", { class: "btn ghost xs", onclick: function () { act({ action: "unclaim", itemId: it.id }, "Unmarked. It's back on the list."); } }, "Undo, I'm not getting it"));
      if (left > 0) acts.push(h("button", { class: "btn pip xs", onclick: function () { act({ action: "claim", itemId: it.id, qty: 1 }, "Marked as bought. Shh, it's a secret!"); } }, it.qty > 1 ? "I'll get one" : "I'll get this"));
    }
    if (own || it.secret) {
      acts.push(h("button", { class: "btn ghost xs", onclick: function (e) {
        var b = e.currentTarget;
        if (b.dataset.sure) act({ action: "deleteItem", itemId: it.id }, "Removed.");
        else { b.dataset.sure = "1"; b.textContent = "Tap again to remove"; setTimeout(function () { if (b.isConnected) { delete b.dataset.sure; b.textContent = "Remove"; } }, 4000); }
      } }, "Remove"));
    }
    var sub = [];
    sub.push(h("span", { class: "kind " + it.kind, text: KINDS[it.kind] || "Gift" }));
    if (it.price !== null && it.price !== undefined) sub.push(h("span", { text: money(it.price, g.currency) }));
    if (it.qty > 1) sub.push(h("span", { text: own ? "Wants " + it.qty : (it.taken || 0) + " of " + it.qty + " taken" }));
    if (it.mustHave) sub.push(h("span", { class: "must", text: "Must-have" }));
    if (it.myClaim) sub.push(h("span", { text: "You're getting " + (it.qty > 1 ? it.myClaim : "this") }));
    else if (taken) sub.push(h("span", { text: "Someone's got this" }));
    if (it.addedBy) sub.push(h("span", { text: "Idea from " + it.addedBy }));
    if (it.note) sub.push(h("span", { text: it.note }));
    if (it.kind === "gift") sub.push(h("a", { href: compare(it.title), target: "_blank", rel: "noopener", text: "Compare prices" }));
    return h("li", { class: "item" + (taken && !it.myClaim ? " taken" : "") },
      h("div", { class: "t" }, it.url ? h("a", { href: it.url, target: "_blank", rel: "noopener nofollow", text: it.title }) : it.title),
      h("div", { class: "acts" }, acts),
      h("div", { class: "sub" }, sub)
    );
  }

  function itemForm(v, ownerId, label) {
    var f = {}, err = h("p", { class: "err" });
    var d = h("details", { class: "add" }, h("summary", { text: "+ " + label }),
      h("form", { class: "stack", onsubmit: function (e) {
        e.preventDefault(); err.textContent = "";
        act({ action: "addItem", ownerId: ownerId, title: f.title.value, url: f.url.value, price: f.price.value, qty: f.qty.value, kind: f.kind.value, note: f.note.value, mustHave: f.must.checked }, "Added!")
          .catch(function (x) { err.textContent = x.message; });
      } },
        h("label", null, "What is it?", f.title = h("input", { required: true, maxlength: 120, placeholder: "Smeg kettle in pastel blue" })),
        h("div", { class: "grid2" },
          h("label", null, "Type", f.kind = h("select", null, Object.keys(KINDS).map(function (k) { return h("option", { value: k, text: KINDS[k] + (k === "favor" ? " (help, time)" : k === "chore" ? " (do a chore for me)" : k === "experience" ? " (a day out, a class)" : "") }); }))),
          h("label", null, "Price ", h("small", { text: "(optional)" }), f.price = h("input", { type: "number", min: 0, step: "0.01", inputmode: "decimal" }))
        ),
        h("label", null, "Link ", h("small", { text: "(any store, optional)" }), f.url = h("input", { type: "url", inputmode: "url", maxlength: 1000, placeholder: "https://" })),
        h("div", { class: "grid2" },
          h("label", null, "How many ", h("small", { text: "(registries)" }), f.qty = h("input", { type: "number", min: 1, max: 99, value: 1, inputmode: "numeric" })),
          h("label", { class: "check", style: "align-self:end;padding-bottom:12px" }, f.must = h("input", { type: "checkbox" }), h("span", { text: "Must-have" }))
        ),
        h("label", null, "Note ", h("small", { text: "(size, colour...)" }), f.note = h("input", { maxlength: 400 })),
        err,
        h("div", { class: "row" }, h("button", { class: "btn flit sm", type: "submit" }, "Add to list"))
      )
    );
    return d;
  }

  // ----- People tab -----
  function peoplePanel(v) {
    var g = v.group, t = T[g.type] || T.other, me = v.me, out = [];
    var rsvpTxt = { yes: "", maybe: "maybe", no: "not coming" };
    out.push(h("div", { class: "card stack" },
      h("h3", { text: "Who's in" }),
      h("ul", { class: "people" }, v.members.map(function (m) {
        var tools = [];
        if (me.admin) {
          if (t.draw && !g.draw && !m.kid) tools.push(h("label", { class: "check small" }, h("input", { type: "checkbox", checked: m.inDraw, onchange: function (e) { act({ action: "setMember", memberId: m.id, inDraw: e.target.checked }); } }), "In the draw"));
          if (t.draw && !g.draw && m.kid) tools.push(h("label", { class: "check small" }, h("input", { type: "checkbox", checked: m.inDraw, onchange: function (e) { act({ action: "setMember", memberId: m.id, inDraw: e.target.checked }); } }), "In the draw"));
          if (t.honoree) tools.push(h("label", { class: "check small" }, h("input", { type: "checkbox", checked: m.honoree, onchange: function (e) { act({ action: "setMember", memberId: m.id, honoree: e.target.checked }); } }), "Celebrating"));
          if (m.id !== me.id) tools.push(h("button", { class: "btn ghost xs", onclick: function () {
            act({ action: "newLink", memberId: m.id }).then(function (r) { showLink(m.name, personalUrl(g.id, r.memberId, r.key), "Here's a fresh personal link for " + m.name + ". Their old link stops working. Send it only to them."); });
          } }, "New link"));
          if (!m.admin) tools.push(h("button", { class: "btn danger xs", onclick: function (e) {
            var b = e.currentTarget;
            if (b.dataset.sure) act({ action: "removeMember", memberId: m.id }, m.name + " was removed.");
            else { b.dataset.sure = "1"; b.textContent = "Tap again to remove " + m.name; }
          } }, "Remove"));
        } else if (m.kid && m.parentId === me.id) {
          tools.push(h("button", { class: "btn ghost xs", onclick: function () {
            act({ action: "kidLink", memberId: m.id }).then(function (r) { showLink(m.name, personalUrl(g.id, r.memberId, r.key), "Here's " + m.name + "'s own link for their phone or tablet. They'll only see their list and the group, never what's bought for them."); });
          } }, "Link for " + m.name));
        }
        return h("li", { class: "person" },
          h("div", null,
            h("span", { class: "nm", text: m.name + (m.id === me.id ? " (you)" : "") }),
            m.admin ? h("span", { class: "tag org", text: "organizer" }) : null,
            m.kid ? h("span", { class: "tag kid", text: "kid of " + nameOf(v, m.parentId) }) : null,
            m.honoree ? h("span", { class: "tag hon", text: "celebrating" }) : null,
            rsvpTxt[m.rsvp] ? h("span", { class: "tag", text: rsvpTxt[m.rsvp] }) : null,
            t.draw && !m.inDraw ? h("span", { class: "tag", text: "not in draw" }) : null
          ),
          tools.length ? h("div", { class: "row" }, tools) : null
        );
      }))
    ));
    out.push(h("div", { id: "linkout" }));
    // Add someone: adults (organizer only) or kids
    var kidName, kidDraw, isKid = !me.admin;
    var pick = h("div", { class: "typepick" });
    var hint = h("p", { class: "small muted" });
    var addBtn = h("button", { class: "btn teal sm" });
    function paintAdd() {
      pick.replaceChildren(
        h("button", { type: "button", class: "chip", "aria-pressed": String(!isKid), onclick: function () { isKid = false; paintAdd(); } }, "Adult"),
        h("button", { type: "button", class: "chip", "aria-pressed": String(isKid), onclick: function () { isKid = true; paintAdd(); } }, "Kid"));
      hint.textContent = isKid ? "Kids get their own wish list that you manage. You can also make them their own link later."
        : "Add Mom, Grandpa or a coworker yourself. You'll get their own personal link to send them, or the easiest way: send everyone the group invitation and they add themselves.";
      kidName.placeholder = isKid ? "Kid's name" : "Their name, e.g. Mom";
      addBtn.textContent = isKid ? "Add kid" : "Add person";
    }
    out.push(h("div", { class: "card stack" },
      h("h3", { text: me.admin ? "Add someone" : "Add a kid" }),
      me.admin ? pick : null,
      hint,
      h("form", { class: "row", onsubmit: function (e) {
        e.preventDefault();
        var n = kidName.value;
        if (isKid) act({ action: "addKid", name: n, inDraw: kidDraw ? kidDraw.checked : false }, n + " was added!").then(function () { kidName.value = ""; });
        else act({ action: "addPerson", name: n, inDraw: kidDraw ? kidDraw.checked : true }, n + " was added!").then(function (r) {
          kidName.value = "";
          var pl = personalUrl(g.id, r.memberId, r.key);
          showLink(n, pl, "Here's " + n + "'s personal link. Send it only to " + n + ": it opens the group as them, with their own wish list and RSVP.",
            sendButtons("Your link for " + g.name, "Hi " + n + "! I added you to " + g.name + (g.date ? " on " + niceDate(g.date) : "") + " on Homfetti. This is your own link (please don't share it):\n" + pl));
        });
      } },
        kidName = h("input", { required: true, maxlength: 40, style: "flex:1;min-width:160px" }),
        t.draw && !g.draw ? h("label", { class: "check small" }, kidDraw = h("input", { type: "checkbox", checked: true }), "In the draw") : null,
        addBtn)
    ));
    paintAdd();
    if (me.admin && t.draw) out.push(drawBox(v));
    if (me.admin) out.push(editBox(v));
    // rename self
    var nm;
    out.push(h("details", { class: "add" }, h("summary", { text: "Change my name" }),
      h("form", { class: "row", onsubmit: function (e) { e.preventDefault(); act({ action: "rename", name: nm.value }, "Name updated."); } },
        nm = h("input", { required: true, maxlength: 40, value: me.name, style: "flex:1;min-width:160px" }), h("button", { class: "btn sm" }, "Save"))));
    out.push(h("div", { class: "row" }, h("button", { class: "btn ghost sm", onclick: function () { forget(g.id); current.view = null; toast("Forgotten on this device. Your personal link still works."); go("#/mine"); } }, "Forget this group on this device")));
    return out;
  }

  function showLink(name, url, text, extra) {
    var box = document.getElementById("linkout");
    if (!box) return;
    box.replaceChildren(h("div", { class: "card stack", style: "border:2px solid var(--flit)" }, say("flit", text),
      h("div", { class: "linkbox" }, h("input", { readonly: true, value: url, onfocus: function (e) { e.target.select(); } }), h("button", { class: "btn sm", onclick: function () { copy(url, "Link for " + name + " copied!"); } }, "Copy")), extra || null));
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function drawBox(v) {
    var g = v.group, out;
    var people = v.members.filter(function (m) { return m.inDraw && m.rsvp !== "no"; });
    if (g.draw) {
      return h("div", { class: "card stack" },
        say("pip", "Done! I drew " + g.draw.count + " names on " + new Date(g.draw.at).toLocaleDateString("en", { month: "long", day: "numeric" }) + ". Everyone sees their match on their Home tab. Even you can't see who has whom."),
        h("div", { class: "row" }, h("button", { class: "btn danger sm", onclick: function (e) {
          var b = e.currentTarget;
          if (b.dataset.sure) act({ action: "undoDraw" }, "Draw undone. You can draw again.");
          else { b.dataset.sure = "1"; b.textContent = "Tap again: everyone loses their match"; }
        } }, "Undo the draw")),
        h("p", { class: "small muted", text: "Undo only if someone new joined or a rule was wrong. Everyone will get a new match, and anonymous questions are cleared." })
      );
    }
    var ex = (g.exclusions || []).slice();
    var a = h("select", null, people.map(function (m) { return h("option", { value: m.id, text: m.name }); }));
    var b = h("select", null, people.map(function (m, i) { return h("option", { value: m.id, text: m.name, selected: i === 1 }); }));
    var list = h("ul", { class: "people" });
    function paint() {
      list.replaceChildren.apply(list, ex.length ? ex.map(function (p, i) {
        return h("li", { class: "person" }, h("span", { text: nameOf(v, p[0]) + " and " + nameOf(v, p[1]) + " won't draw each other" }),
          h("button", { class: "btn ghost xs", onclick: function () { ex.splice(i, 1); act({ action: "setExclusions", exclusions: ex }); } }, "Remove"));
      }) : [h("li", { class: "small muted", text: "No rules yet. Anyone can draw anyone (except themselves)." })]);
    }
    paint();
    out = h("div", { class: "card stack" },
      h("h3", { text: "Draw names" }),
      say("pip", people.length + " people are in the draw. Add rules first if some people shouldn't draw each other, like couples or siblings who live together."),
      list,
      people.length >= 2 ? h("form", { class: "row", onsubmit: function (e) {
        e.preventDefault();
        if (a.value === b.value) return toast("Pick two different people.");
        ex.push([a.value, b.value]); act({ action: "setExclusions", exclusions: ex }, "Rule added.");
      } }, a, h("span", { text: "and" }), b, h("button", { class: "btn ghost sm" }, "Can't draw each other")) : null,
      h("div", { class: "row" }, h("button", { class: "btn pip", disabled: people.length < 3, onclick: function () { act({ action: "draw" }, "Names drawn! Everyone can see their match now."); } }, "Draw names now")),
      people.length < 3 ? h("p", { class: "small muted", text: "You need at least 3 people to draw." }) : h("p", { class: "small muted", text: "Make sure everyone has joined first. People who join later won't be in the draw unless you undo it and draw again." })
    );
    return out;
  }

  function editBox(v) {
    var g = v.group, f = {};
    var d = h("details", { class: "add" }, h("summary", { text: "Edit group details" }),
      h("form", { class: "stack", onsubmit: function (e) {
        e.preventDefault();
        act({ action: "editGroup", name: f.name.value, date: f.date.value, budget: f.budget.value, place: f.place.value, note: f.note.value }, "Saved.");
      } },
        h("label", null, "Group name", f.name = h("input", { required: true, maxlength: 70, value: g.name })),
        h("div", { class: "grid2" },
          h("label", null, "Date", f.date = h("input", { type: "date", value: g.date || "" })),
          h("label", null, "Budget", f.budget = h("input", { type: "number", min: 0, value: g.budget === null ? "" : g.budget }))
        ),
        h("label", null, "Where", f.place = h("input", { maxlength: 120, value: g.place || "" })),
        h("label", null, "Note", f.note = h("textarea", { maxlength: 600 })),
        h("div", { class: "row" }, h("button", { class: "btn sm" }, "Save changes"))
      )
    );
    f.note.value = g.note || "";
    return d;
  }

  // ----- Ideas tab -----
  function ideasPanel(v) {
    var g = v.group, t = T[g.type] || T.other;
    var list = (IDEAS[g.type] || []).concat(IDEAS._all);
    var cap = g.budget || null;
    var shown = cap ? list.filter(function (x) { return x[1] <= cap * 1.2; }) : list;
    if (!shown.length) shown = list;
    return [
      say("spark", cap ? "Ooh, I love a challenge! Here are ideas around your " + money(cap, g.currency) + " budget. Tap one to add it to your list or to shop for it." : "Sparkle time! Here are gift ideas for this celebration. Tap one to add it to your list or to shop for it."),
      h("div", { class: "ideas" }, shown.map(function (x) {
        return h("div", { class: "idea" },
          h("div", null, h("b", { text: x[0] }), h("div", { class: "small muted", text: "around " + money(x[1], g.currency) })),
          h("div", { class: "row" },
            h("button", { class: "btn flit xs", onclick: function () { act({ action: "addItem", title: x[0], price: x[1], url: amazon(x[0]) }, "Added to your list!"); } }, "Add to my list"),
            h("a", { class: "btn ghost xs", href: amazon(x[0]), target: "_blank", rel: "noopener sponsored" }, "Shop")
          ));
      })),
      h("div", { class: "card stack" }, h("h3", { text: "Spark's shopping lists" }), shopSets(seasonOrder(g.type), true)),
      h("div", { class: "card stack" },
        h("h3", { text: "More ideas from the Hommely magazine" }),
        h("div", { class: "row" }, GUIDES.map(function (x) { return h("a", { class: "btn ghost sm", href: x[1], target: "_blank", rel: "noopener" }, x[0]); }))
      ),
    ];
  }

  function shopSets(order, inGroup) {
    var pick = h("div", { class: "typepick", role: "tablist" });
    var body = h("div");
    var cur = order[0];
    function paint() {
      pick.replaceChildren.apply(pick, order.map(function (id) {
        var st = SETS.filter(function (x) { return x.id === id; })[0];
        return h("button", { class: "chip", role: "tab", "aria-pressed": String(id === cur), onclick: function () { cur = id; paint(); } }, st.title);
      }));
      var st = SETS.filter(function (x) { return x.id === cur; })[0];
      body.replaceChildren(
        say("spark", st.say),
        h("div", { class: "ideas", style: "margin-top:14px" }, st.items.map(function (x) {
          return h("div", { class: "idea" },
            h("div", null, h("b", { text: x[0] }), h("div", { class: "small muted", text: x[3] }), h("div", { class: "small", style: "margin-top:4px;font-weight:600", text: "around $" + x[1] })),
            h("div", { class: "row" },
              h("a", { class: "btn spark xs", href: amazon(x[2]), target: "_blank", rel: "noopener sponsored" }, "See on Amazon"),
              inGroup ? h("button", { class: "btn ghost xs", onclick: function () { act({ action: "addItem", title: x[0], price: x[1], url: amazon(x[2]) }, "Added to your list!"); } }, "Add to my list") : null
            ));
        })),
        h("p", { class: "small muted", style: "margin-top:10px", text: "Prices are rough guides and change often, especially on Boxing Day. Check the current price on Amazon." })
      );
    }
    paint();
    return h("div", { class: "stack" }, pick, body);
  }

  // ---------- Printable invitations ----------
  function printInvite(gid, n) {
    loading();
    api({ op: "peek", groupId: gid }).then(function (r) {
      title("Print invitations: " + r.group.name);
      var url = inviteUrl(gid), cards = [];
      for (var i = 0; i < n; i++) cards.push(inviteCard(r.group, r.organizer, url, true));
      render(h("div", { class: "wrap pad" },
        h("div", { class: "printbar" },
          h("a", { class: "btn ghost sm", href: "#/g/" + gid }, "Back to group"),
          h("a", { class: "btn sm" + (n === 1 ? "" : " ghost"), href: "#/g/" + gid + "/print" }, "1 per page"),
          h("a", { class: "btn sm" + (n === 4 ? "" : " ghost"), href: "#/g/" + gid + "/print/4" }, "4 per page"),
          h("button", { class: "btn flit sm", onclick: function () { window.print(); } }, "Print")
        ),
        h("div", { class: "printbar noprint" }, say("flit", "Paper invitations are my favourite! Guests scan the code with their phone camera to join.", 60)),
        h("div", { class: "sheet " + (n === 4 ? "four" : "one") }, cards)
      ));
    }).catch(failed);
  }

  // ---------- Install as an app ----------
  var deferred = null, installBtn = document.getElementById("install");
  var standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; if (!standalone) installBtn.hidden = false; });
  window.addEventListener("appinstalled", function () { installBtn.hidden = true; toast("Homfetti is on your home screen!"); });
  if (ios && !standalone) installBtn.hidden = false;
  installBtn.addEventListener("click", function () {
    if (deferred) { deferred.prompt(); deferred.userChoice.then(function () { deferred = null; }); return; }
    render(h("div", { class: "wrap pad narrow stack" },
      h("h1", { text: "Get the Homfetti app" }),
      say("pip", "Put me on your home screen and I'll open like any other app, full screen, with my little face as the icon."),
      h("div", { class: "card stack" },
        h("h3", { text: "On iPhone or iPad" }),
        h("ol", { class: "steps-plain" }, h("li", { text: "Open hommely.co/homfetti in Safari." }), h("li", { text: "Tap the Share button (the square with an arrow)." }), h("li", { text: "Tap \"Add to Home Screen\", then \"Add\"." })),
        h("h3", { text: "On Android" }),
        h("ol", { class: "steps-plain" }, h("li", { text: "Open hommely.co/homfetti in Chrome." }), h("li", { text: "Tap the menu (three dots)." }), h("li", { text: "Tap \"Install app\" or \"Add to Home screen\"." })),
        h("h3", { text: "On a computer" }),
        h("p", { text: "In Chrome or Edge, click the install icon at the right end of the address bar." })
      ),
      h("div", { class: "row" }, h("a", { class: "btn spark", href: "#/" }, "Back to Homfetti"))
    ));
  });
  // The homepage's "Install" link opens Homfetti with ?install=1: show the install steps straight away.
  if (/[?&]install=1/.test(location.search) && !standalone) setTimeout(function () { installBtn.click(); }, deferred ? 0 : 900);
  // The home-screen app can stay open for days: look for a new version whenever it comes back, and
  // switch to it as soon as nobody is typing or in the middle of a game.
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    var hadOld = !!navigator.serviceWorker.controller, fresh = false, reg = null, looked = Date.now();
    var useFresh = function () {
      var a = document.activeElement;
      if (!fresh || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || document.querySelector(".stage, .ml-form, .ml-stage, .vh, .iv-open, .ivp-form") || /^#\/(new|l\/|letter|visit|together)/.test(location.hash)) return;
      fresh = false; location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", function () { if (hadOld) { fresh = true; useFresh(); } hadOld = true; });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (r) { reg = r; }).catch(function () {});
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) return;
      useFresh();
      if (reg && Date.now() - looked > 60000) { looked = Date.now(); reg.update().catch(function () {}); }
    });
    window.addEventListener("hashchange", useFresh);
  }

  route();
  sync();
})();
