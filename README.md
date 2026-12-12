# OpTel Insights

Analyze site telemetry, surface key insights, grow conversion.

OpTel Insights reads an AEM Edge Delivery Services site's Operational Telemetry (the sampled,
privacy-first data every Edge Delivery site collects from real visits) and turns it into one
briefing: what hurts visitors, what to fix first, and what each fix is worth. Each finding comes
with a fix prompt for a coding agent, or an **Ask Coworker** prompt for authors.

## Open it

- In Experience Workspace: https://da.live/app/mkbansal1/optel-insights/tools/apps/optel-insights/optel-insights
- On its own: https://main--optel-insights--mkbansal1.aem.live/tools/apps/optel-insights/optel-insights.html

Type the site's live domain, its domain key (the same one you use in
[OpTel Explorer](https://www.aem.live/docs/optel-explorer)) and a period. Try it with
`emigrationbrewing.com` and the key `open`: that site's data is open to everyone.

## What's here

| Folder | What it is |
| --- | --- |
| [`tools/apps/optel-insights`](tools/apps/optel-insights/README.md) | The app (no build step, no dependencies): what users read is in its README; the design notes (decisions, history, what's open) in [`NOTES.md`](tools/apps/optel-insights/NOTES.md). |
| [`tools/optel-insights`](tools/optel-insights/README.md) | The developer documentation and the Coworker skill (`SKILL.md`). Not served. |
| [`tools/apps/notices`](tools/apps/notices/README.md) | A second app, **Notices**: messages from a site's admins to its editors in Experience Workspace (an app and an editor panel, from one sheet). Notes in [`NOTES.md`](tools/apps/notices/NOTES.md). |

The rest is the [AEM boilerplate](https://github.com/adobe/aem-boilerplate) that serves the app.

## Privacy

The data is read in the browser with the domain key you type; the key is never stored. Nothing is
written to the site or to Experience Workspace, and nothing is read from the site itself.

## Develop

```sh
npm i
npx -y @adobe/aem-cli up --no-open   # http://localhost:3000/tools/apps/optel-insights/optel-insights.html
npm run lint
```

## Licence

Apache License 2.0, see [LICENSE](LICENSE).
