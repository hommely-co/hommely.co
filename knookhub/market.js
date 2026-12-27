// Knook Hub marketplace pages: /book (search and book), /booking (customer's private booking page),
// /provider (provider's private portal). Spanish pages use the same script (<html lang="es">).
(function () {
  var es = document.documentElement.lang === 'es';
  var T = es ? {
    search: 'Buscar', service: 'Servicio', any: 'Cualquier servicio', city: 'Ciudad', maxPrice: 'Precio máximo (opcional)',
    none: 'Todavía no hay proveedores aprobados para esto en tu zona. Pide una cotización gratis y buscaremos uno por ti.',
    quote: 'Pedir cotización gratis', from: 'Desde', perhour: '/hora', perjob: '/trabajo', pervisit: '/visita', reviews: 'reseñas', noReviews: 'Nuevo en Knook Hub',
    bookThis: 'Reservar con', what: '¿Qué hay que hacer?', details: 'Más detalles (opcional)', date: 'Fecha preferida', time: 'Hora preferida',
    name: 'Tu nombre', phone: 'Teléfono o WhatsApp', email: 'Correo (opcional)', send: 'Enviar solicitud de reserva',
    consent: 'Acepto los términos. Knook Hub comparte mi solicitud solo con este proveedor.', terms: '/es/terminos',
    saved: 'Solicitud enviada. Guarda este enlace privado para ver tu reserva:', status: 'Estado', msgs: 'Mensajes', write: 'Escribe un mensaje', sendMsg: 'Enviar',
    st: { requested: 'Esperando al proveedor', accepted: 'Precio propuesto: falta el pago', declined: 'El proveedor no puede tomarla', paid: 'Pagada: confirmada', completed: 'Completada', cancelled: 'Cancelada', refunded: 'Cancelada y reembolsada' },
    price: 'Precio', fee: 'incluye la comisión de Knook Hub', pay: 'Pagar', payTest: 'Pagar (pago de prueba, sin dinero real)', cancel: 'Cancelar reserva', confirmCancel: '¿Cancelar esta reserva?',
    rate: 'Califica el trabajo', stars: 'estrellas', rev: 'Comentario (opcional)', sendRev: 'Enviar reseña', thanksRev: 'Gracias por tu reseña.', mine: 'Mis reservas en este teléfono',
    portal: 'Tu portal de proveedor', pending: 'Tu solicitud está en revisión. Knook Hub te avisará por WhatsApp cuando esté aprobada.', suspended: 'Tu cuenta está pausada. Escríbenos por WhatsApp.',
    profile: 'Tu perfil', about: 'Sobre ti', avail: 'Disponibilidad', priceFrom: 'Precio desde', unit: 'Por', save: 'Guardar', savedOk: 'Guardado.',
    jobs: 'Reservas', accept: 'Aceptar con este precio', decline: 'Rechazar', complete: 'Marcar como completado', note: 'Nota para el cliente (opcional)',
    earn: 'Ganancias', gross: 'Total cobrado', commission: 'Comisión Knook Hub', net: 'Tu parte', paid: 'Pagado a ti', payouts: 'Pagos',
    connect: 'Configurar pagos a tu cuenta bancaria', customer: 'Cliente', noJobs: 'Todavía no tienes reservas.', bad: 'Este enlace privado no es válido.'
  } : {
    search: 'Search', service: 'Service', any: 'Any service', city: 'City', maxPrice: 'Max price (optional)',
    none: 'No approved providers for this in your area yet. Ask for a free quote and we will find one for you.',
    quote: 'Get a free quote', from: 'From', perhour: '/hour', perjob: '/job', pervisit: '/visit', reviews: 'reviews', noReviews: 'New on Knook Hub',
    bookThis: 'Book', what: 'What needs doing?', details: 'More details (optional)', date: 'Preferred date', time: 'Preferred time',
    name: 'Your name', phone: 'Phone or WhatsApp', email: 'Email (optional)', send: 'Send booking request',
    consent: 'I agree to the terms. Knook Hub shares my request only with this provider.', terms: '/terms',
    saved: 'Request sent. Keep this private link to follow your booking:', status: 'Status', msgs: 'Messages', write: 'Write a message', sendMsg: 'Send',
    st: { requested: 'Waiting for the provider', accepted: 'Price proposed: payment needed', declined: 'The provider can’t take it', paid: 'Paid: confirmed', completed: 'Completed', cancelled: 'Cancelled', refunded: 'Cancelled and refunded' },
    price: 'Price', fee: 'includes Knook Hub’s commission', pay: 'Pay', payTest: 'Pay (test payment, no real money)', cancel: 'Cancel booking', confirmCancel: 'Cancel this booking?',
    rate: 'Rate the job', stars: 'stars', rev: 'Comment (optional)', sendRev: 'Send review', thanksRev: 'Thanks for your review.', mine: 'My bookings on this phone',
    portal: 'Your provider portal', pending: 'Your application is being reviewed. Knook Hub will message you on WhatsApp once you are approved.', suspended: 'Your account is paused. Message us on WhatsApp.',
    profile: 'Your profile', about: 'About you', avail: 'Availability', priceFrom: 'Price from', unit: 'Per', save: 'Save', savedOk: 'Saved.',
    jobs: 'Bookings', accept: 'Accept at this price', decline: 'Decline', complete: 'Mark as completed', note: 'Note for the customer (optional)',
    earn: 'Earnings', gross: 'Total charged', commission: 'Knook Hub commission', net: 'Your share', paid: 'Paid to you', payouts: 'Payouts',
    connect: 'Set up payouts to your bank account', customer: 'Customer', noJobs: 'No bookings yet.', bad: 'This private link is not valid.'
  };
  var SVC = es ? { plumbing: 'Plomería', electrical: 'Electricidad', painting: 'Pintura', handyman: 'Arreglos y armado', cleaning: 'Limpieza', organizing: 'Organización', seasonal: 'Temporada', pets: 'Mascotas', tutoring: 'Clases', seniors: 'Adultos mayores', installation: 'Instalaciones', other: 'Otro' }
    : { plumbing: 'Plumbing', electrical: 'Electrical', painting: 'Painting', handyman: 'Handyman and assembly', cleaning: 'House cleaning', organizing: 'Home organizing', seasonal: 'Seasonal help', pets: 'Pet care', tutoring: 'Tutoring', seniors: 'Senior help', installation: 'Installations', other: 'Other home job' };
  var P = es ? { book: '/es/reservar', booking: '/es/reserva', provider: '/es/proveedor', quote: '/es/request' } : { book: '/book', booking: '/booking', provider: '/provider', quote: '/request' };
  var root = document.getElementById('market'); if (!root) return;
  var q = new URLSearchParams(location.search);

  function el(t, a) { var e = document.createElement(t); if (a) for (var k in a) { if (k === 'text') e.textContent = a[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), a[k]); else if (a[k] !== null && a[k] !== undefined) e.setAttribute(k, a[k]); }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); } return e; }
  function api(b) { return fetch('/api/market', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })
    .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Error'); return j; }); }); }
  function money(c, cur) { try { return new Intl.NumberFormat(es ? 'es-CA' : 'en-CA', { style: 'currency', currency: cur || 'CAD' }).format(c / 100); } catch (e) { return (c / 100).toFixed(2) + ' ' + cur; } }
  function field(label, input) { var id = 'f' + Math.random().toString(36).slice(2, 8); input.id = id; return el('div', { class: 'field' }, el('label', { for: id, text: label }), input); }
  function options(sel, map, blank) { if (blank) sel.appendChild(el('option', { value: '', text: blank })); for (var k in map) sel.appendChild(el('option', { value: k, text: map[k] })); return sel; }
  function note(msg, kind) { return el('p', { class: 'note', role: kind === 'err' ? 'alert' : 'status', text: msg }); }
  function stars(n) { return n ? '★ ' + n : ''; }
  var LS = { get: function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  // ---------- /book ----------
  function bookPage() {
    var svc = options(el('select', { name: 'service' }), SVC, T.any), city = el('input', { name: 'city', required: 'required', autocomplete: 'address-level2' }),
      max = el('input', { name: 'max', inputmode: 'decimal' }), list = el('div', { class: 'mk-list', 'aria-live': 'polite' });
    if (q.get('service')) svc.value = q.get('service'); if (q.get('city')) city.value = q.get('city');
    var form = el('form', { class: 'card mk-search' }, el('div', { class: 'two' }, field(T.service, svc), field(T.city, city)), field(T.maxPrice, max),
      el('div', { class: 'row' }, el('span'), el('button', { type: 'submit', class: 'btn am', text: T.search })));
    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    root.append(form, list);
    var mine = LS.get('knookBookings') || [];
    if (mine.length) root.appendChild(el('div', { class: 'card mk-mine' }, el('h2', { text: T.mine }),
      el('ul', null, ...mine.slice(-10).reverse().map(function (m) { return el('li', null, el('a', { href: P.booking + '?b=' + m.b + '&t=' + encodeURIComponent(m.t), text: m.label })); }))));
    function run() {
      list.replaceChildren(note('…'));
      api({ op: 'search', service: svc.value, city: city.value, maxPrice: max.value || undefined }).then(function (r) {
        list.replaceChildren();
        if (!r.providers.length) { list.append(note(T.none), el('p', null, el('a', { class: 'btn need', href: P.quote + (svc.value ? '?service=' + svc.value : ''), text: T.quote }))); return; }
        r.providers.forEach(function (p) { list.appendChild(card(p)); });
      }).catch(function (e) { list.replaceChildren(note(e.message, 'err')); });
    }
    function card(p) {
      var unit = { hour: T.perhour, job: T.perjob, visit: T.pervisit }[p.priceUnit] || '';
      var box = el('article', { class: 'card mk-pro' },
        el('h2', { text: p.name }),
        el('p', { class: 'mk-meta', text: [p.city, p.services.map(function (s) { return SVC[s] || s; }).join(', '), p.rating ? stars(p.rating) + ' (' + p.reviewCount + ' ' + T.reviews + ')' : T.noReviews].join(' · ') }),
        p.priceFrom ? el('p', null, el('b', { text: T.from + ' ' + money(p.priceFrom, p.currency) + unit })) : null,
        p.about ? el('p', { text: p.about }) : null, p.availability ? el('p', { class: 'mk-meta', text: p.availability }) : null,
        p.reviews.length ? el('ul', { class: 'mk-revs' }, ...p.reviews.map(function (r) { return el('li', { text: stars(r.stars) + (r.text ? ' · ' + r.text : '') }); })) : null);
      var open = el('button', { class: 'btn am', type: 'button', text: T.bookThis + ' ' + p.name });
      open.addEventListener('click', function () { open.remove(); box.appendChild(bookForm(p)); });
      box.appendChild(open); return box;
    }
    function bookForm(p) {
      var f = el('form', { class: 'mk-book' }), s = options(el('select', { name: 'service' }), Object.fromEntries(p.services.map(function (k) { return [k, SVC[k] || k]; })));
      if (svc.value && p.services.indexOf(svc.value) >= 0) s.value = svc.value;
      var inputs = { what: el('input', { required: 'required' }), details: el('textarea'), date: el('input', { type: 'date' }), time: options(el('select'), es ? { morning: 'Mañana', afternoon: 'Tarde', evening: 'Noche', any: 'Cualquier hora' } : { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', any: 'Any time' }),
        name: el('input', { required: 'required', autocomplete: 'name' }), phone: el('input', { type: 'tel', required: 'required', autocomplete: 'tel' }), email: el('input', { type: 'email', autocomplete: 'email' }) };
      var consent = el('input', { type: 'checkbox', required: 'required' }), msg = el('div');
      f.append(field(T.service, s), field(T.what, inputs.what), field(T.details, inputs.details), el('div', { class: 'two' }, field(T.date, inputs.date), field(T.time, inputs.time)),
        field(T.name, inputs.name), el('div', { class: 'two' }, field(T.phone, inputs.phone), field(T.email, inputs.email)),
        el('label', { class: 'consent' }, consent, ' ', el('span', null, T.consent + ' ', el('a', { href: T.terms, text: '(' + (es ? 'términos' : 'terms') + ')' }))),
        el('div', { class: 'row' }, el('span'), el('button', { type: 'submit', class: 'btn need', text: T.send })), msg);
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var b = { op: 'book', providerId: p.id, service: s.value, city: city.value, consent: consent.checked ? 'yes' : '', language: es ? 'es' : 'en' };
        for (var k in inputs) b[k] = inputs[k].value;
        api(b).then(function (r) {
          var mineNow = LS.get('knookBookings') || []; mineNow.push({ b: r.bookingId, t: r.token, label: p.name + ' · ' + (SVC[s.value] || s.value) + ' · ' + new Date().toLocaleDateString() }); LS.set('knookBookings', mineNow);
          location.href = P.booking + '?b=' + r.bookingId + '&t=' + encodeURIComponent(r.token) + '&new=1';
        }).catch(function (e) { msg.replaceChildren(note(e.message, 'err')); });
      });
      return f;
    }
    if (city.value) run();
  }

  // ---------- /booking ----------
  function bookingPage() {
    var id = q.get('b'), token = q.get('t'); if (!id || !token) { root.appendChild(note(T.bad, 'err')); return; }
    function load() { api({ op: 'booking', bookingId: id, token: token }).then(render).catch(function (e) { root.replaceChildren(note(e.message, 'err')); }); }
    function render(r) {
      var b = r.booking; root.replaceChildren();
      if (q.get('new')) root.appendChild(el('div', { class: 'card mk-saved' }, el('p', { text: T.saved }), el('input', { readonly: 'readonly', value: location.origin + P.booking + '?b=' + id + '&t=' + token, onclick: function (e) { e.target.select(); } })));
      var box = el('section', { class: 'card' },
        el('h2', { text: (SVC[b.service] || b.service) + ' · ' + b.providerName }),
        el('p', { class: 'mk-status mk-' + b.status, text: T.status + ': ' + (T.st[b.status] || b.status) }),
        el('p', { text: b.what }), b.details ? el('p', { class: 'mk-meta', text: b.details }) : null,
        el('p', { class: 'mk-meta', text: [b.city, b.date, b.time].filter(Boolean).join(' · ') }));
      if (b.quote) box.appendChild(el('p', null, el('b', { text: T.price + ': ' + money(b.quote.amount, b.currency) }), ' (' + T.fee + ')', b.quote.note ? el('br') : null, b.quote.note || null));
      if (b.payment.refunded) box.appendChild(el('p', { text: (es ? 'Reembolso: ' : 'Refund: ') + money(b.payment.refunded, b.currency) }));
      var acts = el('div', { class: 'row' });
      if (b.status === 'accepted') acts.appendChild(el('button', { class: 'btn need', text: T.pay, onclick: function () {
        api({ op: 'pay', bookingId: id, token: token }).then(function (x) { if (x.redirect) location.href = x.redirect; else render(x); }).catch(function (e) { box.appendChild(note(e.message, 'err')); }); } }));
      if (['requested', 'accepted', 'paid'].indexOf(b.status) >= 0) acts.appendChild(el('button', { class: 'btn ghost', text: T.cancel, onclick: function () {
        if (!confirm(T.confirmCancel)) return; api({ op: 'cancel', bookingId: id, token: token }).then(render).catch(function (e) { box.appendChild(note(e.message, 'err')); }); } }));
      if (acts.childNodes.length) box.appendChild(acts);
      if (b.status === 'completed' && !b.review) {
        var sel = options(el('select'), { 5: '5 ' + T.stars, 4: '4 ' + T.stars, 3: '3 ' + T.stars, 2: '2 ' + T.stars, 1: '1' }), txt = el('textarea');
        box.appendChild(el('form', { class: 'mk-review', onsubmit: function (e) { e.preventDefault(); api({ op: 'review', bookingId: id, token: token, stars: sel.value, text: txt.value }).then(function () { box.appendChild(note(T.thanksRev)); load(); }).catch(function (e) { box.appendChild(note(e.message, 'err')); }); } },
          el('h3', { text: T.rate }), field(T.stars, sel), field(T.rev, txt), el('button', { class: 'btn am', type: 'submit', text: T.sendRev })));
      }
      root.append(box, chat(b, { bookingId: id, token: token }, 'customer', load));
    }
    load();
  }
  function chat(b, auth, me, reload) {
    var list = el('ul', { class: 'mk-chat' }, ...b.messages.map(function (m) { return el('li', { class: m.from === me ? 'me' : '' }, el('small', { text: new Date(m.at).toLocaleString() }), el('br'), m.text); }));
    var t = el('textarea', { rows: 2 });
    var f = el('form', { onsubmit: function (e) { e.preventDefault(); var x = Object.assign({ op: 'message', text: t.value }, auth); api(x).then(reload).catch(function (er) { f.appendChild(note(er.message, 'err')); }); } },
      field(T.write, t), el('button', { class: 'btn ghost', type: 'submit', text: T.sendMsg }));
    return el('section', { class: 'card' }, el('h3', { text: T.msgs }), list, ['declined', 'cancelled', 'refunded'].indexOf(b.status) < 0 ? f : null);
  }

  // ---------- /provider ----------
  function providerPage() {
    var pid = q.get('p'), token = q.get('t');
    if (!pid || !token) { var saved = LS.get('knookProvider'); if (saved) { pid = saved.p; token = saved.t; } }
    if (!pid || !token) { root.appendChild(note(T.bad, 'err')); return; }
    LS.set('knookProvider', { p: pid, t: token });
    var auth = { providerId: pid, token: token };
    function load() { api(Object.assign({ op: 'portal' }, auth)).then(render).catch(function (e) { root.replaceChildren(note(e.message, 'err')); }); }
    function render(r) {
      var p = r.provider, e = r.earnings; root.replaceChildren(el('h2', { text: T.portal + ': ' + p.name }));
      if (p.status === 'pending') root.appendChild(note(T.pending)); if (p.status === 'suspended') root.appendChild(note(T.suspended, 'err'));
      // profile
      var about = el('textarea', { rows: 3 }); about.value = p.about || ''; var avail = el('input'); avail.value = p.availability || '';
      var price = el('input', { inputmode: 'decimal' }); price.value = p.priceFrom ? (p.priceFrom / 100).toFixed(2) : '';
      var unit = options(el('select'), es ? { job: 'trabajo', hour: 'hora', visit: 'visita' } : { job: 'job', hour: 'hour', visit: 'visit' }); unit.value = p.priceUnit || 'job';
      var boxes = el('div', { class: 'opts' }, ...Object.keys(SVC).map(function (k) { var c = el('input', { type: 'checkbox', value: k }); c.checked = p.services.indexOf(k) >= 0; return el('label', null, c, ' ' + SVC[k]); }));
      var pm = el('div');
      root.appendChild(el('form', { class: 'card', onsubmit: function (ev) { ev.preventDefault();
          var svcs = [].slice.call(boxes.querySelectorAll('input:checked')).map(function (c) { return c.value; });
          api(Object.assign({ op: 'updateProfile', about: about.value, availability: avail.value, priceFrom: price.value, priceUnit: unit.value, services: svcs }, auth))
            .then(function () { pm.replaceChildren(note(T.savedOk)); }).catch(function (er) { pm.replaceChildren(note(er.message, 'err')); }); } },
        el('h3', { text: T.profile }), field(T.about, about), field(T.avail, avail), el('div', { class: 'two' }, field(T.priceFrom, price), field(T.unit, unit)),
        el('div', { class: 'field' }, el('span', { class: 'q', text: T.service }), boxes), el('button', { class: 'btn am', type: 'submit', text: T.save }), pm));
      // earnings
      root.appendChild(el('section', { class: 'card mk-earn' }, el('h3', { text: T.earn }),
        el('dl', null, el('dt', { text: T.gross }), el('dd', { text: money(e.gross, e.currency) }), el('dt', { text: T.commission }), el('dd', { text: money(e.commission, e.currency) }),
          el('dt', { text: T.net }), el('dd', { text: money(e.net, e.currency) }), el('dt', { text: T.paid }), el('dd', { text: money(e.paidOut, e.currency) })),
        p.payouts.length ? el('ul', null, ...p.payouts.map(function (x) { return el('li', { text: new Date(x.at).toLocaleDateString() + ' · ' + money(x.amount, x.currency) + (x.simulated ? ' (test)' : '') }); })) : null,
        p.stripeConnected && p.payoutsEnabled ? null : el('button', { class: 'btn ghost', type: 'button', text: T.connect, onclick: function (ev) {
          api(Object.assign({ op: 'connect' }, auth)).then(function (x) { location.href = x.redirect; }).catch(function (er) { ev.target.after(note(er.message, 'err')); }); } })));
      // bookings
      var jobs = el('section', { class: 'card' }, el('h3', { text: T.jobs }));
      if (!r.bookings.length) jobs.appendChild(note(T.noJobs));
      r.bookings.forEach(function (b) {
        var row = el('div', { class: 'mk-job' }, el('b', { text: (SVC[b.service] || b.service) + ' · ' + (T.st[b.status] || b.status) }),
          el('p', { text: b.what }), b.details ? el('p', { class: 'mk-meta', text: b.details }) : null,
          el('p', { class: 'mk-meta', text: [b.city, b.date, b.time, T.customer + ': ' + [b.customer.name, b.customer.phone, b.customer.email].filter(Boolean).join(' · ')].filter(Boolean).join(' · ') }),
          b.quote ? el('p', { text: T.price + ' ' + money(b.quote.amount, b.currency) + ' · ' + T.commission + ' ' + money(b.quote.commission, b.currency) + ' · ' + T.net + ' ' + money(b.quote.provider, b.currency) }) : null);
        var a = Object.assign({ bookingId: b.id }, auth);
        if (b.status === 'requested' && p.status === 'approved') {
          var pr = el('input', { inputmode: 'decimal', required: 'required' }), nt = el('input');
          row.appendChild(el('form', { class: 'mk-respond', onsubmit: function (ev) { ev.preventDefault(); api(Object.assign({ op: 'respond', accept: true, price: pr.value, note: nt.value }, a)).then(load).catch(function (er) { row.appendChild(note(er.message, 'err')); }); } },
            el('div', { class: 'two' }, field(T.price, pr), field(T.note, nt)),
            el('div', { class: 'row' }, el('button', { class: 'btn ghost', type: 'button', text: T.decline, onclick: function () { api(Object.assign({ op: 'respond', accept: false }, a)).then(load); } }), el('button', { class: 'btn am', type: 'submit', text: T.accept }))));
        }
        if (b.status === 'paid') row.appendChild(el('div', { class: 'row' }, el('button', { class: 'btn ghost', text: T.cancel, onclick: function () { if (confirm(T.confirmCancel)) api(Object.assign({ op: 'cancel' }, a)).then(load).catch(function (er) { row.appendChild(note(er.message, 'err')); }); } }),
          el('button', { class: 'btn am', text: T.complete, onclick: function () { api(Object.assign({ op: 'complete' }, a)).then(load).catch(function (er) { row.appendChild(note(er.message, 'err')); }); } })));
        row.appendChild(chat(b, a, 'provider', load));
        jobs.appendChild(row);
      });
      root.appendChild(jobs);
    }
    load();
  }

  ({ book: bookPage, booking: bookingPage, provider: providerPage })[root.getAttribute('data-page')]();
})();
