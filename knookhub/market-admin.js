// /admin: marketplace dashboard (real data only), provider approvals, bookings, refunds and simulated payouts.
// Uses the same admin key the requests list already stores on this device.
(function () {
  var root = document.getElementById('market-admin'); if (!root) return;
  function key() { try { return localStorage.getItem('knookAdmin') || ''; } catch (e) { return ''; } }
  function el(t, a) { var e = document.createElement(t); if (a) for (var k in a) { if (k === 'text') e.textContent = a[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), a[k]); else e.setAttribute(k, a[k]); }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); } return e; }
  function api(b) { b.key = key(); return fetch('/api/market', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })
    .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Error'); return j; }); }); }
  function money(c, cur) { try { return new Intl.NumberFormat('en-CA', { style: 'currency', currency: cur || 'CAD' }).format((c || 0) / 100); } catch (e) { return ((c || 0) / 100).toFixed(2); } }
  function tile(label, value) { return el('div', { class: 'mt' }, el('small', { text: label }), el('b', { text: value })); }
  function portalLink(p, token) { return location.origin + (p.lang === 'es' ? '/es/proveedor' : '/provider') + '?p=' + p.id + '&t=' + encodeURIComponent(token); }

  var style = el('style', { text: '.mt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-top:10px}.mt{background:#fff;border:1px solid #e8dfcf;border-radius:14px;padding:10px 12px}.mt small{display:block;color:#5d6b6a}.mt b{font-size:1.3rem}.mk-row{display:grid;grid-template-columns:1fr auto;gap:10px;border-top:1px dashed #e8dfcf;padding:10px 0;align-items:center}.mk-row .acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.mk-row button{font-family:inherit;font-weight:600;font-size:.85rem;padding:7px 12px;border-radius:999px;border:2px solid #1C6B62;background:#fff;color:#1C6B62;cursor:pointer}' });
  document.head.appendChild(style);

  function load() {
    if (!key()) return;
    Promise.all([api({ op: 'adminMetrics' }), api({ op: 'adminProviders' }), api({ op: 'adminBookings' })]).then(function (r) { render(r[0], r[1].providers, r[2].bookings); })
      .catch(function (e) { root.replaceChildren(el('div', { class: 'note', text: 'Marketplace: ' + e.message })); });
  }
  function render(m, provs, books) {
    root.replaceChildren(el('h1', { text: 'Marketplace', style: 'margin-top:32px' }));
    var pm = { off: 'Test payments only (no Stripe key)', test: 'Stripe TEST mode (no real money)', live: 'LIVE payments (real money)', blocked: 'Live Stripe key found but not approved: payments stay in test mode' }[m.paymentsMode];
    root.appendChild(el('div', { class: 'note', text: 'Payments: ' + pm + (m.testMoney ? ' · Amounts below include test payments, not real revenue.' : '') }));
    var mo = m.money;
    root.appendChild(el('div', { class: 'mt-grid' },
      tile('Website visits', m.visits == null ? 'Not connected' : String(m.visits)), tile('Customers', String(m.customerRegistrations)),
      tile('Provider sign-ups', String(m.providerRegistrations)), tile('Active providers', String(m.activeProviders)), tile('Waiting approval', String(m.pendingProviders)),
      tile('Quote requests', String(m.quoteRequests)), tile('Booking requests', String(m.bookingRequests)), tile('Confirmed', String(m.confirmedBookings)),
      tile('Completed', String(m.completedBookings)), tile('Refunded', String(m.refunded)),
      tile('Gross transaction volume', money(mo.gross)), tile('Commission booked', money(mo.commission)), tile('Refunds', money(mo.refunds)),
      tile('Net marketplace revenue', money(mo.net)), tile('Booking → paid', m.conversion == null ? '–' : m.conversion + '%')));
    var by = function (title, obj) { var keys = Object.keys(obj); return keys.length ? el('p', { text: title + ': ' + keys.map(function (k) { return k + ' ' + money(obj[k].net, obj[k].currency) + ' net (' + obj[k].bookings + ')'; }).join(' · ') }) : null; };
    root.append(by('By country', m.byCountry) || '', by('By service', m.byService) || '');
    root.appendChild(el('p', { class: 'note', text: 'Commission: ' + Math.round(m.commission.default * 100) + '% default (change in functions/lib/market-config.mjs).' }));

    var ps = el('section', { class: 'job' }, el('h2', { text: 'Providers (' + provs.length + ')' }));
    provs.forEach(function (p) {
      var acts = el('div', { class: 'acts' }), msg = el('small');
      var act = function (status, newLink) { return function () { api({ op: 'adminSetProvider', providerId: p.id, status: status, newLink: !!newLink }).then(function (r) {
        if (r.token) { var link = portalLink(p, r.token); navigator.clipboard && navigator.clipboard.writeText(link); msg.textContent = ' · New portal link copied: ' + link; } else load(); }).catch(function (e) { alert(e.message); }); }; };
      if (p.status !== 'approved') acts.appendChild(el('button', { text: 'Approve', onclick: act('approved') }));
      if (p.status === 'approved') acts.appendChild(el('button', { text: 'Pause', onclick: act('suspended') }));
      acts.appendChild(el('button', { text: 'New portal link', onclick: act(p.status, true) }));
      if (p.phone) acts.appendChild(el('a', { class: 'btn ghost', href: 'https://wa.me/' + p.phone.replace(/[^0-9]/g, ''), target: '_blank', rel: 'noopener', text: 'WhatsApp' }));
      ps.appendChild(el('div', { class: 'mk-row' }, el('div', null, el('b', { text: p.name + ' · ' + p.status }), el('br'),
        el('small', { text: [p.city, p.country, p.services.join(', '), p.phone, p.email, p.years ? p.years + ' yrs' : '', 'insurance: ' + (p.insurance || '?'), p.reviews.length ? p.reviews.length + ' reviews' : ''].filter(Boolean).join(' · ') }),
        p.about ? el('div', { text: p.about }) : null, msg), acts));
    });
    root.appendChild(ps);

    var bs = el('section', { class: 'job' }, el('h2', { text: 'Bookings (' + books.length + ')' }));
    books.forEach(function (b) {
      var acts = el('div', { class: 'acts' });
      if (['requested', 'accepted', 'paid'].indexOf(b.status) >= 0) acts.appendChild(el('button', { text: b.status === 'paid' ? 'Cancel + full refund' : 'Cancel', onclick: function () {
        if (confirm('Cancel booking ' + b.id + (b.status === 'paid' ? ' and refund ' + money(b.quote.amount, b.currency) : '') + '?')) api({ op: 'adminCancel', bookingId: b.id }).then(load).catch(function (e) { alert(e.message); }); } }));
      if (b.status === 'completed' && b.payment.mode === 'test' && b.history && b.payment) acts.appendChild(el('button', { text: 'Simulate payout', onclick: function () { api({ op: 'adminPayout', bookingId: b.id }).then(load).catch(function (e) { alert(e.message); }); } }));
      bs.appendChild(el('div', { class: 'mk-row' }, el('div', null,
        el('b', { text: b.service + ' · ' + b.providerName + ' · ' + b.status }), el('br'),
        el('small', { text: [new Date(b.createdAt).toLocaleString(), b.city, b.customer.name, b.customer.phone, b.quote ? money(b.quote.amount, b.currency) + ' (commission ' + money(b.quote.commission, b.currency) + ')' : 'no price yet', 'payment: ' + b.payment.mode + '/' + b.payment.status].filter(Boolean).join(' · ') })), acts));
    });
    root.appendChild(bs);
  }
  load();
  document.getElementById('go') && document.getElementById('go').addEventListener('click', function () { setTimeout(load, 300); });
})();
