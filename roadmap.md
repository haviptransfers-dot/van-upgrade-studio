# Roadmap

## Iris really submits booking requests (Jan 1, 2027)
- [done] Free-text chat and Quick Booking send the request with a reference HA-YYMMDD-XXXX, the form-style "New booking request" email and every detail; Iris asks for missing name, email, phone, date, time, pickup and drop-off; a failed send shows the translated "Sorry, something went wrong…" text and never "received". 24-hour rule and request wording kept. Chat and email functions deployed; real test request delivered to haviptransfers@gmail.com from the preview.
- [open] info@haviptransfers.gr: the email service refuses that inbox until the owner verifies haviptransfers.gr as a sending domain with it; requests reach the Gmail inbox meanwhile.
- [open] The published site keeps the old chat until the owner publishes; until then Iris there sends visitors to Book Now / WhatsApp and no longer says a request was received.

## Three child-seat counters (Dec 31)
- [done] Cropped transparent supplied icons; translated three independent 0–4 rows; separate counts in Netlify inventory, POST, notification, confirmation and drafts. Preserved total child-seats, luggage and fares.
- [done] Updated and deployed only Iris child-seat knowledge and email-count mappings. Eight-language 360px and English desktop checks pass; live Iris requests type/count and fills reviewable booking fields. Tested outgoing email payload with delivery mocked, not a real inbox delivery.
- [open] Real Netlify notification and published Mobile PageSpeed await owner-approved publishing and a published-site check.

## Three-part luggage booking (Dec 30)
- [done] Replaced only the booking form's luggage selector with translated cabin, medium and large 0–7 counters, all defaulting to zero; combined totals above seven are rejected with the short translated message.
- [done] Added separate Netlify fields and kept luggage as the total; booking email, confirmation and WhatsApp/email drafts include all three counts. All 1,062 tests pass, build OK, and eight-language phone plus English desktop visual checks pass. No fares, other layout, dependencies, scripts or publishing changes.

## Iris launcher overlap (Dec 24)
- [done] Confirmed the homepage hero stacking context let lower content intercept mobile Iris taps; keep the title circle in place and portal all fixed launchers, teaser and chat host outside the hero.
- [done] Payment methods, reviews, Why Choose Us and CTA hit testing, chat opening/reopening verified at 360/390/430/768/1280px; title return verified on phones. 1044 tests pass and build OK. No appearance, answers, fares, booking or publishing changes.

## Mobile Iris follows the visitor (Dec 23)
- [done] Preserve the 56px title Iris and use a single observer-driven 48px photo-only follower across mobile pages; no-title pages wait 300px. Cookie/keyboard/booking/prices/chat suppression, RTL bottom-right placement, 200ms fade and tap-only opening verified.
- [done] Browser checks at 360/390/430px in all eight languages, plus airport, Blog/article, tour, privacy, child-seat and VIP hub pages. Real cookie dismissal, simulated keyboard, chat opening/reopening and 768px/1280px checks pass; 1043 tests and build OK. No new dependencies, scripts, fonts or publishing.
- [open] Published Mobile PageSpeed >=90 requires owner-approved publishing and an external measurement.

## Guided booking form + Iris on mobile (Dec 23)
- [done] Route-aware pick-up/drop-off questions for all 21 services (flight number, Piraeus ship + gate E1–E12 or hotel/address, Rafina/Lavrio ship or address, hotel/address in Greece, optional tour drop-off), WhatsApp checkbox, translated inline errors in 8 languages.
- [done] Five new Netlify fields in the React form, the static form in index.html and the POST; booking-details and the WhatsApp/email drafts state WhatsApp, flight, ship and gate. Existing field names, subject, reference and prices unchanged.
- [done] Phones: no green floating WhatsApp; Iris stays beside the homepage title, then follows as a 48px photo circle under the current visibility rules above. Desktop and tablet unchanged.
- [open] A real test booking email from Netlify and a fresh Mobile PageSpeed score can only be checked after the owner publishes.

## Second vehicle V-Class VIP (Dec 22)
- [done] Two vehicle cards under the fleet photo, Vehicle choice in the booking form (default Vito VIP), V-Class +€15 transfers / +€50 tours, Vehicle line in the booking email, summary and WhatsApp/email drafts; eight languages verified on phone and desktop, 963 tests pass. Not published.
- [done] Iris now has both vehicles, exact V-Class transfer/tour fares and unchanged Vito/night rates. Chat function deployed; live English airport night answer €120 and Greek Delphi answer €550 verified, 976 tests pass.
- [done] Homepage Prices & Routes shows separate exact Vito VIP and V-Class VIP fares for all 13 routes/tours, including passenger tiers. Eight-language static, phone and desktop checks pass without overflow; Vito fares and booking behavior unchanged, 984 tests pass.

- [done] V-Class card now reads "from €100 — on request"; Iris asks which vehicle, and the Iris booking form/email carry Vehicle and Total Price; chat and lead-email functions deployed.
- [done] PostHog: booking_form_submitted (route, passengers, price, language, vehicle; no personal data) only after a confirmed booking; ?internal=1 remembered on the device and registered as is_internal.
- [open] A real booking_form_submitted event and a real Iris booking email can only be confirmed on the published site, after the owner publishes.

## Mobile booking clearance (Dec 18)
- [done] Compact Iris on booking, keyboard and cookie states; disable automatic mobile introduction.
- [done] Keep WhatsApp at 56px, move mobile music into the header, and add 150px booking clearance.
- [done] Verify all eight mobile languages, 320–390px header fit, cookie dismissal, tap-to-open chat, desktop music and 920 site checks; keyboard resize tested by simulation, not a physical phone.
- [open] Fresh published Mobile PageSpeed >=90 measurement awaits owner-approved publishing and an external lab check.

## Rafina SEO & UX improvements (Dec 13)
- [done] Add both localized homepage links to Rafina in all eight languages.
- [done] Default only the Rafina booking form to Airport to Rafina at €85.
- [done] Apply the eight supplied Rafina HTML titles and verify unchanged URLs, fares and form behavior.

## Rafina landing page (Dec 12)
- [done] Clone the Lavrio layout with approved Rafina title and concise bidirectional copy in all eight languages.
- [done] Verify static HTML, trailing-slash URLs, schemas, language navigation and unchanged existing fares.

## Dec 8 audit change set
- [done] Updated all eight locales: FAQ/payments, larger groups, tour tolls, Rafina removal, Syntagma merge, chat/privacy wording.
- [done] Removed duplicate cancellation blocks and the Syntagma card; added payment/group captions and notes.
- [done] Reworked consent offsets, chat launcher/teaser/welcome and small-screen widget layout without new dependencies.
- [done] Updated and deployed Iris knowledge; live tour/payment/group/other-port answers verified without fare changes.
- [done] Verified 870 tests, production HTML/JSON-LD in eight languages, unchanged 248 sitemap URLs, floating controls at 360×640/390×844/390×480/desktop, and measured CLS 0.
- [open] Fresh Mobile PageSpeed score: the public API daily quota was exhausted; no new measurement is available. No dependencies, scripts, widgets, fonts, maps or images were added.

- [done] Dec 7 Iris payment correction: live chat updated to cash EUR, Visa/Mastercard POS, bank transfer; payment-link deposits 20% transfer total / 10% private-tour/day-trip total. Live answer verified €24 on €120 transfer and €50 on €500 tour; all eight Payment quick answers verified through preview UI. Ten focused tests pass, preview build OK. No payment processing integration, website publishing or other page edits; Payment button copy requires website deployment.

- [done] Dec 7 Iris concierge: owner approved and deployed the updated live chat function. Optimized full photo (101KB) and face avatar; phone/tablet/desktop and all eight languages checked without overflow or runtime errors. Live endpoint verified €120 at 05:00 / €100 at 05:01 for six airport–Athens passengers, tour prices/durations, FAQ facts and unrelated-question WhatsApp/email referral. Browser requests hit the existing hourly limit, so full live-response readback in the UI remains unverified. All 824 tests pass; changed-file lint has no errors, global lint retains pre-existing errors. Preview build OK, npm ci passed. No website publishing; new appearance needs owner publishing/Netlify deployment.

- [done] Dec 7 mobile hero follow-up: the photo now has a separate bounded area above all homepage/Piraeus hero text and controls, including slideshow slides and the first-paint snapshot. Phone title is 32px (30px on short screens); desktop title/layout remains unchanged. Browser geometry and screenshots passed in all eight languages at 320–412px, short landscape, tablet, desktop and first paint; no overflow/runtime errors. All 818 tests passed and preview build is OK. Header, menu, music, chat and publishing unchanged.

- [done] Dec 7: Delphi duration updated to "Full Day (10 hours)" across eight locales, cards/detail/hub/WhatsApp drafts; 817 tests passed and all eight languages verified at desktop/mobile with no overflow. Prices, other tours and blog copy unchanged; no publishing.

- [done] Dec 7: only Nafplio/Meteora durations updated across eight locales; 142 focused tests passed and cards/detail pages/WhatsApp fare drafts verified at desktop/mobile. Longer duration badges wrap within their existing cards. Prices and other tours unchanged; no publishing.

- [done] Dec 6: Latin WhatsApp throughout translations; automatic night rate inclusive of 05:00 (off at 05:01); airport child-seat trust badge; Hebrew Nafplio typo; mobile-only full-width phone row. All 817 tests passed, plus 63 focused tests after sharing the time helper; all eight airport booking flows verified on mobile/desktop with real inputs and WhatsApp drafts, no overflow/runtime errors. Desktop unchanged; no dependencies or publishing.

- [done] Dec 5: localized required drop-off field added to existing booking form, Netlify inventory/submission, WhatsApp/email drafts and confirmation summary. BOOK NOW remains gold; WhatsApp is black with gold outline. All 810 tests pass; desktop English and mobile Greek/Arabic verified without overflow/runtime errors. No real Netlify submissions or publishing; live field delivery requires owner-approved deployment.

- [done] Dec 5 booking preview and follow-ups: every existing calculator uses the eleven-option dropdown, full-width passengers/night, paired date/time, live unchanged fares, required contact/pickup fields, up to four typed child seats and seven suitcases, optional requests, Netlify-only BOOK NOW with browser reference and static detection form. WhatsApp/email/trust line preserved; mobile compact with paired email/phone. All eight languages and homepage/Piraeus/airport flows verified, no overflow/runtime errors; full suite 792 tests passed and 60 focused tests passed after final RTL fix. No new dependencies, no stored backup, no real external submissions or publishing.
- [open] Booking delivery and confirmation email: needs owner-approved Netlify deployment with Forms detection enabled and owner notification settings; the preview blocks fake success. Actual Netlify receipt and email confirmation are not verified. Mobile PageSpeed >=90 requires a fresh external measurement after approved deployment.

- [done] Dec 5 workspace brief: menu brand, booking button wording, transfer per-vehicle heading, arrivals meeting point, luggage capacity, tour inclusions and matching cancellation FAQ/booking text in eight languages. 766 tests pass; eight mobile homepages and transfer/tour HTML verified; real 01:30 calculator pickup stays €105 with matching WhatsApp draft. Preview build OK. No new scripts/widgets/forms/dependencies, prices unchanged, not published.

- [done] Dec 4 focused wording: Greek Athens duration “3 ώρες” in calculator/cards/WhatsApp, shared Piraeus €55 offer name, and llms.txt route/tour prices. Titles, brand and dependencies unchanged. 144 focused tests pass; mobile Greek booking links, all eight rendered Piraeus offer graphs and served llms.txt verified; preview build OK. Not published; mobile PageSpeed ≥90 remains unmeasured.

- [done] Dec 4 branding brief: exact business name and Instagram/YouTube across eight languages, homepage-only Private Tours destinations, shared calculator child-seat link, plain-text linked homepage fares; 709 tests pass, preview build OK, eight-language calculator/browser flows verified with mobile/desktop screenshots and no runtime errors. Review quotes untouched. No scripts/widgets/dependencies added; not published. Backend brand strings saved without deploying functions.
- [open] Apply saved chat/email brand strings to live functions: awaits owner approval for deployment; shared preview/production backend was not changed. Mobile PageSpeed ≥90 remains unmeasured pending approved publishing and an external lab test.

- [done] Dec 4: airport fare wording/meta/schema and homepage airport tier/meta in eight languages; localized homepage child-seat link; Piraeus calculator opens at Athens to Piraeus (€55), homepage stays Airport to Athens (€85); homepage answers remain inside closed panels with matching FAQPage. Script-free localized 404 documents and Netlify fallback rules added; all eight development language routes return 404 for unknown/malformed URLs. Browser flows pass at mobile and desktop; 697 tests pass. No new runtime scripts/widgets/dependencies; not published.
- [open] Dec 4: verify custom-domain 404 responses and mobile PageSpeed ≥90 after deployment; blocked on publishing and an external production speed measurement. Lovable hosting does not process the Netlify 404 rules.

- [done] Dec 3: removed only the general FAQ/schema from all eight Piraeus pages and appended the localized +€20 night-rate sentence to each Piraeus price FAQ. Full prerendered-page checks confirm six visible FAQs and one word-for-word FAQPage schema per language; 664 tests pass. Sitemap dates changed only for the eight edited URLs. Not published.

- [done] Nov 26: updated only the Piraeus Port Transfer page in all eight languages (intro, prices/inclusions, practical port guidance, six FAQs/schema, internal links and two offers) and the shared transfer starting-price FAQ from €85 to €55. Titles, H1s, controls, calculator and unrelated content preserved; lastmod changed only for the 16 affected homepage/Piraeus URLs. 522 tests and typecheck pass; normal navigation, all eight rendered versions, both RTL layouts, calculator anchor and visible shared FAQ verified. Not published.

- [done] Nov 24 exact Netlify security/cache headers (full resource CSP report-only), seven cookie conjunction corrections and eight ImprovMX privacy disclosures. 459 tests pass; all 232 pages prerender without NULs; eight privacy lists verified, chat and consent-gated GA4/Metricool checked. Published 232 URLs return 200. Privacy dates already November 24, so no sitemap dates changed. No added runtime scripts/assets/dependencies; not published.
- [open] Verify requested custom-domain response headers: awaits Netlify deployment; current live site does not yet serve the new headers.

- [done] Company contact email replaced with info@haviptransfers.gr in all eight languages, website/email links, calculator drafts, privacy, schema and concierge prompt. Draft subjects/bodies unchanged; automatic booking notification routing unchanged. 449 tests pass; eight-language mail drafts verified; source and 232 generated pages have no former contact email. Not published.

- [done] Nov 24 follow-up: removed leftover article/About boxes and unused source strings, exact About metadata and brand/French fixes; reused footer on 48 tour/seat pages plus eight approved privacy pages and removed only obsolete privacy script phrases. 232 generated pages have localized privacy footers, correct canonical/hreflang and no banned source text/NULs; existing published URLs return 200. Browser checks used client navigation because sandbox direct SSR has a pre-existing Vite runner limitation. No new assets/dependencies; not published.

- [done] Nov 24 list: self-hosted media/fonts/music, localized calculator email drafts and night-rate display, three exact HTML reviews/shared rating, contact/fleet/three Nafplio links, removed all approved Google source buttons/script. 449 tests pass; 232 generated documents checked, 72 FAQ schemas unchanged, 232 published URLs return 200, eight-language interactive calculator and desktop/mobile RTL checked. Visible-content dates updated only for 184 pages. Protected article copy, seat copy, fares and tracking unchanged. Not published.
- [done] Removed all remaining Google preferred-source buttons on About/articles after owner approval; article text and metadata retained.
- [open] Fresh published mobile PageSpeed >=90 check: awaits deployment of these changes and an external lab measurement; no real-visitor speed readings available this week.

- [done] House-rules clean-up (uploaded list): 2 airport titles, child seats "included on request" (homepage, Piraeus, Nafplio FAQ; 8 langs), Mercedes-Benz van → Mercedes Vito VIP on 5 tours, listed el/fr/it/he/ar title/H1/description fixes, lastmod on all 232 sitemap URLs, trailing-slash links in child-seat article. 102 pages changed, all explained; 369 tests pass. Not published.
- [done] SEO clean-up across languages: de/es/fr/it/he/ar descriptions >160 → 150–158; titles >70 → 50–68 (all 8); wording rules in meta/titles/schema (all 8); meet & greet = sign with customer's name; FAQ answers in initial HTML; WhatsApp tooltip + availableLanguage list all 8 languages; sitemap lastmod today for changed pages; trailing-slash internal/language links. Airport page got the shared FAQ fixes only (owner approved); child-seat article only the shared languages list. 312 tests pass; 232 pages compared before/after. Not published.
- [done] Part 1 (en) and Part 2 (el) meta descriptions.

- [done] Updated only the existing child-seat article in eight languages with matching localized FAQ schema and eight page-specific sitemap dates. Identity, URLs, publication date and featured image retained; translated title/meta limits checked. Full suite: 211 tests passed. Eight initial and loaded article versions, links, images and RTL checked; review diff supplied. Not published; awaiting owner approval.

- [done] Optimized homepage delivery without visual/content changes: 23.7/52.4KB responsive WebP hero with matching high-priority preload; isolated image metadata and music loading, excluded unused template/test CSS, preserved lazy media/font swap/consent-gated tracking, and served a Schema.org root DataCatalog. All 186 tests passed; desktop/mobile images, menus, three-passenger €85 WhatsApp message, head tags and catalog verified. Build OK. No publication; new hosted PageSpeed scores remain unmeasured (only two visitor FCP readings and no LCP data).

- [done] Normalized 232 sitemap locs, 2088 alternates and all static/client canonical and og:url tags to trailing slashes; renamed 20 hosted originals/variants with identical bytes and updated all image references. All 184 tests passed; 232 initial documents, 20 image responses and desktop/mobile rendering verified. Publication requested in this turn; completion of deployment remains external.

- [done] Implemented uploaded multilingual SEO requirements: 232 translated initial HTML documents across eight languages, matching canonical/hreflang and sitemap, approved homepage/Piraeus content, Vito VIP terminology, seven-passenger limit and owner-confirmed 63 reviews. All 176 tests pass; all 232 initial documents verified; browser language navigation and WhatsApp links verified. No publication. HTTP 301 rules verified locally and configured for Netlify; Lovable hosting behavior remains unverified.

- [done] Removed duplicate business JSON-LD across all 28 pages; one shared Organization preserves business details and rating counts of 127, while service graphs and article authors reference its @id. Verified initial/rendered HTML and transfer→Blog→article navigation; all 164 tests pass. Not published.

- [done] Corrected initial HTML canonicals and matching og:url for all 28 public pages, preserving independent static articles and Helmet navigation. Verified initial and loaded tags on every page plus Blog/article navigation; 24 tests pass. Sitemap already correct, design unchanged; not published.

- [done] Audited tour durations, child-seat limits and tour price units across pages and all eight languages; verified Delphi discrepancies on the live site and recorded findings without content changes.
- [done] Applied confirmed durations (Delphi 8h, Nafplio 8h, Meteora 12h, Athens/Acropolis 3h, Sounion 5h), per-vehicle tour price qualifiers and owner-supplied approximate seat ages across eight languages. All 81 targeted tests passed; checked all five detail routes in eight languages and calculator WhatsApp text. Verified SEO head tags and metadata unchanged; no publication.

- [done] Replaced the van search-result icon with the existing H&A logo at 144×144; checked proportions, one icon tag and successful preview delivery.

- [done] Checked hosted Site Checks run #19 (40182822003): all three jobs succeeded; live smoke log confirms all checks passed, with no remaining failures.

- [done] Repaired npm ci lockfile failure (missing Playwright), added prevention tests, verified a fresh Node 24 install, all 79 tests, and actionlint. Hosted GitHub result awaits the next run.

- [done] Consolidated top-level contents-read permissions and the single smoke override; preserved one concurrency block and existing Dependabot file. npm test auto-syncs stale sitemap; all smoke outcomes get passed/failed/skipped summaries. Actionlint and 77 tests pass on Node 24.

- [done] Restricted CI job permissions and configured weekly Dependabot action-update PRs; Node 24, Ubuntu 24.04 and duplicate-run cancellation retained. Actionlint and all 75 tests pass under Node 24.

- [done] Sitemap regeneration works from any working directory without optional env; smoke retries transient outages and marks checks incomplete without hiding permanent/content failures. All 70 tests pass on Node 24; live sitemap/robots/JSON-LD checks pass. Rendered SEO checks await GitHub Chromium (sandbox browser unavailable).

- [done] Both GitHub workflow jobs upgraded to Node.js 24, latest Node-24-compatible actions, and Ubuntu 24.04; checks and notifications preserved. Workflow validation and all 59 tests pass under Node 24; hosted GitHub run awaits next trigger.

- [done] Smoke test extended: rendered title/canonical/hreflang checks on all 28 public pages (Playwright in CI; sandbox lacks Chromium system libs, so rendered checks verified in CI only — fetch checks pass locally)
- [done] Atomic shared chat rate limiter: Postgres RPC with per-IP advisory lock replaces count-then-insert; deployed and verified (6 concurrent requests from an exhausted IP all denied, 0 rows consumed)
- [done] Smoke-test failure alerts: smoke-test.mjs groups failures by area (sitemap/robots.txt/structured-data/seo-head) into smoke-failures.md + job summary; ci.yml opens a GitHub issue on failure (triggers notification email). Verified with forced-failure run (exit 1, 31 grouped failures) and passing run (32 pass; 1 sandbox-only Chromium limitation)
- [done] Chat rate-limit UX: 429 now returns retryAfterSeconds; widget shows live m:ss countdown + WhatsApp CTA (wa.me/306949393700) in all 8 languages; RPC returns retry_after_seconds; 53 tests pass

- [done] Organization schema image/logo serve from https://haviptransfers.gr/logo.png; the owner's high-resolution logo replaced the small source.
- [done] Dedicated /airport-transfer-athens/ page in 8 languages (own H1, description, body, FAQ schema). Not published.
- [done] llms.txt rewritten with owner-supplied business details, services, tours, example Piraeus price and AI notes; served at /llms.txt as text/plain with no redirect and robots.txt open. 6 discovery checks + 542 tests pass; typecheck clean. Not published.

- [done] Dec 3: updated only airport-to-hotel article descriptions and FAQ in eight languages; five FAQs using the shared accordion and matching JSON-LD. Protected article fields and all other articles unchanged. 607 tests pass; eight-language interactive FAQ/metadata checks and desktop/mobile screenshots verified. Not published.
- [open] Dec 3 airport-to-hotel mobile PageSpeed >=90 confirmation: requires publishing the changes and a fresh external lab measurement; no new dependencies, images, fonts or tracking added.

- [done] Dec 5: Latin EE brand site-wide; eight-language homepage family/FAQ/fleet/tours/booking wording and child-seat trust check. Prices/calculator/design preserved, 734 tests pass, mobile homepage and privacy verified in all eight languages plus desktop €55/€75 night-rate WhatsApp draft; metadata under strict 60/155 limits, preview build OK. No scripts/libraries or publishing; mobile PageSpeed ≥90 unmeasured. Live chat/email functions still await deployment approval under the existing blocker.

- [done] Jan 1 2027: 24-hour minimum notice (Athens time) with WhatsApp message in the booking form and Iris (chat, Quick Booking, email function); request-not-confirmed confirmation wording in 8 languages; "New booking request" subjects. 1,122 tests pass; form checked at 360/1280 (en, he, airport page) and Iris live. Chat/email functions deployed; site not published.
- [open] Real Netlify delivery of the new subject and Mobile PageSpeed need a check on the published site.
