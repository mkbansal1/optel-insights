# Notices

Messages from a site's admins to its editors in Experience Workspace: build plans, outages, next
steps, greetings. Admins write them in one sheet; editors see the ones for the page they're on in
the editor's **Notices** panel, and everyone can see them all in the **Notices** app.

## Open it

- The app: **https://da.live/app/mkbansal1/optel-insights/tools/apps/notices/notices**
- The panel: in the editor, open the tools panel and pick **Notices** (once it's set up, below).

Both read the notices with your own Experience Workspace sign-in, and write nothing.

## Set it up for a site

1. **The notices sheet.** In the site's content, in the `.da` folder (it's never published), create
   a sheet named `notices`. The app's **Copy example rows** gives you the header row and two
   examples to paste. One row per notice:

   | Column | What to put in it |
   | --- | --- |
   | `id` | A short unique name, e.g. `maintenance-dec-19` (a dismissed notice stays away by its id) |
   | `type` | `outage`, `plan`, `next-step`, `info` or `greeting` |
   | `title`, `message` | The notice, in a line or two |
   | `link`, `link-text` | Optional: an https link and its words |
   | `scope` | `/` the whole site, `/products/*` a folder and everything in it, `/products/widget` one page |
   | `start`, `end` | Dates (`2026-12-19`), both included; empty for no limit |
   | `dismissible` | `yes` or `no` (e.g. an outage editors must keep seeing) |

2. **The panel in the editor.** In the site's settings (`https://da.live/config#/<org>/<site>/`),
   on the `library` tab, add a row: `title` **Notices**, `path`
   `https://main--<site>--<org>.aem.live/tools/apps/notices/panel.html`.
3. **The app on the Apps page.** On the `apps` tab, add a row: `title` **Notices**,
   `description` "Messages for editors from the site's admins", `image`
   `https://main--<site>--<org>.aem.live/tools/apps/notices/icon.svg`, `path`
   `https://da.live/app/<org>/<site>/tools/apps/notices/notices`.

Editors need read access to the site's `.da` folder to see the notices.

## What editors see

- Outages first, then the notices for this page, then its folder, then the whole site; up to five
  in the panel (three in a bar), the rest behind **Show N more**.
- Each notice from its `start` to its `end` day; **×** hides one in that browser (not the ones
  marked `dismissible: no`); **Show dismissed again** brings them back.

## Good to know

- Experience Workspace has no place of its own for a site's notices on top of its screens (Dec
  2026): the panel and the app are as close as a site can get. A banner in Experience Workspace's
  own header would need Adobe to add it.
- Dismissing is remembered per browser, not per person.
