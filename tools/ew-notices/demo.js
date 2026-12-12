/*
 * The prototype's stand-in for Experience Workspace: sign in, browse the site's folders, open a
 * page. Each view asks notices.js what applies there and shows it; signing in shows the
 * site-wide notices once in a dialog. The content below is made up.
 */
import {
  readNotices, noticesFor, renderBar, showAtSignIn, resetDismissed, clearSignInSeen,
} from './notices.js';

const ORG = 'acme';
const SITE = 'website';
const SITE_KEY = `${ORG}/${SITE}`;
const TREE = {
  '/': ['campaigns/', 'products/', 'blog/', 'fragments/', 'index', 'nav', 'footer'],
  '/campaigns': ['holiday-2026', 'spring-sale'],
  '/products': ['widget', 'gadget', 'gizmo', 'doohickey'],
  '/blog': ['year-in-review', 'new-store-opening', 'how-we-publish'],
  '/fragments': ['promo', 'newsletter-signup'],
};
const EDITED = {
  index: '2 hours ago', nav: 'yesterday', footer: '3 days ago', widget: '20 minutes ago', gadget: 'today', gizmo: 'last week',
};

const $ = (s, r = document) => r.querySelector(s);
const bar = $('.notices');
const view = $('.ew-view');
const dateInput = $('.proto-date');
dateInput.value = new Date().toISOString().slice(0, 10);
const today = () => dateInput.value;
const signedIn = () => sessionStorage.getItem('ew-notices:demo-user') === '1';
let notices = [];
let render = () => {};

// "#/acme/website/products" → browse /products; "#/edit/acme/website/products/widget" → the page
function route() {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const edit = parts[0] === 'edit';
  const rest = (edit ? parts.slice(3) : parts.slice(2));
  return { edit, path: `/${rest.join('/')}` };
}

function crumbs({ edit, path }) {
  const segs = path.split('/').filter(Boolean);
  const links = [`<a href="#/${ORG}/${SITE}">${ORG} / ${SITE}</a>`];
  segs.forEach((s, i) => {
    const sub = `/${segs.slice(0, i + 1).join('/')}`;
    links.push(edit && i === segs.length - 1 ? `<span aria-current="page">${s}</span>` : `<a href="#/${ORG}/${SITE}${sub}">${s}</a>`);
  });
  $('.ew-crumbs').innerHTML = links.join('<span class="ew-sep" aria-hidden="true">›</span>');
}

function browseView(path) {
  const items = TREE[path] || [];
  view.innerHTML = `
    <div class="ew-head"><h1>${path === '/' ? 'website' : path.split('/').pop()}</h1><span class="ew-count">${items.length} items</span></div>
    <ul class="ew-list">${items.map((name) => {
    const folder = name.endsWith('/');
    const clean = name.replace(/\/$/, '');
    const href = folder ? `#/${ORG}/${SITE}${path === '/' ? '' : path}/${clean}` : `#/edit/${ORG}/${SITE}${path === '/' ? '' : path}/${clean}`;
    return `<li><a href="${href}"><span class="ew-type ${folder ? 'is-folder' : 'is-doc'}" aria-hidden="true"></span><span class="ew-name">${clean}</span><span class="ew-meta">${folder ? 'Folder' : `Edited ${EDITED[clean] || 'this month'}`}</span></a></li>`;
  }).join('')}</ul>`;
}

function editView(path) {
  const name = path.split('/').pop();
  view.innerHTML = `
    <div class="ew-editor">
      <div class="ew-toolbar"><span>Paragraph ▾</span><b>B</b><i>I</i><span>Link</span><span class="ew-spacer"></span><button type="button" class="ew-btn">Preview</button><button type="button" class="ew-btn ew-btn-accent">Publish</button></div>
      <article class="ew-doc">
        <h1>${name.charAt(0).toUpperCase()}${name.slice(1)}</h1>
        <p>The ${name} is our best-selling product: compact, sturdy and made to last.</p>
        <table><tr><th colspan="2">Cards</th></tr><tr><td>Feature one</td><td>Feature two</td></tr></table>
        <p>Order today and get free delivery before the holidays.</p>
      </article>
    </div>`;
}

function signInView() {
  bar.hidden = true;
  $('.ew-user').hidden = true;
  $('.ew-crumbs').innerHTML = '';
  view.innerHTML = `
    <div class="ew-signin">
      <span class="ew-logo-mark ew-logo-big" aria-hidden="true">A</span>
      <h1>Experience Workspace</h1>
      <p>Sign in to edit ${ORG} / ${SITE}.</p>
      <button type="button" class="ew-btn ew-btn-accent" data-signin>Sign in with Adobe</button>
    </div>`;
  $('[data-signin]').onclick = () => {
    sessionStorage.setItem('ew-notices:demo-user', '1');
    clearSignInSeen(SITE_KEY);
    window.location.hash = `#/${ORG}/${SITE}`;
    render({ justSignedIn: true });
  };
}

render = ({ justSignedIn = false } = {}) => {
  if (!signedIn()) { signInView(); return; }
  $('.ew-user').hidden = false;
  const r = route();
  crumbs(r);
  if (r.edit) editView(r.path); else browseView(r.path);
  const here = noticesFor(notices, { site: SITE_KEY, path: r.path, today: today() });
  renderBar(bar, here, { site: SITE_KEY, onChange: () => render() });
  // at sign-in: the site-wide notices of the day, once per session
  if (justSignedIn) {
    const siteWide = noticesFor(notices, { site: SITE_KEY, path: '/', today: today() })
      .filter((n) => n.scope === '/' || n.scope === '/*');
    showAtSignIn($('.notices-dialog'), siteWide, { site: SITE_KEY, siteName: `${ORG} / ${SITE}` });
  }
};

$('[data-signout]').onclick = () => { sessionStorage.removeItem('ew-notices:demo-user'); window.location.hash = ''; render(); };
$('[data-reset]').onclick = () => { resetDismissed(SITE_KEY); render(); };
dateInput.onchange = () => render();
window.addEventListener('hashchange', () => render());

try {
  const res = await fetch('notices.json', { cache: 'no-store' });
  notices = readNotices(await res.json());
} catch (e) {
  notices = [];
}
render();
