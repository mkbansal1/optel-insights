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
 * The Notices app (Experience Workspace, da.live/app/<org>/<site>/tools/apps/notices/notices):
 * the site's notices as its admins wrote them (live now, coming up, ended), what editors see on
 * any page or folder, and the way to the sheet. Reads the sheet with the editor's own sign-in;
 * writes nothing (the sheet is edited in Experience Workspace).
 */
// eslint-disable-next-line import/no-unresolved
import DA_SDK from 'https://da.live/nx/utils/sdk.js';
import {
  SHEET, TYPES, icon, esc, todayIso, loadNotices, exampleRows, isLive, isUpcoming, isEnded,
  noticesFor, renderBar, scopeWords, datesWords, sitePath,
} from './scripts/notices.js';

const $ = (s, r = document) => r.querySelector(s);
const status = $('.nt-status');
const say = (text) => { status.textContent = text; status.hidden = !text; };

// copy: the clipboard, else the old copy command
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const area = document.createElement('textarea');
    area.value = text;
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    area.remove();
    return ok;
  }
}

// outside Experience Workspace the SDK never answers: say where to open the app
const sdk = await Promise.race([
  DA_SDK,
  new Promise((ok) => { setTimeout(() => ok(null), 4000); }),
]);
if (!sdk || !sdk.context || !sdk.context.org) {
  say('Open this app in Experience Workspace: da.live/app/<org>/<site>/tools/apps/notices/notices.');
} else {
  const { context, token, actions } = sdk;
  const { org } = context;
  const site = context.repo || context.site;
  const siteKey = `${org}/${site}`;
  const get = (url) => (actions && actions.daFetch
    ? actions.daFetch(url)
    : fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} }));
  $('.nt-site').textContent = siteKey;
  const sheetUrl = `https://da.live/sheet#/${org}/${site}${SHEET}`;
  const edit = $('.nt-edit');
  edit.href = sheetUrl;
  edit.hidden = false;
  $('.nt-new-sheet').href = `https://da.live/#/${org}/${site}/.da`;

  let list = [];
  const today = todayIso();

  const rowHtml = (n) => `<li class="nt-row">
      <div class="notice notice-${n.type} nt-card">
        <span class="notice-badge">${icon(TYPES[n.type].icon)}<span>${TYPES[n.type].label}</span></span>
        <div class="notice-text">
          <strong class="notice-title">${esc(n.title)}</strong>
          ${n.message ? `<span class="notice-message">${esc(n.message)}</span>` : ''}
          ${n.link ? `<a class="notice-link" href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.linkText || 'More')}<span class="visually-hidden"> (opens in a new tab)</span></a>` : ''}
        </div>
      </div>
      <p class="nt-facts"><span>${esc(scopeWords(n))}</span><span>${esc(datesWords(n))}</span>${n.dismissible ? '' : '<span>Can\'t be dismissed</span>'}<span class="nt-id">${esc(n.id)}</span></p>
    </li>`;

  const fill = (name, items) => {
    const g = document.querySelector(`[data-group="${name}"]`);
    g.hidden = !items.length;
    $('.nt-count', g).textContent = items.length ? `(${items.length})` : '';
    $('.nt-list', g).innerHTML = items.map(rowHtml).join('');
  };

  const preview = () => {
    const path = sitePath($('.nt-path').value, { org, site });
    renderBar($('.nt-preview'), noticesFor(list, {
      site: siteKey, path, today, all: true,
    }), { preview: true, open: 10, empty: 'No notices there today.' });
  };

  const show = async () => {
    say('Loading the notices…');
    const res = await loadNotices({ org, site, fetch: get });
    $('.nt-missing').hidden = !res.missing;
    if (res.error) {
      say(res.error);
      return;
    }
    list = res.notices || [];
    let note = '';
    if (!res.missing && !list.length) note = 'The notices sheet has no notices yet: add a row in the sheet.';
    say(note);
    $('.nt-check').hidden = !!res.missing;
    fill('live', list.filter((n) => isLive(n, today)));
    fill('upcoming', list.filter((n) => isUpcoming(n, today)).sort((a, b) => a.start.localeCompare(b.start)));
    fill('ended', list.filter((n) => isEnded(n, today)).sort((a, b) => b.end.localeCompare(a.end)));
    preview();
  };

  $('.nt-path').addEventListener('input', preview);

  // a site without notices: the header row and two examples, to paste into a new sheet
  $('[data-copy-rows]').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const ok = await copyText(exampleRows(today));
    btn.textContent = ok ? 'Copied: paste it into the new sheet' : 'Copy failed: select the table above instead';
    setTimeout(() => { btn.textContent = 'Copy example rows'; }, 3000);
  });
  $('[data-reload]').addEventListener('click', show);

  await show();
}
