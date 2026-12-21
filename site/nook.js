/* Nook: the Homfetti helper peeks up from the bottom of the screen, ready to lend a hand. */
(() => {
  if (window.__nook) return; window.__nook = true;
  try { if (sessionStorage.getItem('nook-hidden') === '1') return; } catch (e) {}

  const es = (document.documentElement.lang || '').toLowerCase().startsWith('es');
  const T = es ? {
    peek: '¿Necesitas una mano?',
    hello: 'Hola, amigo. Soy Nook, el que ayuda. ¿En qué te echo una mano?',
    hide: 'Ocultar a Nook', open: 'Nook, pide ayuda', close: 'Cerrar', catch: 'Hay un lugar para eso.'
  } : {
    peek: 'Need a hand?',
    hello: "Hello, friend. I'm Nook, the helper. What can I help you with?",
    hide: 'Hide Nook', open: 'Nook, ask for help', close: 'Close', catch: "There's a place for that."
  };
  const HELP = es ? [
    ['Un maestro de confianza para tu casa (Knook Hub)', 'https://hommelyhub.com/request'],
    ['Ideas para ordenar la casa', '/es/for-home'],
    ['Escríbenos', '/contact']
  ] : [
    ['Hire a trusted local pro (Knook Hub)', 'https://hommelyhub.com/en/request'],
    ['Get everything organized', '/organize-everything'],
    ['Ask the Hommely team', '/contact']
  ];

  const css = `
#nook{position:fixed;z-index:58;left:50%;bottom:0;width:90px;height:90px;margin-left:-45px;pointer-events:none;transform:translateY(46px);transition:transform .7s cubic-bezier(.34,1.56,.64,1)}
#nook.up,#nook.open,#nook:focus-within{transform:translateY(4px)}
#nook .nk-btn{pointer-events:auto;position:relative;display:block;width:90px;height:90px;padding:0;border:0;background:none;cursor:pointer;border-radius:50%}
#nook .nk-btn:focus-visible{outline:3px solid #b8975f;outline-offset:2px}
#nook .nk-body{width:100%;height:100%;display:block;transform-origin:50% 100%}
#nook.up .nk-body{animation:nk-wave .5s ease-in-out 3 alternate}
#nook .nk-body img{width:100%;height:100%;display:block;filter:drop-shadow(0 -2px 8px rgba(17,84,76,.25))}
#nook .nk-peek{position:absolute;bottom:92px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#2a9d8f;color:#fff;font:700 .8rem 'Instrument Sans',system-ui,sans-serif;padding:6px 12px;border-radius:999px;opacity:0;transition:opacity .3s}
#nook.up:not(.open) .nk-peek{opacity:1}
#nook .nk-bub{pointer-events:auto;position:absolute;bottom:100px;left:50%;transform:translateX(-50%);width:min(300px,calc(100vw - 36px));background:#fffdf7;color:#24323c;border:1.5px solid #97d1c7;border-radius:20px;padding:16px 16px 14px;box-shadow:0 18px 40px -18px rgba(36,50,60,.45);font:15px/1.45 'Instrument Sans',system-ui,sans-serif}
#nook .nk-bub::after{content:"";position:absolute;bottom:-9px;left:calc(50% - 8px);width:16px;height:16px;background:#fffdf7;border-right:1.5px solid #97d1c7;border-bottom:1.5px solid #97d1c7;transform:rotate(45deg)}
#nook .nk-bub[hidden]{display:none}
#nook .nk-msg{margin:0 22px 10px 0}
#nook .nk-list{display:grid;gap:8px}
#nook .nk-list a{font:600 .86rem 'Instrument Sans',system-ui,sans-serif;min-height:42px;padding:9px 14px;border-radius:14px;border:2px solid #2a9d8f;color:#11544c;text-decoration:none;display:flex;align-items:center}
#nook .nk-list a:hover{background:#d9f0ec}
#nook .nk-catch{margin:10px 0 0;font:italic 600 1.05rem 'Cormorant Garamond',Georgia,serif;color:#11544c}
#nook .nk-x{position:absolute;top:6px;right:6px;width:36px;height:36px;border:0;background:none;font-size:20px;line-height:1;color:#5a6670;cursor:pointer;border-radius:50%}
#nook .nk-hide{margin-top:6px;border:0;background:none;padding:6px 0;font:.76rem 'Instrument Sans',system-ui,sans-serif;color:#5a6670;text-decoration:underline;cursor:pointer}
#nook .nk-x:focus-visible,#nook .nk-hide:focus-visible,#nook .nk-list a:focus-visible{outline:3px solid #b8975f;outline-offset:2px}
@keyframes nk-wave{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}
@media (max-width:640px){#nook{width:68px;height:68px;margin-left:-34px;transform:translateY(34px)}#nook .nk-btn{width:68px;height:68px}#nook .nk-peek{bottom:70px}#nook .nk-bub{bottom:78px}}
@media (prefers-reduced-motion:reduce){#nook{transition:none}#nook.up .nk-body{animation:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const root = document.createElement('div'); root.id = 'nook';
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'nk-btn';
  btn.setAttribute('aria-label', T.open); btn.setAttribute('aria-expanded', 'false');
  const body = document.createElement('span'); body.className = 'nk-body';
  const img = document.createElement('img'); img.src = '/img/mascots/nook.svg'; img.alt = ''; img.width = 90; img.height = 90;
  body.appendChild(img); btn.appendChild(body);
  const peek = document.createElement('span'); peek.className = 'nk-peek'; peek.setAttribute('aria-hidden', 'true'); peek.textContent = T.peek;

  const bub = document.createElement('div'); bub.className = 'nk-bub'; bub.hidden = true;
  bub.setAttribute('role', 'dialog'); bub.setAttribute('aria-label', 'Nook');
  const x = document.createElement('button'); x.type = 'button'; x.className = 'nk-x'; x.setAttribute('aria-label', T.close); x.textContent = '×';
  const msg = document.createElement('p'); msg.className = 'nk-msg'; msg.textContent = T.hello;
  const list = document.createElement('div'); list.className = 'nk-list';
  HELP.forEach(([t, h]) => { const a = document.createElement('a'); a.href = h; a.textContent = t; list.appendChild(a); });
  const c = document.createElement('p'); c.className = 'nk-catch'; c.textContent = '“' + T.catch + '”';
  const hide = document.createElement('button'); hide.type = 'button'; hide.className = 'nk-hide'; hide.textContent = T.hide;
  bub.append(x, msg, list, c, hide);
  root.append(bub, peek, btn);
  document.body.appendChild(root);

  const open = () => { bub.hidden = false; root.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); };
  const close = () => { bub.hidden = true; root.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => bub.hidden ? open() : close());
  x.addEventListener('click', () => { close(); btn.focus(); });
  hide.addEventListener('click', () => { try { sessionStorage.setItem('nook-hidden', '1'); } catch (e) {} root.remove(); });
  bub.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); btn.focus(); } });

  // Pop up now and then to wave, then tuck back down.
  const popUp = () => {
    if (document.hidden || !bub.hidden) return;
    root.classList.add('up'); setTimeout(() => root.classList.remove('up'), 3200);
  };
  setTimeout(popUp, 7000);
  let timer = setInterval(popUp, 18000);
  document.addEventListener('visibilitychange', () => { clearInterval(timer); if (!document.hidden) timer = setInterval(popUp, 18000); });
})();
