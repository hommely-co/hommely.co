// Ratings for "Find a pro nearby", from Google Places API (New) Text Search, server-side so the key stays secret.
// Sends only the kind of work and the area. Results are passed straight to the customer and never stored
// (Google allows keeping only place IDs), and each one links to its Google Maps page as Google requires.
import { HttpError } from "./passport-store.mjs";
const key = () => process.env.PASSPORT_PLACES_KEY || "";
export const placesReady = () => !!key() || !!(process.env.HOMFETTI_MEMORY && globalThis.__passportFakePlaces);
const FIELDS = ["places.id", "places.displayName", "places.formattedAddress", "places.rating", "places.userRatingCount", "places.googleMapsUri", "places.websiteUri", "places.nationalPhoneNumber", "places.internationalPhoneNumber", "places.businessStatus"].join(",");
export async function searchPros(query, lang) {
  if (process.env.HOMFETTI_MEMORY && globalThis.__passportFakePlaces) return globalThis.__passportFakePlaces(query, lang);
  if (!key()) throw new HttpError(503, "Rated suggestions aren't set up yet.", "PLACES_NOT_CONFIGURED");
  const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key(), "x-goog-fieldmask": FIELDS },
    body: JSON.stringify({ textQuery: query, languageCode: lang === "es" ? "es" : "en", pageSize: 10 }),
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  if (!r || !r.ok) { console.error("passport places", r?.status || "network"); throw new HttpError(502, "The ratings service didn't answer. Try again.", "PLACES_FAILED"); }
  const j = await r.json();
  return (j.places || []).map((p) => ({ id: String(p.id || ""), name: String(p.displayName?.text || "").slice(0, 120), address: String(p.formattedAddress || "").slice(0, 200), rating: typeof p.rating === "number" ? p.rating : null, count: Number(p.userRatingCount) || 0, maps: /^https:\/\/(maps\.google\.com|www\.google\.com\/maps|maps\.app\.goo\.gl)/.test(p.googleMapsUri || "") ? p.googleMapsUri : "", website: /^https?:\/\//.test(p.websiteUri || "") ? String(p.websiteUri).slice(0, 300) : "", phone: String(p.internationalPhoneNumber || p.nationalPhoneNumber || "").replace(/[^\d+ ()-]/g, "").slice(0, 30), status: String(p.businessStatus || "") }));
}
