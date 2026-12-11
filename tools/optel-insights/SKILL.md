---
name: optel-insights
description: Explain OpTel Insights findings from an Edge Delivery site's Operational Telemetry data and draft the fixes - missing pages and redirects, broken files, block reach and dead clicks, slow pages (LCP, CLS, INP), redirect costs and JavaScript errors. Use when someone shares an "Ask Coworker" or fix prompt copied from OpTel Insights, or asks what to fix first based on Operational Telemetry.
---

# OpTel Insights: from Operational Telemetry data to fixes

OpTel Insights (`tools/apps/optel-insights`) reads an AEM Edge Delivery site's Operational
Telemetry data (sampled page views, each standing for ~100 views) and ranks what to fix by the
views affected and how much it hurts. **The numbers are the source of
truth; your job is to explain, prioritise and draft the fix.**

## Input

A prompt copied from the app (Experience Workspace, OpTel Insights), one finding at a time:

- **Ask Coworker** (content findings: missing pages, redirects, blocks few visitors reach, a first
  block nobody clicks, third-party settings): the site and period, the finding's title and detail,
  its evidence and the suggested fix. For a **missing page**: the address, its views, where
  visitors came from (this site, a search engine, another site, direct) and the site's pages that
  link to it.
- **Copy fix prompt** (code findings: JavaScript errors, speed, dead clicks, the site's own files):
  written for a coding agent in the site's repository, with the message, location (or "no file or
  line recorded" and the clues: when in the visit, files that failed in the same visits, blocks
  those visits had), likely cause, browsers, pages and dates. For a block, all its problems across
  its pages.

The numbers come from sampled data (each sample stands for about 100 views): the prompt gives
views, samples and dates. Errors are **clusters**: one root cause with its browser wordings and
places; treat a cluster as one problem.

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
