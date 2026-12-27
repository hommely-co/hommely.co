/* Hommely seasons: changes the seasonal parts of the site by date, so nothing stays up after its holiday.
   The pages' own HTML is the New Year version; this script swaps in the others.
   The message bar at the top of each page has its own dates, in that page's campaign() function. */
(function () {
  var now = new Date(), y = now.getFullYear(), md = (now.getMonth() + 1) * 100 + now.getDate();
  var ES = /^\/es(\/|\.html|$)/.test(location.pathname);

  var GIFT = {
    valentine: { eyebrow: 'Next up · Valentine’s Day', text: 'Gifts for someone you love, cozy nights in and little treats under $25.', cta: 'See the Valentine’s gifts', href: '/valentines-gifts',
      es: { eyebrow: 'Se acerca San Valentín', text: 'Regalos para alguien especial, noches acogedoras y detalles por menos de $25.', cta: 'Ver los regalos (en inglés)', href: '/valentines-gifts' } },
    anytime: { eyebrow: 'Gifts for any day', text: 'Birthdays, thank-yous and just because: useful gifts under $50.', cta: 'See gifts under $50', href: '/gifts-under-50-canada',
      es: { eyebrow: 'Regalos para cualquier día', text: 'Cumpleaños, agradecimientos o porque sí: detalles para ella.', cta: 'Ver regalos para ella', href: '/es/for-her' } },
    christmas: { eyebrow: 'Christmas is coming', text: 'The full Christmas gift guide, sorted by who you’re shopping for.', cta: 'Open the gift guide', href: '/christmas-gifts',
      es: { eyebrow: 'Ya llega la Navidad', text: 'La guía completa de regalos de Navidad, ordenada según para quién compras.', cta: 'Abrir la guía de regalos', href: '/es/christmas-gifts' } }
  };
  var PARTY = {
    game: { h: 'Family game night, on every phone.', p: 'Four live games for the whole family. Everyone plays on their own phone.', cta: 'Start a game night', href: '/homfetti/#/new/game-night' },
    nye: { h: 'Host New Year’s Eve without the group chat chaos.', p: 'Send invitations, collect RSVPs and sort out who brings what.', cta: 'Plan the party', href: '/homfetti/#/new/new-years-eve' },
    love: { h: 'A Valentine’s swap for friends.', p: 'Draw names, share wish lists and spoil a secret friend.', cta: 'Start a Valentine’s swap', href: '/homfetti/#/new/valentines' },
    santa: { h: 'Secret Santa in two minutes.', p: 'Draw names with rules, share wish lists and keep every gift a surprise.', cta: 'Start a Secret Santa', href: '/homfetti/#/new/secret-santa' }
  };
  /* from / to are month*100+day, both included. */
  var SEASONS = [
    { id: 'new-year', from: 1226, to: 1231, gift: 'valentine', party: 'nye' },
    { id: 'new-year', from: 101, to: 114, gift: 'valentine', party: 'game' },
    { id: 'winter', from: 115, to: 124, gift: 'valentine', party: 'game', eyebrow: 'Deep winter · Warm up', h: 'Five finds for the coldest weeks.', p: 'Warm hands, warm feet and no more draft under the door.', more: 'See the winter essentials', href: '/canadian-winter-essentials', items: ['HF-C06', 'HF-S07', 'HF-S10', 'HF-W07', 'HF-C08'] },
    { id: 'valentine', from: 125, to: 214, gift: 'valentine', party: 'love', eyebrow: 'Valentine’s Day · Little luxuries', h: 'Five gifts that say it nicely.', p: 'Small, lovely and easy to wrap.', more: 'See all the Valentine’s gifts', href: '/valentines-gifts', items: ['HF-L10', 'HF-L02', 'HF-C09', 'HF-L09', 'HF-C10'] },
    { id: 'spring', from: 215, to: 430, gift: 'anytime', party: 'game', eyebrow: 'Spring reset · Lighter home', h: 'Five finds for a fresh start.', p: 'Pack away the winter layers and let the house breathe.', more: 'See all the organizers', href: '/organize-everything', items: ['HF-O07', 'HF-S02', 'HF-T12', 'HF-O02', 'HF-T03'],
      notes: { 'HF-S02': 'Takes the winter pilling off sweaters before you store them.', 'HF-T12': 'Filters dust, pollen and pet dander.', 'HF-O02': 'Two sliding tiers, so nothing gets lost under the sink.', 'HF-T03': 'Vacuums and mops while you do something else.' } },
    { id: 'everyday', from: 501, to: 1031, gift: 'anytime', party: 'game', eyebrow: 'Most useful · Any season', h: 'Five finds that earn their place.', p: 'Small helpers for the kitchen, the closet and the front door.', more: 'See all the finds', href: '/shop', items: ['HF-K05', 'HF-O03', 'HF-S03', 'HF-K10', 'HF-O01'] },
    { id: 'christmas', from: 1101, to: 1225, gift: 'christmas', party: 'santa', eyebrow: 'Gift season · Easy wins', h: 'Five gifts people keep using.', p: 'Useful, cozy and easy to wrap.', more: 'Open the Christmas gift guide', href: '/christmas-gifts', items: ['HF-C09', 'HF-C02', 'HF-L12', 'HF-S10', 'HF-K01'] }
  ];
  var S = SEASONS.filter(function (s) { return md >= s.from && md <= s.to; })[0];
  document.documentElement.setAttribute('data-season', S.id);

  function txt(root, sel, v) { var e = root.querySelector(sel); if (e && v) e.textContent = v; return e; }
  function link(root, sel, label, href) { var a = txt(root, sel, label); if (a) a.setAttribute('href', href); }
  function daysTo(month, day) { return Math.round((new Date(y, month - 1, day) - new Date(y, now.getMonth(), now.getDate())) / 864e5); }

  function run() {
    /* Gift strips and the Gift Finder */
    var g = GIFT[S.gift], gt = ES ? g.es : g;
    document.querySelectorAll('[data-season-gift]').forEach(function (b) {
      txt(b, '[data-s=eyebrow]', gt.eyebrow); txt(b, '[data-s=text]', gt.text); link(b, '[data-s=cta]', gt.cta, gt.href);
    });
    /* Countdown to Valentine's Day, from January 1 only */
    var left = daysTo(2, 14);
    document.querySelectorAll('[data-valentine-days]').forEach(function (e) {
      if (md < 101 || left < 0) { e.hidden = true; return; }
      e.textContent = left === 0 ? 'It’s today' : left + (left === 1 ? ' day' : ' days') + ' to go'; e.hidden = false;
    });
    /* The Christmas guides keep their countdown for the season only */
    if (S.id !== 'christmas') document.querySelectorAll('.count .days').forEach(function (e) { e.parentNode.hidden = true; });

    /* Homfetti card on the home page */
    var h = document.getElementById('season-party'), p = PARTY[S.party];
    if (h) { txt(h, 'h2', p.h); txt(h, '.why', p.p + ' Free.'); link(h, '.btn', p.cta, p.href); }

    /* Five finds on the home page */
    var box = document.getElementById('season-picks');
    if (!box || !S.items || !window.HMC) return;
    var by = {}; window.HMC.p.forEach(function (x) { by[x.c] = x; });
    var list = S.items.map(function (c) { return by[c]; }).filter(Boolean); if (list.length < 3) return;
    txt(box, '.eyebrow', S.eyebrow); txt(box, 'h2', S.h); txt(box, '[data-s=text]', S.p); link(box, '[data-s=more]', S.more + ' →', S.href);
    var ed = box.querySelector('.edit'), model = ed.querySelector('article').cloneNode(true);
    /* start from a clean card, without what other scripts may have added */
    var added = model.querySelector('.hm-style'); if (added) added.remove();
    ed.textContent = '';
    list.forEach(function (x, i) {
      var a = model.cloneNode(true), im = a.querySelector('img'), b = a.querySelector('.btn');
      a.querySelector('.n').textContent = '0' + (i + 1); im.src = x.i; im.alt = x.n; a.querySelector('h3').textContent = x.n;
      a.querySelector('div p').textContent = (S.notes || {})[x.c] || x.w; a.querySelector('.meta').textContent = x.c;
      ['data-hm-ca', 'data-hm-label'].forEach(function (k) { b.removeAttribute(k); }); b.href = x.a; b.textContent = 'Check price';
      ed.appendChild(a);
    });
  }
  /* Wait for every deferred script, so catalog.js is ready. */
  if (document.readyState === 'complete') run(); else document.addEventListener('DOMContentLoaded', run);
})();
