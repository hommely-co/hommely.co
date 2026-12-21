/* Flit: the Homfetti messenger flies across the site and drops quick fixes. */
(() => {
  if (window.__flit) return; window.__flit = true;
  try { if (sessionStorage.getItem('flit-hidden') === '1') return; } catch (e) {}

  const es = (document.documentElement.lang || '').toLowerCase().startsWith('es');
  const T = es ? {
    hello: '¡Psst, soy Flit! Traigo soluciones rápidas. ¿Quieres una?',
    show: 'Dame una solución', another: 'Otra', go: 'Ver cómo', hide: 'Ocultar a Flit',
    open: 'Flit, pide una solución rápida', close: 'Cerrar', found: '¡Mira lo que te traje!'
  } : {
    hello: "Psst, I'm Flit! I fly around with fast fixes. Want one?",
    show: 'Give me a fast fix', another: 'Another one', go: 'Show me how', hide: 'Hide Flit',
    open: 'Flit, ask for a fast fix', close: 'Close', found: 'Special delivery!'
  };
  const FIXES = es ? [
    ['¿Algo en casa te molesta? Aquí hay ideas que lo resuelven.', '/es/for-home'],
    ['¿Buscas algo útil ya? Mira toda la tienda.', '/es/shop']
  ] : [
    ['Cold air under the door? Stop the draft today.', '/how-to-stop-a-draft-under-a-door'],
    ['Messy fridge? Try a 20-minute reset.', '/fridge-organization-reset'],
    ['Tiny kitchen, no space? Organize it fast.', '/small-kitchen-organization'],
    ['Dry winter skin? Quick fixes that help.', '/dry-winter-skin'],
    ['Chilly on the couch? Pick a heated blanket.', '/best-heated-blanket-canada'],
    ['Small daily annoyances? Meet the problem solvers.', '/everyday-problem-solvers'],
    ['House feeling cold? Winter-proof it.', '/winter-proof-your-home'],
    ['Guests coming? Declutter before the holidays.', '/declutter-before-the-holidays']
  ];

  const css = `
#flit{position:fixed;z-index:59;left:18px;bottom:18px;width:84px;height:84px;pointer-events:none}
#flit .fl-btn{pointer-events:auto;position:relative;display:block;width:84px;height:84px;padding:0;border:0;background:none;cursor:pointer;border-radius:50%}
#flit .fl-btn:focus-visible{outline:3px solid #b8975f;outline-offset:4px}
#flit .fl-body{width:100%;height:100%;display:block;animation:fl-hover 1.6s ease-in-out infinite;filter:drop-shadow(0 6px 8px rgba(59,42,102,.3))}
#flit .fl-body img{width:100%;height:100%;display:block}
#flit.flying{transition:none}
#flit.flying .fl-body{animation:fl-flap .22s ease-in-out infinite alternate}
#flit.back .fl-body img{transform:scaleX(-1)}
#flit .conf{position:fixed;width:8px;height:8px;border-radius:2px;pointer-events:none;z-index:58;animation:fl-fall 1.4s ease-in forwards}
#flit .fl-bub{pointer-events:auto;position:absolute;bottom:96px;left:0;width:min(280px,calc(100vw - 36px));background:#fffdf7;color:#24323c;border:1.5px solid #d6c8f0;border-radius:20px;padding:16px 16px 14px;box-shadow:0 18px 40px -18px rgba(36,50,60,.45);font:15px/1.45 'Instrument Sans',system-ui,sans-serif}
#flit .fl-bub::after{content:"";position:absolute;bottom:-9px;left:30px;width:16px;height:16px;background:#fffdf7;border-right:1.5px solid #d6c8f0;border-bottom:1.5px solid #d6c8f0;transform:rotate(45deg)}
#flit .fl-bub[hidden]{display:none}
#flit .fl-msg{margin:0 22px 10px 0}
#flit .fl-fix{margin:0 0 10px;font:600 1.2rem/1.2 'Cormorant Garamond',Georgia,serif}
#flit .fl-row{display:flex;flex-wrap:wrap;gap:8px}
#flit .fl-row a,#flit .fl-row button{font:600 .82rem 'Instrument Sans',system-ui,sans-serif;min-height:40px;padding:8px 14px;border-radius:999px;border:2px solid #6e53a6;background:#6e53a6;color:#fff;text-decoration:none;cursor:pointer;display:inline-flex;align-items:center}
#flit .fl-row .ghost{background:transparent;color:#3b2a66}
#flit .fl-x{position:absolute;top:6px;right:6px;width:36px;height:36px;border:0;background:none;font-size:20px;line-height:1;color:#5a6670;cursor:pointer;border-radius:50%}
#flit .fl-hide{margin-top:8px;border:0;background:none;padding:6px 0;font:.76rem 'Instrument Sans',system-ui,sans-serif;color:#5a6670;text-decoration:underline;cursor:pointer}
#flit .fl-x:focus-visible,#flit .fl-hide:focus-visible,#flit .fl-row a:focus-visible,#flit .fl-row button:focus-visible{outline:3px solid #b8975f;outline-offset:2px}
@keyframes fl-hover{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-6px) rotate(3deg)}}
@keyframes fl-flap{from{transform:scaleY(1) rotate(-4deg)}to{transform:scaleY(.86) rotate(4deg)}}
@keyframes fl-fall{from{transform:translate(0,0) rotate(0);opacity:1}to{transform:translate(var(--dx),70px) rotate(220deg);opacity:0}}
@media (max-width:640px){#flit{width:64px;height:64px;left:12px;bottom:12px}#flit .fl-btn{width:64px;height:64px}#flit .fl-bub{bottom:76px}}
@media (prefers-reduced-motion:reduce){#flit .fl-body,#flit.flying .fl-body{animation:none}#flit .conf{display:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const root = document.createElement('div'); root.id = 'flit';
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'fl-btn';
  btn.setAttribute('aria-label', T.open); btn.setAttribute('aria-expanded', 'false');
  const body = document.createElement('span'); body.className = 'fl-body';
  const img = document.createElement('img'); img.src = '/img/mascots/flit.svg'; img.alt = ''; img.width = 84; img.height = 84;
  body.appendChild(img); btn.appendChild(body);

  const bub = document.createElement('div'); bub.className = 'fl-bub'; bub.hidden = true;
  bub.setAttribute('role', 'dialog'); bub.setAttribute('aria-label', 'Flit');
  const x = document.createElement('button'); x.type = 'button'; x.className = 'fl-x'; x.setAttribute('aria-label', T.close); x.textContent = '×';
  const msg = document.createElement('p'); msg.className = 'fl-msg'; msg.setAttribute('aria-live', 'polite');
  const fix = document.createElement('p'); fix.className = 'fl-fix'; fix.hidden = true;
  const row = document.createElement('div'); row.className = 'fl-row';
  const go = document.createElement('a'); go.textContent = T.go; go.hidden = true;
  const more = document.createElement('button'); more.type = 'button'; more.className = 'ghost'; more.textContent = T.show;
  row.append(go, more);
  const hide = document.createElement('button'); hide.type = 'button'; hide.className = 'fl-hide'; hide.textContent = T.hide;
  bub.append(x, msg, fix, row, hide);
  root.append(bub, btn);
  document.body.appendChild(root);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const cols = ['#e8664f', '#f2b544', '#2a9d8f', '#7b5ea7', '#b8975f'];
  const drop = () => {
    if (reduce.matches) return;
    const r = btn.getBoundingClientRect();
    const c = document.createElement('span'); c.className = 'conf';
    c.style.left = (r.left + r.width * 0.2) + 'px'; c.style.top = (r.top + r.height * 0.6) + 'px';
    c.style.background = cols[Math.floor(Math.random() * cols.length)];
    c.style.setProperty('--dx', (Math.random() * 40 - 20) + 'px');
    root.appendChild(c); setTimeout(() => c.remove(), 1450);
  };

  // A flyby: Flit swoops across the top part of the screen, trailing confetti, then lands home.
  let flying = false;
  const fly = () => {
    if (flying || reduce.matches || !bub.hidden || document.hidden) return;
    flying = true; root.classList.add('flying');
    const w = innerWidth, h = innerHeight, s = btn.offsetWidth;
    const y0 = -(h - s - 36) * (0.55 + Math.random() * 0.25);
    const dur = Math.max(3200, w * 3.2), t0 = performance.now();
    let lastDrop = 0;
    const step = now => {
      const t = Math.min(1, (now - t0) / dur);
      // out to the right edge and back home in one loop
      const goOut = t < 0.5, p = goOut ? t / 0.5 : (t - 0.5) / 0.5;
      const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const dx = (goOut ? e : 1 - e) * (w - s - 36);
      const dy = Math.sin(t * Math.PI) * y0 + Math.sin(t * Math.PI * 6) * 14;
      root.style.transform = `translate(${dx}px,${dy}px)`;
      root.classList.toggle('back', !goOut);
      if (now - lastDrop > 140) { drop(); lastDrop = now; }
      if (t < 1 && flying) requestAnimationFrame(step);
      else { flying = false; root.classList.remove('flying', 'back'); root.style.transform = ''; }
    };
    requestAnimationFrame(step);
  };
  const land = () => { flying = false; root.classList.remove('flying', 'back'); root.style.transform = ''; };

  let last = -1;
  const showFix = () => {
    let i; do { i = Math.floor(Math.random() * FIXES.length); } while (FIXES.length > 1 && i === last);
    last = i; msg.textContent = T.found; fix.textContent = FIXES[i][0]; fix.hidden = false;
    go.href = FIXES[i][1]; go.hidden = false; more.textContent = T.another;
    for (let k = 0; k < 6; k++) setTimeout(drop, k * 60);
  };
  const open = () => { land(); bub.hidden = false; btn.setAttribute('aria-expanded', 'true'); if (fix.hidden) msg.textContent = T.hello; };
  const close = () => { bub.hidden = true; btn.setAttribute('aria-expanded', 'false'); };

  btn.addEventListener('click', () => bub.hidden ? open() : close());
  more.addEventListener('click', showFix);
  x.addEventListener('click', () => { close(); btn.focus(); });
  hide.addEventListener('click', () => { try { sessionStorage.setItem('flit-hidden', '1'); } catch (e) {} root.remove(); });
  bub.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); btn.focus(); } });

  let timer = null;
  const start = () => { stop(); if (!reduce.matches) { setTimeout(fly, 4000); timer = setInterval(fly, 22000); } };
  const stop = () => { if (timer) clearInterval(timer); timer = null; };
  reduce.addEventListener('change', () => { if (reduce.matches) { stop(); land(); } else start(); });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  start();
})();
