// Knook Hub "Find a pro nearby": suggests local businesses for a kind of work, ranked by their public rating.
// Only the kind of work and the area are ever sent to the ratings service, never the customer's records.
// Hommely doesn't list, check, rank for money or book these businesses; the customer contacts them directly.
export const TRADES = {
  appliance: { en: "appliance repair", es: "reparación de electrodomésticos" },
  electronics: { en: "electronics repair", es: "reparación de electrónicos" },
  computer: { en: "computer repair", es: "reparación de computadoras" },
  phone: { en: "phone repair", es: "reparación de celulares" },
  plumber: { en: "plumber", es: "plomero" },
  electrician: { en: "electrician", es: "electricista" },
  hvac: { en: "heating and air conditioning", es: "calefacción y aire acondicionado" },
  roofer: { en: "roofer", es: "techador" },
  handyman: { en: "handyman", es: "maestro de obra" },
  furniture: { en: "furniture repair", es: "reparación de muebles" },
  upholstery: { en: "upholstery", es: "tapicería" },
  flooring: { en: "flooring", es: "pisos" },
  painter: { en: "painter", es: "pintor" },
  locksmith: { en: "locksmith", es: "cerrajero" },
  pest: { en: "pest control", es: "control de plagas" },
  cleaning: { en: "house cleaning", es: "limpieza de casas" },
  landscaping: { en: "landscaping", es: "jardinería" },
  bicycle: { en: "bicycle repair", es: "taller de bicicletas" },
  auto: { en: "auto repair", es: "taller mecánico" },
  jeweller: { en: "jewellery repair", es: "joyería reparaciones" },
  tailor: { en: "tailor", es: "sastre" },
  framing: { en: "art framing", es: "enmarcado" },
};
const BY_CATEGORY = { appliance: "appliance", small_appliance: "appliance", electronics: "electronics", computer: "computer", phone: "phone", furniture: "furniture", finish: "handyman", jewellery: "jeweller", bicycle: "bicycle", vehicle: "auto", tool: "handyman", clothing: "tailor", art: "framing", outdoor: "landscaping" };
export const tradeFor = (item) => BY_CATEGORY[item?.category] || "handyman";
export const tradeLabel = (k, lang) => (TRADES[k] || TRADES.handyman)[lang === "es" ? "es" : "en"];
// The area from the property record: city and country only, never a street address.
export const areaOf = (prop) => [prop?.city, prop?.country].map((s) => String(s || "").trim()).filter(Boolean).join(", ");
export const cleanArea = (s) => String(s || "").replace(/[<>{}\[\]"\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
// A map search anyone can open, with no key and nothing sent through Hommely.
export const mapsSearchUrl = (trade, area, lang) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${tradeLabel(trade, lang)} ${lang === "es" ? "cerca de" : "near"} ${area}`.trim());

// Ranking: a few 5-star reviews shouldn't beat hundreds of 4.7s. Each rating is pulled toward a typical 4.0
// as if it had 10 more reviews, then sorted. Businesses without ratings go last; closed ones are dropped.
export function rank(places) {
  const out = places.filter((p) => p && p.name && p.status !== "CLOSED_PERMANENTLY").map((p) => {
    const n = Number(p.count) || 0, r = Number(p.rating) || 0;
    return { ...p, score: n && r ? (r * n + 4.0 * 10) / (n + 10) : 0, top: r >= 4.5 && n >= 25 };
  });
  return out.sort((a, b) => b.score - a.score || (b.count || 0) - (a.count || 0)).slice(0, 10);
}
