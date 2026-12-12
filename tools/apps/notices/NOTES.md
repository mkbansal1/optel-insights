# Notices: notes for agents and maintainers

Read this before changing the Notices app or panel; update it in the same pull request. The user
guide is [README.md](README.md).

## What and why

Site admins need to tell editors about build plans, outages, next steps and greetings inside
Experience Workspace. Experience Workspace (da-live and da-nx code, Dec 2026) has **no
customer-authored announcements**: its "What's new" dialog reads Adobe's own page on da.live; the
site's `apps` sheet only adds cards to the Apps page; library plugins and panels open on click;
toasts exist only inside an app. Its shell (top bar, file browser) loads only from `adobe/da-nx`
(`?nx=<branch>` → `<branch>--da-nx--adobe.aem.live`, `?nx=local` → localhost:6456 on the
editor's own machine), so a site can't add a banner to it.

The plan the owner chose (12 Dec 2026): **1.** this app and panel, which a site controls; **2.** a
proposal to Adobe (feature request and pull request on `adobe/da-nx`) for a banner in the shell
that reads the same sheet. Step 2 is public: ask the owner before posting anything.

A clickable stand-in for the shell experience (sign-in dialog, a bar per folder and page) lives
on the branch `ew-notices` (`tools/ew-notices/demo.html`), never to be merged.

## Files

```
tools/apps/notices/
  notices.html, app.js   the app (da.live/app/<org>/<site>/tools/apps/notices/notices)
  panel.html, panel.js   the library plugin for the editor (the page being edited)
  notices.css            a notice and the notices bar (shared)
  app.css                the app's and the panel's page styles
  scripts/notices.js     the sheet, the rules, the rendering (shared)
  icon.svg, README.md, NOTES.md, package.json ("type": "module")
```

## Rules

- **The sheet** is `/<org>/<site>/.da/notices` (in `.da` so it's never published), read from
  `https://admin.da.live/source/<org>/<site>/.da/notices.json` with the editor's token
  (`actions.daFetch` from the SDK). 404 = no sheet yet (the app shows the columns and **Copy
  example rows**); 401 / 403 = no access. A sheet or the `notices` (else first) of several.
- **Columns:** `id`, `type` (`outage` | `plan` | `next-step` | `info` | `greeting`; unknown →
  info), `title`, `message`, `link` (https only), `link-text`, `scope`, `start`, `end`,
  `dismissible` (`no` keeps it on screen). Rows without an id or title are left out.
- **Dates:** ISO (`2026-12-19`), also `12/19/2026` and sheet serial numbers; both days included;
  empty = open-ended; "today" in the editor's own time zone.
- **Scope:** `/` the whole site; `/products/*` (or `products/`) a folder and everything in it;
  `/products/widget` one page (`.html` and `/index` are ignored).
- **Order:** outages first, then the most specific (page, folder, site), then as authored. The
  panel shows 5, the app's preview all.
- **Dismissing:** per site in `localStorage` (`ew-notices:dismissed:<org>/<site>`), so per
  browser; the app's preview ignores it.
- **The app and panel write nothing.** A "Create the notices sheet" button was dropped: writing to
  a site's content is the admin's own action in Experience Workspace.

## Way of working

As for OpTel Insights (see `tools/apps/optel-insights/NOTES.md`, section 7): a branch and a pull
request with a branch preview link, lint before pushing, licence headers, light only, Experience
Workspace's nx2 styles, made-up data in tests, ask before anything public or any change to a
site's Experience Workspace content or settings.

## Testing

Outside Experience Workspace the SDK never answers (the app says where to open it). To test, frame
the page from an http page that posts `{ ready: true, token, context: { org, repo, path } }` with a
`MessagePort` (as the shell does), and answer `admin.da.live/source/**` with a sheet (Playwright
`context.route`); Chrome needs `--disable-features=LocalNetworkAccessChecks` for localhost frames.
Check: the app's groups (live, coming up, ended) and preview, the panel for a page, 404 (setup
steps, copy), 403 (message).

## Open

- Try it in Experience Workspace on a real site: the sheet in `.da`, the `library` and `apps`
  rows (the owner adds them, or asks for them explicitly).
- The proposal to Adobe for a shell banner (and a sign-in dialog) reading the same sheet.
- Dismissing per person (needs storage beyond the browser), audiences (roles, groups).
