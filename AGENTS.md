# AGENTS.md

Edge Delivery Services. Read a block first. Omissions are in the repo or known.

## Avoid
- `scripts/aem.js` is vendored. Never edit.
- Markup comes from the backend. `curl localhost:3000/x.plain.html` first.
- `buildAutoBlocks` rewrites content before your block runs.
- Authors omit and add cells. Decorate defensively.
- No build step; devDependencies only.
- Scope CSS to `.blockname`; `-wrapper`/`-container` are section classes.
- `fragment/fragment.js` is the only cross-block import. Otherwise use `/scripts/`.

## Outdated
- `fstab.yaml`, `helix-query.yaml`, `paths.json` are retired. Config lives at tools.aem.live.

## Remember
- `npx -y @adobe/aem-cli up`: local code, previewed content.
- Merging `main` ships code; content publishes separately.
- A PR without a `{branch}--optel-insights--mkbansal1.aem.page/{path}` link is rejected.
- All committed files are served. Use `.hlxignore`.
- Skills: `/plugin marketplace add adobe/skills`, then `aem-edge-delivery-services` (23 skills). For docs, search `site:www.aem.live <terms>`.

## OpTel Insights
- This repository serves the OpTel Insights app, `tools/apps/optel-insights/`.
- Read `tools/apps/optel-insights/NOTES.md` before changing it: what the tool is, how it works, its business rules, the owner's decisions and way of working. Update it in the same PR as any change.

## Notices
- It also serves Notices (messages from a site's admins to its editors in Experience Workspace), `tools/apps/notices/`.
- Read `tools/apps/notices/NOTES.md` before changing it, and update it in the same PR.
