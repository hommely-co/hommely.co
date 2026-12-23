# hommely.co

- `site/`: the public website, plain HTML. Edit pages here; design and content are unchanged from the drag-and-drop version.
- `netlify/functions/`: server code: Homfetti groups, and the digital shop (`shop-checkout.mjs`, `shop.mjs`).
- `netlify/lib/shop-catalog.mjs`: the one product catalog (SKUs, CAD prices, brand, page) for Hommely, Homfetti and Knook Hub.
- Paid ZIP files are NEVER committed here (this repository is public). They live in the private Netlify Blobs store `shop-files`, uploaded with `PUT /api/shop/file?name=...` and the admin key. Settings are listed at the top of `shop.mjs`.
- Secrets (Stripe keys, admin password hash, GA4 API secret) live ONLY in Netlify environment variables, never in this repository.

Deploys: every branch and pull request gets a private Deploy Preview. Production auto-publishing is stopped; a person publishes each production deploy in Netlify.
