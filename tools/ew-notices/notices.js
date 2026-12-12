/*
 * Notices for editors (prototype): messages an admin authors in a sheet, shown to editors in
 * Experience Workspace when they sign in, browse the site's folders or open a page.
 *
 * The sheet (prototype: notices.json; for real e.g. /<org>/<site>/.da/notices) has one row per
 * notice: id, type (outage | plan | next-step | info | greeting), title, message, link, link-text,
 * scope ("/" the whole site, "/products/*" a folder and everything in it, "/products/widget" one
 * page), start and end (dates, both included) and dismissible (yes | no).
 */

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

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

// the sheet's rows as notices; a row without an id or title is left out, an unknown type is info
export function readNotices(sheet) {
  const rows = (sheet && (sheet.data || (sheet.notices && sheet.notices.data))) || [];
  return rows
    .map((r) => ({
      id: String(r.id || '').trim(),
      type: TYPES[String(r.type || '').trim()] ? String(r.type).trim() : 'info',
      title: String(r.title || '').trim(),
      message: String(r.message || '').trim(),
      link: String(r.link || '').trim(),
      linkText: String(r['link-text'] || '').trim(),
      scope: String(r.scope || '/').trim() || '/',
      start: String(r.start || '').trim(),
      end: String(r.end || '').trim(),
      dismissible: String(r.dismissible || 'yes').trim().toLowerCase() !== 'no',
    }))
    .filter((n) => n.id && n.title);
}

// live on that day (ISO dates compare as strings); no start or end means open-ended
export const isLive = (n, today) => (!n.start || n.start <= today) && (!n.end || today <= n.end);

// does the notice apply where the editor is? path: the folder or page within the site ("/" at
// the site's root)
export function inScope(n, path) {
  const p = `/${String(path || '').replace(/^\/+|\/+$/g, '')}`;
  if (n.scope === '/' || n.scope === '/*') return true;
  if (n.scope.endsWith('/*')) {
    const folder = n.scope.slice(0, -2);
    return p === folder || p.startsWith(`${folder}/`);
  }
  return p === n.scope.replace(/\/+$/, '');
}

// the order on screen: outages first, then the most specific (this page, then its folder, then
// the whole site), then as authored
const specificity = (n) => {
  if (n.scope === '/' || n.scope === '/*') return 2;
  return n.scope.endsWith('/*') ? 1 : 0;
};
export const order = (list) => list
  .map((n, i) => ({ n, i }))
  .sort((a, b) => (a.n.type === 'outage' ? 0 : 1) - (b.n.type === 'outage' ? 0 : 1)
    || specificity(a.n) - specificity(b.n) || a.i - b.i)
  .map((x) => x.n);

/* ---------- dismissed notices, per site, in this browser ---------- */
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

// the notices to show at a place on a day
export function noticesFor(list, { site, path, today }) {
  const gone = dismissed(site);
  return order(list.filter((n) => isLive(n, today) && inScope(n, path)
    && !(n.dismissible && gone.has(n.id))));
}

/* ---------- on screen ---------- */
const scopeWords = (n) => {
  if (n.scope === '/' || n.scope === '/*') return '';
  return n.scope.endsWith('/*') ? `For ${n.scope.slice(0, -2)}` : 'For this page';
};

function noticeHtml(n, { dialog = false } = {}) {
  const t = TYPES[n.type];
  const where = scopeWords(n);
  return `<div class="notice notice-${n.type}" data-notice="${esc(n.id)}" role="${n.type === 'outage' ? 'alert' : 'status'}">
    <span class="notice-badge">${icon(t.icon)}<span>${t.label}</span></span>
    <div class="notice-text">
      <strong class="notice-title">${esc(n.title)}</strong>
      ${n.message ? `<span class="notice-message">${esc(n.message)}</span>` : ''}
      ${n.link ? `<a class="notice-link" href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.linkText || 'More')}<span class="visually-hidden"> (opens in a new tab)</span></a>` : ''}
      ${where ? `<span class="notice-scope">${esc(where)}</span>` : ''}
    </div>
    ${!dialog && n.dismissible ? `<button type="button" class="notice-close" data-dismiss="${esc(n.id)}" aria-label="Dismiss: ${esc(n.title)}">×</button>` : ''}
  </div>`;
}

/**
 * The notices bar at the top of the workspace: all notices that apply, outages first; a dismissed
 * notice stays away in this browser (an outage can't be dismissed while it's on). Three at most
 * open; the rest behind "Show N more".
 */
export function renderBar(el, notices, { site, onChange = () => {} } = {}) {
  const OPEN = 3;
  const more = el.dataset.expanded === 'true';
  const shown = more ? notices : notices.slice(0, OPEN);
  el.hidden = !notices.length;
  el.innerHTML = notices.length ? `
    <div class="notices-list">${shown.map((n) => noticeHtml(n)).join('')}</div>
    ${notices.length > OPEN ? `<button type="button" class="notices-more" data-more>${more ? 'Show fewer' : `Show ${notices.length - OPEN} more`}</button>` : ''}` : '';
  el.onclick = (e) => {
    const close = e.target.closest('[data-dismiss]');
    if (close) {
      const box = close.closest('.notice');
      box.classList.add('is-leaving');
      setTimeout(() => { dismiss(site, close.dataset.dismiss); onChange(); }, 180);
      return;
    }
    if (e.target.closest('[data-more]')) {
      el.dataset.expanded = more ? 'false' : 'true';
      onChange();
    }
  };
}

/**
 * At sign-in, once per browser session: a dialog with the site-wide notices of the day (outages
 * and plans first), so nobody misses them.
 */
export function showAtSignIn(dialog, notices, { site, siteName }) {
  const seenKey = `ew-notices:signin:${site}`;
  let seen = false;
  try { seen = sessionStorage.getItem(seenKey) === '1'; } catch (e) { seen = false; }
  if (seen || !notices.length) return false;
  try { sessionStorage.setItem(seenKey, '1'); } catch (e) { /* no storage */ }
  dialog.innerHTML = `
    <div class="notices-dialog-head">
      <h2 id="notices-dialog-title">${notices.length === 1 ? 'A notice' : `${notices.length} notices`} for ${esc(siteName)}</h2>
      <p>From your site's administrators.</p>
    </div>
    <div class="notices-dialog-body">${notices.map((n) => noticeHtml(n, { dialog: true })).join('')}</div>
    <div class="notices-dialog-foot"><button type="button" class="ew-btn ew-btn-accent" data-close>Got it</button></div>`;
  dialog.setAttribute('aria-labelledby', 'notices-dialog-title');
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.showModal();
  dialog.querySelector('[data-close]').focus();
  return true;
}

export const clearSignInSeen = (site) => {
  try { sessionStorage.removeItem(`ew-notices:signin:${site}`); } catch (e) { /* no storage */ }
};
