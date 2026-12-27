// Knook Hub marketplace settings: countries, currencies, languages, commission and payment eligibility.
// Change these values here (one place). Nothing in this file turns on real charges by itself:
// real payments also need STRIPE_SECRET_KEY in Netlify and, for a live key, KNOOK_PAYMENTS_LIVE=approved.

export const SERVICES = ["plumbing", "electrical", "painting", "handyman", "cleaning", "organizing",
  "seasonal", "pets", "tutoring", "seniors", "installation", "other"];

// launched: customers can book there. payments: card payments may run there (after the owner turns them on).
// Do not set launched: true until active providers, payment processing and local rules have been checked.
export const COUNTRIES = {
  CA: { name: "Canada", currency: "CAD", languages: ["en", "fr", "es"], launched: true, payments: true,
        note: "Stripe Connect supports Canadian platforms and providers. Sales tax (GST/HST/QST) on the commission: confirm with an accountant." },
  US: { name: "United States", currency: "USD", languages: ["en", "es"], launched: false, payments: true,
        note: "Stripe Connect available. State tax and contractor licensing rules not yet checked." },
  CO: { name: "Colombia", currency: "COP", languages: ["es"], launched: false, payments: false,
        note: "Card payouts to Colombian providers not yet verified with a payment provider." },
};
export const DEFAULT_COUNTRY = "CA";

// Marketplace commission (share of the job price kept by Knook Hub). 15% for testing.
export const COMMISSION = {
  default: 0.15,
  byCountry: { CA: 0.15, US: 0.15, CO: 0.15 },
  byCategory: {},            // e.g. { tutoring: 0.10 }
  byCountryCategory: {},     // e.g. { CA: { pets: 0.12 } }
};

// Customer cancellation: full refund when cancelled at least this many hours before the booked date.
export const CANCEL_FULL_REFUND_HOURS = 24;

// Smallest currency unit per currency (COP has no cents in practice but Stripe uses 2 decimals for it).
export const MINOR_UNITS = { CAD: 100, USD: 100, COP: 100 };
