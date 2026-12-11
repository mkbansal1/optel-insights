# OpTel Insights

A prototype dashboard for AEM Edge Delivery Services that reads a site's **Operational Telemetry data**
once and turns it into a ranked to-do list: what to fix, why, how much it matters, and the **fewest
fixes that remove the most impact**. Each finding has its evidence, a fix, and a prompt for
**Coworker** (content) or a **coding agent** (code). Nothing is written to the site.

Try it with the one site whose Operational Telemetry data is open to everyone: production URL
`emigrationbrewing.com`, domain key `open`.

**Where the code is (Dec 2026):** this repository,
[mkbansal1/optel-insights](https://github.com/mkbansal1/optel-insights), an Edge Delivery Services
project that serves the app. The app is in `tools/apps/optel-insights/`, laid out like the apps of
[adobe-rnd/aem-apps](https://github.com/adobe-rnd/aem-apps) (entry `optel-insights.html`, licence
headers, its own short `README.md` for users and the Marketplace), so it could also be proposed
there. This folder (`tools/optel-insights/`, not served) keeps what doesn't ship with the app: this
developer README, the command line (`cli.mjs`, which imports the app's modules) and the Coworker
skill. See [Hosting](#hosting).

The app is styled like the Experience Workspace apps (e.g. the Importer): Adobe Clean (loaded from
da.live), Spectrum 2 colours, light and dark.

**Designed as a briefing** (Dec 2026, at the portal owner's request: "too much information, hard to
follow"): one page with the site's health, a short ranked list of **what to fix** (root causes, in
plain language, each with who fixes it and one next step), and the details in a popup. **Every finding is shown once**, in What to fix; there are no tabs and no tables. A
bar shows where the impact is and filters the list.

## Contents

- [The screen](#the-screen)
- [What to fix: insights](#what-to-fix-insights)
- [If you fix this: the value of a fix](#if-you-fix-this-the-value-of-a-fix)
- [Fix leverage, root causes and segments](#fix-leverage-root-causes-and-segments)
- [Block health](#block-health)
- [In short (command line)](#in-short-command-line)
- [Code or content: who fixes it](#code-or-content-who-fixes-it)
- [How it works](#how-it-works)
- [Ranking and priority](#ranking-and-priority)
- [404s from the telemetry only](#404s-from-the-telemetry-only)
- [Run it](#run-it)
- [Files](#files)
- [Limits](#limits)
- [Testing](#testing)
- [Roadmap](#roadmap)

## The screen

1. **The form, a card on one row:** Domain (`www.example.com`, no https needed), Domain key, Period
   (Last week, Last 15 days, Last month (the default), Last 3 months, worded as in OpTel Explorer;
   6 months and a year were taken out in Dec 2026; longer periods take longer to load: one request per day, six at a time) and **Find opportunities**. Each field label has an info icon with a tooltip (hover,
   keyboard focus or tap; Esc closes it). After a run the form is hidden; **Edit** in the site
   summary opens it again.
   - **Experience Workspace's components** (Dec 2026): the fields and the button are `sl-input`,
     `sl-select` and `sl-button` from `https://da.live/nx2/public/sl/components.js`, as in the
     other aem-apps (their own look: 32px fields, the accent button; light and dark through the
     nx2 tokens). The page-type rules dialog's buttons are `sl-button` too. The popups' buttons stay
     the app's own (the same look; they need the "Copied" state and the AI border, which
     `sl-button` can't show). If the components don't load within 6 s (blocked, offline), the same
     fields are made in plain HTML (`nativeFields()`), so the form always works. The select's
     name is set on the field inside it (`sl-select` doesn't pass `aria-label` on), and a label
     click focuses the field.
   - **Checks before loading:** an empty domain, something that isn't a domain ("foo bar") or an
     empty key shows on the field itself (red, the message under it, the field focused; for
     screen readers `aria-invalid` and the message as its description), and clears as you type.
   - **Data errors** above the results, the focus back on Find opportunities: no connection
     ("check your connection, then try again"); 401, no data under that domain for this key (an
     unknown or mistyped domain); 403, the key isn't that domain's; 429 or 5xx, the service is
     busy ("try again in a minute"); an unreadable answer. A lost connection, 429 and 5xx are tried
     once more after 1.5 s first. A `branch--site--org` aem.page or aem.live address adds: the
     data is usually under the live domain visitors use.
2. **A loader** while the data loads (spinner, step, progress). Each run starts from a clean page.
3. **The bar at the top** (once the site summary scrolls away; slides in, still with reduced
   motion): the tool's icon and name, the site's icon, host and period, then the page views, the
   problem in short in red ("6 in 10 visits hit a problem") and the issues; on phones the icon, the
   host and the problem. A copy of what the page shows, so hidden from screen readers.
4. **The site summary** (the site's name once, Dec 2026, at the portal owner's request): the site's
   own icon (its `/favicon.ico`, else `/favicon.svg`, `/apple-touch-icon.png` or
   `/icons/favicon.svg`, loaded as an image from the site; none shown if none loads), the host,
   "last 30 days" and **Edit**; then the key numbers in one row: **Period** (dates, year and
   length), **Page views**, **Pages**, **Samples** (and how
   many views each stands for), and **Loading**, **Layout shift** and **Interaction** at p75 with a
   coloured dot, the rating and a bar of good / needs work / poor. Under it the notes: thin data,
   samples from other hosts left out, the domain as recorded. (The "Loading is slowest on Android"
   note was removed at the portal owner's request, Dec 2026.)
   The separate health strip was removed: its numbers live here.
5. **The gains panel** (`areaGains` in `value.js`), light, on the page's own surface (Dec 2026:
   the dark panel with a bar per area was replaced at the portal owner's request; shares from 1% to
   47% made small areas look empty), in two columns from 900px: the problem above **If you fix
   them** on the left, the areas' carousel on the right (one under the other on phones):
   - **The problem:** ten dots, one per ten visits, the ones with a problem filled (a severity
     meter: orange, red from 5 in 10, on a pale track of the same colour); a large "8 in 10" then
     "visits run into a problem" on the same line (or "4% of visits…", "Almost every visit…"); then
     "~400K visits a month (83% of all) hit at least one of 11 issues: clicks that do nothing or
     content never seen, slow or jumpy pages, …" (the areas in order of size);
   - **If you fix them:** up to three stat tiles in the good (green) tint, one line each on phones: the visits a month free of these problems, the
     visitor waiting saved a month, and "Up to ~31.2K more engaged visits a month" (only when
     visits with problems click less; "(could be chance)" when not significant);
   - **Where fixing helps most** (pick one to see its issues): a carousel in a softly tinted panel,
     a tile per area, biggest first (the first marked **Biggest win**): two tiles and about 12% of
     the third on desktop and tablets, one and 12% of the next on phones; it snaps and swipes, and
     an arrow on each side (shown on hover, always on touch screens) moves one tile; each arrow
     hides where there is nothing more to see. It doesn't move on its own (the rotation and its
     pause button were removed at the portal owner's request, Dec 2026). Each tile has a faint
     tint of its area's colour (no coloured border) and the area's icon in a tinted square: the area and its issues, then on one line
     the visits a month its fixes help (large, three significant digits: ~355K, ~1.22M), what they get and
     their share of all visits, then what else improves as small chips: the waiting saved
     (Speed: loading and interaction; Redirects), fast loading before → after (Speed) and the
     engagement line ("Up to ~… more engaged visits", "No sign it lowers clicks", "Too little
     data…"; Speed, Errors, Failing files and Redirects only).
   Each visit counts once however many problems touch it; per visit the waiting is the larger of the
   loading and redirect time (loading includes the redirect) plus the interaction delay; browser
   noise is left out. It follows the visitors segment, not the other filters; a tile filters the
   list to its area (and again to clear). Each area has its own line icon, in its colour, in the
   tiles, the filters panel and the list tags: a gauge (Speed), a warning triangle (Errors), a page
   with a question mark (404 pages), a page with a cross (Failing files), a turning arrow
   (Redirects), a pointer (Clicks and reach). The area colours (tags, icons, the filters panel) are
   a validated categorical palette in a fixed order, a light and a dark step each; every icon sits
   beside the area's name, so colour never carries identity alone.
6. **The filters panel** on the left (sticky, under the bar at the top once it shows; above the list on phones; always shown: the Hide
   filters button was removed at the portal owner's request, Dec 2026), a card with its header
   (**Filters**, a count of the filters on, **× Clear filters**, a quiet text button, greyed out
   when none is on; it also resets the visitors segment). Every option shows its count, given the other filters; an option
   with none is greyed out:
   - **Items per page** first, always shown: 10, 20 (the default), 25, 50, 100; **Show more** adds
     as many again.
   - Then one folding group per filter, **one open at a time** (opening one folds the others; a
     chevron pointing down when folded and up when open; the open one has a tinted body and a blue
     heading with an accent; folded, it shows its choice, e.g. **High**):
   - **Impact area** (open at first): All areas, then each area (Speed, Errors, **404 pages**,
     **Failing files**, Redirects, Clicks and reach) with a bar and "N% of the impact". **404 pages**
     are everything that answers 404 or 410: the pages visitors land on that don't exist, and the
     files pages ask for that aren't there; **Failing files** are files that fail otherwise (401,
     403, 429, 5xx, no answer).
   - **Priority** (folded): All, High, Medium, Low.
   - **Visitors** (folded): device, page type and locale (the segment: the whole briefing is
     analysed again for it), **Show all visitors** on the left (when a segment is on) and **✎ Edit
     page types** on the right.
   - **Data** (folded): Hide thin data (few samples).
7. **What to fix (N):** see [insights](#what-to-fix-insights), with a **Sort by** menu: priority, high first (the default); impact, biggest first; visits
   affected, most first; title, A–Z. Above the list, when filtered, "Showing 404 pages · High
   priority (3 of 14)" (Clear filters is in the panel). **Quick search** in the middle of the heading bar ("Search issues, pages or URLs"; its own row
   on phones): it narrows the list as filtered, never the panel's counts or the gains panel. It
   matches every word typed, in any order, in the titles, why and next step, the area and priority,
   the response code and the findings' pages, addresses, elements, blocks and error messages (an
   error's pages too); the words are highlighted in the rows. The heading then counts "(N of M)"
   (M = the filtered list), the line above the list adds "matching “…”", Show more counts what is
   left of the matches, and with none "Nothing matches “…” with these filters". Esc in the box or
   its × clears it; Clear filters leaves it. The heading bar (What to fix, Sort by), the "Showing …" line and the
   column headings stay at the top while the list scrolls, under the bar at the top. Every insight
   is a row of a list with column headings
   (**Impact area**, **Issue and next step**, **Priority**, **Visits affected**; on phones the
   headings hide and the area sits above the issue): a bar in the area's colour on the left, the
   area's icon and name, the title with why and the next step, the priority (and **the response
   code** for 404s and failing files, e.g. 404, 403, and "thin data"), then the **visits a month
   affected** ("~59K", with "a month · 3% of visits" under it: the share of all page views in the
   period that hit the issue, kept as context; a count is easier for a client to weigh than a
   share), and a popup icon (it opens the details, so not an arrow). **Show N more · N left** is a
   centred pill under the list. While a popup is open the page behind it doesn't scroll, and
   **Esc** closes it; it opens at once with a loader ("Loading the details…") and fills in.

## What to fix: insights

`insights.js` turns the findings into **insights**, one per root cause:

- **One per page and problem:** slow loading, layout shift or slow interaction is one insight per
  page ("/products/a jumps while loading (0.31), in the carousel block"); when the element is in a
  block, the insight names it, says on how many other pages the same block does it ("one fix in
  blocks/carousel/ helps them all"), offers the block's fix prompt, and its popup lists those other
  pages; **each
  missing page is its own insight** ("Visitors hit a missing page: /old-pricing", then "/old-pricing
  is missing: redirect it to /pricing" once matched; scanners' probes such as /wp-login.php are
  never findings); **each page reached through redirects is its own insight** ("Visitors reach
  /about through 2 redirects (640 ms)"; its popup: the hops, time and share of the page's views
  redirected, where those visitors came from and the likely cause: links on this site, search
  engines, another site, direct); **each broken file (file and status) is its own insight** ("A
  file fails to load (404 Not found): /media_123.png", "A file from fonts.example-cdn.com fails to
  load (403 Forbidden): /brand.woff2", "A tracker from www.googletagmanager.com is blocked by
  visitors"; its popup: what the status means, the file, the pages that ask for it; it keeps the
  priority broken files get, so blocked trackers and rate limits stay low).
- **Clicks and reach, one per page too:** "Only 17% of visitors reach the signup form in the footer
  on /menu" (its popup: the block's position and the blocks above it with how many reach them),
  "Visitors click the hero scroll hint on /menu, but nothing happens", "Visitors click the images in
  the columns block on /about, but they don't open", "The first block on /offers gets almost no
  clicks". Errors are
  already clusters; browser and network noise is one insight, last.
- **Plain language:** a title without percentiles or selectors ("The home page loads slowly on
  mobile (4.2 s)", "A script error in the cards block (4 pages)", "Visitors click the teaser title on
  4 pages, but nothing happens", "Visitors click the link in the cards block on /about, but nothing
  happens" (a selector that ends in a bare tag is named with its block), "A promise fails with
  nothing to catch it, on the home page" (an error with no file or line: what it is, not where;
  its next step is "A developer finds it from the clues in the details"), "Only 16% of visitors
  reach the signup form in the footer"), why it
  matters in one sentence, and the **next step** with who does it ("A developer fixes the carousel
  block once", "An author picks the page visitors want and adds a redirect").
- **Tags:** the area (**Speed**, **Error**, **Missing page**, **Broken file**, **Redirect**,
  **Clicks**, with the impact bar's colour), the priority, "thin data". Who fixes it is in the next step ("A developer fixes …"); there are no
  Author / Developer tags or audience switch (removed at the portal owner's request, Dec 2026).
- **Order:** **High first, then Medium, then Low**; within a priority, by fix leverage over the
  insights (a page view with several issues counts once), then impact. An insight's priority is its most urgent finding's, or more when together
  they touch many views.
- **Details** (a click on the card): a popup laid out like the JavaScript error's, for every type
  (`detail.js`):
  - a heading with the type, who fixes it and the priority, and the title;
  - **Where** (the block and its folder, the page and element, the file, the missing addresses),
    **Views** (share of all, samples, "few: treat it as a hint"), **Last seen** (the last day the
    issue showed in the data, with "(first seen …)" or "(only that day)"; no day count since Dec
    2026; the data is sampled, so a quiet address can skip days while still broken);
  - three cards: **What it means**, **Likely cause** (from the element, the server response, the
    file's status, the redirect, the click) and **How to fix** (the next step and the fix);
  - **If you fix this** (`value.js`, see [below](#if-you-fix-this-the-value-of-a-fix)), in two
    columns from 900px: the measured gains as tiles on the left, the engagement estimate on a grey
    panel on the right (the gains take the width when there is no estimate; stacked on phones;
    also in the JavaScript error's popup);
  - **Browsers** (share of the views it touches; only for speed, errors, broken files and browser
    noise, where the browser can be the cause: not for redirects, clicks and reach or missing
    pages, which are the same in every browser) and **Views affected, per day** (per week over two months, counted back from
    the latest day so the newest week is whole; every day of the period is filled from the
    profile, days without the issue as 0; full width
    without Browsers) ("Views with this
    error, per day" for an error): the average a day and the peak day above the chart, the scale on
    the left (the busiest day at the top, 0 at the bottom), a column per day with its views on
    hover, the first and last day under it;
  - the table that fits: for speed, one **Pages this fix speeds up** table (**Pages this fix
    steadies** for layout shift), shown only when the block does it on more than one page: this
    issue's page first, then the other pages where the same block does it, with the value for 3 in
    4 visitors (coloured by rating), the share of fast (stable) visits and the visits affected (the
    views with a reading that isn't good, the same count as Views); no page list under it (Dec
    2026: it replaced Readings by page, Other pages where the block does it and Pages where it
    happens, which repeated the facts and counted visits differently); and the block's
    **elements**; for a broken file, only its **Pages** (the status, file and views are in the title and the facts);
    **How visitors got here** for a redirect (the hops, time and redirected views are in the title and facts); the errors behind
    browser noise; **What the data shows** for clicks and reach (no page list: the one page is under
    Where); then **Pages where it happens**
    (**Pages that load this file** for a broken file): views affected and the share of each page's
    views;
  - the action: **Copy fix prompt** (for a coding agent; for a block, the block's prompt with all its
    problems) or **Ask Coworker** (content), and **Close** (or Esc, or a click outside).
  JavaScript errors keep their own popup (location, variants, the error's pages and prompt). When
  Operational Telemetry has no file or line (an unhandled rejection records only its time), Where
  says "not recorded" and why, and **Clues to find it** (`cluesOf` in `reliability.js`, also in the
  fix prompt) shows: **When** (the median time after the page starts, the middle half, and the
  phase: loading under 1.5 s, finishing loading under 3 s, else after load: delayed.js, a third
  party or a click), **Failed in the same visits** (files with a 404 or other failure in at least
  10% of those visits and 20 points more than in other visits to the same pages) and **Blocks those
  visits had** (blocks in at least half of those visits and 20 points more than in the other visits;
  the comparison needs 10 other visits, else the share alone).
- **A missing page's popup:** opens at once, like the others, from the telemetry alone: the
  address, views, **Last seen**, the likely cause from where visitors came from
  (a link on this site, a search engine or another site, or direct), **How visitors got here**
  and **Links on this site** (pages that link to it: fix the link there too). **Ask Coworker**
  copies a prompt to find the page the address should lead to (Coworker can read the site's pages
  in Experience Workspace) and draft the redirects sheet row. The app suggests no destination
  itself (see [404s](#404s-from-the-telemetry-only)).
- **Every finding is in the list:** low priority, third-party files and browser and network errors
  last.

What to do about a broken file, by status and source (in its insight's fix and prompt):

| Status | The site's own file | A third party's file |
| --- | --- | --- |
| 404 / 410 / 400 | Publish it, fix the link or redirect it (specific advice for addresses with `null` / `undefined`, favicons and fragments) | Update the address from the provider's documentation, or remove it |
| 403 / 401 / 451 | Check it's published and not protected; CDN bot, hotlink or region rules | Check the service's allowed domains, keys or region settings |
| 429 | Usually nothing to fix; the CDN's rate-limit rules if real visitors hit it | The visitor's own traffic: nothing to fix on the page; load it less often if frequent |
| 5xx / 408 | The CDN and origin logs; a fragment or API failing under load | The provider's outage: make sure the page works without it |
| 0 (no answer) | Use an https:// address on the site | Ad blockers or network: make sure the page works without it |

Trackers blocked by visitors' ad blockers (Google Tag Manager, Analytics, Meta, Hotjar, Adobe
Launch and others) are noise whatever their status.

Removed in the redesign (Dec 2026, at the portal owner's request: show each insight once): the six
summary cards, the In short card, the **Fix these first** list, the priority chips, the **Changes**
tab, **All findings**, and the tabs and tables of **Explore all data** (404s, broken files, speed by
page, blocks on a page, links and clicks, block health, redirects). What they showed is in the
insights, their details and the impact bar; each missing page has its own popup. The side panel for details was replaced by the
error-style popup for every type (Dec 2026, at the portal owner's request).

## If you fix this: the value of a fix

Every popup says what fixing the finding is worth, in visitors' terms (`value.js`). Asked by the
portal owner (Dec 2026), who chose measured gains and an engagement estimate; money and fix
verification were left for later.

- **The whole dashboard:** the same gains summed per impact area, each visit once, in **If you fix
  everything** in the gains panel (see [The screen](#the-screen)).
- **Measured gains** (straight from the data, per month: the period's numbers × 30 / its days):
  - every type: the visits a month that would no longer hit it ("~1,200 visits a month would load
    without the failing file", "… reach a working page instead of a dead end", "… without this
    error", "… where the click would work", "… could see the block, if it moved up");
  - speed (LCP, INP, TTFB): the time each slow visit would save, down to the "good" target
    ("1.7 s faster for each slow visit"), the visitors' waiting saved a month ("37 hours"), and the
    share of fast visits across the site before → after ("84% → 100% of visits load fast"); layout
    shift: the visits without the page jumping and the share of stable visits;
  - redirects: the redirect time each redirected visit would save and the waiting saved a month.
  These assume the fix brings every affected visit to the target: they are the most a fix can give.
- **Engagement estimate:** the share of visits that clicked something, with the problem against
  without it: for speed, visits to the same pages with a good reading (TTFB: across the site); for
  redirects, the same page's visits that weren't redirected; for errors and files, other visits to
  the same pages (or the rest of the site when those are fewer than 10 samples). When visits with
  the problem click less, it gives the extra engaged visits a month if they behaved like the others
  and a two-proportion z-test: **Likely real (95% confidence)** or **Could be chance: treat it as a
  hint**. It needs 10 samples on each side ("Not enough data to estimate" otherwise), says "No sign
  that it lowers engagement" when the rates are within a point, is hidden when the problem is on
  90% or more of its pages' views (the few views without it are unusual ones, e.g. visitors who left
  before the page's script ran, so no fair comparison), and isn't given (nor mentioned) for missing pages
  (no working version to compare with), clicks and reach (visits picked by what they clicked) and
  browser noise. It is a comparison, not proof: the visits can differ in other ways; a new run
  after the fix shows the real change.
- **Not shown, by design:** money (Operational Telemetry has no revenue; an optional value per
  conversion or cost per ad click is a later option), conversions (only for sites that send
  conversion checkpoints) and retention (there is no visitor or session id, so visits can't be
  linked).
- The analysis keeps one small record per page view for this (`viewFacts`: page, clicked, the four
  readings, redirect time).

## Fix leverage, root causes and segments

- **Fix leverage** (the "N fixes remove X% of the impact" over What to fix, and its order): the fewest fixes that remove the most impact, e.g.
  "3 fixes remove 77% of the impact across ~3,400 affected page views". Every finding keeps the page
  views it affects; a view's impact is the severity of its worst issue, so a view with several issues
  counts once, and fixing its worst issue lowers it to the next one. Fixes are picked greedily (each
  step the one that removes the most impact left); each shows what it adds and the running total,
  as a meter; a click opens the fix in the list. When no handful of fixes removes most of the
  impact, the card says it's spread over many smaller issues.
- **Error clustering:** the same root cause in different words is one finding. Browser wordings
  are normalized (Safari "Can't find variable: x" = Chrome "x is not defined"; "null is not an
  object (evaluating 'a.b')" = "Cannot read properties of null (reading 'b')" = Firefox "a is null";
  destructuring, not-a-function, invalid URL, JSON and missing-export families), then grouped: a
  missing global (a library not loaded) anywhere is one problem; otherwise the same normalized
  message in the same file or inline script. Page views are counted once per cluster; titles name
  the file ("… (3 variants) in quick-view.js"); the popup lists the variants.
- **Segments:** the **All visitors ▾** menu filters the whole briefing by **device** (iPhone / iPad,
  Android, Mac, Windows, Linux), **page type** and **locale** (the first path segment such as
  `/en/`, or the page's language), with view counts; **Show all** resets. A segment change
  re-analyses without reloading.
- **Page types** come from address rules, since Operational Telemetry records none. Defaults: home, cart and
  checkout, account, search, product (`/p/`, `/products/`, `/buy-…`), article, help, landing
  (`/offer`, `/promo`, `/shop-offer`), listing (`/c/`, `/shop…`, `/sale`), else Other. **Edit page
  types**: one rule per line, `Type: regular expression` (matched against the lower-case path,
  first match wins); invalid lines are shown; kept for the site for the session only (nothing
  stored).

## Block health

`block-health.js` measures each EDS block (hero, cards, carousel, header, footer…) across **every
page that has it**, because a block is fixed once in its code. It is not shown as a table: it groups
a block's problem on several pages into one insight, and gives that insight its fix prompt. What it
measures:

- **What it does:** the problems with enough data, as tags: "behind 62% of the layout shift
  problems", "behind 40% of slow loading (it holds the largest element)", "behind 30% of slow
  interactions" (each at least 5 samples and 15% of the site's), "a JavaScript error in its code"
  (2+ samples), "clicks on it that lead nowhere" (3+).
- **Slow loading:** its share of the site's slow loading readings, when it holds the element
  loading is measured on (LCP), and how often that is slow. **Layout shift**, **Slow interaction:**
  its share of the site's readings that aren't good. Orange from 15%, red from 30%. Hover: the
  elements (selectors) behind it.
- **JS errors:** page views with an error from its script (`/blocks/<name>/<name>.js`), and how many
  errors. **Dead clicks:** clicks on its elements with no link (menus and controls left out).
- **The block's fix prompt:** a prompt for a coding agent working in the repository: the block's files,
  its pages, each problem with its numbers and elements (errors with message and line), what to
  change, and to keep the block's content structure, check the pages and open a pull request.

The order is by impact, weighted as the findings are (slow loading 0.6, layout shift and slow
interaction 0.5, errors 0.8, dead clicks 0.35). The block of an element comes from Operational Telemetry's selector,
which starts at the block (".carousel .carousel-slide img" → carousel; ".block.hero" and
".hero-image" → hero; "header …" → header; ".default-content-wrapper" → default content); a
script's block from its path.

In the briefing, each page's speed insight names its block and how many other pages the same block
affects, with the block's fix prompt; the command line's In short says ("The carousel block is behind 100% of
the layout shift problems on 3 pages: one fix in blocks/carousel/, for a developer", at 30% or more,
or a JavaScript error in its code); the Markdown lists the blocks with
problems.

## In short (command line)

The app's briefing replaced its In short card; the command line still prints these up to three
plain-language lines and opens its Markdown with them, **built only from the
numbers** (`summary.js`: no AI service, nothing sent anywhere, the same result every time). Each
line has a dot (green good, orange needs work, red poor or worse, grey a note) and, where there is
one, a button to the detail.

1. **Speed:** Core Web Vitals at p75, the worst first ("Loading is poor: 4.3 s at the 75th
   percentile (good is under 2.5 s), with 60% of readings good"), or "Core Web Vitals are good: …";
   too few readings says so.
2. **Fix first:** from the fix leverage ("2 fixes remove 82% of the impact: slow loading on
   /products/a and the missing page /old. For a developer and an author (redirects
   sheet)"), or the biggest issue when there is no leverage.
3. **Thin data:** under 100 samples, "treat these as hints, or pick a longer period".

With a segment shown, the first line says which. Findings are named shortly ("the missing page
/old", "slow loading on /products", "the broken file /null"); who fixes them follows the code /
content split below. The same lines open the command line's Markdown (`<host>.md`), and the command line
prints them.

## Code or content: who fixes it

- **Code findings** (JavaScript errors, speed, dead clicks and clicked images, the site's own
  scripts and styles, addresses code builds from nothing such as `/null`) have **Copy fix prompt for
  a coding agent**: the finding with message, file, line, likely cause, browsers, pages and dates,
  asking a coding agent working in the repository (e.g. Claude Code) to find the root cause, make the
  smallest fix (not in `scripts/aem.js`), test it on the pages listed and open a pull request; or to
  say where it belongs if it isn't in the repository (an inline script authored in a page, a third
  party).
- **Content findings** (missing pages and redirects, goal blocks few visitors reach, a first block
  nobody clicks, third-party settings) keep **Ask Coworker**: a prompt with the finding and its
  evidence. Coworker works on Experience Workspace content and settings, not the GitHub code.
- `SKILL.md` is the matching Coworker skill.

## How it works

- **One load:** `optel.js` reads the Operational Telemetry bundles of the period from `bundles.aem.page` with the site's
  **domain key** (the one the [OpTel Explorer](https://www.aem.live/docs/optel-explorer) uses). Operational Telemetry
  keeps the data and the key under the domain as browsers report it: if the production URL has no
  data, or the key isn't for it, the app tries the same domain with or without `www.` and says
  "recorded as …". Only pages of the production site count, by each page's URL (a bundle's `host`
  is the server that collected it, e.g. rum.hlx.page); bots and preview pages (aem.page, aem.live)
  are left out.
- **The engine** (`engine.js`) loads the data once, tags each page view with its segments and
  analyses any segment on request. It runs in a **Web Worker** (`worker.js`), so a big site doesn't
  freeze the page; where module workers aren't available, on the page.
- **Modules** turn the page views into findings: `not-found.js` (404s, broken files), `speed.js`,
  `reliability.js` (redirects, errors, with `errors.js` for locations, explanations and clustering),
  `blocks.js`; `opportunities.js` ranks them and computes the fix leverage.
- **Sampling:** each sample (bundle) stands for its weight in views (usually 100). Findings carry
  their sample count; few samples are marked as thin data; redirects and the site's own errors need
  at least two samples to be listed, third-party and browser errors three.
- **Different from the OpTel Explorer, OpTel Detective and AEM Sites Optimizer:** those show, report
  or flag the data; this tool focuses on EDS block-level insight, root-cause clusters, fix leverage
  and fix prompts in the authoring and coding workflow.

## Ranking and priority

- **Impact** = views affected × how much it hurts: a missing page 1 (the visit is lost); a site
  error 0.8, a third-party error 0.2, browser or network noise 0.05; poor loading 0.6 (needs
  improvement 0.36); slow interaction 0.5; layout shift 0.4; slow server response 0.3; broken files
  0.6 × their severity; a dead click 0.35; a goal block few reach 0.12; clicked images and a first
  block nobody clicks 0.15; redirects by time and hops (a quick single hop 0.02).
- **Broken-file severity** by source and status: the site's own missing (404 / 410 / 400) 1,
  forbidden 0.9, server error 0.8, no answer 0.3, rate-limited 0.2; a third party's missing 0.6,
  forbidden 0.3, server error 0.2, rate-limited or no answer 0.1; trackers blocked by visitors 0.05.
- **Priority** = the share of the site's views affected, weighted: High at 5 % or more, Medium at
  1 %, else Low. Broken files use the priority their tab shows, so both places agree.
- **Redirects:** a hop count above 20 (browsers stop before that) is read as one redirect of
  unknown length.

## 404s from the telemetry only

The missing addresses come from the site's 404 page, which sends a `404` checkpoint with the page
the visitor came from. Each address is one finding: its views, the days it was seen, where visitors
came from (this site, a search engine, another site, direct) and the pages of this site that link
there. Scanners probing for weaknesses (`/wp-login.php`, `.env`, …) are never findings.

**Nothing is read from the site** (Dec 2026, the portal owner's decision): the earlier matching
against the site's `query-index.json`, `sitemap.xml` and redirects sheet (`redirects.json`) was
removed, with the command line's `--urls` and `--pages-from` and its redirects CSV. Why: a matched
destination is a guess; Operational Telemetry also runs on sites without those files (not only
Edge Delivery sites); and a browser can't read another site's files (no CORS), so it only worked
when the app was installed in the analysed site's own project. A published redirect is applied
before a visitor sees a 404, so the sheet check added little, and the popup's **Last seen** line says
when an address was last noticed. Finding the destination is Ask Coworker's job.

## Run it

**Experience Workspace app:** `tools/apps/optel-insights/optel-insights.html`, opened at
`https://da.live/app/<org>/<repo>/tools/apps/optel-insights/optel-insights` (add `?ref=<branch>`
to try a branch, `?ref=local` for `aem up`). Type the domain (the production CDN domain visitors
use: a site's org and repo don't give it), the domain key and the period, **Find opportunities**.
**OpTel Explorer**, the companion tool (https://www.aem.live/docs/optel-explorer: explore the same
data yourself, traffic, Core Web Vitals and engagement over time, with filters and shareable
views), is described in the app's README only (the line under the title was taken out in Dec
2026) and linked once, at the top right of the header ("Open in OpTel Explorer", a new tab). The link follows the form as you type: `domain`, `view` (`week` for 7 days,
`month` for 30, else `custom` with `startDate` and `endDate` ending yesterday) and `domainkey` (`year` for a year), as
Explorer links do (so it carries the key: share it only with people who may see the data). The
domain key's placeholder is "Your site's domain key", its tooltip "The same key you use in OpTel
Explorer; ask your site's admin…".
The app is **stateless**: no deep links (the domain key never goes in this page's address), nothing filled
in from the site configuration, nothing stored in the browser (page-type rules last for the
session). Inside Experience Workspace (a frame) its own top bar is hidden; when the browser refuses
the clipboard to the frame, the copy buttons fall back to the old copy command, then show the text
selected to copy by hand.

The app has no download or copy-the-whole-result buttons (removed at the portal owner's request,
Dec 2026): each finding has its own Ask Coworker or coding-agent prompt, and the command line
writes the whole result as JSON and Markdown.

**Command line** (Node 18+, nothing to install):

```sh
OPTEL_DOMAIN_KEY=… node tools/optel-insights/cli.mjs https://www.example.com --days 30
node tools/optel-insights/cli.mjs https://emigrationbrewing.com --open
```

Options: `--domain` (as Operational Telemetry records it, if it differs), `--optel-file <file>`,
`--days <n>`, `--out <folder>`. Writes `<host>.json` and `<host>.md` and prints the top findings.

## Files

| File | What it is |
| --- | --- |
| `../apps/optel-insights/optel-insights.html`, `.js`, `.css`, `icon.svg`, `README.md` | The Experience Workspace app (on Experience Workspace's shared nx2 styles), its icon and its user README. The page's own script, `optel-insights.js`, stays next to the page; the modules below are in its `scripts/` folder (`../apps/optel-insights/scripts/`). |
| `engine.js`, `worker.js` | Loads the data once, tags segments, analyses any segment; in a Web Worker. |
| `optel.js` | Loading the Operational Telemetry bundles; shared helpers (page views, devices, percentiles, priority). |
| `segments.js` | Device, page type (rules) and locale of each page view; segment counts and comparison. |
| `not-found.js` | 404s from the telemetry (views, days, where visitors came from, links on the site, the Coworker prompt); broken files (types, statuses, advice, priority). |
| `speed.js` | Core Web Vitals by page and device, the element behind them, fixes. |
| `reliability.js` | Redirect hops and cost; JavaScript errors in variants and clusters. |
| `errors.js` | Error locations, explanations, browser names, message normalization and clustering. |
| `blocks.js` | Block reach and clicks per page, links, dead clicks (counted in visits: three clicks by one visitor are one visit; an element needs 3 visits to be a finding), block types. |
| `opportunities.js` | Runs the modules; ranks the findings; fix leverage; prompts (Coworker and coding agent); Markdown. |
| `block-health.js` | Block health: per block across pages, its share of slow loading, layout shift and slow interactions, errors from its code, dead clicks; the coding-agent prompt. |
| `detail.js` | What an insight's popup shows: where, cause, browsers, views per day, the table for its type, the pages. |
| `value.js` | If you fix this: the measured gains of a fix (visits, time saved, share of fast visits) and the engagement estimate; the same per impact area and overall for the gains panel; the per-view records it reads. |
| `insights.js` | The briefing: findings grouped into root causes (insights) with plain titles, why, owner, next step and action; the site summary's numbers, the leverage over insights. |
| `summary.js` | The executive summary (In short): plain-language lines from the numbers, with their actions; Markdown. |
| `cli.mjs` | The command line (not served: `.hlxignore`). |
| `SKILL.md` | The Coworker / assistant skill. |

## Limits

- **Operational Telemetry is sampled:** small pages need longer periods, and every number is an estimate (shown with
  its sample count). It records one stack frame per error (no full stack trace, no variable values)
  and the page reached after a redirect, not the old address.
- **iPhones before iOS 26** don't report Core Web Vitals; most bots don't run scripts, so bot
  traffic is undercounted (and left out).
- **No page types in Operational Telemetry:** they come from address rules, which may need editing per site.
- **Nothing personal is recorded:** no form values, user ids or full browser details, so there is
  no retention or journey across visits, and no revenue.
- **The domain key** is needed (typed in the tool, never stored by it except in the address).

## Popup review (Dec 2026)

Every popup type was read on test data and the open demo data, and these were fixed:
- **Clicks on things that aren't links** counted clicks, so one visitor clicking three times made a
  finding and its share mixed clicks with views; they now count visits ("~200 visits clicked it and
  nothing happened (8.3% of the page's visits; ~300 clicks in all)").
- **"Loads slowly on mobile"** said "on mobile" whenever phones were slow, even when desktops were as
  slow; it now needs desktops to be fine (or too few to tell).
- **Views** says its period ("~36,000 in the last 30 days"), next to the tiles' "a month"; "1 sample".
- **What the data shows** no longer repeats the samples and the block for clicks; the reach finding
  keeps its blocks above the element.
- **Wording:** Where reads the same for clicks as for speed ("the element … in the … block
  (blocks/…/)"); a broken file's cause reads "404 Not found. Nothing exists…"; a missing page's How
  to fix says it once.
- **Engagement** shows nothing where it isn't estimated (missing pages, clicks and reach, browser
  noise), as when the problem is on almost every view.

## Hosting

The app is served from this repository by Edge Delivery Services (AEM Code Sync):
- **Experience Workspace:** `https://da.live/app/mkbansal1/optel-insights/tools/apps/optel-insights/optel-insights`
  (add `?ref=<branch>` to try a branch, `?ref=local` for `aem up`);
- **on its own:** `https://main--optel-insights--mkbansal1.aem.live/tools/apps/optel-insights/optel-insights.html`.

It reads only the Operational Telemetry bundles API (with the domain key typed in it) and
Experience Workspace's shared styles and components from da.live, so it can be served from any
repository: it doesn't analyse the site it's served from.

**Proposing it to adobe-rnd/aem-apps (optional):**
1. Open an issue there describing the app.
2. Fork the repository, copy `tools/apps/optel-insights/` into it, run `npm run lint` and
   `npm run license:check` (every file has the Apache 2.0 header), and add AEM Code Sync to the fork.
3. Test in the fork: `https://da.live/app/<you>/aem-apps/tools/apps/optel-insights/optel-insights`.
4. Add the row to their README's table and open the PR (start it with the issue ID), with the fork's
   test link:

   | **OpTel Insights** |https://da.live/app/adobe-rnd/aem-apps/tools/apps/optel-insights/optel-insights | [`tools/apps/optel-insights`](tools/apps/optel-insights/README.md) | Turn a site's Operational Telemetry into a ranked, valued list of fixes with Coworker and coding-agent prompts | App |

**The DA Marketplace:** send the row to the Experience Workspace team: Title OpTel Insights,
Category Extension, Type App, Doc Url the app's README on GitHub, Try Url the app's Experience
Workspace address above, Status Early Access, Logo the app's `icon.svg` (or a 512 px PNG of it).

## Testing

Each feature was tested in a browser (desktop and phone) with:

- the real open data of emigrationbrewing.com (through the Web Worker);
- simulated data built from real cases: a large site (~640,000 views, ~440 findings: grouping,
  paging, leverage, sticky headers), retail-shaped pages (products, listings, landing pages, `/en/` and
  `/ar/`, iPhone / Android / desktop: segments, comparison, page-type rules) and the error wordings
  seen on large real sites (clustering, explanations, the popup);
- a hand-calculated example for the fix leverage;
- block health: planted data (a hero holding slow loading, a carousel causing the layout shift on 3
  pages, a cards block throwing an error, a teaser with dead clicks) in Node and in the app on
  desktop and phone, the fix prompt, the summary line; block names from many selector forms;
- the briefing (Dec 2026 redesign): planted data (block problems, a new and a fixed 404) on desktop
  and phone: the health strip, the insights and their order, the area tags, every details
  panel and its actions (copy prompt, Coworker, error details),
  the impact bar and its filter, one insight and popup per missing page (faked live pages, the
  sheet row copied, probes left out), every type's popup, the segment menu, the folded form; the open data (every insight's panel);
- the executive summary: planted data (poor loading on Android, regressions, a fix) in the app on
  desktop and phone, its buttons (open a finding, a tab, a segment); the open data (good vitals,
  thin data) in the app and on the command line;
- the value of a fix: planted data (a slow home page whose slow visits click 20% against 60%, an
  error, a failing file, a redirect) in Node and in every popup on desktop and phone; the open data
  (thin data: "Not enough data to estimate" on every insight);
- the command line on the open data;
- production readiness (Dec 2026): every form and data error (empty fields, not a domain, a wrong
  key, an unknown domain, an aem.page address) and where the focus goes; the form with
  Experience Workspace's components blocked (the plain fields); axe-core (WCAG 2.1 AA and best
  practices) on the form, the results and the popups, light and dark (fixed: status text in the
  darker `--good-ink` / `--warn-ink` / `--bad-ink`, Spectrum 2's 1100 shades, grey labels in
  `--s2-gray-700`, the popup body focusable for keyboard scrolling): no issues except the
  accent button's white text in dark (3.5:1, Experience Workspace's own component); keyboard
  (carousel arrows on focus, popups opened with Enter, Esc returns to the row, tooltips); a 375px
  phone (no sideways scrolling); three months of the open data (seconds). Chrome only here:
  Safari and Firefox weren't run; the features used (`light-dark()`, exclusive `<details>`,
  module workers with a fallback, form-associated custom elements) need Safari 17.5+ and
  Firefox 130+.

## Roadmap

From the review with the team (P0 first):

1. **Done (Phase 1):** fix leverage, error clustering, segments (device, page type, locale) with
   editable page types, the Web Worker.
2. **Removed (Dec 2026): compare periods** (this period against the previous one, New / Worse /
   Better / Fixed per finding): the portal owner found it didn't prove its value. **Done (Dec
   2026): the value of a fix** (measured gains and an engagement
   estimate in every popup). Next: fix verification before vs after a chosen date (a release),
   optional money inputs (value per conversion, cost per ad click), then release correlation.
3. **Done (Phase 3, part 1): block health:** per EDS block across pages, its share of slow loading,
   layout shift and slow interactions, errors from its code and dead clicks, with a fix prompt per
   block. Done: the block named on each page's speed insight, with its prompt.
4. **Phase 4, AI-native layer:** **done: an executive summary built from the numbers (In short)**;
   next an AI-written one, once an LLM service is chosen; root-cause narratives; a fix planner (export to Jira or GitHub
   Issues); reproduction steps and Playwright tests in the code prompts; the analysis exposed as a
   skill and MCP tools so assistants answer with real numbers.
5. **Done (Dec 2026): the briefing redesign:** health strip, insights (root causes, plain language,
   next step), the impact bar as a filter, the error-style popup for every insight
   (one per missing page), no tabs or tables, compact rows with area tags, one segment menu, the
   folded form.
6. **Later:** release correlation (GitHub commits, the Edge Delivery publish log), resource
   intelligence (slow fragments and JSON calls), third-party intelligence by vendor, performance
   diagnosis (delivery, loading, rendering, interaction), a remediation agent and a fix verification
   agent (GitHub Actions), multi-site benchmarking; other modules (form funnel, campaign landing
   pages, localization demand, journeys and dead ends).

Open decisions: an LLM service for an
AI-written summary (who hosts it, which key, may Operational Telemetry data be sent to it); how this sits next to the
OpTel Explorer, OpTel Detective and AEM Sites Optimizer.
