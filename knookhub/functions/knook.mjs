// Knook Hub matching: POST /api/knook with JSON { op, ... }.
// - op "request": a customer's request is saved, then Google Places finds the closest providers for that job.
// - op "job": public, minimal job details for a provider's invite link (no customer name or contact).
// - op "admin": the owner's list of requests with nearby providers (needs KNOOK_ADMIN_KEY).
// - op "invited": the owner marks a provider as invited.
// Environment variables (Netlify > Project configuration > Environment variables):
//   GOOGLE_PLACES_KEY  Google Maps Platform key with "Places API (New)" enabled
//   KNOOK_ADMIN_KEY    any long secret; you type it once on /admin
import { getStore } from "@netlify/blobs";
import { randomBytes } from "node:crypto";

export const config = { path: "/api/knook" };

export const SEARCH = {
  plumbing: "plumber", electrical: "electrician", painting: "house painter", handyman: "handyman",
  cleaning: "house cleaning service", organizing: "professional home organizer", seasonal: "home cleaning and yard services",
  pets: "dog sitter dog walker pet sitting", tutoring: "private tutor", seniors: "senior home care companion",
  installation: "appliance installation", other: "home services",
};
export const LABEL = {
  en: { plumbing: "plumbing", electrical: "electrical work", painting: "painting", handyman: "handyman work", cleaning: "house cleaning",
        organizing: "home organizing", seasonal: "seasonal help", pets: "pet care / dog sitting", tutoring: "tutoring", seniors: "senior help",
        installation: "an installation", other: "a home job" },
  es: { plumbing: "plomería", electrical: "electricidad", painting: "pintura", handyman: "arreglos", cleaning: "limpieza",
        organizing: "organización del hogar", seasonal: "ayuda de temporada", pets: "cuidado de mascotas", tutoring: "clases", seniors: "ayuda para adultos mayores",
        installation: "una instalación", other: "un trabajo en casa" },
};

const json = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
});
const str = (v, max) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
const id = () => { const a = "abcdefghjkmnpqrstuvwxyz23456789"; return [...randomBytes(10)].map((b) => a[b % a.length]).join(""); };

export function distanceKm(a, b) {
  if (!a || !b) return null;
  const R = 6371, r = (x) => (x * Math.PI) / 180;
  const dLat = r(b.latitude - a.latitude), dLng = r(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.latitude)) * Math.cos(r(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
}

const FIELDS = "places.id,places.displayName,places.formattedAddress,places.internationalPhoneNumber,places.nationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.googleMapsUri,places.location,places.businessStatus";
async function places(key, body, fetchImpl = fetch) {
  const r = await fetchImpl("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "content-type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELDS },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error("Places " + r.status + ": " + (await r.text()).slice(0, 200));
  return (await r.json()).places || [];
}

// Find the closest, best-rated open providers for this job (works in any country Google Maps covers).
export async function findProviders(job, key, fetchImpl = fetch) {
  const where = [job.area, job.city].filter(Boolean).join(", ");
  const [here] = await places(key, { textQuery: where, pageSize: 1 }, fetchImpl);
  const center = here?.location || null;
  const body = { textQuery: `${SEARCH[job.service] || SEARCH.other} near ${where}`, pageSize: 15, languageCode: job.lang === "es" ? "es" : "en" };
  if (center) body.locationBias = { circle: { center, radius: 25000 } };
  const found = await places(key, body, fetchImpl);
  return found
    .filter((p) => p.businessStatus !== "CLOSED_PERMANENTLY" && p.businessStatus !== "CLOSED_TEMPORARILY")
    .map((p) => ({
      placeId: p.id, name: p.displayName?.text || "", address: p.formattedAddress || "",
      phone: p.internationalPhoneNumber || p.nationalPhoneNumber || "", website: p.websiteUri || "", maps: p.googleMapsUri || "",
      rating: p.rating || null, reviews: p.userRatingCount || 0, km: distanceKm(center, p.location), invited: null,
    }))
    // closest first; among similar distances (within 2 km) the better-rated one wins
    .sort((a, b) => (Math.round((a.km ?? 999) / 2) - Math.round((b.km ?? 999) / 2)) || ((b.rating || 0) - (a.rating || 0)) || (b.reviews - a.reviews))
    .slice(0, 8);
}

export function publicJob(j) {
  return { id: j.id, service: j.service, label: (LABEL[j.lang] || LABEL.en)[j.service] || j.service, what: j.what, city: j.city, date: j.date, time: j.time, lang: j.lang, createdAt: j.createdAt };
}

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "Use POST." });
  let b;
  try { const t = await req.text(); if (t.length > 20000) return json(413, { error: "Too long." }); b = JSON.parse(t || "{}"); }
  catch { return json(400, { error: "Bad request." }); }
  const s = getStore({ name: "knook", consistency: "strong" });
  const admin = () => process.env.KNOOK_ADMIN_KEY && b.key === process.env.KNOOK_ADMIN_KEY;
  try {
    if (b.op === "request") {
      if (b["bot-field"]) return json(200, { ok: true });
      const job = {
        id: id(), createdAt: Date.now(), lang: b.language === "es" ? "es" : "en",
        service: SEARCH[b.service] ? b.service : "other", what: str(b.what, 200), details: str(b.details, 1500),
        city: str(b.city, 80), area: str(b.postal_or_area, 80), date: str(b.date, 10), time: str(b.time, 20),
        name: str(b.name, 80), phone: str(b.phone, 40), email: str(b.email, 120), contactBy: str(b.contact_by, 20),
        providers: [], searchNote: "",
      };
      if (!job.city) return json(400, { error: "Missing city." });
      if (process.env.GOOGLE_PLACES_KEY) {
        try { job.providers = await findProviders(job, process.env.GOOGLE_PLACES_KEY); job.searchNote = job.providers.length ? "" : "No providers found nearby."; }
        catch (e) { job.searchNote = "Search failed: " + e.message; }
      } else job.searchNote = "Add GOOGLE_PLACES_KEY in Netlify to search for providers automatically.";
      await s.setJSON("job/" + job.id, job);
      return json(200, { ok: true, jobId: job.id });
    }
    if (b.op === "job") {
      const j = typeof b.jobId === "string" && /^[a-z0-9]{10}$/.test(b.jobId) ? await s.get("job/" + b.jobId, { type: "json" }) : null;
      return j ? json(200, { job: publicJob(j) }) : json(404, { error: "This job is no longer available." });
    }
    if (b.op === "admin") {
      if (!admin()) return json(403, { error: "Wrong admin key." });
      const { blobs } = await s.list({ prefix: "job/" });
      const jobs = (await Promise.all(blobs.map((x) => s.get(x.key, { type: "json" })))).filter(Boolean).sort((a, c) => c.createdAt - a.createdAt).slice(0, 100);
      return json(200, { jobs, placesReady: !!process.env.GOOGLE_PLACES_KEY });
    }
    if (b.op === "invited" || b.op === "research") {
      if (!admin()) return json(403, { error: "Wrong admin key." });
      const j = await s.get("job/" + b.jobId, { type: "json" });
      if (!j) return json(404, { error: "Job not found." });
      if (b.op === "invited") { const p = j.providers[b.index]; if (p) p.invited = Date.now(); }
      else if (process.env.GOOGLE_PLACES_KEY) { j.providers = await findProviders(j, process.env.GOOGLE_PLACES_KEY); j.searchNote = j.providers.length ? "" : "No providers found nearby."; }
      await s.setJSON("job/" + j.id, j);
      return json(200, { job: j });
    }
    return json(400, { error: "Unknown request." });
  } catch (e) {
    console.error("knook", e);
    return json(500, { error: "Something went wrong. Please try again." });
  }
};
