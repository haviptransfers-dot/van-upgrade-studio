# Architecture rules

- Keep the shared Organization as the sole static business definition on each page, including independent articles; client Service/TouristTrip graphs and article authors reference its stable @id instead of repeating business details or ratings.

- Generate route-specific static HTML canonical and og:url tags for every public route, preserving independently generated articles; remove the initial canonical before Helmet takes ownership so crawlers and client navigation both see exactly one self-referencing URL.

- Interpolate each tour's localized duration field into its duration FAQ answer and reuse the localized per-vehicle qualifier only for tour prices; this prevents conflicting duplicate values without changing transfer pricing or page metadata.

- Use the image manifest through OptimizedImage and DeferredBackground, resolving hosted pointers to identical public/static-media copies; this keeps sizes/srcsets unchanged and serves media on the site origin. Article/social images use absolute same-domain optimized WebP covers.
- Keep non-homepage routes and non-English language resources dynamically imported; visitors should not download unrelated page or language content.
- Keep the persistent music control in its own Suspense boundary and exclude unused template UI/test files from Tailwind scanning; noncritical controls must not blank the page or add unused utilities.
- Defer below-fold homepage modules until they approach the viewport; load chat only through the click-to-chat boundary and reveal floating WhatsApp after both the hero paint and a timer-or-scroll gate, so unrelated interactions cannot load chat or interrupt the hero.
- Keep the homepage section tree and slideshow animation engine behind separate lazy boundaries; animate the first photo with CSS and activate lower content only at the viewport or a matching navigation anchor, reducing first-screen React work without removing animations.
- Load the homepage tour dropdown implementation on its first click, keeping its initial trigger identical; this avoids executing menu dependencies before they are needed.
- Share the small hero delivery module between HTML preload and initial image rendering; keep the complete image manifest behind below-fold imports so unrelated image metadata does not delay the homepage.
- Render owner-supplied reviews as HTML text cards without Review schema; shared REVIEW_COUNT and RATING keep localized feature text and Organization aggregateRating synchronized.
- Preserve the production Metricool snippet verbatim; schedule third-party tracking through a separate staggered idle wrapper after initial rendering, rather than executing all trackers together or altering their tracking code.
- Render a generated homepage first-screen snapshot with extracted critical CSS before React mounts; keep its markup and CSS aligned with hero/navigation changes to avoid visual shifts on handover. Load the complete stylesheet non-blockingly and mount React once it is ready.
- Serve existing font families from same-domain WOFF2 copies with swap and exact Latin subset preloads, avoiding external requests without changing typography.
- Deliver speed-critical Blog articles as build-generated static HTML through a Vite plugin with matching development middleware; this avoids React bootstrap while keeping Blog and RSS metadata shared.
- Keep AI discovery documents as static public files, not React routes; Lovable serves them before SPA fallback, while the existing Netlify deployment needs discovery exclusions before its wildcard redirect.
- Generate the sitemap from explicit public routes and the existing blog catalog at build time and in development; lastmod comes only from recorded page-specific change dates (src/data/pageLastmod.json per localized URL, articleLastmod.json per article) in both sitemap generators, never from build time.
- Share filesystem-relative public-page discovery between CI sitemap regeneration and smoke checks; retry transient network/HTTP availability failures and mark exhausted checks incomplete, while failing permanent HTTP/content/SEO errors. Optional reporting environment variables must not be required.
- Share Service and TouristTrip data across transfer/tour pages, using existing base prices and attaching the business rating only to its Organization provider; the aggregateRating reviewCount/ratingCount is the latest owner-confirmed Google review total — never invent counts or individual tour ratings.
- Track rate-limit quote clicks only from the lazy chat through existing Google Analytics after checking current analytics consent; exclude personal data and URL/referrer details, never load trackers or delay WhatsApp navigation for measurement.
- Run GitHub checks and deployment smoke jobs on Ubuntu 24.04 with Node.js 24 and Node-24-compatible checkout/setup actions; keep runtime upgrades separate from check logic.
- Lint every workflow file with a pinned actionlint image in its own fast CI job before the site checks and smoke test run, so Actions syntax, action-input and shell-script configuration errors surface before deployment instead of as failed runs.
- Set one top-level contents-read permission inherited by checks/lint and one smoke override adding issues-write; keep one duplicate-run concurrency block and one weekly Dependabot GitHub Actions configuration, without automatic merges.
- Regenerate stale sitemap before npm test and publish smoke passed/failed/skipped summaries on every outcome; transient outages skip with exit zero, while genuine content/configuration failures retain alerts.
- Keep package-lock.json synchronized with every dependency change and verify npm ci before declaring CI repaired; clean GitHub runners cannot use packages installed only in the preview sandbox.
- Point structured-data image/logo at a site-served absolute URL (public/logo.png) rather than a bundled asset import, and keep that file at the source mark's true fidelity instead of an upscaled render.
- Generate all public language documents from the real React page tree and language dictionaries using bounded Vite static generation; normalize SEO URLs with pageUrl to exactly one trailing slash, matching the CI sitemap and smoke expectations without changing navigation behavior.
- Use an isolated Vite configuration with production-compatible automatic JSX, no browser SWC plugin, dependency discovery, file watching or HMR for the build-only SSR renderer; publishing must match React's production runtime without a competing dependency scan.

- Keep the child-seat article’s localized body, metadata and CTA in its dedicated data record; derive its FAQ schema from the displayed FAQ sections so question and answer text cannot drift.

- Email the business only for booking requests that pass the shared name/email/phone rules, validated in the browser and again in send-lead-email, with reply_to set to the customer; chat questions are stored without email, so no notification arrives without contact details.
- Calculator email booking is a localized mailto draft using the current selection and fare, never an automatic notification; existing forms stay separate.
- Publish twitter:description on Helmet-owned pages only for paths listed per language in src/lib/twitterDescription.ts; owner-reviewed metadata rolls out page by page without altering unreviewed pages.
- Keep About meta text in preferredSources.metaDescription independently of the visible page paragraphs; removed source-promotion text must not become a metadata fallback.
- Build internal and language-switch hrefs with linkPath (localized, exactly one trailing slash) so links match canonical URLs; keep localizedPath slashless because route matching and static generation depend on it.
- Airport route: Index header + AirportTransferContent (`airportPage` locale) + SiteFooter/booking form, no homepage sections; its sole FAQPage comes from that copy.
- VIP tours hub: seoRoutes entry on Index's dedicated-body layout; label in tiny vipToursLink.ts so homepage skips hub copy.
- homepageFares.ts is the sole fare source for homepage cards and calculator, so prices cannot drift.

- Show the phone/tablet language choice as an always-visible header pill (MobileLanguageMenu) outside the hamburger menu, and keep hero text beside the photo on desktop and below it on smaller screens; mirror hero/header changes in first-screen.html and critical-screen.css so the van is never covered.
