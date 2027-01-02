# Home Passport (hommely.co/passport)

Private records for belongings, purchases, properties and insurance, with **Knook Hub** as the action panel on every item (find receipt, protection, maintenance, who to call, prepare claim, repair or replace). Spanish at `/pasaporte` or the language button.

## Where the code is

| Part | Files |
|---|---|
| App (static, no build) | `site/passport/index.html`, `app.js`, `i18n.mjs`, `passport.css`, `img/` (Knook Hub birds) |
| Shared logic (browser + server) | `site/passport/lib/model.mjs` (records, duplicates, time zones, reminders, maintenance), `claim.mjs` (claim package), `pdf.mjs`, `zip.mjs`, `match.mjs` (email receipt matching), `errors.mjs` |
| API | `netlify/functions/passport.mjs` (`/api/passport`), `passport-file.mjs` (`/api/passport-file`), `passport-oauth.mjs` (`/api/passport-oauth/callback`), `passport-reminders.mjs` (scheduled every 15 min) |
| Server libraries | `netlify/lib/passport-store.mjs` (encryption, ownership, links), `passport-api.mjs`, `passport-files.mjs`, `passport-ai.mjs`, `passport-mail.mjs`, `passport-notify.mjs`, `passport-scheduler.mjs` |
| Tests | `scripts/passport-test.mjs` (in `npm test`), `scripts/passport-e2e.mjs` + `scripts/passport-dev.mjs` (browser walk-through) |

Sign-in is the existing Hommely emailed-code account (the same one as Homfetti and the Move-In Kit). Storage is Netlify Blobs store `passport` on the hommely.co site.

## Settings the site owner adds (Netlify → hommely.co site → Project configuration → Environment variables)

### Required before real documents: vault key
`PASSPORT_VAULT_KEY`: 32 random bytes, as 64 hex characters. Make one with `openssl rand -hex 32`. Mark it secret, all deploy contexts. Without it Passport refuses to save anything. **Keep a copy somewhere safe: losing it makes every saved document unreadable.** Don't change it once people have data.

### Reading receipts and documents (AI)
Uses the same Netlify AI Gateway as the Homfetti story writer (`ANTHROPIC_API_KEY`/`ANTHROPIC_BASE_URL` or `NETLIFY_AI_GATEWAY_*`, set by Netlify when AI Gateway is on). Optional: `PASSPORT_AI_MODEL` (default `claude-sonnet-5-6`), `PASSPORT_AI_DAILY` (per-account reads per day, default 60), `PASSPORT_AI=off` to switch it off. Without it, people type details themselves.

### Reminder emails
Uses Resend like Homfetti: `RESEND_API_KEY`, and `PASSPORT_FROM` (e.g. `Hommely <passport@hommely.co>`) on a domain verified in Resend. Until the domain is verified, Resend only delivers to the account owner's address. Reminders still show in the app either way.

### Email check and "Find where I bought it"
Customers open **Email check** (`/passport/#/email`). It finds receipts, warranty and protection-plan emails, claim and repair updates (including card benefit claims) and purchases paid by card, and lists them for the customer to save or dismiss. It reads only; it never sends, changes or deletes email.
- **Email files work today with no setup**: customers add a saved email (.eml) and it is read the same way. The file stays encrypted until they save or dismiss the finding.
- **Outlook first**: personal Outlook, Hotmail and Live accounts can approve `Mail.Read` themselves, so it can open to customers right after the steps below. Some work or school accounts need their IT admin's approval; Microsoft also asks multi-tenant apps to complete free publisher verification (a Microsoft Partner Network ID) to avoid an "unverified" warning there.
- **Gmail second**: reading Gmail is a restricted scope. While the app is in "Testing", only up to 100 test users you add can connect, and their connection expires after 7 days. To open it to everyone, Google requires app verification plus a yearly CASA security assessment by an approved lab, which has a cost each year.

### Knook "Find a pro nearby" (rated local businesses)
From an item's Who to call or Repair panels, or `/passport/#/pros`. The map search button works with no setup (it opens Google Maps in a new tab). Rated suggestions need a Google Places key:
1. Google Cloud Console → a project with billing on → APIs & Services → enable **Places API (New)**.
2. Credentials → Create API key → restrict it to **Places API (New)** only (API restrictions). It's used only from the server, so no website restriction is needed.
3. In Netlify: `PASSPORT_PLACES_KEY` = the key. Optional `PASSPORT_PLACES_DAILY` = most searches per day for everyone together (default 100); each customer also has 20 a day.
4. Set a budget alert in Google Cloud Billing.
Cost: a search that includes ratings is billed at Google's Text Search Enterprise rate (check the current price on Google's pricing page); Google gives a monthly free allowance per SKU. Rules followed: only the kind of work and the area are sent; results are not stored (only the customer's own "Save to Who to call" keeps a business name and its Google Maps link, not its rating); each result links to its Google Maps page and says "Ratings from Google Maps".

### Gmail
1. Google Cloud Console → create a project → APIs & Services → enable **Gmail API**.
2. OAuth consent screen: External; app name Home Passport; add scope `https://www.googleapis.com/auth/gmail.readonly`; add test users while in testing. Publishing to everyone requires Google's restricted-scope verification (security assessment) because Gmail read access is a restricted scope.
3. Credentials → Create OAuth client ID → Web application. Authorized redirect URI: `https://hommely.co/api/passport-oauth/callback` (add a preview's URL too if you test there, or set `PASSPORT_OAUTH_ORIGIN=https://hommely.co`).
4. In Netlify: `PASSPORT_GOOGLE_CLIENT_ID`, `PASSPORT_GOOGLE_CLIENT_SECRET`.

### Outlook (start here)
1. portal.azure.com (sign in with a free Microsoft account) → Microsoft Entra ID → App registrations → New registration. Name: Home Passport. → Microsoft Entra ID → App registrations → New registration. Supported accounts: "Any Entra ID tenant + personal Microsoft accounts". Redirect URI (Web): `https://hommely.co/api/passport-oauth/callback`.
2. API permissions → Microsoft Graph → Delegated: `Mail.Read`, `offline_access`.
3. Certificates & secrets → New client secret.
4. In Netlify: `PASSPORT_MS_CLIENT_ID`, `PASSPORT_MS_CLIENT_SECRET`.

Until a provider's two values are set, the app shows that provider as unavailable.

## Local preview
`PASSPORT_DEV_FAKE_AI=1 node scripts/passport-dev.mjs` then open http://localhost:8787/passport/. Everything is in memory; sign-in codes print in the terminal. The fake reader returns a clearly synthetic receipt. `node scripts/passport-e2e.mjs` walks the full flow in Chromium (desktop English, phone Spanish).
