#!/usr/bin/env node
/*
 * OpTel Insights from the command line (Node 18+, no install):
 *
 *   OPTEL_DOMAIN_KEY=… node tools/optel-insights/cli.mjs https://www.example.com
 *   node tools/optel-insights/cli.mjs https://emigrationbrewing.com --open
 *
 * Operational Telemetry data
 *   OPTEL_DOMAIN_KEY      your site's domain key, as in OpTel Explorer (environment variable)
 *   --open                the site's data is open (as emigrationbrewing.com's is)
 *   --optel-file <file>   Operational Telemetry bundles saved to a file
 *                         (the bundles API's answer, { "rumBundles": [ … ] })
 *   --days <n>            days of data, up to yesterday (default 30)
 *   --domain <host>       the domain as Operational Telemetry records it (default: the site's host)
 *
 *   --out <folder>        where to write the results (default optel-insights)
 *
 * Writes <host>.json and <host>.md, and prints the top opportunities. Everything comes from the
 * Operational Telemetry data: nothing is read from the site.
 */
/* eslint-disable no-console */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadBundles } from '../apps/optel-insights/scripts/optel.js';
import {
  analyze, rank, reportMarkdown, leverage,
} from '../apps/optel-insights/scripts/opportunities.js';
import { executiveSummary, summaryMarkdown } from '../apps/optel-insights/scripts/summary.js';

const args = process.argv.slice(2);
const VALUED = ['--optel-file', '--rum-file', '--days', '--domain', '--out'];
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const site = args.find((a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1]));
if (!site || args.includes('--help')) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0].replace(/^#!.*\n\/\*\n?/, '').replace(/^ \* ?/gm, ''));
  process.exit(site ? 0 : 1);
}

const { host } = new URL(/^https?:\/\//.test(site) ? site : `https://${site}`);
const key = args.includes('--open') ? 'open' : (process.env.OPTEL_DOMAIN_KEY || process.env.RUM_DOMAIN_KEY);
// --rum-file and RUM_DOMAIN_KEY: the names from before Operational Telemetry was renamed
const dataFile = opt('optel-file', opt('rum-file'));
if (!key && !dataFile) {
  console.error('Set OPTEL_DOMAIN_KEY (your site\'s domain key, the same as in OpTel Explorer), or give --optel-file.');
  process.exit(1);
}

let bundles = [];
if (dataFile) bundles = bundles.concat(JSON.parse(readFileSync(dataFile, 'utf8')).rumBundles);
if (key) {
  const days = Number(opt('days', 30));
  process.stdout.write(`Reading ${days} days of Operational Telemetry data for ${opt('domain', host)} `);
  bundles = bundles.concat(await loadBundles({
    domain: opt('domain', host),
    domainKey: key,
    days,
    onProgress: () => process.stdout.write('.'),
  }));
  process.stdout.write('\n');
}

const report = analyze(bundles, { host });
if (!report.profile.samples) {
  console.error(`No Operational Telemetry data for ${host} in this period. Check the domain (with or without www: --domain).`);
  process.exit(1);
}

report.opportunities = rank(report);
report.leverage = leverage(report.opportunities, report.viewWeights);

const out = resolve(opt('out', 'optel-insights'));
mkdirSync(out, { recursive: true });
const base = join(out, host);
writeFileSync(`${base}.json`, `${JSON.stringify(report, null, 2)}\n`);
writeFileSync(`${base}.md`, reportMarkdown(report, { intro: summaryMarkdown(report) }));

const p = report.profile;
console.log(`\n${host}: ~${Math.round(p.views).toLocaleString('en')} views (${p.samples} samples, ${p.from} to ${p.to})${report.otherHosts ? `, ${report.otherHosts} samples from other hosts left out` : ''}`);
console.log('\nIn short:');
executiveSummary(report).forEach((l) => console.log(`  - ${l.text}`));
console.log(`\n${report.opportunities.length} opportunities:`);
report.opportunities.slice(0, 15).forEach((o, i) => {
  console.log(`  ${String(i + 1).padStart(2)}. [${o.priority}] ${o.title}`);
});
console.log(`\nWrote ${base}.json and .md`);
