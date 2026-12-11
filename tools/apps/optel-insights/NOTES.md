# OpTel Insights: design notes

The working notes kept while OpTel Insights was built (December 2026): what was decided and why,
what was tried and taken out again, and what is still open. The user guide is
[README.md](README.md); the full developer documentation is
[tools/optel-insights/README.md](../../optel-insights/README.md).

Dates are when a change was made. The prototype was built in another repository; its history
starts in this one with the move on 11 Dec 2026.

## Standing decisions

These came from the product owner's reviews. Don't undo them without asking.

- **Telemetry only.** Everything comes from the Operational Telemetry bundles API. Nothing is read
  from the site: no `query-index.json`, `sitemap.xml` or redirects sheet, and no matching of a
  missing page to a destination (matching is a guess, Operational Telemetry also runs on sites
  without those files, and cross-origin reads hit CORS: aem.live and production hosts send no
  `Access-Control-Allow-Origin`). **Ask Coworker** finds the destination for a missing page.
- **Stateless.** No deep links: nothing is read from or written to the address (the domain key
  must never be in it). Nothing is stored: page-type rules last for the session only. The live
  domain is typed (a site's org and repository don't give it).
- **No period comparison.** The comparison with the previous period was built and removed
  ("not value proofed"): no New / Worse / Better / Fixed statuses, no change filter or sort, no
  What improved. Don't re-add it, or "fix verification" through it, unless asked.
- **The value of a fix** is measured gains (visits a month, time saved, the share of fast visits
  before → after) plus an engagement estimate (click rate with and without the problem). No money
  inputs: Operational Telemetry has no revenue, and no visitor or session id, so no retention.
- **One page, each finding once.** No tabs, no Explore view, no duplicate lists or dense tables.
  One insight per entry for every type: per page for speed, redirects, clicks and reach; per file
  and status for broken files; per address for missing pages. Don't group across pages in the
  list.
- **Removed on purpose:** the health strip, the In short card, Fix these first, the audience switch
  and Author / Developer tags (the owner stays in the next-step text), item numbers, the priority
  colour bar, Download results, the device / page-type comparison table and the "Loading is slowest
  on Android" note, the "N fixes remove X% of the impact" line, the dark hero panel, the carousel's
  autoplay and pause, the "Hide filters" button, the OpTel Explorer line under the title (in the
  README only), 6 months and a year in the Period menu.
- **Names:** "Operational Telemetry" in all text (Adobe renamed RUM); "OpTel Explorer", not RUM
  Explorer. The API field `rumBundles` and the host `rum.hlx.page` are real names and stay.

## Reading the data

- Filter bundles by the host of `b.url`, **not** `b.host`: that is the collector
  (`rum.hlx.page`, `rum.aem.page`) or the origin behind the CDN (filtering on it once dropped all
  of a large site's data).
- The domain is tried with and without `www.`.
- Answers: 401 means no data for that domain with this key (an unknown or mistyped domain); 403
  means the key isn't that domain's; 429 and 5xx mean busy (one retry).
- Errors and redirects need 2 samples to be listed (third-party and browser errors 3); dead clicks
  3 visits. Priority is the share of the site's views (5% and more high, 1% medium).
- Dead clicks count distinct visits, not clicks.
- "Loads slowly on mobile" only when mobile is slow and desktop is good (or has too few readings).
- An unhandled rejection carries only its time (`timeDelta`): no file, line or message. Its popup
  says "not recorded" and shows clues: when in the visit, files that failed in the same visits
  (at least 10% of them and 20 points more than other visits to the same pages) and blocks those
  visits had (at least half, and 20 points more).
- Engagement isn't estimated (nothing shown) when the problem is on 90% or more of its pages'
  sampled views, for missing pages, clicks and reach, and browser noise; it needs 10 samples on
  each side.
- iPhones report Core Web Vitals only since iOS 26. emigrationbrewing.com's data is open (key
  `open`).
- Known and left as is: a redirect's title uses the p75 time while its tile uses the average; the
  layout-shift "stable share" counts only visits with a reading.

## History

**1–3 Dec 2026: from an opportunity finder to a briefing.** Started as a dashboard of
opportunities (404s and broken files, speed, redirects and errors), with 404 Rescue folded in.
After a team review: fix leverage (the fewest fixes that remove the most impact), error
clustering across browser wordings, segments (device, page type, locale; editable page-type
rules), and an engine in a Web Worker. Then a redesign because it was too complex: insights as
root causes in plain language with one next step, one page, every finding once, details in a
popup laid out like the JavaScript error's (the owner liked that one), one insight per missing
address with its own popup, a filters panel and a Sort menu.

**9 Dec: rename and value.** Renamed from RUM Opportunity Finder to OpTel Insights. "If you fix
this" in every popup, then "If you fix everything" per impact area. The site summary shows the
domain once (the form hides after a run). The gains panel went dark, then "too dark": now light,
with ten dots for the problem ("8 in 10 visits"), three stat tiles and a tile per area in the
dataviz categorical palette (not status colours).

**10 Dec: filters and list.** Filters as a card with an accordion (one group open), Clear filters
always visible, a sticky top bar once the site summary scrolls away. Gains in two columns, the
areas in a carousel (two tiles and a peek of the third, arrows on hover, no autoplay), line icons
per area. The list got column headings, the area on the left (colour bar and icon, at the
owner's request), visits a month affected, a centred Show more, and a sticky heading.

**11 Dec: telemetry only, popups, hosting, production readiness.**
- 404s from the telemetry alone (see Standing decisions).
- Popups: "How visitors got here"; "Pages where it happens" / "Pages that load this file"; a per-day
  chart with average, peak and scale (per week over two months, counted back from the latest day,
  every day of the period filled); "Last seen 10 Dec (first seen 11 Nov)"; one "Pages this fix
  speeds up" table for speed; Browsers only where the browser can be the cause; "If you fix this"
  in two columns; a quick search in What to fix.
- Laid out like the apps of adobe-rnd/aem-apps (`tools/apps/optel-insights/`, licence headers,
  Experience Workspace's nx2 styles, the top bar hidden inside the frame, copying that falls back
  to a selected text box).
- "Open in OpTel Explorer" (top right) follows the form: `domain`, `view` (`week`, `month`, else
  `custom` dates) and `domainkey`. The Period menu matches OpTel Explorer's wording.
- The form uses Experience Workspace's components (`sl-input`, `sl-select`, `sl-button`), with
  plain fields if they don't load in 6 s. Problems show on the field; data errors say what to
  check.
- Accessibility: WCAG AA contrast (`--good-ink`, `--warn-ink`, `--bad-ink`), keyboard checks,
  axe clean except Experience Workspace's own accent button in dark (3.5:1).
- Moved to this repository (app, command line, docs and skill; not the GarageWeek kit or the
  samples), then the modules into `scripts/`.

## Status and next steps

Open, in order:
1. Test inside Experience Workspace:
   `https://da.live/app/mkbansal1/optel-insights/tools/apps/optel-insights/optel-insights` (needs a
   sign-in): loading in the frame, Copy fix prompt and Ask Coworker, Open in OpTel Explorer, the
   page-type dialog.
2. Optionally propose it to adobe-rnd/aem-apps (steps in the developer README) and send the DA
   Marketplace row to the Experience Workspace team. Both are public: ask first.

Ideas not built: fix with an agent → pull request, MCP tools, a portfolio view across sites, more
modules (form funnel, campaign landing pages, localization demand, journeys), release
correlation, an AI summary (no service chosen).

## Working on it

- Test the app without the Web Worker with `window.Worker = undefined` and a page-level fake
  `window.fetch` (the worker fetches by itself otherwise).
- Experience Workspace's components copy the host element's attributes to the element inside
  (so `#site` matches both: test with `#site input`, `[data-…]:not([part])`; Playwright needs
  `click({ force: true })` on `sl-button`). `sl-select` doesn't pass `aria-label` on (the app sets
  it on the inner select), attributes are copied but never removed (clear with
  `aria-invalid="false"`), and options move inside (the app reads the period names first).
- Testing in a frame from `localhost` in Chrome needs
  `--disable-features=LocalNetworkAccessChecks` and an http parent page.
