// Knook Hub "Find a pro nearby" (#/pros). A map search works for everyone with no setup; rated suggestions
// appear once the site has a Google Places key. Hommely doesn't check, endorse or get paid by these businesses,
// never books anything, and sends only the kind of work and the area.
import { T } from "./i18n.mjs";
import { TRADES, tradeFor, tradeLabel, areaOf, mapsSearchUrl } from "./lib/pros.mjs";

const W = {
  en: {
    title: "Find a pro nearby", lead: "Knook suggests local businesses for the job, best rated first. You choose and contact them yourself.",
    trade: "Kind of work", area: "Area", areaPh: "City or neighbourhood", areaHint: "Only the kind of work and this area are used for the search, never your records.",
    show: "Show rated pros", map: "Open map search", mapHint: "Opens Google Maps in a new tab.", searching: "Looking for rated pros…",
    notReady: "Rated suggestions aren't switched on yet. The map search works now.", none: "No businesses found. Try a nearby city or another kind of work.",
    reviews: "{n} reviews", noRating: "No rating yet", top: "Top rated", call: "Call", site: "Website", maps: "Google Maps", save: "Save to Who to call", saved: "Saved to Who to call.",
    source: "Ratings from Google Maps.", disclaimer: "Hommely doesn't check, endorse or get paid by these businesses, and doesn't book anything. Ask for a written quote, proof of licence and insurance where your area requires it, and check reviews yourself.",
    ovTitle: "Find a pro nearby", ovLead: "Rated local businesses for repairs and maintenance.", for: "For {x}",
  },
  es: {
    title: "Encontrar un profesional cerca", lead: "Knook sugiere negocios locales para el trabajo, primero los mejor calificados. Tú eliges y los contactas.",
    trade: "Tipo de trabajo", area: "Zona", areaPh: "Ciudad o barrio", areaHint: "Para buscar solo se usan el tipo de trabajo y esta zona, nunca tus registros.",
    show: "Ver profesionales calificados", map: "Abrir búsqueda en el mapa", mapHint: "Abre Google Maps en otra pestaña.", searching: "Buscando profesionales calificados…",
    notReady: "Las sugerencias con calificaciones todavía no están activadas. La búsqueda en el mapa ya funciona.", none: "No se encontraron negocios. Prueba una ciudad cercana u otro tipo de trabajo.",
    reviews: "{n} reseñas", noRating: "Sin calificación", top: "Mejor calificado", call: "Llamar", site: "Sitio web", maps: "Google Maps", save: "Guardar en A quién llamar", saved: "Guardado en A quién llamar.",
    source: "Calificaciones de Google Maps.", disclaimer: "Hommely no revisa, no recomienda y no recibe pagos de estos negocios, y no reserva nada. Pide una cotización por escrito, y prueba de licencia y seguro donde tu zona lo exija, y revisa las reseñas tú mismo.",
    ovTitle: "Encontrar un profesional cerca", ovLead: "Negocios locales calificados para reparaciones y mantenimiento.", for: "Para {x}",
  },
};
T.en.pros = W.en; T.es.pros = W.es;

export function findPros(x) {
  const { S, t, esc, icon, shell, head, chip, sel, api, toast, busy, render, go, save } = x;
  const V = () => S.vault;
  const stars = (r) => "★★★★★".slice(0, Math.round(r)) + "☆☆☆☆☆".slice(0, 5 - Math.round(r));
  function view(q) {
    const v = V(), item = v.item.find((i) => i.id === q?.get("item"));
    const st = S.pros && S.pros.key === (item?.id || "") ? S.pros : (S.pros = { key: item?.id || "", trade: item ? tradeFor(item) : "handyman", area: areaOf(v.property.find((p) => p.id === item?.propertyId) || v.property[0]), results: null, err: "" });
    const ready = !!S.status?.places;
    const opts = Object.keys(TRADES).map((k) => [k, tradeLabel(k, S.lang)]);
    const res = st.results;
    return shell("", `${item ? `<a class="crumb" href="#/item/${item.id}">← ${esc(item.name || "")}</a>` : ""}${head(t("pros.title"), t("pros.lead"))}
      <section class="card"><form data-form="pros" class="stack">
        ${item ? `<p class="muted">${t("pros.for", { x: esc(item.name || "") })}</p>` : ""}
        <div class="two"><label class="fld"><span>${t("pros.trade")}</span>${sel("trade", opts, st.trade, 'data-act-change="prosTrade"')}</label>
        <label class="fld"><span>${t("pros.area")}</span><input name="area" value="${esc(st.area)}" placeholder="${esc(t("pros.areaPh"))}" maxlength="80" required data-act-change="prosArea"></label></div>
        <p class="hint">${t("pros.areaHint")}</p>
        <div class="row">${ready ? `<button class="btn pri">${icon("search")} ${t("pros.show")}</button>` : ""}<a class="btn ${ready ? "ghost" : "pri"}" href="${esc(mapsSearchUrl(st.trade, st.area, S.lang))}" target="_blank" rel="noopener noreferrer" data-maps>${t("pros.map")}</a></div>
        ${ready ? `<p class="hint">${t("pros.mapHint")}</p>` : `<p class="hint">${t("pros.notReady")}</p>`}
      </form></section>
      ${st.err ? `<p class="err" role="alert">${esc(st.err)}</p>` : ""}
      ${res ? `<section class="card"><ul class="cards">${res.map((p, i) => `<li class="card pro">
          <div class="row between"><b>${esc(p.name)}</b>${p.top ? chip(t("pros.top"), "ok") : ""}</div>
          <p>${p.rating != null ? `<span class="stars" aria-label="${p.rating} / 5">${stars(p.rating)}</span> <b>${p.rating.toFixed(1)}</b> · ${t("pros.reviews", { n: p.count })}` : `<span class="muted">${t("pros.noRating")}</span>`}</p>
          ${p.address ? `<p class="muted">${esc(p.address)}</p>` : ""}
          <div class="row">${p.phone ? `<a class="btn ghost sm" href="tel:${esc(p.phone.replace(/[^\d+]/g, ""))}">${icon("phone")} ${t("pros.call")}</a>` : ""}${p.website ? `<a class="btn ghost sm" href="${esc(p.website)}" target="_blank" rel="noopener noreferrer nofollow">${t("pros.site")}</a>` : ""}${p.maps ? `<a class="btn ghost sm" href="${esc(p.maps)}" target="_blank" rel="noopener noreferrer">${t("pros.maps")}</a>` : ""}${item ? `<button class="link" data-act="prosSave" data-i="${i}">${t("pros.save")}</button>` : ""}</div>
        </li>`).join("") || `<li class="muted">${t("pros.none")}</li>`}</ul>
        <p class="hint">${t("pros.source")} ${t("pros.disclaimer")}</p></section>` : ""}`);
  }
  const FORM = {
    pros: async (fd) => {
      const st = S.pros; st.trade = String(fd.get("trade")); st.area = String(fd.get("area") || "").trim(); st.err = "";
      busy(t("pros.searching"));
      try { const r = await api("findPros", { trade: st.trade, area: st.area }); st.results = r.pros; }
      catch (e) { st.err = e.message; st.results = null; }
      finally { busy(false); }
      render();
    },
  };
  const upd = (el, k) => { if (!S.pros) return; S.pros[k] = el.value; const a = document.querySelector("a[data-maps]"); if (a) a.href = mapsSearchUrl(S.pros.trade, S.pros.area, S.lang); };
  const CHANGE = { prosTrade: (el) => upd(el, "trade"), prosArea: (el) => upd(el, "area") };
  const ACT = {
    // Saves the business name and its Google Maps link as the customer's own contact; ratings are not stored.
    prosSave: async (el) => {
      const it = V().item.find((i) => i.id === S.pros.key), p = S.pros.results?.[Number(el.dataset.i)];
      if (!it || !p) return;
      await save("item", { ...it, contacts: [...it.contacts, { label: tradeLabel(S.pros.trade, S.lang), name: p.name, url: p.maps, source: p.maps, note: "Google Maps" }] });
      toast(t("pros.saved")); go("#/item/" + it.id + "/call");
    },
  };
  return { view, FORM, CHANGE, ACT };
}
