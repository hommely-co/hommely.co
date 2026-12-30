/* One Hommely character per page, sitting in its own strip in the page.
   It is part of the layout, never floating, so it can't cover text, buttons, prices or products.
   Replaces the floating spark.js, flit.js and nook.js. The homepages have their own characters (hm-world.js). */
(function () {
  if (window.__hmFriend) return; window.__hmFriend = true;
  var d = document, path = location.pathname.replace(/\.html$/, '').replace(/\/+$/, '');
  var ES = (d.documentElement.lang || '').toLowerCase().indexOf('es') === 0;
  if (path === '' || path === '/index' || path === '/es' || d.querySelector('.hw')) return;
  var FRIENDS = ES ? {
    spark: { name: 'Spark', more: 'Otra idea', go: 'Llévame allí', lines: [['¿Para tu casa? Tengo ideas.', '/es/for-home'], ['¿Un detalle para ella?', '/es/for-her'], ['¿Un regalo para él?', '/es/for-him'], ['Espacios que enamoran.', '/es/room-to-wow'], ['¿Quieres verlo todo?', '/es/shop']] }
  } : {
    spark: { name: 'Spark', more: 'Another idea', go: 'Take me there', lines: [['Ooh, idea! Gifts under $50.', '/gifts-under-50-canada'], ['Which kitchen gadgets are worth it?', '/kitchen-gadgets-worth-buying'], ['What’s your home personality?', '/quiz'], ['A cozier living room, in five small changes.', '/cozy-winter-living-room'], ['A cozy night in starts with a warm lamp.', '/is-a-candle-warmer-lamp-worth-it']] },
    flit: { name: 'Flit', more: 'Another fix', go: 'Show me how', lines: [['Cold air under the door? Quick fix!', '/how-to-stop-a-draft-under-a-door'], ['Messy fridge? Ten minutes, done.', '/fridge-organization-reset'], ['Tiny kitchen? Make every inch work.', '/small-kitchen-organization'], ['Dry winter skin? This helps.', '/dry-winter-skin'], ['Little annoyances? Meet the fixes.', '/everyday-problem-solvers']] },
    nook: { name: 'Nook', more: 'What else?', go: 'Let’s go', lines: [['Rather have someone do it for you?', 'https://hommelyhub.com/en/request'], ['There’s a place for everything.', '/organize-everything'], ['House feeling cold? Winter-proof it.', '/winter-proof-your-home'], ['A question for the team?', '/contact']] }
  };
  var NOOK = /organi|declutter|proof|smart|about|contact|for-home|room-to-wow|living-room|bathroom|bedroom/, FLIT = /kitchen|fridge|draft|problem|skin|desk|office|ninja|blanket|winter|dyson|pet/;
  var who = ES ? 'spark' : NOOK.test(path) ? 'nook' : FLIT.test(path) ? 'flit' : 'spark', F = FRIENDS[who];
  var lines = F.lines.filter(function (l) { return l[1] !== path; }), n = new Date().getDate() % lines.length;

  var spot = d.querySelector('.art-hero,.nj-hero,header.hero,.hero');
  var foot = d.querySelector('.trust') || d.querySelector('footer');
  if (!spot && !foot) return;

  var css = d.createElement('style');
  css.textContent = '.hm-friend{max-width:1180px;margin:0 auto;padding:18px clamp(16px,3vw,28px) 0;display:flex;align-items:flex-end;gap:14px}' +
    '.hm-friend .fr-pic{flex:none;width:84px;height:84px;padding:0;border:0;background:none;cursor:pointer;border-radius:50%;animation:frBob 2.6s ease-in-out infinite}' +
    '.hm-friend .fr-pic img{width:100%;height:100%;display:block}' +
    '.hm-friend.talk .fr-pic{animation:frTalk .45s ease-in-out infinite alternate}' +
    '.hm-friend .fr-say{position:relative;flex:0 1 auto;min-width:0;background:var(--card,#fffefa);border:1px solid var(--gold,#b8955a);border-radius:18px;padding:12px 18px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-bottom:12px}' +
    '.hm-friend .fr-say::before{content:"";position:absolute;left:-7px;bottom:16px;width:12px;height:12px;background:inherit;border-left:1px solid var(--gold,#b8955a);border-bottom:1px solid var(--gold,#b8955a);transform:rotate(45deg)}' +
    '.hm-friend p{margin:0;font-family:var(--display,Georgia,serif);font-size:1.25rem;font-weight:600;line-height:1.2;color:var(--evergreen,#1d3b2f)}' +
    '.hm-friend .fr-do{display:flex;gap:14px;align-items:center}' +
    '.hm-friend .fr-do a,.hm-friend .fr-do button{font:700 .86rem var(--body,system-ui);min-height:36px;display:inline-flex;align-items:center;color:var(--berry,#a4492f);background:none;border:0;padding:0;cursor:pointer;text-decoration:underline;text-underline-offset:3px}' +
    '.hm-friend .fr-do button{color:var(--muted,#6b625a)}.hm-friend :focus-visible{outline:3px solid var(--gold,#b8955a);outline-offset:3px;border-radius:8px}' +
    '@keyframes frBob{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-6px) rotate(2deg)}}@keyframes frTalk{from{transform:rotate(-4deg)}to{transform:rotate(4deg) translateY(-3px)}}' +
    '@media(max-width:560px){.hm-friend .fr-pic{width:64px;height:64px}.hm-friend .fr-say{padding:10px 14px}.hm-friend p{font-size:1.1rem}}' +
    '@media(prefers-reduced-motion:reduce){.hm-friend .fr-pic,.hm-friend.talk .fr-pic{animation:none}}';
  d.head.appendChild(css);

  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  var box = el('aside', 'hm-friend'); box.setAttribute('aria-label', F.name);
  var pic = el('button', 'fr-pic'); pic.type = 'button'; pic.setAttribute('aria-label', F.name + ': ' + F.more);
  var img = el('img'); img.src = '/img/mascots/' + who + '.svg'; img.alt = ''; img.width = img.height = 84; pic.appendChild(img);
  var say = el('div', 'fr-say'), p = el('p'); p.setAttribute('aria-live', 'polite');
  var act = el('div', 'fr-do'), go = el('a', '', F.go), more = el('button', '', F.more); more.type = 'button';
  act.appendChild(go); act.appendChild(more); say.appendChild(p); say.appendChild(act); box.appendChild(pic); box.appendChild(say);
  if (spot) spot.insertAdjacentElement('afterend', box); else foot.parentNode.insertBefore(box, foot);

  var still = matchMedia('(prefers-reduced-motion: reduce)'), t;
  function show() { p.textContent = lines[n][0]; go.href = lines[n][1]; }
  function talk() {
    if (still.matches) return;
    clearTimeout(t); box.classList.add('talk'); img.src = '/img/mascots/' + who + '-talk.svg';
    t = setTimeout(function () { box.classList.remove('talk'); img.src = '/img/mascots/' + who + '.svg'; }, 2400);
  }
  function next() { n = (n + 1) % lines.length; show(); talk(); }
  show(); more.addEventListener('click', next); pic.addEventListener('click', next);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { talk(); o.disconnect(); } }).observe(box);
})();
