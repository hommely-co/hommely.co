# Knook Hub marketplace (development branch `knook-marketplace-dev`)

## What existed before this branch (audit, Dec 27, 2026)

- **Works:** the free quote form (`/request`, `/es/request`) and the provider application form (`/pros`, `/es/pros`). Both are Netlify Forms.
- **In the repo but not live:** `functions/knook.mjs` (saves quote requests and finds nearby businesses through Google Places) and the `/admin` request list. The live site, hommelyhub.com (Netlify project `dapper-cucurucho-70537e`), is a hand-uploaded copy from Dec 20 with **no functions deployed**, and it is **not linked to GitHub**. So `/admin` and the matcher don't run in production.
- **Missing:** customer or provider accounts, provider profiles, search, bookings, payments, commission, refunds, reviews and a revenue dashboard. The site could collect leads but not take a paid booking.

## What this branch adds (nothing existing removed or redesigned)

| Page | Who | What |
|---|---|---|
| `/book`, `/es/reservar` | Customers | Search approved providers by service, city and max price; see prices, availability and verified reviews; send a booking request |
| `/booking`, `/es/reserva` | Customer (private link) | Status, provider's price, pay, cancel (refund rules), messages, review after completion; "My bookings on this phone" |
| `/provider`, `/es/proveedor` | Provider (private link) | Edit profile, services, price and availability; accept with a price or decline; complete; cancel; messages; earnings, commission and payouts; set up Stripe payouts |
| `/admin` (new section under the existing list) | Owner | Real-data dashboard; approve, pause or re-link providers; all bookings; cancel and refund; simulated payouts in test mode |

- **Applications:** the provider form still submits to Netlify Forms as before. It also creates a pending marketplace profile, and the thank-you page shows the provider's private portal link.
- **Backend:** `functions/market.mjs` (`/api/market`, plus `/api/market/stripe` for webhooks), with its logic in `functions/lib/`. Data is stored in the same Netlify Blobs store (`knook`): `prov/…` and `book/…`.
- **Sign-in:** customers and providers use private links. Each link holds a 32-byte random token, and only its SHA-256 hash is stored. Customer contact details are shown to the provider only after the provider accepts. There are no passwords and no email sending yet (see dependencies).
- **Lifecycle:** requested → accepted (with price) / declined → paid → completed. A booking can also go to cancelled or refunded. Reviews are allowed only after a completed booking, one per booking.
- **Commission:** 15% by default. It can be set per country, per category or per country + category in `functions/lib/market-config.mjs`. Amounts are in cents. The rate is fixed on the booking when the provider sets the price.
- **Refunds:** cancelling before payment is free. If the customer cancels a paid booking 24+ hours before the date, they get a full refund. Cancelling later goes through the provider or Knook Hub. If the provider or admin cancels, the customer gets a full refund. Refunded bookings keep no commission.
- **Countries:** Canada is launched (CAD). The US (USD) and Colombia (COP) are set up but closed. Search returns only approved providers in launched countries, so the site never claims coverage where nobody is active.

## Payments: how money moves (no informal escrow)

- **No Stripe key (default):** "test payments". The booking is marked paid with a `test_…` reference and no money moves. The admin dashboard warns that its amounts include test payments.
- **`STRIPE_SECRET_KEY=sk_test_…`:** Stripe Connect test mode with destination charges.
  - The customer pays by Stripe Checkout.
  - The commission is the `application_fee_amount`.
  - The provider's share goes to their own Stripe Express account.
  - Refunds reverse the transfer and the fee.
  - Knook Hub never holds provider money outside Stripe.
- **A live key (`sk_live_…`):** **blocked** unless `KNOOK_PAYMENTS_LIVE=approved` is also set. Only the owner should set that.
- **Webhook:** `STRIPE_WEBHOOK_SECRET` signs events to `https://hommelyhub.com/api/market/stripe`. The handled events are `checkout.session.completed` and `account.updated`.

## Tests

- `node --test knookhub/tests/market.test.mjs` runs 10 test groups covering all 10 required flows plus Stripe safety, application fee and webhook signature. **All pass.**
- An end-to-end browser run (provider applies → admin approves → customer searches and books → provider accepts at $180 → test payment → message → completed → simulated payout → review → dashboard shows $180 GMV and $27 net) passed 17/17 at desktop and phone widths, with no JavaScript errors.

## Owner approvals and dependencies (not done; need you)

1. **Netlify preview:** link the Netlify project `dapper-cucurucho-70537e` to GitHub `hommely-co/hommely.co` with base directory `knookhub` (Netlify → Project configuration → Build & deploy → Link repository). Pull requests then get deploy previews.
   - Before linking, turn on **Lock publishing** so `main` doesn't replace the live hand-uploaded site until you approve.
2. **Environment variables (Netlify):** `KNOOK_ADMIN_KEY` (required for `/admin`). `GOOGLE_PLACES_KEY` is optional and existing.
3. **Stripe (for card test payments):** create or open the Stripe account and turn on Connect (Express). Add `STRIPE_SECRET_KEY` (test) and `STRIPE_WEBHOOK_SECRET`.
4. **Real charges:** a live key plus `KNOOK_PAYMENTS_LIVE=approved`. This needs your written approval first.
5. **Legal and tax (before real charges):** an accountant should confirm GST/HST on the commission. A lawyer should confirm the terms (marketplace role, independent providers, cancellation and refund policy) and the privacy policy.
6. **Email or WhatsApp notifications:** there's no sending service yet (and none was bought). Private links are shown on screen and can be sent from `/admin` over WhatsApp. Customer accounts with password or email sign-in need an email service (for example Netlify Identity or a transactional email provider). That's a later step and needs approval.
7. **Identity verification:** the admin approves providers by hand. Stripe's onboarding verifies identity and bank details before payouts.
8. **Visits on the dashboard:** shows "Not connected" until an analytics source is chosen.
9. **More countries:** set `launched: true` in `market-config.mjs` only after providers, payment support and local rules are verified.
