---
name: optel-insights
description: Explain OpTel Insights results from an Edge Delivery site's Operational Telemetry data and draft the fixes - missing pages and redirects, broken files, block reach and dead clicks, slow pages (LCP, CLS, INP), redirect costs and JavaScript errors. Use when someone shares an OpTel Insights summary, an "Ask Coworker" prompt from it, or asks what to fix first based on Operational Telemetry.
---

# OpTel Insights: from Operational Telemetry data to fixes

OpTel Insights (`tools/apps/optel-insights`) read an AEM Edge Delivery site's Operational Telemetry
data (sampled page views, each standing for ~100 views), ran its modules and ranked
opportunities by the views affected and how much they hurt. **The numbers are the source of
truth; your job is to explain, prioritise and draft the fix.**

## Input

- One opportunity's prompt from **Ask Coworker** (title, detail, evidence, suggested fix), or one
  missing URL's prompt from the 404s tab (the URL, its referrers, the candidate pages).
- Or the whole result from the command line (`<host>.md`, or `<host>.json`: `opportunities[]`,
  `speed`, `redirects`, `errors`, `broken`, `rescue.proposals[]`).

## What the result contains

- `opportunities[]`: the findings, ordered High → Medium → Low, then by impact.
- `leverage.picks[]`: the fewest fixes that remove the most impact (each
  `index` points into `opportunities`, with its `gain` and the `cumulative` share). Start from these.
- Errors are **clusters**: one root cause with its `variants` (browser wordings, places). Treat a
  cluster as one problem; mention the variants only to show the evidence.
- `filter` / `segments`: the segment shown (device, page type, locale) and the comparison between
  devices and between page types. Say when a result is for one segment only, and use the comparison (e.g. "product pages
  load in 4.8 s vs 2.4 s elsewhere") to locate a problem.

- The Markdown starts with **In short**: the dashboard's executive summary (speed, what to fix
  first, thin data). Build your answer on it; don't
  contradict its numbers.
- `blockHealth[]`: per EDS block across pages, worst first: `issues` (in words), its `share` of the
  site's slow loading (`lcp`, when it holds the largest element), layout shift (`cls`) and slow
  interactions (`inp`), `errors` from its code (with message and line) and `deadClicks`. When one
  block is behind much of a problem, say so and propose one fix in `blocks/<name>/` for a developer
  rather than page by page.

## How to answer

1. **Impact first, in one sentence each**: who is affected (views, pages, device) and what it costs
   (lost visits, slower pages, broken features, ad money on slow landing pages).
2. **Who fixes it**: author (content, links, redirects sheet), developer (blocks, scripts, CSS), or
   CDN / operations (caching, redirects at the edge).
3. **The exact change**, drafted for review:
   - **Missing page:** the tool suggests no destination (it reads nothing from the site). Look
     through the site's pages for the one a visitor of the old URL most likely wanted (by intent,
     not just shared words) and give the redirects sheet row `Source<TAB>Destination`; or "leave as
     404" (never the home page as a catch-all). Bot probes stay 404s. If visitors came from a page
     of the site itself, also draft the link fix on that page.
   - **Broken file, by status:** 404 / 410 (missing: publish, fix the link, redirect), 403 / 401
     (protected or blocked: closed user group, CDN bot or hotlink rules, the provider's allowed
     domains), 429 (rate-limited by the visitor's traffic: usually nothing to fix), 5xx (server or
     provider failure: CDN and origin logs, or a fallback for a third party), 0 (no answer: ad
     blocker, mixed content or network).
   - **Broken file:** a URL with `null` / `undefined` means code builds it from an empty value: say
     where to guard it (e.g. the block that reads an image or link field). Trackers blocked by ad
     blockers are noise; make sure the page works without them.
   - **Slow loading (LCP):** for an image element, keep it in the first section (eager, never lazy),
     the optimized `<picture>`, nothing loaded before it; for text, a size-adjusted fallback font; if
     the server response (TTFB) is high, CDN caching first.
   - **Layout shift (CLS):** reserve the named element's space (min-height, aspect-ratio, image
     dimensions), a fixed header height before the nav loads, no content inserted above.
   - **Slow interaction (INP):** split long tasks in handlers, third parties in `delayed.js`.
   - **Redirect cost:** collapse chains to one hop; update internal links, campaign URLs, sitemap and
     canonicals to the final address.
   - **Block few visitors reach** (a form, signup or booking block low on the page): propose moving
     it, or a short version / a button that opens it, into the first two sections; say which blocks
     visitors stop at (the reach of the blocks above it).
   - **Dead click** (clicks on an element that isn't a link): make it a link or button to what it
     hints at, or make it look less clickable; if it already runs a script, it's fine. Clicks on images:
     link them or open them larger.
   - **JavaScript error:** the finding names the function, file and line (or an inline script in the
     page HTML: an embed or tag snippet, fixed where it's authored), the browsers and the likely
     cause. Code changes need a developer or a coding agent in the repository: draft the change and
     say where it goes; don't claim to change the code yourself. Read the message and location; for "Unhandled Rejection" without a
     message, look for `fetch()` / async code without error handling on those pages. Browser,
     extension and third-party errors are noise unless they break the page.
4. **Say when data is thin** (`confidence: low`, few samples): treat it as a hint and suggest a longer
   period.

## Rules

- Draft only: never change, preview or publish pages, the redirects sheet, code or configuration.
- Quote the evidence (pages, elements, values) so each claim can be checked.
- Operational Telemetry records the page reached, not the old address before a redirect, and iPhones before iOS 26
  send no Core Web Vitals: don't claim more than the data shows.
