/*
 * Copyright 2026 Adobe Systems Incorporated
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
/*
 * OpTel Insights, the executive summary: a few plain-language lines at the top of a result,
 * built only from the numbers (no AI service, nothing sent anywhere). In order: how fast the site
 * is, what to fix first, and a warning when
 * the data is thin.
 * Each line says how sure it is through its wording; nothing is claimed that the data doesn't show.
 */
import { METRICS, rate, format } from './speed.js';
import { isCode } from './opportunities.js';

const NAME = { lcp: 'loading', cls: 'layout shift', inp: 'interaction' };
const RATING = { good: 'good', 'needs-improvement': 'needs work', poor: 'poor' };
const views = (n) => {
  const v = Math.round(n);
  if (v >= 10000) return `~${new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(v)}`;
  return `~${v.toLocaleString('en')}`;
};
const pct = (x) => `${Math.round(x * 100)}%`;
// cut at a word, with an ellipsis
const short = (t, max = 72) => {
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max * 0.6)).trimEnd()}…`;
};
const path = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '') || '/';

// a block selector in words: "footer form.signup" → "the signup form in the footer"
export function blockWords(name) {
  const t = String(name || '').trim().split(/\s+/);
  const [tag, cls] = (t[t.length - 1] || '').split('.');
  let w = cls ? cls.replace(/[-_]+/g, ' ') : tag;
  if (cls && ['form', 'nav', 'section', 'button'].includes(tag) && !w.includes(tag)) w = `${w} ${tag}`;
  const within = t.length > 1 && ['header', 'footer'].includes(t[0]) ? ` in the ${t[0]}` : '';
  return `the ${w}${within}`;
}

// a finding's short name, for a sentence: "the missing page /old", "slow loading on /products"
export function nameOf(o) {
  const page = o.page ? short(path(o.page), 48) : '';
  switch (o.kind) {
    case '404': return `the missing page ${page || short(o.id.slice(4), 48)}`;
    case 'file': return `the broken file ${short(o.title.split(': ').pop(), 48)}`;
    case 'lcp': return `slow loading on ${page}`;
    case 'cls': return `layout shift on ${page}`;
    case 'inp': return `slow interaction on ${page}`;
    case 'ttfb': return 'slow server responses';
    case 'redirect': return `redirects before ${page}`;
    case 'error': return `a JavaScript error${page ? ` on ${page}` : ''}`;
    case 'dead-click': return `clicks on ${short(o.source || '', 40)} that lead nowhere`;
    case 'image-click': return `clicks on images in ${short(o.block || '', 40)}`;
    case 'reach': return `${blockWords(o.name || '')} (few visitors reach it)`;
    case 'top-block': return `the first block on ${page}`;
    default: return `“${short(o.title, 60)}”`;
  }
}
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const listOf = (items) => {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
};

// who fixes a finding
function whoFixes(o) {
  if (isCode(o)) return 'a developer';
  if (['not-found', 'redirects'].includes(o.module)) return 'an author (redirects sheet)';
  if (o.module === 'blocks') return 'an author (page content)';
  return 'an author';
}

// several findings: "an author (page content, redirects sheet) and a developer"
function whoFixesAll(list) {
  const roles = list.map(whoFixes);
  const where = [...new Set(roles.filter((r) => r.startsWith('an author'))
    .map((r) => (r.match(/\((.*)\)/) || [])[1]).filter(Boolean))];
  const out = [];
  if (roles.some((r) => r.startsWith('an author'))) out.push(`an author${where.length ? ` (${where.join(', ')})` : ''}`);
  if (roles.includes('a developer')) out.push('a developer');
  return listOf(out);
}

// 1. how fast the site is: Core Web Vitals at p75, worst first
function healthLine(report) {
  const s = report.speed.site;
  const rated = ['lcp', 'cls', 'inp']
    .filter((k) => s[k] && s[k].samples >= 10)
    .map((k) => ({ k, rating: rate(k, s[k].p75), m: s[k] }));
  if (!rated.length) {
    return {
      tone: 'none',
      text: 'Too few speed readings in this period to judge loading, layout shift or interaction (iPhones before iOS 26 send none).',
    };
  }
  const order = { poor: 0, 'needs-improvement': 1, good: 2 };
  rated.sort((a, b) => order[a.rating] - order[b.rating]);
  const bad = rated.filter((x) => x.rating !== 'good');
  const good = rated.filter((x) => x.rating === 'good');
  if (!bad.length) {
    return {
      tone: 'good',
      text: `Core Web Vitals are good: ${listOf(rated.map((x) => `${NAME[x.k]} ${format(x.k, x.m.p75)}`))} at the 75th percentile.`,
      action: { tab: 'tab-speed' },
    };
  }
  const worst = bad[0];
  const rest = bad.slice(1).map((x) => `${NAME[x.k]} ${RATING[x.rating]} (${format(x.k, x.m.p75)})`);
  const fine = good.length ? ` ${cap(listOf(good.map((x) => NAME[x.k])))} ${good.length === 1 ? 'is' : 'are'} good.` : '';
  return {
    tone: worst.rating === 'poor' ? 'bad' : 'warn',
    text: `${cap(NAME[worst.k])} is ${RATING[worst.rating]}: ${format(worst.k, worst.m.p75)} at the 75th percentile (good is under ${format(worst.k, METRICS[worst.k].good)}), with ${pct(worst.m.good)} of readings good${rest.length ? `; ${listOf(rest)}` : ''}.${fine}`,
    action: { tab: 'tab-speed' },
  };
}

// 2. what to fix first: the fix leverage, or the top finding
function fixFirstLine(report) {
  const opps = report.opportunities || [];
  if (!opps.length) {
    return { tone: 'good', text: 'Nothing to fix in this period: no missing pages, broken files, slow pages, redirect costs or site errors with enough data.' };
  }
  const lev = report.leverage;
  if (lev && lev.picks.length) {
    const reach = (lev.picks.findIndex((p) => p.cumulative >= 0.7) + 1) || lev.picks.length;
    const n = Math.min(reach, 3);
    const first = lev.picks.slice(0, n).map((p) => opps[p.index]);
    const who = whoFixesAll(first);
    const spread = lev.picks[reach - 1].cumulative < 0.7;
    return {
      tone: first[0].priority === 'high' ? 'bad' : 'warn',
      text: spread
        ? `Fix first: ${nameOf(first[0])} (${views(first[0].affected)} views); the rest is spread over many smaller issues. For ${who}.`
        : `Fix first: ${reach} ${reach === 1 ? 'fix removes' : 'fixes remove'} ${pct(lev.picks[reach - 1].cumulative)} of the impact: ${listOf([...first.map(nameOf), ...(reach > first.length ? [`${reach - first.length} more`] : [])])}. For ${who}.`,
      action: { open: lev.picks[0].index },
    };
  }
  const o = opps[0];
  return {
    tone: o.priority === 'high' ? 'bad' : 'warn',
    text: `Biggest issue: ${nameOf(o)} (${views(o.affected)} views), for ${whoFixes(o)}.`,
    action: { open: 0 },
  };
}

// 3b. a block behind much of a problem: fixed once in its code
function blockLine(report) {
  const k = (report.blockHealth || []).find((x) => x.issues.length && x.block !== 'default content');
  if (!k) return null;
  const main = k.issues[0];
  const strong = ['cls', 'lcp', 'inp'].includes(main.metric) ? k[main.metric].share >= 0.3 : main.metric === 'errors';
  if (!strong) return null;
  const where = ['header', 'footer'].includes(k.block) ? `the ${k.block}` : `the ${k.block} block`;
  // "is behind 62% of …", "has a JavaScript error in its code"
  const says = (x) => (x.text.startsWith('behind') ? `is ${x.text}` : `has ${x.text}`);
  const rest = k.issues.slice(1, 3).map(says);
  return {
    tone: 'warn',
    text: `${cap(where)} ${says(main)}${k.pages > 1 ? ` on ${k.pages} pages` : ''}${rest.length ? `, and ${listOf(rest)}` : ''}: one fix in blocks/${k.block}/, for a developer.`,
    action: { tab: 'tab-blocks' },
  };
}

// 4. thin data
function thinLine(report) {
  const n = report.profile.samples;
  if (n >= 100) return null;
  return {
    tone: 'none',
    text: `Thin data: ${n} samples (${views(report.profile.views)} views). Treat these as hints, or pick a longer period.`,
  };
}

/**
 * The summary lines: { tone: 'good' | 'warn' | 'bad' | 'none', text, action? }, where an
 * action is { open: <opportunity index> }, { tab: <tab id> } or { segment: { dim: value } }.
 */
export function executiveSummary(report) {
  if (!report || !report.profile) return [];
  const f = report.filter || {};
  const seg = Object.values(f).filter(Boolean);
  const lines = [
    healthLine(report),
    fixFirstLine(report),
    blockLine(report),
    thinLine(report),
  ].filter(Boolean);
  if (seg.length) lines.unshift({ tone: 'none', text: `For ${seg.join(' · ')} only (${views(report.profile.views)} views).` });
  return lines;
}

export function summaryMarkdown(report) {
  const lines = executiveSummary(report);
  if (!lines.length) return '';
  return ['## In short', '', ...lines.map((l) => `- ${l.text}`), ''].join('\n');
}
