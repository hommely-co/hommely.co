# Hommely.co: navigation and sitemap plan

Hommely.co is the parent platform for Hommely's own **Tools & Solutions** and its two apps, **Homfetti** and **Knook Hub**. The old shop and magazine pages stay online at their existing URLs as secondary content. Nothing is deleted or redirected.

## Navigation

**Main menu (every page)**

| English | Español | Goes to |
|---|---|---|
| Home | Inicio | `/` · `/es` |
| Tools & Solutions | Herramientas y soluciones | `/#hw-products` · `/es#hw-products` (a product page each once they open) |
| Homfetti (with Pip) | Homfetti | `/homfetti/` (the app) |
| Knook Hub (with Nook) | Knook Hub | `https://hommelyhub.com/en/` · `/es/` (the app, a separate site) |
| About | Sobre Hommely | `/about` · `/es#hw-about` |

- No "Shop All", "Magazine" or gift guides in the main menu.
- A **Menu** button replaces the links whenever they would wrap or touch the logo, in any language or width.
- **Footer (every page):** About · **The Hommely Magazine** (`/guides`) / **Revista Hommely** (`/es/for-home`) · Contact · Privacy, Terms, Returns.
- **Language:** the English/Español link at the top switches between matching pages.

## Homepage order (EN `/`, ES `/es`)

1. Hommely welcome: Spark, Pip, Flit and Nook as animated guides.
2. **Tools & Solutions**: "Less to figure out. More life to enjoy.": Move-In Kit / Estrena tu Casa, Home Passport, Hommely Abroad. All are marked *In development*, and there's a "Notify me" form but no purchase buttons.
3. **Discover & Do** / **Descubre cómo haces más**: Homfetti and Knook Hub, one card each, linking out to each app.
4. **About Hommely**: company, location, support phone, contact, policies, languages.
5. **Helpful home guides**: a small row of guide links with the affiliate note.

On the homepage only, the old shopping blocks, the product recommendations, the holiday banner, the magazine issue strip and the "Shop from" store picker are hidden. They're still in the code and still on other pages.

## Sitemap (`/sitemap.xml`, 59 URLs, all kept)

**Core:** `/`, `/es`, `/about`, `/contact`, `/policies`, `/homfetti/` (added; it was missing).
Knook Hub has its own sitemap on hommelyhub.com.

**Home guides** (secondary, reached from `/guides` and the footer): `/guides`, `/clever-kitchen`, `/organize-everything`, `/small-kitchen-organization`, `/fridge-organization-reset`, `/kitchen-gadgets-worth-buying`, `/cozy-home`, `/everyday-problem-solvers`, `/home-but-smarter`, `/smart-home-starter-kit`, `/room-to-wow`, `/living-room`, `/cozy-winter-living-room`, `/cozy-bedrooms`, `/bathroom`, `/desk-setup`, `/home-office-upgrades-under-100`, `/home-smarts-life-hacks`, `/for-home`, `/winter-proof-your-home`, `/canadian-winter-essentials`, `/how-to-stop-a-draft-under-a-door`, `/slow-canadian-winter`, `/winter-pet-essentials`, `/dry-winter-skin`, `/is-a-candle-warmer-lamp-worth-it`, `/best-heated-blanket-canada`, `/ninja-5-qt-vs-6-5-qt`, `/dyson`.

**Seasonal and gift guides** (kept at their URLs, not promoted): `/for-her`, `/for-him`, `/christmas-gifts`, `/stocking-stuffers-under-25`, `/gifts-for-him`, `/gifts-for-her-under-50`, `/gifts-under-50-canada`, `/last-minute-gifts-for-her`, `/secret-santa-gifts-under-30`, `/declutter-before-the-holidays`, `/black-friday-without-regret`, `/boxing-day`, `/christmas-meals`, `/new-years-celebration-ideas`, `/love-found`.

**Old shop** (kept, not in any menu): `/shop`, `/hommely-shop`, `/quiz`.

**Spanish:** `/es/for-home`, `/es/room-to-wow`, `/es/for-her`, `/es/for-him`, `/es/shop`, `/es/christmas-gifts`.

**To add when they open:** one page each for the Move-In Kit, Home Passport and Hommely Abroad (EN and ES), replacing the `#hw-products` menu link.

## SEO rules

- Every existing URL, canonical tag and sitemap entry stays. `_redirects` is unchanged (it only holds old-domain redirects).
- A 301 redirect is used only when content genuinely moves or is merged. Magazine pages are never redirected to the homepage.
- A page is removed only after checking its traffic, backlinks and relevance, and only with the owner's approval.

## Where Amazon products go from now on

They appear only in context, never as a catalogue on Hommely.co:

- **Homfetti:** gift-exchange wish lists and gift suggestions (Secret Santa).
- **Move-In Kit:** packing supplies for the belongings a person lists, with verified product links and codes.
- **Knook Hub:** only optional products that are genuinely relevant to a job. Never a shop.

Old products are not moved over automatically. Every Amazon link says the purchase is made on Amazon, which handles payment, shipping and returns. Purchases made directly through Hommely (Tools & Solutions, and fees on Knook Hub) are labelled separately.

## Still to do

1. **Content check of the guide pages:** fix outdated prices, unavailable products and holiday wording. Amazon can't be reached from this workspace, so prices and availability need checking in a browser or by the owner.
2. Add links from relevant guides to Hommely's own tools, for example from the room guides to the Move-In Kit once it has a free preview.
3. There are two Move-In Kit branches (pull request #51 and `movein-kit-dev`). Choose one before building further.

## Bundle (owner decision, 1 January 2027)

**Hommely All-in-One: CA$59, one time.** It includes:

- Move-In Kit / Estrena tu Casa (CA$19 alone)
- Home Passport (CA$29 alone)
- Hommely Abroad, with Flit as its guide, living inside the Knook Hub app (CA$39 alone)
- Homfetti Celebration Book, Group plan (CA$39 alone)

That's CA$126 bought separately, so the buyer saves CA$67. Knook Hub stays free to join and earns its 15% fee per job, so it isn't in the bundle.

**Rule:** the bundle and its homepage offer go on sale only when all four products are finished and tested, with real payments approved by the owner. Until then nothing is sold as available. Other currencies get equivalent local prices, to be set at launch.
