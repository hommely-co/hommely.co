# hommely.co

- `site/`: the public website, plain HTML. Edit pages here; design and content are unchanged from the drag-and-drop version.
- `site/hm-season.js`: the seasonal parts of the pages (home picks, gift strips, colours), switched by date. The top message bar has its own dates in each page's `campaign()`.
- `site/hm-friend.js`: the one character on each page. It sits in its own strip under the page header, never floating over content.
- `netlify/functions/`: server code (Stripe checkout, webhooks, downloads, Knook Hub quotes, admin). Added in Phase 1.
- Secrets (Stripe keys, admin password hash, GA4 API secret) live ONLY in Netlify environment variables, never in this repository.

Deploys: every branch and pull request gets a private Deploy Preview. Production auto-publishing is stopped; a person publishes each production deploy in Netlify.
