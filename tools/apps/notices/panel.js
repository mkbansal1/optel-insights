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
 * The Notices panel: a library plugin in Experience Workspace's editor (the site's `library`
 * settings), showing the notices for the page being edited, outages first; dismissing works
 * as in the app. Reads the sheet with the editor's own sign-in; writes nothing.
 */
// eslint-disable-next-line import/no-unresolved
import DA_SDK from 'https://da.live/nx/utils/sdk.js';
import {
  todayIso, loadNotices, noticesFor, renderBar, sitePath, resetDismissed,
} from './scripts/notices.js';

const $ = (s, r = document) => r.querySelector(s);
const status = $('.nt-status');
const say = (text) => { status.textContent = text; status.hidden = !text; };

const sdk = await Promise.race([
  DA_SDK,
  new Promise((ok) => { setTimeout(() => ok(null), 4000); }),
]);
if (!sdk || !sdk.context || !sdk.context.org) {
  say('This panel works inside Experience Workspace\'s editor.');
} else {
  const { context, token, actions } = sdk;
  const { org } = context;
  const site = context.repo || context.site;
  const siteKey = `${org}/${site}`;
  const path = sitePath(context.path || '/', { org, site });
  const get = (url) => (actions && actions.daFetch
    ? actions.daFetch(url)
    : fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} }));
  $('.nt-all').href = `https://da.live/app/${org}/${site}/tools/apps/notices/notices`;

  const res = await loadNotices({ org, site, fetch: get });
  if (res.error) {
    say(res.error);
  } else {
    const bar = $('.nt-page-notices');
    const draw = () => {
      const here = noticesFor(res.notices || [], { site: siteKey, path, today: todayIso() });
      renderBar(bar, here, {
        site: siteKey, onChange: draw, open: 5, empty: 'No notices for this page.',
      });
    };
    say('');
    $('.nt-panel-foot').hidden = false;
    $('[data-again]').addEventListener('click', () => { resetDismissed(siteKey); draw(); });
    draw();
  }
}
