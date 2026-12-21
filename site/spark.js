/* Spark: the Homfetti special guest floats around the site and hands out ideas. */
(() => {
  if (window.__spark) return; window.__spark = true;
  try { if (sessionStorage.getItem('spark-hidden') === '1') return; } catch (e) {}

  const es = (document.documentElement.lang || '').toLowerCase().startsWith('es');
  const T = es ? {
    hello: '¡Hola, soy Spark! Me encanta encontrar ideas. ¿Quieres una?',
    show: 'Dame una idea', another: 'Otra idea', go: 'Llévame allí', hide: 'Ocultar a Spark',
    open: 'Spark, pide una idea', close: 'Cerrar', found: '¡Encontré una!'
  } : {
    hello: "Hi, I'm Spark! I love finding ideas. Want one?",
    show: 'Show me an idea', another: 'Another one', go: 'Take me there', hide: 'Hide Spark',
    open: 'Spark, ask for an idea', close: 'Close', found: 'Ooh, I found one!'
  };
  const IDEAS = es ? [
    ['Regalos de Navidad para todos', '/es/christmas-gifts'],
    ['Ideas para ella', '/es/for-her'],
    ['Ideas para él', '/es/for-him'],
    ['Cosas lindas para la casa', '/es/for-home'],
    ['Un espacio que enamora', '/es/room-to-wow'],
    ['Toda la tienda', '/es/shop']
  ] : [
    ['Stocking stuffers under $25', '/stocking-stuffers-under-25'],
    ['Secret Santa gifts under $30', '/secret-santa-gifts-under-30'],
    ['Kitchen gadgets actually worth buying', '/kitchen-gadgets-worth-buying'],
    ['Stop the draft under your door', '/how-to-stop-a-draft-under-a-door'],
    ['A 20-minute fridge reset', '/fridge-organization-reset'],
    ['Small kitchen, big organization', '/small-kitchen-organization'],
    ['A cozy winter living room', '/cozy-winter-living-room'],
    ['Smart home starter kit', '/smart-home-starter-kit'],
    ['Home office upgrades under $100', '/home-office-upgrades-under-100'],
    ['Winter-proof your home', '/winter-proof-your-home'],
    ['Gifts for her under $50', '/gifts-for-her-under-50'],
    ['Declutter before the holidays', '/declutter-before-the-holidays']
  ];

  const css = `
#spark{position:fixed;z-index:60;right:18px;bottom:18px;width:84px;height:84px;transition:transform 2.6s cubic-bezier(.45,.05,.3,1);pointer-events:none}
#spark .sp-btn{pointer-events:auto;position:relative;display:block;width:84px;height:84px;padding:0;border:0;background:none;cursor:pointer;border-radius:50%}
#spark .sp-btn:focus-visible{outline:3px solid #b8975f;outline-offset:4px}
#spark .sp-body{width:100%;height:100%;display:block;animation:sp-bob 3.2s ease-in-out infinite;filter:drop-shadow(0 0 10px rgba(255,190,120,.75))}
#spark .sp-body img{width:100%;height:100%;display:block}
#spark.happy .sp-body{animation:sp-spin .9s ease-in-out}
#spark .tw{position:absolute;width:12px;height:12px;pointer-events:none;animation:sp-tw 1.8s ease-in-out infinite}
#spark .tw::before{content:"";position:absolute;inset:0;background:var(--c,#ffd271);clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}
#spark .bit{position:fixed;width:10px;height:10px;pointer-events:none;z-index:61;animation:sp-burst .9s ease-out forwards}
#spark .bit::before{content:"";position:absolute;inset:0;background:var(--c,#ffd271);clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}
#spark .sp-bub{pointer-events:auto;position:absolute;bottom:96px;right:0;width:min(280px,calc(100vw - 36px));background:#fffdf7;color:#24323c;border:1.5px solid #e2cfa2;border-radius:20px;padding:16px 16px 14px;box-shadow:0 18px 40px -18px rgba(36,50,60,.45);font:15px/1.45 'Instrument Sans',system-ui,sans-serif}
#spark.left .sp-bub{right:auto;left:0}
#spark .sp-bub::after{content:"";position:absolute;bottom:-9px;right:30px;width:16px;height:16px;background:#fffdf7;border-right:1.5px solid #e2cfa2;border-bottom:1.5px solid #e2cfa2;transform:rotate(45deg)}
#spark.left .sp-bub::after{right:auto;left:30px}
#spark .sp-bub[hidden]{display:none}
#spark .sp-msg{margin:0 22px 10px 0}
#spark .sp-idea{margin:0 0 10px;font:600 1.25rem/1.15 'Cormorant Garamond',Georgia,serif}
#spark .sp-row{display:flex;flex-wrap:wrap;gap:8px}
#spark .sp-row a,#spark .sp-row button{font:600 .82rem 'Instrument Sans',system-ui,sans-serif;min-height:40px;padding:8px 14px;border-radius:999px;border:2px solid #587487;background:#587487;color:#fff;text-decoration:none;cursor:pointer;display:inline-flex;align-items:center}
#spark .sp-row .ghost{background:transparent;color:#2b3a45}
#spark .sp-x{position:absolute;top:6px;right:6px;width:36px;height:36px;border:0;background:none;font-size:20px;line-height:1;color:#5a6670;cursor:pointer;border-radius:50%}
#spark .sp-hide{margin-top:8px;border:0;background:none;padding:6px 0;font:.76rem 'Instrument Sans',system-ui,sans-serif;color:#5a6670;text-decoration:underline;cursor:pointer}
#spark .sp-x:focus-visible,#spark .sp-hide:focus-visible,#spark .sp-row a:focus-visible,#spark .sp-row button:focus-visible{outline:3px solid #b8975f;outline-offset:2px}
@keyframes sp-bob{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-10px) rotate(6deg)}}
@keyframes sp-spin{0%{transform:scale(1) rotate(0)}50%{transform:scale(1.25) rotate(200deg)}100%{transform:scale(1) rotate(360deg)}}
@keyframes sp-tw{0%,100%{transform:scale(.3) rotate(0);opacity:.2}50%{transform:scale(1) rotate(45deg);opacity:1}}
@keyframes sp-burst{from{transform:translate(0,0) scale(1);opacity:1}to{transform:translate(var(--dx),var(--dy)) scale(.2) rotate(180deg);opacity:0}}
@media (max-width:640px){#spark{width:64px;height:64px;right:12px;bottom:12px}#spark .sp-btn{width:64px;height:64px}#spark .sp-bub{bottom:76px}}
@media (prefers-reduced-motion:reduce){#spark{transition:none}#spark .sp-body,#spark.happy .sp-body,#spark .tw{animation:none}#spark .tw{opacity:.8}#spark .bit{display:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const root = document.createElement('div'); root.id = 'spark';
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sp-btn';
  btn.setAttribute('aria-label', T.open); btn.setAttribute('aria-expanded', 'false');
  const body = document.createElement('span'); body.className = 'sp-body';
  const img = document.createElement('img'); img.src = '/img/mascots/spark.svg'; img.alt = ''; img.width = 84; img.height = 84;
  body.appendChild(img); btn.appendChild(body);
  const cols = ['#ffd271', '#2a9d8f', '#ffffff', '#b8975f', '#ef7358'];
  [[-8, 6], [74, -2], [80, 60], [-4, 66], [36, -14]].forEach(([x, y], i) => {
    const s = document.createElement('span'); s.className = 'tw';
    s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.setProperty('--c', cols[i]); s.style.animationDelay = (i * 0.37) + 's';
    btn.appendChild(s);
  });

  const bub = document.createElement('div'); bub.className = 'sp-bub'; bub.hidden = true;
  bub.setAttribute('role', 'dialog'); bub.setAttribute('aria-label', 'Spark');
  const x = document.createElement('button'); x.type = 'button'; x.className = 'sp-x'; x.setAttribute('aria-label', T.close); x.textContent = '×';
  const msg = document.createElement('p'); msg.className = 'sp-msg'; msg.setAttribute('aria-live', 'polite');
  const idea = document.createElement('p'); idea.className = 'sp-idea'; idea.hidden = true;
  const row = document.createElement('div'); row.className = 'sp-row';
  const go = document.createElement('a'); go.textContent = T.go; go.hidden = true;
  const more = document.createElement('button'); more.type = 'button'; more.className = 'ghost'; more.textContent = T.show;
  row.append(go, more);
  const hide = document.createElement('button'); hide.type = 'button'; hide.className = 'sp-hide'; hide.textContent = T.hide;
  bub.append(x, msg, idea, row, hide);
  root.append(bub, btn);
  document.body.appendChild(root);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const burst = () => {
    if (reduce.matches) return;
    const r = btn.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < 14; i++) {
      const b = document.createElement('span'); b.className = 'bit';
      const a = (Math.PI * 2 * i) / 14, d = 50 + Math.random() * 40;
      b.style.left = cx + 'px'; b.style.top = cy + 'px';
      b.style.setProperty('--dx', Math.cos(a) * d + 'px'); b.style.setProperty('--dy', Math.sin(a) * d + 'px');
      b.style.setProperty('--c', cols[i % cols.length]);
      root.appendChild(b); setTimeout(() => b.remove(), 950);
    }
    root.classList.remove('happy'); void root.offsetWidth; root.classList.add('happy');
  };

  let last = -1;
  const showIdea = () => {
    let i; do { i = Math.floor(Math.random() * IDEAS.length); } while (IDEAS.length > 1 && i === last);
    last = i; msg.textContent = T.found; idea.textContent = IDEAS[i][0]; idea.hidden = false;
    go.href = IDEAS[i][1]; go.hidden = false; more.textContent = T.another; burst();
  };
  const open = () => { bub.hidden = false; btn.setAttribute('aria-expanded', 'true'); if (idea.hidden) msg.textContent = T.hello; };
  const close = () => { bub.hidden = true; btn.setAttribute('aria-expanded', 'false'); };

  btn.addEventListener('click', () => { burst(); bub.hidden ? open() : close(); });
  more.addEventListener('click', showIdea);
  x.addEventListener('click', () => { close(); btn.focus(); });
  hide.addEventListener('click', () => { try { sessionStorage.setItem('spark-hidden', '1'); } catch (e) {} root.remove(); });
  bub.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); btn.focus(); } });

  // Wander between a few spots near the edges of the screen while the bubble is closed.
  const spots = () => {
    const w = innerWidth, h = innerHeight, s = btn.offsetWidth;
    if (w < 640) return [[0, 0], [0, -h * 0.25]];
    return [[0, 0], [0, -h * 0.35], [-(w - s - 36), 0], [-(w - s - 36), -h * 0.3], [-w * 0.4, -12]];
  };
  let k = 0, timer = null;
  const wander = () => {
    if (reduce.matches || !bub.hidden) return;
    const list = spots(); k = (k + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    const [dx, dy] = list[k];
    root.style.transform = `translate(${dx}px,${dy}px)`;
    root.classList.toggle('left', dx < -innerWidth / 2);
  };
  const start = () => { stop(); if (!reduce.matches) timer = setInterval(wander, 9000); };
  const stop = () => { if (timer) clearInterval(timer); timer = null; };
  reduce.addEventListener('change', () => { if (reduce.matches) { stop(); root.style.transform = ''; root.classList.remove('left'); } else start(); });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  start();
})();
