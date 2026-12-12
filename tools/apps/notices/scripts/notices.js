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
 * Notices for editors: messages a site's admins author in one sheet, shown to the site's editors
 * in Experience Workspace (the Notices app and the Notices panel in the editor).
 *
 * The sheet is /.da/notices in the site's Experience Workspace content (so it's never published),
 * one row per notice: id, type (outage | plan | next-step | info | greeting), title, message,
 * link, link-text, scope ("/" the whole site, "/products/*" a folder and everything in it,
 * "/products/widget" one page), start and end (dates, both included; empty = open-ended) and
 * dismissible (yes | no).
 */

export const SHEET = '/.da/notices';
export const COLUMNS = ['id', 'type', 'title', 'message', 'link', 'link-text', 'scope', 'start', 'end', 'dismissible'];

export const TYPES = {
  outage: { label: 'Outage', icon: 'warning' },
  plan: { label: 'Build plan', icon: 'calendar' },
  'next-step': { label: 'Next step', icon: 'check' },
  info: { label: 'Info', icon: 'info' },
  greeting: { label: 'Greetings', icon: 'star' },
};

const ICONS = {
  warning: '<path d="M8 1.8 15 14H1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 6v3.6M8 11.6v.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  calendar: '<rect x="1.8" y="3" width="12.4" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M1.8 6.5h12.4M5 1.5v3M11 1.5v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  check: '<circle cx="8" cy="8" r="6.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m5 8.2 2 2 4-4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  info: '<circle cx="8" cy="8" r="6.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 7.2v4M8 4.6v.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  star: '<path d="m8 1.6 1.9 4 4.4.5-3.3 3 .9 4.3L8 11.2l-3.9 2.2.9-4.3-3.3-3 4.4-.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
};
export const icon = (name) => `<svg class="notice-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">${ICONS[name] || ICONS.info}</svg>`;

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

// today as an ISO date, in the editor's own time zone
export const todayIso = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// a date cell as an ISO date: "2026-12-19", or what a sheet may hold ("12/19/2026", a serial
// number); anything else is left empty (open-ended)
export function isoDate(v) {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const us = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (us) return `${us[3]}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`;
  if (/^\d{5}$/.test(s)) return todayIso(new Date(Date.UTC(1899, 11, 30) + Number(s) * 86400000));
  return '';
}

// a scope as written ("products", "/products/", "/products/*") in one form
export function normalizeScope(v) {
  let s = String(v ?? '').trim();
  if (!s || s === '/' || s === '*' || s === '/*') return '/';
  const folder = s.endsWith('*') || s.endsWith('/');
  s = s.replace(/\*+$/, '').replace(/\/+$/, '').replace(/\.html$/, '');
  if (!s.startsWith('/')) s = `/${s}`;
  return folder ? `${s}/*` : s;
}

// the rows of the sheet (one sheet, or the first / "notices" of several) as notices; a row
// without an id or title is left out, an unknown type is info
export function readNotices(json) {
  let rows = [];
  if (json && Array.isArray(json.data)) rows = json.data;
  else if (json && json[':names']) {
    const name = json[':names'].includes('notices') ? 'notices' : json[':names'][0];
    rows = (json[name] && json[name].data) || [];
  }
  return rows
    .map((r) => {
      const type = String(r.type || '').trim().toLowerCase();
      return {
        id: String(r.id || '').trim(),
        type: TYPES[type] ? type : 'info',
        title: String(r.title || '').trim(),
        message: String(r.message || '').trim(),
        link: /^https?:\/\//i.test(String(r.link || '').trim()) ? String(r.link).trim() : '',
        linkText: String(r['link-text'] || '').trim(),
        scope: normalizeScope(r.scope),
        start: isoDate(r.start),
        end: isoDate(r.end),
        dismissible: String(r.dismissible || 'yes').trim().toLowerCase() !== 'no',
      };
    })
    .filter((n) => n.id && n.title);
}

// the sheet, read with the editor's own sign-in: { notices } or { missing: true } (no sheet yet)
// or { error } (no access, no connection)
export async function loadNotices({ org, site, fetch: get }) {
  const url = `https://admin.da.live/source/${org}/${site}${SHEET}.json`;
  let res;
  try {
    res = await get(url);
  } catch (e) {
    return { error: 'The notices couldn\'t be loaded: check your connection, then try again.' };
  }
  if (res.status === 404) return { missing: true, notices: [] };
  if (res.status === 401 || res.status === 403) {
    return { error: `You don't have access to this site's notices (${res.status}). Ask your site's admin.` };
  }
  if (!res.ok) return { error: `The notices couldn't be loaded (${res.status}).` };
  try {
    return { notices: readNotices(await res.json()) };
  } catch (e) {
    return { error: 'The notices sheet couldn\'t be read: check its columns.' };
  }
}

// the header row and two examples, tab-separated, to paste into a new sheet
export function exampleRows(today = todayIso()) {
  const plus = (days) => {
    const d = new Date(`${today}T12:00:00`);
    d.setDate(d.getDate() + days);
    return todayIso(d);
  };
  const rows = [
    {
      id: 'welcome', type: 'info', title: 'Notices are on', message: 'Your site\'s admins post plans, outages and next steps here.', scope: '/', start: today, end: plus(14), dismissible: 'yes',
    },
    {
      id: 'example-maintenance', type: 'outage', title: 'Example: planned maintenance', message: 'Publishing is paused during the window. Edits are saved.', scope: '/', start: plus(30), end: plus(31), dismissible: 'no',
    },
  ];
  return [COLUMNS, ...rows.map((r) => COLUMNS.map((c) => r[c] ?? ''))]
    .map((cells) => cells.join('\t')).join('\n');
}

// live on that day (ISO dates compare as strings); no start or end means open-ended
export const isLive = (n, today) => (!n.start || n.start <= today) && (!n.end || today <= n.end);
export const isUpcoming = (n, today) => !!n.start && n.start > today;
export const isEnded = (n, today) => !!n.end && n.end < today;

// a page or folder within the site, in one form: "/products/widget"
export function sitePath(path, { org, site } = {}) {
  let p = String(path || '').split(/[?#]/)[0].replace(/\.html$/, '');
  p = `/${p.replace(/^\/+|\/+$/g, '')}`;
  if (org && site && p.startsWith(`/${org}/${site}/`)) p = p.slice(org.length + site.length + 2);
  else if (org && site && p === `/${org}/${site}`) p = '/';
  return p.replace(/\/index$/, '/') || '/';
}

// does the notice apply there?
export function inScope(n, path) {
  const p = sitePath(path);
  if (n.scope === '/') return true;
  if (n.scope.endsWith('/*')) {
    const folder = n.scope.slice(0, -2);
    return p === folder || p.startsWith(`${folder}/`);
  }
  return p === n.scope;
}

// on screen: outages first, then the most specific (a page, then a folder, then the whole site),
// then as authored
const specificity = (n) => {
  if (n.scope === '/') return 2;
  return n.scope.endsWith('/*') ? 1 : 0;
};
export const order = (list) => list
  .map((n, i) => ({ n, i }))
  .sort((a, b) => (a.n.type === 'outage' ? 0 : 1) - (b.n.type === 'outage' ? 0 : 1)
    || specificity(a.n) - specificity(b.n) || a.i - b.i)
  .map((x) => x.n);

/* ---------- dismissed notices: per site, in this browser ---------- */
const keyOf = (site) => `ew-notices:dismissed:${site}`;
export function dismissed(site) {
  try { return new Set(JSON.parse(localStorage.getItem(keyOf(site)) || '[]')); } catch (e) { return new Set(); }
}
export function dismiss(site, id) {
  const set = dismissed(site);
  set.add(id);
  try {
    localStorage.setItem(keyOf(site), JSON.stringify([...set]));
  } catch (e) { /* no storage */ }
}
export function resetDismissed(site) {
  try { localStorage.removeItem(keyOf(site)); } catch (e) { /* no storage */ }
}

// the notices to show there that day (dismissed ones left out, unless `all`)
export function noticesFor(list, {
  site, path, today, all = false,
}) {
  const gone = all ? new Set() : dismissed(site);
  return order(list.filter((n) => isLive(n, today) && inScope(n, path)
    && !(n.dismissible && gone.has(n.id))));
}

/* ---------- on screen ---------- */
export const scopeWords = (n) => {
  if (n.scope === '/') return 'Whole site';
  return n.scope.endsWith('/*') ? `${n.scope.slice(0, -2)} and below` : n.scope;
};

const fmt = (iso) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export function datesWords(n) {
  if (n.start && n.end) return n.start === n.end ? fmt(n.start) : `${fmt(n.start)} – ${fmt(n.end)}`;
  if (n.start) return `From ${fmt(n.start)}`;
  if (n.end) return `Until ${fmt(n.end)}`;
  return 'No end date';
}

export function noticeHtml(n, { close = true, where = true } = {}) {
  const t = TYPES[n.type];
  let scope = '';
  if (n.scope !== '/') scope = n.scope.endsWith('/*') ? `For ${n.scope.slice(0, -2)}` : 'For this page';
  return `<div class="notice notice-${n.type}" data-notice="${esc(n.id)}" role="${n.type === 'outage' ? 'alert' : 'status'}">
    <span class="notice-badge">${icon(t.icon)}<span>${t.label}</span></span>
    <div class="notice-text">
      <strong class="notice-title">${esc(n.title)}</strong>
      ${n.message ? `<span class="notice-message">${esc(n.message)}</span>` : ''}
      ${n.link ? `<a class="notice-link" href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.linkText || 'More')}<span class="visually-hidden"> (opens in a new tab)</span></a>` : ''}
      ${where && scope ? `<span class="notice-scope">${esc(scope)}</span>` : ''}
    </div>
    ${close && n.dismissible ? `<button type="button" class="notice-close" data-dismiss="${esc(n.id)}" aria-label="Dismiss: ${esc(n.title)}">×</button>` : ''}
  </div>`;
}

/**
 * The notices bar: all notices that apply, outages first; a dismissed notice stays away in this
 * browser (one that isn't dismissible has no ×). `open` at most open; the rest behind
 * "Show N more". `preview`: no dismissing (the app's preview of what editors see).
 */
export function renderBar(el, notices, {
  site, onChange = () => {}, open = 3, preview = false, empty = '',
} = {}) {
  const more = el.dataset.expanded === 'true';
  const shown = more ? notices : notices.slice(0, open);
  el.hidden = !notices.length && !empty;
  el.innerHTML = notices.length ? `
    <div class="notices-list">${shown.map((n) => noticeHtml(n, { close: !preview })).join('')}</div>
    ${notices.length > open ? `<button type="button" class="notices-more" data-more>${more ? 'Show fewer' : `Show ${notices.length - open} more`}</button>` : ''}`
    : `<p class="notices-empty">${esc(empty)}</p>`;
  el.onclick = (e) => {
    const close = e.target.closest('[data-dismiss]');
    if (close) {
      close.closest('.notice').classList.add('is-leaving');
      setTimeout(() => { dismiss(site, close.dataset.dismiss); onChange(); }, 180);
      return;
    }
    if (e.target.closest('[data-more]')) {
      el.dataset.expanded = more ? 'false' : 'true';
      onChange();
    }
  };
}
