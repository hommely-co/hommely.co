/* Hommely "lively" layer: makes every page short, scannable and moving.
   - Quick view (default): long paragraphs fold away behind "Read more", picks become a swipe rail.
   - Full read: one tap shows every word (remembered on this device).
   - Category pages get quick-pick chips (by budget) and a "Surprise me" button.
   - Cards and sections glide in as you scroll; articles get a reading progress bar. */
(function () {
  var d = document, root = d.documentElement;
  if (root.classList.contains('hl')) return;
  root.classList.add('hl');
  var KEY = 'hm-full-read';
  var full = false; try { full = localStorage.getItem(KEY) === '1'; } catch (e) {}
  if (full) root.classList.add('hl-full');
  var ES = (root.lang || '').toLowerCase().indexOf('es') === 0;
  var T = ES
    ? { quick: '⚡ Vista rápida', full: '📖 Leer todo', more: 'Leer más ▾', why: '¿Por qué esta? ▾', all: 'Todo', surprise: '🎲 Sorpréndeme', swipe: 'Desliza para ver más →' }
    : { quick: '⚡ Quick view', full: '📖 Full read', more: 'Read more ▾', why: 'Why this one? ▾', all: 'All', surprise: '🎲 Surprise me', swipe: 'Swipe for more picks →' };
  var folded = 0;

  function el(tag, cls, txt) { var n = d.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; }
  function has(n, sel) { return n.matches ? n.matches(sel) : false; }

  /* ---------- 1. Articles: fold the long prose ---------- */
  var art = d.querySelector('.body-wrap');
  if (art) {
    // Wrap runs of picks into a swipe rail.
    var kids = [].slice.call(art.children), i = 0;
    while (i < kids.length) {
      if (has(kids[i], 'section.pick')) {
        var run = [];
        while (i < kids.length && has(kids[i], 'section.pick')) { run.push(kids[i]); i++; }
        if (run.length > 1) {
          var hint = el('p', 'hl-rail-hint', T.swipe), rail = el('div', 'hl-rail');
          run[0].parentNode.insertBefore(hint, run[0]); run[0].parentNode.insertBefore(rail, run[0]);
          run.forEach(function (p) { rail.appendChild(p); });
          hint.classList.add('hl-only-quick');
        }
      } else i++;
    }
    // "Why this one?" on each pick with pros/cons.
    [].slice.call(art.querySelectorAll('.pick')).forEach(function (p) {
      if (!p.querySelector('.pc')) return;
      var b = el('button', 'hl-tap', T.why); b.type = 'button';
      b.addEventListener('click', function () { var on = p.classList.toggle('hl-why'); b.setAttribute('aria-expanded', on ? 'true' : 'false'); });
      b.setAttribute('aria-expanded', 'false');
      var where = p.querySelector('.in') || p; where.appendChild(b);
    });
    var hasPicks = !!art.querySelector('.pick');
    // Group by h2 and fold everything after the first paragraph.
    var groups = [], cur = { items: [] };
    [].slice.call(art.children).forEach(function (n) {
      if (n.tagName === 'H2') { groups.push(cur); cur = { h: n, items: [] }; } else cur.items.push(n);
    });
    groups.push(cur);
    groups.forEach(function (g) {
      var hidden = [], leadDone = false, last = null;
      var title = g.h ? g.h.textContent.toLowerCase() : '';
      var keepAll = /keep exploring|sigue explorando|questions|preguntas/.test(title);
      g.items.forEach(function (n) {
        if (keepAll) { last = n; return; }
        var keep = has(n, '.discl,.howbuy,.qcmp,.hl-rail,.hl-rail-hint,.pick,.faq,.rel,.glist,figure,.hl-switch') || (n.querySelector && n.querySelector('img,.btn,a.btn'));
        if (keep) { last = n; return; }
        if (has(n, 'table.qp,.tablewrap') || (n.querySelector && n.querySelector('table.qp'))) {
          if (hasPicks) { n.classList.add('hl-more'); hidden.push(n); } else last = n;
          return;
        }
        if (n.tagName === 'P' && !leadDone) {
          leadDone = true; last = n;
          if (n.textContent.length > 220) { n.classList.add('hl-lead'); hidden.push(n); }
          return;
        }
        n.classList.add('hl-more'); hidden.push(n);
      });
      var real = hidden.filter(function (n) { return n.classList.contains('hl-more') || n.classList.contains('hl-lead'); });
      if (!real.length) return;
      folded += real.length;
      var empty = last === null && g.h;
      var b = el('button', 'hl-tap', empty ? g.h.textContent + ' ▾' : T.more); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
      if (empty) { g.h.classList.add('hl-more'); real.push(g.h); }
      b.addEventListener('click', function () { real.forEach(function (n) { n.classList.add('hl-show'); }); b.remove(); });
      var after = real[real.length - 1];
      // Put the button right after the last item of this group.
      var tail = g.items.length ? g.items[g.items.length - 1] : after;
      tail.parentNode.insertBefore(b, tail.nextSibling);
    });
    // Reading progress bar.
    var prog = el('div'); prog.id = 'hl-prog'; prog.setAttribute('aria-hidden', 'true'); d.body.appendChild(prog);
    var tick = false;
    function onScroll() {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        tick = false;
        var r = art.getBoundingClientRect(), h = r.height - innerHeight * 0.6;
        var p = h > 0 ? Math.min(1, Math.max(0, -r.top / h)) : 1;
        prog.style.transform = 'scaleX(' + p + ')';
      });
    }
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* ---------- 2. Category pages: quick-pick chips ---------- */
  var grids = [].slice.call(d.querySelectorAll('.grid')).filter(function (g) { return g.querySelectorAll(':scope > .card').length >= 6; });
  grids.forEach(function (grid) {
    var cards = [].slice.call(grid.querySelectorAll(':scope > .card'));
    var tiers = [], tierOf = function (c) { var s = c.querySelector('.price small'); return s ? s.textContent.trim() : ''; };
    cards.forEach(function (c) { var t = tierOf(c); if (t && tiers.indexOf(t) < 0) tiers.push(t); });
    var order = ['Under $25', 'Menos de $25', 'Mid-range', 'Precio medio', 'Splurge', 'Capricho'];
    tiers.sort(function (a, b) { var x = order.indexOf(a), y = order.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
    var bar = el('div', 'hl-chips'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', ES ? 'Filtrar por presupuesto' : 'Filter by budget');
    function chip(label, tier) {
      var b = el('button', '', label); b.type = 'button'; b.setAttribute('aria-pressed', tier === null ? 'true' : 'false');
      b.addEventListener('click', function () {
        [].slice.call(bar.querySelectorAll('button[aria-pressed]')).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        cards.forEach(function (c) { c.classList.toggle('hl-off', tier !== null && tierOf(c) !== tier); if (tier !== null) c.classList.add('hl-in'); });
      });
      bar.appendChild(b);
    }
    chip(T.all + ' (' + cards.length + ')', null);
    if (tiers.length > 1) tiers.forEach(function (t) { chip(t, t); });
    var s = el('button', 'hl-surprise', T.surprise); s.type = 'button';
    s.addEventListener('click', function () {
      var vis = cards.filter(function (c) { return !c.classList.contains('hl-off'); });
      var c = vis[Math.floor(Math.random() * vis.length)]; if (!c) return;
      c.classList.add('hl-in'); c.classList.remove('hl-flash'); void c.offsetWidth; c.classList.add('hl-flash');
      c.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    });
    bar.appendChild(s);
    grid.parentNode.insertBefore(bar, grid);
    folded += cards.length;
  });

  /* ---------- 3. Quick view / Full read switch ---------- */
  var head = d.querySelector('.art-hero') || d.querySelector('header.hero');
  if (head && folded) {
    var sw = el('div', 'hl-switch'), box = el('div');
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', ES ? 'Modo de lectura' : 'Reading mode');
    var bq = el('button', '', T.quick), bf = el('button', '', T.full); bq.type = bf.type = 'button';
    function set(f) {
      full = f; root.classList.toggle('hl-full', f);
      bq.setAttribute('aria-pressed', f ? 'false' : 'true'); bf.setAttribute('aria-pressed', f ? 'true' : 'false');
      try { localStorage.setItem(KEY, f ? '1' : '0'); } catch (e) {}
    }
    bq.addEventListener('click', function () { set(false); }); bf.addEventListener('click', function () { set(true); });
    box.appendChild(bq); box.appendChild(bf); sw.appendChild(box); set(full);
    head.parentNode.insertBefore(sw, head.nextSibling);
  }


  /* ---------- 4. Glide-in on scroll ---------- */
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('hl-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
  var SEL = '.fcard,.card,.pick,.gcard,.hmr-card,.cat,.gift,.srow,.section-head,.band,.finder,.knook,.body-wrap>h2,.msec>.wrap>*,.values>div,.hl-chips';
  function scan() {
    [].slice.call(d.querySelectorAll(SEL)).forEach(function (n, k) {
      if (n.classList.contains('hl-r')) return;
      var r = n.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) return; // already on screen: leave it be
      n.classList.add('hl-r');
      var sib = n.parentNode ? [].indexOf.call(n.parentNode.children, n) : 0;
      n.style.transitionDelay = Math.min(sib % 4, 3) * 70 + 'ms';
      io.observe(n);
    });
  }
  scan(); setTimeout(scan, 900); addEventListener('load', scan);
})();
