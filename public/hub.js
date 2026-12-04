// ============================================================
// Public chapter hub (index.html)
// ============================================================
// Everything here is public chapter information read from /api/public/hub:
// the calendar, events and their countdowns, announcements, Google Form links,
// and meeting/study resources. There are no student accounts and nothing to
// sign in to. The only sign-in is the "Officer sign in" button, which leads to
// the officer console at /officer.
//
// Browser storage holds per-device conveniences only (the picked Study & Prep
// event, which updates this device has already seen). Every read and write is
// wrapped, so the hub works the same with storage blocked.
'use strict';

const icons = {
  heart: '<path d="M12 20.5s-7.5-4.6-7.5-10.1A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1Z"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c.5-3.4 2.7-5.3 5.5-5.3s5 1.9 5.5 5.3"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.3c2.5-.2 4.2 1.5 4.6 4.5"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  trophy: '<path d="M8 3h8v8a4 4 0 0 1-8 0ZM8 5H4v4a4 4 0 0 0 4 4m8-8h4v4a4 4 0 0 1-4 4m-4 2v6m-4 0h8"/>',
  about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/>',
  search: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
  arrow: '<path d="M4 12h15m-5-5 5 5-5 5"/>',
  external: '<path d="M14 3h7v7m0-7L10 14m0-10H4a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h15a1 1 0 0 0 1-1v-6"/>',
  pin: '<path d="m9 3 6 0-1 5 4 4v2H6v-2l4-4ZM12 14v7"/>',
  location: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  slides: '<rect x="3" y="4" width="18" height="13" rx="1"/><path d="M12 17v4m-4 0h8m-9-9 3-3 3 2 4-4"/>',
  file: '<path d="M14 3H5v18h14V8ZM14 3v5h5M8 12h8m-8 4h5"/>',
  book: '<path d="M12 5C9 3 6 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  folder: '<path d="M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7v.1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17v.1"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.file}</svg>`;
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (selector) => document.querySelector(selector);
// Only http(s) links are ever rendered as hrefs (the server already refuses
// anything else; this guards the browser side too).
const safeUrl = (u) => /^https?:\/\//i.test(String(u || '').trim()) ? esc(String(u).trim()) : '';

const store = {
  get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* storage blocked: fine */ } },
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const NAV = [
  ['home', 'home', 'Home'],
  ['calendar', 'calendar', 'Calendar'],
  ['forms', 'file', 'Forms'],
  ['updates', 'bell', 'Announcements'],
  ['resources', 'slides', 'Meeting Resources'],
  ['prep', 'book', 'Study & Prep'],
  ['general', 'folder', 'General Resources'],
  ['service', 'heart', 'Volunteer & Service'],
  ['points', 'trophy', 'Points'],
];
// The three kinds of resource officers post, and where each one lives.
const RESOURCE_KINDS = {
  slideshow: { page: 'resources', title: 'Meeting Resources', one: 'Meeting resource', icon: 'slides' },
  resource: { page: 'prep', title: 'Study & Prep', one: 'Study material', icon: 'book' },
  general: { page: 'general', title: 'General Resources', one: 'General resource', icon: 'folder' },
  link: { page: 'prep', title: 'Study & Prep links', one: 'Link', icon: 'book' },
};
const kindInfo = (kind) => RESOURCE_KINDS[kind] || RESOURCE_KINDS.slideshow;
const PAGE_TITLES = Object.fromEntries(NAV.map(([id, , title]) => [id, title]));
PAGE_TITLES['event-quiz'] = 'Event Quiz'; // linked from Forms; not in the menu
// Event Sign-Up: in the menu only while officers have it open.
const SIGNUP_NAV = ['signup', 'check', 'Event Sign-Up'];
PAGE_TITLES.signup = 'Event Sign-Up';
// In the menu while sign-up is open, or closed but left up to view.
const signupOpen = () => !!cfg().event_signup_open || !!cfg().event_signup_listed;
// Buddy System: in the menu only while officers have it turned on.
const BUDDY_NAV = ['buddies', 'people', 'Buddy System'];
PAGE_TITLES.buddies = 'Buddy System';
const buddyVisible = () => !!cfg().buddy_visible;
// Officers can hide the whole Points page (missing flag = shown).
const pointsVisible = () => cfg().points_visible !== false;
const navShown = ([id]) => id !== 'points' || pointsVisible();

const now = new Date();
const state = {
  data: null,
  page: 'home',
  month: now.getMonth(),
  year: now.getFullYear(),
  calendarView: window.innerWidth <= 550 ? 'list' : 'month',
  updateFilter: 'All',
  resourceQuery: '',
  prepQuery: '',
  buddyQuery: '',
  generalQuery: '',
};

// ---------- dates ----------
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const parts = (ds) => { const [y, m, d] = String(ds).split('-').map(Number); return { y, m, d }; };
const dateLabel = (ds) => { if (!ds) return ''; const { y, m, d } = parts(ds); return `${MONTHS[m - 1]} ${d}, ${y}`; };
// "Thursday, November 19".
const longDate = (ds) => { if (!ds) return ''; const { y, m, d } = parts(ds); return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); };
const shortDate = (ds) => { if (!ds) return ''; const { m, d } = parts(ds); return `${MONTHS[m - 1].slice(0, 3)} ${d}`; };
// "14:30" -> "2:30 PM".
function fmtTime(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
  if (!m) return hhmm || '';
  let h = Number(m[1]);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m[2]} ${ap}`;
}
// Server timestamps are "YYYY-MM-DD HH:MM:SS" in UTC.
function stampDate(ts) {
  const d = new Date(String(ts || '').replace(' ', 'T') + (String(ts || '').length === 19 ? 'Z' : ''));
  return Number.isNaN(d.getTime()) ? null : d;
}
function postedLabel(ts) {
  const d = stampDate(ts);
  return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
}

// ---------- data helpers ----------
const D = () => state.data || { config: {}, announcements: [], calendar: [], events: [], resources: [], forms: [], countdowns: [], leadership: [] };
const cfg = () => D().config || {};
const chapterName = () => (cfg().chapter_name || '').trim() || 'State High FBLA';

function customTypes() {
  try {
    const arr = JSON.parse(cfg().calendar_event_types || '[]');
    return Array.isArray(arr) ? arr.filter(t => t && t.key && t.label) : [];
  } catch (e) { return []; }
}
const BUILTIN_KINDS = { meeting: 'Meeting', event: 'Event', deadline: 'Deadline', other: 'Other' };
function kindMeta(kind) {
  if (BUILTIN_KINDS[kind]) return { cls: kind, label: BUILTIN_KINDS[kind], color: null };
  const t = customTypes().find(x => x.key === kind);
  return t ? { cls: 'custom', label: t.label, color: t.color || '#1462d9' } : { cls: 'other', label: 'Other', color: null };
}
const kindStyle = (meta) => (meta.color ? ` style="background:${esc(meta.color)};color:#fff"` : '');

// Calendar entries get a stable client key: an event and its payment deadlines
// share an id, so the source and position disambiguate them.
function calendarItems() {
  const list = D().calendar || [];
  list.forEach((c, i) => { if (!c.key) c.key = `c${i}`; });
  return list;
}
const findItem = (key) => calendarItems().find(c => c.key === key);
const eventById = (id) => (D().events || []).find(e => e.id === Number(id));
const upcoming = () => {
  const t = todayISO();
  return calendarItems().filter(c => c.date && (c.date >= t || (c.end_date && c.end_date >= t)));
};
// Each item on every day it covers (multi-day items continue across days).
function itemsOn(ds) {
  return calendarItems().filter(c => c.date === ds || (c.end_date && c.date < ds && c.end_date >= ds));
}

// ---------- rendering helpers ----------
function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); el.removeAttribute('data-icon'); });
}
function heading(title, description, action = '') {
  return `<section class="m-page-heading"><div><h1>${title}</h1>${description ? `<p class="m-subhead">${description}</p>` : ''}</div>${action}</section>`;
}
function sectionHeading(title, link, label, description = '') {
  return `<div class="m-section-head"><div><h2>${title}</h2>${description ? `<p class="m-subhead">${description}</p>` : ''}</div><a class="m-more-link" href="#${link}">${label}</a></div>`;
}
function whenText(c) {
  const bits = [];
  if (c.time) bits.push(fmtTime(c.time));
  if (c.location) bits.push(c.location);
  if (!bits.length) bits.push(c.end_date ? `Through ${shortDate(c.end_date)}` : (c.kind === 'deadline' ? 'All day' : kindMeta(c.kind).label));
  return bits.join(', ');
}
function eventRow(c) {
  const { m, d } = parts(c.date);
  const meta = kindMeta(c.kind);
  return `<button class="m-event-row" data-action="item" data-id="${esc(c.key)}" type="button">
    <span class="date-tile"><span>${MONTHS[m - 1].slice(0, 3)}</span><b>${d}</b></span>
    <span class="m-event-info"><strong>${esc(c.title)}</strong><span>${esc(whenText(c))}</span></span>
    ${c.kind === 'meeting' || whenText(c) === meta.label ? '' : `<span class="m-event-type ${meta.cls}"${kindStyle(meta)}>${esc(meta.label)}</span>`}
  </button>`;
}
function updateRow(a) {
  return `<button class="m-ann-preview" data-action="update" data-id="${a.id}" type="button">
    <span class="m-ann-preview-top">${a.pinned ? `<span class="m-pin-mark">${icon('pin')} Pinned</span>` : ''}${isNewUpdate(a) ? '<span class="hub-new">New</span>' : ''}<time>${esc(postedLabel(a.created_at))}</time></span>
    <strong>${esc(a.title)}</strong>
    ${a.body ? `<p>${esc(String(a.body).length > 140 ? String(a.body).slice(0, 140).trim() + '…' : a.body)}</p>` : ''}
  </button>`;
}
function resourceRow(r) {
  const href = safeUrl(r.url);
  const source = href ? linkSource(r.url) : '';
  const meta = [postedLabel(r.created_at), source].filter(Boolean).join(', ');
  const inner = `<span class="m-resource-copy"><strong>${esc(r.title)}</strong>${meta ? `<span>${esc(meta)}</span>` : ''}</span>${href ? `<span class="row-go">${icon('external')}</span>` : ''}`;
  return href
    ? `<a class="m-resource-row" href="${href}" target="_blank" rel="noopener">${inner}<span class="sr-only"> (opens in a new tab)</span></a>`
    : `<a class="m-resource-row" href="#${kindInfo(r.kind).page}">${inner}</a>`;
}
// Red asterisk for a required form (with words for screen readers).
const reqMark = (f) => (f.required ? '<span class="req-mark" aria-hidden="true">*</span><span class="sr-only"> (required)</span>' : '');
function formRow(f) {
  const href = safeUrl(f.url);
  return `<a class="m-resource-row" href="${href || '#forms'}" ${href ? 'target="_blank" rel="noopener"' : ''}>
    <span class="m-resource-copy"><strong>${esc(f.title)}</strong>${f.due_date ? `<span>Due ${esc(longDate(f.due_date))}</span>` : (f.event_name ? `<span>${esc(f.event_name)}</span>` : '<span>Google Form</span>')}</span>${f.required ? '<span class="pill pill-red">Required</span>' : ''}${href ? `<span class="row-go">${icon('external')}</span>` : ''}
  </a>`;
}
// Where a resource link opens, in words a visitor recognizes.
function linkSource(url) {
  let u;
  try { u = new URL(url); } catch (e) { return ''; }
  const host = u.hostname.replace(/^www\./, '');
  if (host === 'docs.google.com') {
    if (u.pathname.startsWith('/presentation')) return 'Google Slides';
    if (u.pathname.startsWith('/document')) return 'Google Docs';
    if (u.pathname.startsWith('/spreadsheets')) return 'Google Sheets';
    if (u.pathname.startsWith('/forms')) return 'Google Forms';
  }
  if (host === 'drive.google.com') return 'Google Drive';
  if (/(^|\.)canva\.(com|link)$/.test(host)) return 'Canva';
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(host)) return 'YouTube';
  if (/(^|\.)quizlet\.com$/.test(host)) return 'Quizlet';
  if (/(^|\.)fbla\.org$/.test(host)) return 'fbla.org';
  return host;
}
// The picture at the top of a resource card: the officer's uploaded cover, or
// a plain drawn one on a pale background (a slide for meeting materials, a
// page for study materials, a form for Google Forms).
function resourceCover(r, tag) {
  if (r.has_cover) {
    return `<div class="res-cover res-cover-img"><img src="/api/public/resources/${r.id}/cover?v=${encodeURIComponent(r.cover_v || '')}" alt="" loading="lazy" decoding="async" /></div>`;
  }
  // Meeting resource: a slide deck (a slide with bullets, another behind it).
  if (r.kind === 'slideshow') {
    return `<div class="res-cover res-art" aria-hidden="true">
      <div class="art-deck">
        <div class="art-slide art-slide-back"></div>
        <div class="art-slide">
          <span class="art-slide-title">${esc(r.title)}</span>
          <span class="art-bullet"><i></i><b style="width:78%"></b></span>
          <span class="art-bullet"><i></i><b style="width:62%"></b></span>
          <span class="art-bullet"><i></i><b style="width:70%"></b></span>
        </div>
      </div>
    </div>`;
  }
  // General resource: a browser window showing the site it links to.
  if (r.kind === 'general') {
    let host = '';
    try { host = new URL(r.url).hostname.replace(/^www\./, ''); } catch (e) { host = ''; }
    return `<div class="res-cover res-art" aria-hidden="true">
      <div class="art-browser">
        <div class="art-browser-bar"><i></i><i></i><i></i><span>${esc(host || 'link')}</span></div>
        <div class="art-browser-page">
          <span class="art-slide-title">${esc(r.title)}</span>
          <b style="width:88%"></b><b style="width:70%"></b>
        </div>
      </div>
    </div>`;
  }
  // Study & Prep: an event guidelines document with a checklist.
  const isPdf = /\.pdf($|[?#])/i.test(r.url || '');
  return `<div class="res-cover res-art" aria-hidden="true">
    <div class="art-doc">
      ${isPdf ? '<span class="art-pdf">PDF</span>' : ''}
      <span class="res-page-tag">${esc(tag || 'Study guide')}</span>
      <span class="art-doc-title">${esc(r.title)}</span>
      <span class="art-check"><i></i><b style="width:84%"></b></span>
      <span class="art-check"><i></i><b style="width:66%"></b></span>
      <span class="art-check"><i></i><b style="width:76%"></b></span>
    </div>
  </div>`;
}
// "Open PDF" for PDFs; "Open in Canva" and the like for known sites; plain
// "Open" when the address is too long to be useful (file-hosting links).
function openLabel(url, source) {
  if (/\.pdf($|[?#])/i.test(url || '')) return 'Open PDF';
  return source && source.length <= 22 ? `Open in ${esc(source)}` : 'Open';
}
function resourceCard(r) {
  const href = safeUrl(r.url);
  const tag = r.competitive_event || r.event_name || '';
  const source = href ? linkSource(r.url) : '';
  const inner = `
    ${resourceCover(r, tag)}
    <div class="res-body">
      ${tag ? `<span class="res-kicker">${esc(tag)}</span>` : ''}
      <h2 class="res-title">${esc(r.title)}</h2>
      ${r.description ? `<p class="res-desc">${esc(r.description)}</p>` : ''}
      <div class="res-foot">
        <span class="res-open">${href ? `${openLabel(r.url, source)} ${icon('external')}` : 'Link coming soon'}</span>
        <span class="res-date">${esc(postedLabel(r.created_at))}</span>
      </div>
    </div>`;
  return href
    ? `<a class="res-card" href="${href}" target="_blank" rel="noopener">${inner}<span class="sr-only"> (opens in a new tab)</span></a>`
    : `<article class="res-card res-card-nolink">${inner}</article>`;
}
function formCard(f) {
  const href = safeUrl(f.url);
  const past = f.due_date && f.due_date < todayISO();
  const inner = `
    <div class="res-cover res-art" aria-hidden="true">
      <div class="art-form">
        <span class="art-form-title">${esc(f.title)}</span>
        <span class="art-form-q"></span>
        <span class="art-radio"><i></i><b style="width:46%"></b></span>
        <span class="art-radio"><i></i><b style="width:38%"></b></span>
        <span class="art-form-q" style="width:52%"></span>
        <span class="art-input"></span>
        <span class="art-submit">Submit</span>
      </div>
    </div>
    <div class="res-body">
      <span class="res-kicker">${f.required ? '<span class="req-tag">Required</span>' : ''}${esc(f.event_name || 'Google Form')}</span>
      <h2 class="res-title">${esc(f.title)}${reqMark(f)}</h2>
      ${f.description ? `<p class="res-desc">${esc(f.description)}</p>` : ''}
      <div class="res-foot">
        <span class="res-open">${href ? `Open form ${icon('external')}` : 'Link coming soon'}</span>
        ${f.due_date ? `<span class="form-due ${past ? 'past' : ''}">${icon('clock')}${past ? 'Was due' : 'Due'} ${esc(shortDate(f.due_date))}</span>` : ''}
      </div>
    </div>`;
  return href
    ? `<a class="res-card" href="${href}" target="_blank" rel="noopener">${inner}<span class="sr-only"> (opens in a new tab)</span></a>`
    : `<article class="res-card res-card-nolink">${inner}</article>`;
}
function tabs(labels, selected, action, label) {
  return `<div class="tabs" role="group" aria-label="${esc(label)}">${labels.map(l => `<button class="tab ${selected === l ? 'active' : ''}" data-action="${action}" data-value="${esc(l)}" aria-pressed="${selected === l}" type="button">${esc(l)}</button>`).join('')}</div>`;
}

// ---------- "new" tracking for the bell (per device) ----------
function seenSet() {
  try { return new Set(JSON.parse(store.get('fbla_hub_seen') || '[]')); } catch (e) { return new Set(); }
}
const updateKeys = () => [
  ...(D().announcements || []).map(a => 'a' + a.id),
  ...(D().forms || []).map(f => 'f' + f.id),
];
function isNewUpdate(a) {
  // The very first visit on a device baselines everything, so nothing is "new".
  if (store.get('fbla_hub_seen') === null) return false;
  return !seenSet().has('a' + a.id);
}
function markUpdatesSeen() {
  store.set('fbla_hub_seen', JSON.stringify(updateKeys().slice(0, 400)));
  updateBell();
}
function updateBell() {
  const dot = $('#bell-dot');
  if (!dot) return;
  if (store.get('fbla_hub_seen') === null) { markUpdatesSeen(); return; }
  const seen = seenSet();
  dot.hidden = !updateKeys().some(k => !seen.has(k));
}

// ---------- navigation ----------
function renderNav() {
  const overview = NAV.slice(0, 4);
  if (signupOpen()) overview.splice(3, 0, SIGNUP_NAV); // after Forms
  if (buddyVisible()) overview.push(BUDDY_NAV);
  const groups = [['Overview', overview], ['Resources', NAV.slice(4, 8)]];
  const link = ([id, ic, title]) => `<a href="#${id}" class="m-nav-item ${state.page === id ? 'active' : ''}" ${state.page === id ? 'aria-current="page"' : ''} title="${esc(title)}">${icon(ic)}<span>${esc(title)}</span></a>`;
  $('#navigation').innerHTML = groups.map(([label, items]) =>
    `<p class="m-nav-label">${label}</p><nav class="m-nav" aria-label="${label}">${items.map(link).join('')}</nav>`).join('') +
    `<p class="m-nav-label">Chapter</p><nav class="m-nav" aria-label="Chapter"><a href="/about" data-action="about" class="m-nav-item" title="About the Chapter">${icon('about')}<span>About the Chapter</span></a></nav>`;
  renderTopNav();
  $('#mobile-navigation').innerHTML = NAV.slice(0, 4).map(([id, ic, title]) =>
    `<a href="#${id}" class="${state.page === id ? 'active' : ''}" ${state.page === id ? 'aria-current="page"' : ''}>${icon(ic)}${esc(title)}</a>`).join('') +
    `<button id="mobile-more" class="${NAV.slice(4).some(([id]) => id === state.page) || state.page === 'signup' || state.page === 'buddies' ? 'active' : ''}" data-action="more-menu" type="button" aria-label="More pages" aria-haspopup="true" aria-expanded="false" aria-controls="m-more-menu">${icon('menu')}More</button>`;
  // The phone "More" menu (V1's pop-up above the bottom-right corner): the
  // pages that don't fit in the bottom bar, plus help and officer sign-in.
  const moreLink = ([id, ic, title]) => `<a href="#${id}" class="${state.page === id ? 'active' : ''}" ${state.page === id ? 'aria-current="page"' : ''}>${icon(ic)}${esc(title)}</a>`;
  $('#m-more-menu').innerHTML = (signupOpen() ? moreLink(SIGNUP_NAV) : '') + (buddyVisible() ? moreLink(BUDDY_NAV) : '') + NAV.slice(4).filter(navShown).map(moreLink).join('') +
    `<a href="/about" data-action="about">${icon('about')}About the Chapter</a>` +
    `<span class="m-more-sep" role="separator"></span>` +
    `<button type="button" data-action="officers">${icon('help')}Questions?</button>` +
    (instagramUrl() ? `<a href="${safeUrl(instagramUrl())}" target="_blank" rel="noopener">${icon('instagram')}Instagram<span class="sr-only"> (opens in a new tab)</span></a>` : '') +
    `<button type="button" data-action="officer-login">${icon('lock')}Officer sign in</button>`;
}
// Desktop: a top bar with the main pages and a Resources drop-down. Tablet
// widths get the same links in a panel under the header (the Menu button).
const RESOURCE_PAGES = ['resources', 'prep', 'general', 'service'];
function renderTopNav() {
  const cur = (id) => (state.page === id ? ' aria-current="page"' : '');
  const pages = [['calendar', 'Calendar']];
  if (signupOpen()) pages.push(['signup', 'Event Sign-Up']);
  pages.push(['forms', 'Forms'], ['updates', 'Announcements']);
  if (pointsVisible()) pages.push(['points', 'Points']);
  if (buddyVisible()) pages.push(['buddies', 'Buddy System']);
  const resLinks = [['resources', 'Meeting slides', 'Slides from every chapter meeting'], ['prep', 'Study & Prep', 'Event guides and Zoom recordings'], ['general', 'General resources', 'PA FBLA and national FBLA links'], ['service', 'Volunteer & service', 'Service dates and places to volunteer']];
  const resActive = RESOURCE_PAGES.includes(state.page);
  $('#topnav').innerHTML = pages.map(([id, t]) => `<a href="#${id}" class="site-nav-link"${cur(id)}>${esc(t)}</a>`).join('') +
    `<div class="site-nav-drop${resActive ? ' is-active' : ''}">
      <button type="button" class="site-nav-link" data-action="res-menu" aria-expanded="false" aria-haspopup="true">Resources<svg viewBox="0 0 24 24" aria-hidden="true" class="site-caret"><path d="m6 9 6 6 6-6"/></svg></button>
      <div class="site-drop-panel">${resLinks.map(([id, t, sub]) => `<a href="#${id}"${cur(id)}><strong>${esc(t)}</strong><span>${esc(sub)}</span></a>`).join('')}</div>
    </div>` +
    `<a href="/about" data-action="about" class="site-nav-link">About</a>`;
  $('#site-menu').innerHTML = `<div class="site-menu-inner">
    <a href="#home"${cur('home')}>Home</a>
    ${pages.map(([id, t]) => `<a href="#${id}"${cur(id)}>${esc(t)}</a>`).join('')}
    ${resLinks.map(([id, t]) => `<a href="#${id}"${cur(id)}>${esc(t)}</a>`).join('')}
    <a href="/about" data-action="about">About the chapter</a>
    <button type="button" data-action="officer-login">${icon('lock')}Officer sign in</button>
  </div>`;
}
function toggleSiteMenu(force) {
  const menu = $('#site-menu'), btn = $('#site-menu-btn');
  if (!menu || !btn) return;
  const open = force === undefined ? menu.hidden : force;
  menu.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
}
function openMoreMenu() {
  const menu = $('#m-more-menu');
  menu.hidden = false;
  $('#mobile-more').setAttribute('aria-expanded', 'true');
  const first = menu.querySelector('a,button');
  if (first) first.focus();
}
function closeMoreMenu(returnFocus = false) {
  const menu = $('#m-more-menu');
  if (!menu || menu.hidden) return;
  menu.hidden = true;
  const more = $('#mobile-more');
  if (more) { more.setAttribute('aria-expanded', 'false'); if (returnFocus) more.focus(); }
}

// ---------- pages ----------
function countdownBanners() {
  const list = D().countdowns || [];
  if (!list.length) return '';
  return `<div class="m-countdowns">${list.map(c => {
    const target = new Date(`${c.date}T${c.time || '00:00'}:00`).getTime();
    const ev = eventById(c.id);
    const when = `${dateLabel(c.date)}${c.time ? ', ' + fmtTime(c.time) : ''}`;
    return `<div class="m-countdown">
      <button class="m-countdown-copy" data-action="event" data-id="${c.id}" type="button"><strong>${esc(c.name)}</strong><span class="m-cd-when">${esc(when)}</span></button>
      <div class="m-countdown-clock" data-target="${Number.isFinite(target) ? target : 0}" role="timer" aria-label="Time until ${esc(c.name)}"></div>
    </div>`;
  }).join('')}</div>`;
}
// Every live countdown on the page (the banners at the top of Home and the one
// in the blue "Coming up" card) ticks from here. `data-done` is what a clock
// says once its moment has passed.
function tickCountdowns() {
  const card = document.querySelector('.m-priority-card[data-advance-at]');
  if (card && Date.now() >= Number(card.dataset.advanceAt)) card.outerHTML = priorityCard();
  document.querySelectorAll('[data-target]').forEach(el => {
    const seconds = Math.max(0, Math.floor((Number(el.dataset.target) - Date.now()) / 1000));
    if (!seconds) { el.innerHTML = `<span class="m-cd-now">${esc(el.dataset.done || 'Happening now')}</span>`; return; }
    if (el.dataset.words) { const t = inWords(seconds); if (el.textContent !== t) el.textContent = t; return; }
    const values = [Math.floor(seconds / 86400), Math.floor(seconds % 86400 / 3600), Math.floor(seconds % 3600 / 60), seconds % 60];
    el.innerHTML = values.map((n, i) => `<span class="m-cd-unit"><span class="m-cd-n">${String(n).padStart(2, '0')}</span><span class="m-cd-l">${['days', 'hrs', 'min', 'sec'][i]}</span></span>`).join('');
  });
}

// "Starts in 2 days, 11 hours" (minutes once it is under a day away).
function inWords(seconds) {
  const d = Math.floor(seconds / 86400), h = Math.floor(seconds % 86400 / 3600), m = Math.max(1, Math.ceil(seconds % 3600 / 60));
  const n = (v, w) => `${v} ${w}${v === 1 ? '' : 's'}`;
  if (d) return `Starts in ${n(d, 'day')}${h ? ', ' + n(h, 'hour') : ''}`;
  if (h) return `Starts in ${n(h, 'hour')}, ${n(m === 60 ? 59 : m, 'minute')}`;
  return `Starts in ${n(m, 'minute')}`;
}
// When a calendar item starts: its time, or the start of its day.
const startsAt = (c) => new Date(`${c.date}T${c.time || '00:00'}:00`).getTime();
// When an item stops being "current": a timed item at its start time, an
// all-day item once its (last) day is over.
const doneAt = (c) => (c.time ? startsAt(c) : new Date(`${c.end_date || c.date}T00:00:00`).getTime() + 86400000);
// The officers' queue for the blue card (Customization > Home Card Queue): the
// first queued date that hasn't started yet. Deleted dates are skipped.
function queuedCardItem() {
  const refs = cfg().home_card_queue || [];
  if (!refs.length) return null;
  const byRef = new Map(calendarItems().filter(c => c.ref).map(c => [c.ref, c]));
  const now = Date.now();
  return refs.map(r => byRef.get(r)).find(c => c && c.date && doneAt(c) > now) || null;
}
const CARD_EYEBROW = { meeting: 'Next meeting', deadline: 'Coming up', event: 'Coming up' };

// The big blue card: the officers' own message when they wrote one, then their
// queue, otherwise the next chapter meeting (or the next thing on the calendar).
// `data-advance-at` is when the card should move on; tickCountdowns redraws it.
function priorityCard() {
  const c = cfg();
  if ((c.home_card_title || '').trim() || (c.home_card_desc || '').trim()) {
    const link = safeUrl(c.home_card_link);
    const label = (c.home_card_button || '').trim() || 'View the calendar';
    return `<article class="m-priority-card">
      <div class="m-eyebrow">From the officers</div>
      <h2>${esc((c.home_card_title || '').trim() || 'A note from your officers')}</h2>
      ${(c.home_card_desc || '').trim() ? `<p>${esc(c.home_card_desc)}</p>` : ''}
      ${link
        ? `<a class="m-btn-light" href="${link}" target="_blank" rel="noopener">${esc(label)}</a>`
        : `<a class="m-btn-light" href="#calendar">${esc(label)}</a>`}
    </article>`;
  }
  const queued = queuedCardItem();
  // Like the queue, a date leaves the card once it has started.
  const next = upcoming().filter(c => doneAt(c) > Date.now());
  const meeting = queued || next.find(x => x.kind === 'meeting') || next[0];
  if (!meeting) {
    return `<article class="m-priority-card">
      <div class="m-eyebrow">Calendar</div>
      <h2>Nothing is scheduled yet</h2>
      <p>New meetings and events show up here as soon as the officers add them. In the meantime, read about what the chapter does.</p>
      <a class="m-btn-light" href="/about" data-action="about">About the chapter</a>
    </article>`;
  }
  const isMeeting = meeting.kind === 'meeting';
  // Count down to the start (its time, or the start of the day if it has none).
  // A timed date hands the card over at its start; an all-day one stays up for
  // its day(s): "happening now" if it spans several days, otherwise "today".
  const target = new Date(`${meeting.date}T${meeting.time || '00:00'}:00`).getTime();
  const done = meeting.end_date && meeting.end_date >= todayISO() ? 'Happening now' : 'Today';
  const eyebrow = queued ? (CARD_EYEBROW[meeting.kind] || 'Coming up') : (isMeeting ? 'Next meeting' : 'Coming up');
  const advanceAt = doneAt(meeting);
  const { y, m, d } = parts(meeting.date);
  const weekday = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long' });
  const when = [meeting.time ? fmtTime(meeting.time) : (meeting.end_date ? `Through ${shortDate(meeting.end_date)}` : 'All day'), meeting.location].filter(Boolean).join(', ');
  return `<article class="m-priority-card" data-advance-at="${advanceAt}">
    <div class="mc-top"><span class="mc-label">${eyebrow}</span></div>
    <div class="mc-main">
      <span class="date-tile date-tile-lg"><span>${MONTHS[m - 1].slice(0, 3)}</span><b>${d}</b></span>
      <div class="mc-copy">
        <h2>${esc(meeting.title)}</h2>
        <p class="mc-when">${esc(weekday)}, ${esc(when)}</p>
      </div>
    </div>
    ${meeting.description ? `<p class="mc-desc">${esc(meeting.description)}</p>` : ''}
    <div class="mc-countdown">
      <span class="mc-countdown-label">Starts in</span>
      <div class="m-priority-countdown" data-target="${Number.isFinite(target) ? target : 0}" data-done="${done}" role="timer" aria-label="Time until ${esc(meeting.title)}"></div>
    </div>
    <div class="mc-actions">
      <button class="button" data-action="item" data-id="${esc(meeting.key)}" type="button">${isMeeting ? 'Meeting' : 'More'} details</button>
      <button class="button secondary" data-action="download-item" data-id="${esc(meeting.key)}" type="button">${icon('calendar')}Add to calendar</button>
    </div>
  </article>`;
}

// ---------- Home page content (officers edit it in Customization) ----------
// Same defaults as db.js HOME_DEFAULTS, for a server that predates the setting.
const HOME_DEFAULTS = {
  hero: { title: '', text: 'Pick an event, get ready with your team, and compete at Regionals, States, and Nationals.', photo: 'builtin:states-winners',
    buttons: [{ label: 'Go to Study & Prep', link: 'prep' }, { label: 'About the chapter', link: 'about' }] },
  boxes: [
    { title: 'Your Event', text: 'See which event you signed up for and who is on your team.', button: 'Check my event', link: 'signup', photo: 'builtin:regionals-awards' },
    { title: 'Your Buddy Group', text: 'Type your name to find your officer buddy and the rest of your group.', button: 'Find my group', link: 'buddies', photo: 'builtin:states-hershey' },
    { title: 'Study & Prep', text: 'Guidelines, study guides, and PA FBLA Zoom recordings for every event.', button: 'Start studying', link: 'prep', photo: 'builtin:nationals-conference' },
  ],
  footer: 'Meetings, competitive events, and everything you need to get ready for them.',
  instagram: 'https://www.instagram.com/statehighfbla/',
  intros: {
    calendar: 'Every meeting, event, and deadline. Subscribe once and new dates show up in your own calendar.',
    forms: 'What the officers need from you. Required forms are marked.',
    updates: 'News from the officers, pinned posts first.',
    resources: 'Slides from every chapter meeting, newest first.',
    prep: '',
    general: 'PA FBLA, national FBLA, and chapter documents in one place.',
    buddies: '',
  },
};
const homePageCfg = () => cfg().home_page || HOME_DEFAULTS;
// The line under a page's title (officers edit these too). Escaped here
// because heading() takes HTML.
const intro = (page) => esc((homePageCfg().intros || HOME_DEFAULTS.intros)[page] || '');
// Where each chapter photo looks best when cropped.
const PHOTO_FOCUS = { 'states-winners': '50% 38%', 'states-hershey': '50% 62%', 'states-stage': '50% 55%', 'nationals-conference': '50% 22%', 'nationals-delegation': '50% 30%', 'regionals-awards': '50% 40%', 'regionals-room': '50% 45%', 'regionals-speaker': '50% 50%' };
function homePhotoUrl(photo, slot) {
  const p = String(photo || '');
  if (p.startsWith('upload:')) return `/api/public/home-photo/${slot}?v=${encodeURIComponent(p.slice(7))}`;
  const name = p.startsWith('builtin:') ? p.slice(8) : 'states-winners';
  return `about-images/${name}.webp`;
}
const photoFocus = (photo) => PHOTO_FOCUS[String(photo || '').replace('builtin:', '')] || '50% 40%';
// A page that's switched off doesn't get linked from Home.
function linkLive(link) {
  if (link === 'signup') return signupOpen();
  if (link === 'buddies') return buddyVisible();
  if (link === 'event-quiz') return quizVisible();
  if (link === 'points') return pointsVisible();
  return !!link;
}
// An <a> (or a button, for the officers pop-up) for a Home link.
function homeLinkTag(link, cls, inner) {
  if (link === 'officers') return `<button type="button" class="${cls}" data-action="officers">${inner}</button>`;
  if (link === 'about') return `<a class="${cls}" href="/about" data-action="about">${inner}</a>`;
  if (/^https?:\/\//i.test(link)) return `<a class="${cls}" href="${safeUrl(link)}" target="_blank" rel="noopener">${inner}<span class="sr-only"> (opens in a new tab)</span></a>`;
  return `<a class="${cls}" href="#${esc(link)}">${inner}</a>`;
}

// ---------- points ----------
// Officers edit all of this in the officer portal's Points tab (points_page).
const POINTS_DEFAULTS = {
  intro: '',
  form_url: 'https://docs.google.com/forms/d/e/1FAIpQLSdjJKoH8SrDvcGQArTgKLcKtirukghNu5GP4VNswAcRUPImvQ/viewform',
  pdf_url: 'https://drive.google.com/file/d/14bi1tLjCGVkICtHrrmqzh-QMyldCbT22/view',
  leaderboard: [],
  updated_at: '',
};
const pointsCfg = () => cfg().points_page || POINTS_DEFAULTS;
// Google Drive file links can be shown in the page; other PDF links only open.
function pdfEmbedUrl(url) {
  const m = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/.exec(url || '');
  return m ? `https://drive.google.com/file/d/${m[1]}/preview` : '';
}
const pointsText = (n) => (n === null || n === undefined ? '' : `${Number(n).toLocaleString('en-US')} ${n === 1 ? 'point' : 'points'}`);
const ordinal = (n) => `${n}${[11, 12, 13].includes(n % 100) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
// One member's own points, by their full name (POST /api/public/points/lookup).
// Nothing is suggested while typing; only an exact full name finds anyone.
const ptsLookup = { name: '', busy: false, result: null };
function ptsLookupResultHtml() {
  const r = ptsLookup.result;
  if (!r) return '';
  if (!r.found) return `<p class="pts-lookup-miss" role="alert">${esc(r.error || "We couldn't find that name.")}</p>`;
  if (r.officer) return `<div class="pts-lookup-hit"><span class="pts-lookup-who">${esc(r.name)}</span><strong class="pts-lookup-score">Officer</strong></div>`;
  return `<div class="pts-lookup-hit">
    <span class="pts-lookup-who">${esc(r.name)}</span>
    ${r.points === null || r.points === undefined
      ? '<span class="pts-lookup-none">No points recorded yet. Turn them in with the points form.</span>'
      : `<strong class="pts-lookup-score">${esc(Number(r.points).toLocaleString('en-US'))}</strong><span class="pts-lookup-unit">${r.points === 1 ? 'point' : 'points'}</span>`}
    ${Number.isInteger(r.rank)
      ? `<span class="pts-lookup-rank">${r.tied ? 'Tied for ' : ''}${ordinal(r.rank)} place${r.tied_with > 0 ? ` with ${r.tied_with} other ${r.tied_with === 1 ? 'member' : 'members'}` : ''}</span>`
      : ''}
  </div>`;
}
function showPtsLookup() {
  const out = $('#pts-lookup-result');
  if (out) out.innerHTML = ptsLookupResultHtml();
  const btn = $('#pts-lookup-form button');
  if (btn) { btn.disabled = ptsLookup.busy; btn.textContent = ptsLookup.busy ? 'Looking...' : 'Look up'; }
}
async function submitPointsLookup(form) {
  const name = form.elements.name.value.trim();
  ptsLookup.name = name;
  if (name.split(/\s+/).filter(Boolean).length < 2) {
    ptsLookup.result = { found: false, error: 'Type your first and last name.' };
    showPtsLookup();
    return;
  }
  ptsLookup.busy = true; ptsLookup.result = null; showPtsLookup();
  try {
    const res = await fetch('/api/public/points/lookup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
    const out = await res.json().catch(() => ({}));
    ptsLookup.result = res.ok ? out : { found: false, error: res.status === 429 ? 'Too many lookups right now. Wait a few minutes and try again.' : (out.error || 'Something went wrong. Try again.') };
  } catch (e) {
    ptsLookup.result = { found: false, error: "Couldn't look that up. Check your connection and try again." };
  }
  ptsLookup.busy = false;
  showPtsLookup();
}

function renderPoints() {
  if (!pointsVisible()) return `${heading('Points')}<section class="m-section-card"><div class="empty-state"><h2>This page isn't available right now.</h2></div></section>`;
  const p = pointsCfg();
  const ranked = (p.leaderboard || []).slice(0, 10);
  const top = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  const embed = pdfEmbedUrl(p.pdf_url);
  // Equal points share a place (two members on 37 are both 5th), like the lookup.
  const placeOf = (i) => {
    const pts = ranked[i].points;
    if (typeof pts !== 'number') return i + 1;
    return 1 + ranked.filter(r => typeof r.points === 'number' && r.points > pts).length;
  };
  // Podium order on wide screens: 2nd, 1st, 3rd. Phones list them 1, 2, 3.
  const spot = (r, i) => `<li class="pts-spot pts-${i + 1}">
      <span class="pts-medal" aria-hidden="true">${placeOf(i)}</span>
      <span class="sr-only">${ordinal(placeOf(i))} place: </span>
      <strong class="pts-name">${esc(r.name)}</strong>
      ${r.points !== null && r.points !== undefined ? `<span class="pts-score">${esc(pointsText(r.points))}</span>` : ''}
      <span class="pts-base" aria-hidden="true">${ordinal(placeOf(i))}</span>
    </li>`;
  const board = top.length
    ? `<ol class="pts-podium pts-n${top.length}">${top.map(spot).join('')}</ol>
      ${rest.length ? `<ol class="pts-rest" start="4">${rest.map((r, i) => `<li>
        <span class="pts-rank" aria-hidden="true">${placeOf(i + 3)}</span>
        <span class="sr-only">${ordinal(placeOf(i + 3))} place: </span>
        <strong class="pts-rest-name">${esc(r.name)}</strong>
        ${r.points !== null && r.points !== undefined ? `<span class="pts-rest-score">${esc(pointsText(r.points))}</span>` : ''}
      </li>`).join('')}</ol>` : ''}`
    : '<p class="m-empty">The leaderboard goes up once officers post the first standings.</p>';
  return `${heading('Points', esc(p.intro || ''))}
  <section class="panel pts-board">
    <div class="pts-board-head">
      <h2>Leaderboard</h2>
      ${p.updated_at && top.length ? `<span class="pts-updated">Updated ${MONTHS[parts(p.updated_at).m - 1]} ${parts(p.updated_at).d}</span>` : ''}
    </div>
    ${board}
  </section>

  <section class="panel pts-lookup">
    <h2>Look up your points</h2>
    <p>Type your full name, first and last.</p>
    <form id="pts-lookup-form" class="pts-lookup-form" novalidate>
      <label class="sr-only" for="pts-lookup-name">Your full name</label>
      <input id="pts-lookup-name" name="name" type="text" maxlength="120" placeholder="First and last name" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(ptsLookup.name)}" />
      <button class="button gold" type="submit" ${ptsLookup.busy ? 'disabled' : ''}>${ptsLookup.busy ? 'Looking...' : 'Look up'}</button>
    </form>
    <div id="pts-lookup-result" class="pts-lookup-result" aria-live="polite">${ptsLookupResultHtml()}</div>
  </section>

  <section class="pts-actions">
    ${p.form_url ? `<a class="pts-action pts-action-form" href="${safeUrl(p.form_url)}" target="_blank" rel="noopener">
      <span class="pts-action-icon">${icon('check')}</span>
      <span class="pts-action-body"><strong>Submit your points</strong><span>Did something that counts? Send it in with the points form.</span></span>
      <span class="button gold">Open the form${icon('external')}</span>
      <span class="sr-only"> (opens in a new tab)</span>
    </a>` : ''}
    ${p.pdf_url ? `<a class="pts-action" href="${safeUrl(p.pdf_url)}" target="_blank" rel="noopener">
      <span class="pts-action-icon">${icon('file')}</span>
      <span class="pts-action-body"><strong>The point system</strong><span>What earns points and how many each one is worth.</span></span>
      <span class="button secondary">Open the PDF${icon('external')}</span>
      <span class="sr-only"> (opens in a new tab)</span>
    </a>` : ''}
  </section>

  ${embed ? `<section class="panel pts-pdf">
    <div class="pts-board-head"><h2>Point system</h2><a class="m-more-link" href="${safeUrl(p.pdf_url)}" target="_blank" rel="noopener">Open full screen<span class="sr-only"> (opens in a new tab)</span></a></div>
    <div class="pts-frame"><iframe src="${esc(embed)}" title="Point system PDF" loading="lazy" allow="autoplay"></iframe></div>
  </section>` : ''}`;
}

function renderHome() {
  const d = D();
  const today = todayISO();
  const next = upcoming().filter(c => doneAt(c) > Date.now());
  const meetingRes = (d.resources || []).filter(r => r.kind === 'slideshow');
  // Forms still worth opening: no due date, or not past it yet.
  const forms = (d.forms || []).filter(f => !f.due_date || f.due_date >= today);
  const anns = (d.announcements || []).slice(0, 2);
  const hp = homePageCfg();
  // Boxes pointing at a page that's turned off (sign-up, buddies, quiz) hide.
  const boxes = hp.boxes.filter(x => x.title && linkLive(x.link));
  return `${countdownBanners()}
  <section class="hero">
    <img class="hero-img" src="${esc(homePhotoUrl(hp.hero.photo, 'hero'))}" alt="" />
    <div class="hero-inner">
      <div class="hero-copy">
        <h1>${esc(hp.hero.title || chapterName())}</h1>
        ${hp.hero.text ? `<p>${esc(hp.hero.text)}</p>` : ''}
        <div class="hero-actions">
          ${hp.hero.buttons.filter(x => x.label && x.link && linkLive(x.link)).map((x, i) => homeLinkTag(x.link, `button ${i === 0 ? 'gold' : 'on-dark'}`, esc(x.label))).join('')}
        </div>
      </div>
      ${priorityCard()}
    </div>
  </section>

  ${boxes.length ? `<section class="shortcuts" style="--boxes:${boxes.length}">
    ${boxes.map(x => homeLinkTag(x.link, 'shortcut', `
      <span class="shortcut-img"><img src="${esc(homePhotoUrl(x.photo, `box${hp.boxes.indexOf(x) + 1}`))}" alt="" loading="lazy" decoding="async" style="object-position:${photoFocus(x.photo)}" /></span>
      <span class="shortcut-body"><strong>${esc(x.title)}</strong>${x.text ? `<span>${esc(x.text)}</span>` : ''}${x.button ? `<em>${esc(x.button)}</em>` : ''}</span>`)).join('')}
  </section>` : ''}

  <section class="home-grid">
    <article class="panel">
      ${sectionHeading('Coming up', 'calendar', 'Full calendar')}
      ${next.length ? `<div class="m-event-list">${next.slice(0, 6).map(eventRow).join('')}</div>` : '<p class="m-empty">Nothing is scheduled yet.</p>'}
    </article>
    <div class="home-side">
      <article class="panel">
        ${sectionHeading('Announcements', 'updates', 'See all')}
        ${anns.length ? `<div>${anns.map(updateRow).join('')}</div>` : '<p class="m-empty">No announcements yet.</p>'}
      </article>
      <article class="panel">
        ${sectionHeading('Forms', 'forms', 'See all')}
        ${forms.length ? `<div class="m-resource-list">${forms.slice(0, 4).map(formRow).join('')}</div>` : '<p class="m-empty">Nothing to fill out right now.</p>'}
      </article>
    </div>
  </section>

  ${meetingRes.length ? `<section class="home-slides">
    ${sectionHeading('Slides from recent meetings', 'resources', 'All slides')}
    <div class="m-res-grid">${meetingRes.slice(0, 4).map(resourceCard).join('')}</div>
  </section>` : ''}`;
}

// The calendar is V1's member calendar: the month grid (click a day for its
// details), the "Coming up" list, and V1's colors, with a Month/List switch.
const CAL_KIND_CLS = { meeting: 'cal-meeting', event: 'cal-event', deadline: 'cal-deadline', other: 'cal-other' };
function calMeta(kind) {
  const meta = kindMeta(kind);
  return { ...meta, cls: CAL_KIND_CLS[kind] || 'cal-other' };
}
const calStyle = (meta) => (meta.color ? ` style="background:${esc(meta.color)};border-color:${esc(meta.color)};color:#fff;"` : '');
const isMeeting = (c) => c.kind === 'meeting';
const DAY_ICONS = {
  meeting: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="5" cy="5" r="2.2"/><circle cx="11" cy="5" r="2.2"/><path d="M1.5 13c0-2.2 1.6-3.7 3.5-3.7S8.5 10.8 8.5 13M7.5 13c0-2.2 1.6-3.7 3.5-3.7s3.5 1.5 3.5 3.7"/></svg>',
  event: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 14.5V2m0 .5h8l-1.8 3 1.8 3h-8"/></svg>',
  deadline: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.4"/></svg>',
  other: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.6"/></svg>',
};
// Officer-made categories get a drawn icon instead of the plain "Other" dot:
// a trophy for competitions, an FBLA badge for state/national FBLA dates, a tag otherwise.
const CUSTOM_ICONS = {
  trophy: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2.5h6v3.2a3 3 0 0 1-6 0zM5 3.6H2.8v.9A2.3 2.3 0 0 0 5 6.8M11 3.6h2.2v.9A2.3 2.3 0 0 1 11 6.8M8 8.7v2.6M5.5 13.5h5M6.3 13.5l.5-2.2h2.4l.5 2.2"/></svg>',
  badge: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6l5.2 2v4c0 3.1-2.2 5.4-5.2 6.8C5 13 2.8 10.7 2.8 7.6v-4z"/><path d="M8 4.6l.9 1.9 2 .3-1.5 1.4.4 2L8 9.2l-1.8 1 .4-2-1.5-1.4 2-.3z"/></svg>',
  tag: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2.5h5.6l6.4 6.4-5.1 5.1L2.5 7.6V2.5z"/><circle cx="5.2" cy="5.6" r="1"/></svg>',
};
function kindIcon(kind) {
  if (DAY_ICONS[kind] && kind !== 'other') return DAY_ICONS[kind];
  const t = customTypes().find(x => x.key === kind);
  if (!t) return DAY_ICONS.other;
  const k = `${t.key} ${t.label}`.toLowerCase();
  if (/compet|regional|state|nlc|slc/.test(k)) return CUSTOM_ICONS.trophy;
  if (/fbla/.test(k)) return CUSTOM_ICONS.badge;
  return CUSTOM_ICONS.tag;
}
// One entry inside a day of the month grid.
function dayEntry(it, ds) {
  const kind = isMeeting(it) ? 'meeting' : (BUILTIN_KINDS[it.kind] ? it.kind : 'other');
  const meta = kindMeta(it.kind);
  const cont = it.date !== ds;
  const style = meta.color && kind === 'other' ? ` style="--entry:${esc(meta.color)}"` : '';
  return `<div class="day-entry k-${kind} ${cont ? 'is-cont' : ''}"${style} title="${esc(it.title)}${it.time ? ', ' + esc(fmtTime(it.time)) : ''}">
    <span class="day-entry-icon">${isMeeting(it) ? DAY_ICONS.meeting : kindIcon(it.kind)}</span>
    <span class="day-entry-text"><span class="day-entry-title">${cont ? '› ' : ''}${esc(it.title)}</span>${it.time && !cont ? `<span class="day-entry-time">${esc(fmtTime(it.time))}</span>` : ''}</span>
  </div>`;
}
function calendarGridHTML() {
  const y = state.year, m = state.month;
  const startDow = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const today = todayISO();
  let cells = '';
  for (let i = 0; i < startDow; i++) cells += '<div class="cal-cell cal-blank"></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayItems = itemsOn(ds);
    const shown = dayItems.slice(0, 2);
    cells += `<div class="cal-cell cal-clickable ${ds === today ? 'cal-today' : ''} ${dayItems.length ? 'has-items' : ''}" data-action="cal-day" data-value="${ds}" role="button" tabindex="0" aria-label="${esc(dateLabel(ds))}${dayItems.length ? `, ${dayItems.length} ${dayItems.length === 1 ? 'item' : 'items'}: ${esc(dayItems.map(i => i.title).join(', '))}` : ''}">
      <div class="cal-daynum">${d}</div>
      ${dayItems.length ? `<div class="day-entries">${shown.map(it => dayEntry(it, ds)).join('')}${dayItems.slice(2).map(it => dayEntry(it, ds).replace('class="day-entry ', 'class="day-entry is-extra ')).join('')}${dayItems.length > shown.length ? `<div class="day-more">+${dayItems.length - shown.length} more</div>` : ''}</div>` : ''}
    </div>`;
  }
  return `
    <div class="cal-grid cal-dow">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div>${d}</div>`).join('')}</div>
    <div class="cal-grid">${cells}</div>`;
}
function calLegend() {
  const kinds = [['meeting', 'Meeting'], ['event', 'Event'], ['deadline', 'Deadline'], ['other', 'Other']];
  return `<div class="day-legend">${kinds.map(([k, l]) => `<span class="k-${k}"><span class="day-entry-icon">${DAY_ICONS[k]}</span>${l}</span>`).join('')}${customTypes().map(t => `<span class="k-other" style="--entry:${esc(t.color || '#1462d9')}"><span class="day-entry-icon">${kindIcon(t.key)}</span>${esc(t.label)}</span>`).join('')}</div>`;
}
function calListRow(c) {
  const meta = calMeta(c.kind);
  return `<li>
    <span class="m-cal-date">${esc(shortDate(c.date))}${c.end_date ? ' to ' + esc(shortDate(c.end_date)) : ''}${c.time ? ', ' + esc(fmtTime(c.time)) : ''}</span>
    <span class="cal-item ${meta.cls}" style="position:static;${meta.color ? `background:${esc(meta.color)};border-color:${esc(meta.color)};color:#fff;` : ''}">${esc(meta.label)}</span>
    <span class="m-cal-title">${esc(c.title)}</span>
    ${c.location || c.description ? `<span class="m-cal-desc">${[c.location, c.description].filter(Boolean).map(esc).join('<br>')}</span>` : ''}
  </li>`;
}
function renderCalendar() {
  const monthKey = `${state.year}-${String(state.month + 1).padStart(2, '0')}`;
  const monthItems = calendarItems().filter(c => c.date && (c.date.startsWith(monthKey) || (c.end_date && c.date < monthKey && c.end_date >= monthKey)));
  const soon = upcoming().slice(0, 10);
  const nav = `
    <div class="cal-head">
      <button class="btn small secondary" type="button" data-action="month-prev" aria-label="Previous month">&lsaquo; Prev</button>
      <div class="cal-title" aria-live="polite">${MONTHS[state.month]} ${state.year}</div>
      <button class="btn small secondary" type="button" data-action="month-next" aria-label="Next month">Next &rsaquo;</button>
    </div>`;
  const toggle = `<div class="cal-page-actions"><button class="button secondary" type="button" data-action="add-calendar">${icon('calendar')}Add to your calendar</button>${tabs(['Month', 'List'], state.calendarView === 'month' ? 'Month' : 'List', 'calendar-view', 'Calendar display')}</div>`;
  if (state.calendarView === 'list') {
    return `${heading('Calendar', intro('calendar'), toggle)}
    <section class="m-section-card">
      ${nav}
      ${monthItems.length ? `<ul class="m-cal-list">${monthItems.map(calListRow).join('')}</ul>` : `<p class="m-empty">Nothing scheduled in ${MONTHS[state.month]}.</p>`}
    </section>`;
  }
  return `${heading('Calendar', intro('calendar'), toggle)}
  <section class="m-section-card">
    ${nav}
    ${calendarGridHTML()}
    ${calLegend()}
  </section>
  <section class="m-section-card">
    <div class="m-section-head"><div><h2>Coming up</h2></div></div>
    ${soon.length ? `<ul class="m-cal-list">${soon.map(calListRow).join('')}</ul>` : '<p class="m-empty">Nothing scheduled yet.</p>'}
  </section>`;
}

// ---- Add to your calendar (subscribe to the chapter calendar) ----
function showAddToCalendar() {
  const https = `${location.origin}/calendar.ics`;
  const webcal = https.replace(/^https?:/, 'webcal:');
  const google = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`;
  const outlook = `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(https)}&name=${encodeURIComponent(chapterName())}`;
  openPlainDialog('Add to your calendar', `
    <p>Subscribe once and every chapter meeting, event, and deadline shows up in your own calendar. New dates appear on their own.</p>
    <div class="cal-sub-list">
      <a class="cal-sub" href="${esc(google)}" target="_blank" rel="noopener"><strong>Google Calendar</strong><span>Opens Google Calendar to add it</span></a>
      <a class="cal-sub" href="${esc(webcal)}"><strong>iPhone, iPad, or Mac</strong><span>Opens the Calendar app</span></a>
      <a class="cal-sub" href="${esc(outlook)}" target="_blank" rel="noopener"><strong>Outlook</strong><span>Opens Outlook on the web</span></a>
      <a class="cal-sub" href="/calendar.ics?download=1" download><strong>Download a file</strong><span>A one-time copy (.ics) for any calendar app</span></a>
    </div>`);
}

// ---- Day popover: click a date to see its items next to the cell (V1) ----
function closeCalPopover() {
  const pop = document.getElementById('cal-popover');
  if (pop) pop.remove();
  document.removeEventListener('click', calPopoverOutside, true);
}
function calPopoverOutside(e) {
  const pop = document.getElementById('cal-popover');
  if (pop && !pop.contains(e.target)) closeCalPopover();
}
function showCalDayPopover(ds, cell) {
  closeCalPopover();
  const dayItems = itemsOn(ds);
  const label = new Date(ds + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  // A plain agenda: time on the left, what and where on the right.
  const rows = dayItems.map(it => {
    const kind = isMeeting(it) ? 'meeting' : (BUILTIN_KINDS[it.kind] ? it.kind : 'other');
    const meta = kindMeta(it.kind);
    const style = meta.color && kind === 'other' ? ` style="--entry:${esc(meta.color)}"` : '';
    const when = it.end_date ? `${esc(shortDate(it.date))} to ${esc(shortDate(it.end_date))}` : '';
    return `<div class="day-pop-row k-${kind}"${style}>
      <div class="day-pop-time">${it.time ? esc(fmtTime(it.time)) : 'All day'}</div>
      <div class="day-pop-body">
        <div class="day-pop-title">${esc(it.title)}</div>
        <div class="day-pop-meta"><span class="day-pop-kind"><span class="day-entry-icon">${isMeeting(it) ? DAY_ICONS.meeting : kindIcon(it.kind)}</span>${esc(kind === 'meeting' ? 'Meeting' : meta.label)}</span>${it.location ? `<span>${esc(it.location)}</span>` : ''}${when ? `<span>${when}</span>` : ''}</div>
        ${it.description ? `<div class="day-pop-desc">${esc(it.description)}</div>` : ''}
        ${it.key ? `<button class="day-pop-add" type="button" data-action="download-item" data-id="${esc(it.key)}">Add to my calendar</button>` : ''}
      </div>
    </div>`;
  }).join('');
  const pop = document.createElement('div');
  pop.id = 'cal-popover';
  pop.className = 'cal-popover day-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', label);
  pop.innerHTML = `
    <div class="day-pop-head">
      <span>${esc(label)}</span>
      <button class="cal-pop-close" type="button" data-action="cal-pop-close" aria-label="Close">×</button>
    </div>
    ${rows || '<div class="day-pop-empty">Nothing on this day.</div>'}`;
  document.body.appendChild(pop);
  // Position beside the clicked cell, clamped to the viewport.
  const r = cell.getBoundingClientRect();
  const pw = pop.offsetWidth, ph = pop.offsetHeight;
  let left = r.right + 8;
  if (left + pw > window.innerWidth - 10) left = r.left - pw - 8;
  if (left < 10) left = Math.max(10, Math.min(window.innerWidth - pw - 10, r.left));
  let top = r.top;
  if (top + ph > window.innerHeight - 10) top = Math.max(10, window.innerHeight - ph - 10);
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
  pop.querySelector('.cal-pop-close').focus();
  setTimeout(() => document.addEventListener('click', calPopoverOutside, true), 0);
}

function renderForms() {
  const forms = D().forms || [];
  const cards = (quizVisible() ? quizCard() : '') + forms.map(formCard).join('');
  return `${heading('Forms', intro('forms'))}
  <section class="m-section-card">
    ${cards ? `<div class="m-res-grid">${cards}</div>` : '<div class="empty-state"><h2>No forms right now.</h2></div>'}
  </section>`;
}

// ---------- Event Recommendation Quiz (event-quiz.js) ----------
// Hidden until an officer turns it on. Signed-in officers can preview it while
// it's hidden. Answers stay in this browser tab; nothing is sent anywhere.
const quizVisible = () => !!cfg().event_quiz_visible;
const QUIZ_KEY = 'fbla_event_quiz';
function quizState() {
  if (!state.quiz) {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(QUIZ_KEY) || 'null'); } catch (e) { saved = null; }
    state.quiz = saved && typeof saved === 'object' && saved.answers ? saved : { step: -1, answers: {} };
  }
  return state.quiz;
}
function saveQuiz() {
  try { sessionStorage.setItem(QUIZ_KEY, JSON.stringify(state.quiz)); } catch (e) { /* storage blocked: fine */ }
}
function quizCard() {
  return `<a class="res-card" href="#event-quiz">
    <div class="res-cover res-art" aria-hidden="true">
      <div class="art-form">
        <span class="art-form-title">Which event fits you?</span>
        <span class="art-form-q"></span>
        <span class="art-radio"><i></i><b style="width:52%"></b></span>
        <span class="art-radio"><i></i><b style="width:40%"></b></span>
        <span class="art-radio"><i></i><b style="width:46%"></b></span>
        <span class="art-submit">See my events</span>
      </div>
    </div>
    <div class="res-body">
      <span class="res-kicker">Competitive events</span>
      <h2 class="res-title">Event Recommendation Quiz</h2>
      <p class="res-desc">Answer 19 questions about how you like to work and what interests you, and get competitive events that may fit you.</p>
      <div class="res-foot"><span class="res-open">Take the quiz</span></div>
    </div>
  </a>`;
}
// The event's guide on Study & Prep, matched by name.
function eventGuideUrl(name) {
  const r = (D().resources || []).find(x => x.kind === 'resource' && (x.competitive_event === name || x.title === name) && x.url);
  return r ? safeUrl(r.url) : '';
}
function renderEventQuiz() {
  const Q = window.EventQuiz;
  if (!quizVisible() && !state.isOfficer) {
    if (state.isOfficer === undefined) {
      // Officers signed in on this browser can preview the hidden quiz.
      state.isOfficer = null;
      fetch('/api/me').then(r => r.json()).then(me => { state.isOfficer = !!me.loggedIn; if (state.page === 'event-quiz') render(); }).catch(() => { state.isOfficer = false; });
    }
    return `${heading('Event Recommendation Quiz', 'Find competitive events that may fit you.')}
    <section class="m-section-card"><div class="empty-state"><h2>${state.isOfficer === null ? 'Loading…' : "This quiz isn't open right now."}</h2>${state.isOfficer === null ? '' : '<p>Check back later, or ask an officer which events to look at.</p>'}</div></section>`;
  }
  if (!Q) return '<div class="hub-error"><h1>The quiz didn\'t load.</h1><p>Refresh the page and try again.</p></div>';
  const qs = quizState();
  const total = Q.QUESTIONS.length;
  const preview = !quizVisible() ? '<p class="quiz-preview-note">Officer preview: members can\'t see this quiz until it\'s made visible in the officer portal (Google Forms).</p>' : '';
  if (qs.step < 0) {
    return `${heading('Event Recommendation Quiz', 'Find competitive events that may fit you.')}
    <section class="m-section-card quiz">
      ${preview}
      <h2 class="quiz-h">Instructions</h2>
      <p class="quiz-lead">Answer each question honestly - responses will be used to recommend competitive events that may fit your strengths, interests, and preferences. You are not required to choose one of the events recommended to you.</p>
      <p class="quiz-small">${total} questions, about 5 minutes</p>
      <button class="button" type="button" data-action="quiz-start">Start the quiz</button>
    </section>`;
  }
  if (qs.step >= total) return quizResults(Q) ;
  const q = Q.QUESTIONS[qs.step];
  const chosen = qs.answers[q.id];
  const n = qs.step + 1;
  return `${heading('Event Recommendation Quiz', 'Find competitive events that may fit you.')}
  <section class="m-section-card quiz">
    ${preview}
    <div class="quiz-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${n}" aria-label="Question ${n} of ${total}"><span style="width:${Math.round(n / total * 100)}%"></span></div>
    <p class="quiz-count">Question ${n} of ${total}</p>
    <fieldset class="quiz-q">
      <legend class="quiz-h">${esc(q.text)}</legend>
      ${q.options.map(([v, label]) => `<label class="quiz-opt ${chosen === v ? 'is-on' : ''}"><input type="radio" name="quiz-${q.id}" value="${esc(v)}" ${chosen === v ? 'checked' : ''} /><span>${esc(label)}</span></label>`).join('')}
    </fieldset>
    <div class="quiz-nav">
      <button class="button secondary" type="button" data-action="quiz-back">${n === 1 ? 'Back to instructions' : '← Back'}</button>
      <button class="button" type="button" data-action="quiz-next" ${chosen === undefined ? 'disabled' : ''}>${n === total ? 'See my events' : 'Next'}</button>
    </div>
  </section>`;
}
function quizResults(Q) {
  const qs = quizState();
  const ranked = Q.recommend(qs.answers);
  const top = ranked.slice(0, 5), more = ranked.slice(5, 10);
  const guide = (name) => { const u = eventGuideUrl(name); return u ? `<a class="quiz-link" href="${u}" target="_blank" rel="noopener">Event guide (PDF)<span class="sr-only"> for ${esc(name)}, opens in a new tab</span></a>` : ''; };
  const card = (r, i) => `<li class="quiz-rec">
    <div class="quiz-rec-head"><span class="quiz-rank">${i + 1}</span><div><h3>${esc(r.event.name)}</h3><p class="quiz-format">${esc(r.format)}${r.event.intro ? ', 9th & 10th grade only' : ''}${r.event.fmt === 'chapter' ? ', one team per chapter' : ''}</p></div></div>
    <p class="quiz-desc">${esc(r.event.desc)}</p>
    ${r.reasons.length ? `<p class="quiz-why-h">Why it may fit you</p><ul class="quiz-why">${r.reasons.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
    ${r.cautions.length ? `<p class="quiz-caution"><strong>Keep in mind:</strong> ${esc(r.cautions[0])}</p>` : ''}
    ${guide(r.event.name)}
  </li>`;
  return `${heading('Your recommended events', 'Based on your answers to the Event Recommendation Quiz.')}
  <section class="m-section-card quiz quiz-results">
    <ol class="quiz-recs">${top.map(card).join('')}</ol>
    <h2 class="quiz-h quiz-more-h">Also worth a look</h2>
    <ul class="quiz-more">${more.map(r => `<li><strong>${esc(r.event.name)}</strong><span>${esc(r.format)}${r.event.intro ? ', 9th & 10th grade only' : ''}</span>${guide(r.event.name)}</li>`).join('')}</ul>
    <p class="quiz-small">You are not required to choose one of the events recommended to you. Every event's guide is on <a href="#prep">Study &amp; Prep</a>, and an officer can help you decide.</p>
    <div class="quiz-nav">
      <button class="button secondary" type="button" data-action="quiz-retake">Retake the quiz</button>
      <button class="button secondary" type="button" data-action="officers">Ask an officer</button>
    </div>
  </section>`;
}
function quizGo(step) {
  const qs = quizState();
  qs.step = step;
  saveQuiz();
  render();
  const h = $('#main .quiz-h, #main h1');
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}

// ---------- Event Sign-Up ----------
// Live data (spots left) comes from /api/public/signup, not the cached hub
// bundle. Every rule is enforced again on the server when someone submits.
// The event list carries who signed up for what only for people with the
// sign-up code (when one is required), so the page sends the saved code along.
const signupHeaders = () => (state.signupCode ? { Accept: 'application/json', 'X-Signup-Code': encodeURIComponent(state.signupCode) } : { Accept: 'application/json' });
async function loadSignup() {
  state.signupLoading = true;
  try {
    const res = await fetch('/api/public/signup', { headers: signupHeaders() });
    state.signupData = res.ok ? await res.json() : { open: false, events: [], error: true };
    if (state.signupData.code_ok === false) { state.signupLoading = false; signupCodeRejected(); scheduleSignupPoll(); return; }
  } catch (e) { state.signupData = { open: false, events: [], error: true }; }
  state.signupLoading = false;
  syncSignupNav();
  if (state.page === 'signup') render();
  scheduleSignupPoll();
}

// Live updates. While the sign-up page is open it checks for changes every few
// seconds, so students waiting for sign-up to open see the events appear, and
// spots left stay current, without refreshing. The server answers these from a
// 2-second in-memory copy, so they cost the database almost nothing. Checks
// pause while the tab is hidden or a sign-up is saving, slow down if the
// server is struggling, and are spread out so phones don't all ask at once.
// Only the event list is redrawn: the search box, the sign-up form and the
// confirm pop-up are never touched.
const SIGNUP_POLL_WAITING_MS = 3000; // closed: watching for it to open
const SIGNUP_POLL_OPEN_MS = 6000;    // open: keeping spots left current
let signupPollTimer = null;
let signupPollFails = 0;
function scheduleSignupPoll() {
  clearTimeout(signupPollTimer);
  if (state.page !== 'signup') return;
  const sd = state.signupData;
  const base = sd && (sd.open || sd.view_only) ? SIGNUP_POLL_OPEN_MS : SIGNUP_POLL_WAITING_MS;
  const wait = Math.min(60000, base * 2 ** signupPollFails) + Math.random() * 1000;
  signupPollTimer = setTimeout(pollSignup, wait);
}
async function pollSignup() {
  if (state.page !== 'signup') return;
  if (document.visibilityState !== 'visible' || state.signupBusy || state.signupLoading) { scheduleSignupPoll(); return; }
  let next;
  try {
    const res = await fetch('/api/public/signup', { headers: signupHeaders() });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    next = await res.json();
    if (next.code_ok === false) { state.signupData = next; signupCodeRejected(); scheduleSignupPoll(); return; }
    signupPollFails = 0;
  } catch (e) {
    signupPollFails = Math.min(signupPollFails + 1, 4);
    scheduleSignupPoll();
    return;
  }
  if (state.page === 'signup' && !state.signupBusy && !state.signupLoading) applySignupData(next);
  scheduleSignupPoll();
}
function applySignupData(next) {
  const prev = state.signupData;
  state.signupData = next;
  syncSignupNav();
  const shown = (d) => !!d && !d.error && (d.open || d.preview || d.view_only);
  if (!prev || prev.error || shown(prev) !== shown(next) || !!prev.view_only !== !!next.view_only || !!prev.code_required !== !!next.code_required || prev.one_event_only !== next.one_event_only || prev.member_list !== next.member_list) {
    // Opened, closed, or recovered from an error: redraw the page.
    render();
    return;
  }
  if (!shown(next) || (JSON.stringify(prev.events) === JSON.stringify(next.events) && JSON.stringify(prev.entries || null) === JSON.stringify(next.entries || null))) return;
  const box = $('#signup-results');
  // Don't pull a button out from under someone using the keyboard; the next
  // check will catch up.
  if (!box || box.contains(document.activeElement)) return;
  box.innerHTML = signupResults();
}
// The sidebar's Event Sign-Up link follows the hub bundle, which only refreshes
// every few minutes; keep it in step with what this page just learned.
function syncSignupNav() {
  const cfgNow = (state.data && state.data.config) || null;
  const sd = state.signupData;
  if (!cfgNow || !sd || sd.error || (!!cfgNow.event_signup_open === !!sd.open && !!cfgNow.event_signup_listed === !!sd.view_only)) return;
  cfgNow.event_signup_open = !!sd.open;
  cfgNow.event_signup_listed = !!sd.view_only;
  renderNav();
}
document.addEventListener('visibilitychange', () => {
  // Back on the tab: check now rather than waiting out the timer.
  if (document.visibilityState === 'visible' && state.page === 'signup' && !state.signupLoading) { clearTimeout(signupPollTimer); pollSignup(); }
});
const spotsText = (e) => {
  const left = Math.max(0, e.max_entries - e.taken);
  // "1 of 2 spots left", "1 of 1 team left"
  const unit = e.team ? (e.max_entries === 1 ? 'team' : 'teams') : (e.max_entries === 1 ? 'spot' : 'spots');
  return `${left} of ${e.max_entries} ${unit} left`;
};
const teamText = (e) => (e.team ? (e.min_size === e.max_size ? `Teams of ${e.max_size}` : `Teams of ${e.min_size}-${e.max_size}`) : 'Individual');
// ---------- Sign-up code ----------
// When officers require a code, the page asks for it before showing the
// events, remembers it on this device, and sends it with every name check and
// sign-up (the server refuses them without it). If officers change the code,
// the next check is refused and the page asks for the new one.
const CODE_KEY = 'fbla_signup_code';
const readSavedCode = () => { try { return localStorage.getItem(CODE_KEY) || ''; } catch (e) { return ''; } };
function saveCode(code) { try { if (code) localStorage.setItem(CODE_KEY, code); else localStorage.removeItem(CODE_KEY); } catch (e) { /* private mode */ } }
state.signupCode = readSavedCode();
state.signupCodeOk = false;
function renderSignupCode() {
  if (state.signupCode && !state.signupCodeTried) {
    // A code saved on this device: check it quietly first.
    if (!state.signupCodeChecking) verifySignupCode(state.signupCode, true);
    return `${heading('Event Sign-Up', 'Sign up for a competitive event.')}<section class="m-section-card"><div class="empty-state"><h2>Checking your code…</h2></div></section>`;
  }
  return `${heading('Event Sign-Up', 'Sign up for a competitive event.')}
  <section class="m-section-card su">
    <form id="signup-code-form" class="su-code" novalidate>
      <label for="su-code">Sign-up code</label>
      <p class="su-dmeta">Enter the code your officers gave you to see the events and sign up.</p>
      <div class="su-code-row">
        <input id="su-code" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(state.signupCodeDraft || '')}" />
        <button class="button" type="submit">Continue</button>
      </div>
      <p class="su-error" id="su-code-error" role="alert">${esc(state.signupCodeMsg || '')}</p>
    </form>
  </section>`;
}
async function verifySignupCode(code, quiet) {
  state.signupCodeChecking = true;
  let out = {}, ok = false, status = 0;
  try {
    const res = await fetch('/api/public/signup/code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    status = res.status; out = await res.json(); ok = res.ok && out.ok;
  } catch (e) { out = { error: "Couldn't check the code. Check your connection and try again." }; }
  state.signupCodeChecking = false;
  if (ok) {
    state.signupCode = code; saveCode(code);
    state.signupCodeOk = true; state.signupCodeMsg = ''; state.signupCodeDraft = '';
    state.signupCodeChecking = false;
    loadSignup(); // now with the names
    return;
  } else {
    if (out.code_wrong) { state.signupCode = ''; saveCode(''); }
    state.signupCodeTried = true;
    state.signupCodeMsg = quiet && out.code_wrong ? 'The sign-up code has changed. Enter the new code.' : (out.error || 'Something went wrong. Try again.');
    if (!quiet && status === 403) state.signupCodeDraft = code;
  }
  if (state.page === 'signup') render();
  if (!ok && !quiet) { const i = $('#su-code'); if (i) i.focus(); }
}
function submitSignupCode(form) {
  const input = form.querySelector('#su-code'), btn = form.querySelector('button[type=submit]');
  const code = input.value.trim();
  if (!code) { $('#su-code-error').textContent = 'Enter the code.'; input.focus(); return; }
  if (btn.disabled) return;
  btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.innerHTML = `${SPINNER}Checking…`;
  verifySignupCode(code, false);
}
// The server turned down the saved code (officers changed it): ask again.
function signupCodeRejected() {
  state.signupCode = ''; saveCode('');
  state.signupCodeOk = false; state.signupCodeTried = true;
  state.signupCodeMsg = 'The sign-up code has changed. Enter the new code.';
  state.signupForm = null;
  closeDialog();
  if (state.page === 'signup') render();
}
function renderSignup() {
  const sd = state.signupData;
  if (!sd || (state.signupLoading && !sd)) {
    if (!state.signupLoading) loadSignup();
    return `${heading('Event Sign-Up', 'Sign up for a competitive event.')}<section class="m-section-card"><div class="empty-state"><h2>Loading…</h2></div></section>`;
  }
  if (!sd.open && !sd.preview && !sd.view_only) {
    return `${heading('Event Sign-Up', 'Sign up for a competitive event.')}
    <section class="m-section-card"><div class="empty-state"><h2>${sd.error ? "Event sign-up didn't load." : "Event sign-up isn't open right now."}</h2><p>${sd.error ? 'Trying again…' : 'Officers will open it when it is time to choose events. Keep this page open: the events will show up here by themselves, no need to refresh.'}</p></div></section>`;
  }
  if (sd.code_required && !state.signupCodeOk) return renderSignupCode();
  const rules = `You can sign up for one individual or team event${sd.one_event_only ? '' : ', plus one chapter project'}. For a team event, add your teammates and the whole team is signed up together. Once you're signed up, only an officer can change it.`;
  return `${heading('Event Sign-Up', sd.view_only ? 'Who signed up for each competitive event.' : rules)}
  <section class="m-section-card su">
    ${sd.preview ? '<p class="quiz-preview-note">Officer preview: sign-up is closed, so members can\'t see this page. Open it in the officer portal (Events > Event Sign-Up).</p>' : ''}
    ${sd.view_only ? '<div class="su-closed"><strong>Sign-up is closed.</strong> You can still see each event and who signed up. To change a sign-up, ask an officer.</div>' : ''}
    <div class="su-toolbar">
      <label class="input-wrap su-search">${icon('search')}<input id="signup-search" type="search" placeholder="${state.signupData && state.signupData.entries ? 'Search events or names' : 'Search events'}" value="${esc(state.signupQuery || '')}" aria-label="Search events" /></label>
      <div class="su-filters" role="group" aria-label="Show">
        ${[['all', 'All'], ['individual', 'Individual'], ['team', 'Team'], ['chapter', 'Chapter projects']].map(([v, l]) => `<button type="button" class="su-chip ${(state.signupFilter || 'all') === v ? 'is-on' : ''}" data-action="signup-filter" data-value="${v}" aria-pressed="${(state.signupFilter || 'all') === v}">${l}</button>`).join('')}
      </div>
      <label class="su-hidefull"><input type="checkbox" id="signup-hidefull" ${state.signupHideFull ? 'checked' : ''} /> Hide full events</label>
    </div>
    <div id="signup-results">${signupResults()}</div>
  </section>`;
}
// Who signed up for an event: one line per entry (a team's names together).
const entriesFor = (e) => (((state.signupData || {}).entries || {})[e.id] || []);
const signedUpNames = (e) => entriesFor(e).map(t => t.join(' ')).join(' ');
function signupResults() {
  const sd = state.signupData || { events: [] };
  const q = (state.signupQuery || '').trim().toLowerCase();
  const filter = state.signupFilter || 'all';
  const kind = (e) => (e.chapter ? 'chapter' : e.team ? 'team' : 'individual');
  const list = sd.events.filter(e => (!q || e.name.toLowerCase().includes(q) || signedUpNames(e).toLowerCase().includes(q))
    && (filter === 'all' || kind(e) === filter)
    && !(state.signupHideFull && e.taken >= e.max_entries));
  // One box per event: who signed up, and a seat for every spot (filled = taken).
  const canSign = sd.open || sd.preview;
  const meta = (e) => [e.team || filter !== 'individual' && filter !== 'all' ? teamText(e) : '', e.grades ? '9th-10th only' : ''].filter(Boolean).join(', ');
  const box = (e) => {
    const left = Math.max(0, e.max_entries - e.taken);
    const unit = (n) => (e.team ? (n === 1 ? 'team' : 'teams') : (n === 1 ? 'spot' : 'spots'));
    const teams = entriesFor(e);
    const seats = e.max_entries <= 10 ? `<span class="seat-row" aria-hidden="true">${Array.from({ length: e.max_entries }, (_, i) => `<span class="seat${i < e.taken ? ' is-taken' : ''}"></span>`).join('')}</span>` : '';
    return `<li class="seat-card${left === 0 ? ' is-full' : left === 1 && canSign ? ' is-low' : ''}">
      <div class="seat-head"><h3>${esc(e.name)}</h3>${meta(e) ? `<p>${meta(e)}</p>` : ''}</div>
      ${sd.entries ? (teams.length ? `<ul class="seat-names" aria-label="Signed up for ${esc(e.name)}">${teams.map(t => `<li>${t.map(esc).join(', ')}</li>`).join('')}</ul>` : '<p class="seat-none">No one yet</p>') : ''}
      <div class="seat-foot">
        <span class="seat-left">${seats}<span>${left === 0 ? 'Full' : canSign ? `${left} ${unit(left)} left` : `${e.taken} of ${e.max_entries} taken`}</span></span>
        ${left === 0 || !canSign ? '' : `<button class="seat-btn" type="button" data-action="signup-open" data-id="${e.id}">Sign up</button>`}
      </div>
    </li>`;
  };
  const grid = (items) => `<ul class="seat-grid">${items.map(box).join('')}</ul>`;
  const group = (title, items) => items.length ? `<section class="seat-group"><h2 class="seat-title">${title}</h2>${grid(items)}</section>` : '';
  const html = filter === 'all'
    ? group('Individual events', list.filter(e => kind(e) === 'individual')) + group('Team events', list.filter(e => kind(e) === 'team')) + group('Chapter projects', list.filter(e => kind(e) === 'chapter'))
    : (list.length ? `<section class="seat-group">${grid(list)}</section>` : '');
  return html || '<div class="empty-state"><h2>No events match.</h2></div>';
}
// The sign-up dialog: enter names -> review who that is -> confirm.
function signupEvent(id) { return ((state.signupData || {}).events || []).find(e => e.id === Number(id)); }
function openSignupForm(id, keep) {
  const e = signupEvent(id);
  if (!e) return;
  const f = keep && state.signupForm && state.signupForm.id === e.id ? state.signupForm : { id: e.id, names: [], checks: [] };
  state.signupForm = f;
  const fields = Array.from({ length: e.max_size }, (_, i) => {
    const label = !e.team ? 'Your name' : i === 0 ? 'Your name' : `Teammate ${i}${i < e.min_size ? '' : ' (optional)'}`;
    const c = f.checks[i];
    return `<div class="su-field">
      <label for="su-name-${i}">${label}</label>
      <input id="su-name-${i}" class="su-name" data-index="${i}" maxlength="120" autocomplete="off" value="${esc(f.names[i] || '')}" placeholder="First and last name" ${i < e.min_size ? 'required' : ''} />
      <p class="su-check ${c ? (c.ok ? 'ok' : 'bad') : ''}" id="su-check-${i}" aria-live="polite">${c ? esc(c.ok ? `✓ ${c.name}` : c.error) : ''}</p>
    </div>`;
  }).join('');
  openPlainDialog(`Sign up for ${esc(e.name)}`, `
    <p class="su-dmeta">${teamText(e)}${e.grades ? ', 9th & 10th grade only' : ''}, ${spotsText(e)}</p>
    <form id="signup-form" novalidate>
      ${fields}
      <p class="su-error" id="su-error" role="alert"></p>
      <div class="su-actions"><button class="button" type="submit">Review sign-up</button></div>
    </form>`);
}
async function checkSignupName(i) {
  const f = state.signupForm, input = $(`#su-name-${i}`);
  if (!f || !input) return null;
  const name = input.value.trim();
  f.names[i] = name;
  const out = $(`#su-check-${i}`);
  if (!name) { f.checks[i] = null; if (out) { out.textContent = ''; out.className = 'su-check'; } return null; }
  let c;
  try {
    const res = await fetch('/api/public/signup/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, event_id: f.id, code: state.signupCode }) });
    c = await res.json();
    if (res.status === 403 && c.code_required) { signupCodeRejected(); return null; }
    if (!res.ok && !c.error) c = { ok: false, error: 'Could not check this name. Try again.' };
  } catch (e) { c = { ok: false, error: 'Could not check this name. Check your connection.' }; }
  if (($(`#su-name-${i}`) || {}).value !== undefined && $(`#su-name-${i}`).value.trim() !== name) return null; // typed again since
  c.typed = name;
  f.checks[i] = c;
  if (out) { out.textContent = c.ok ? `✓ ${c.name}` : c.error; out.className = `su-check ${c.ok ? 'ok' : 'bad'}`; }
  return c;
}
async function reviewSignup(form) {
  const f = state.signupForm, e = signupEvent(f.id);
  const err = $('#su-error'); err.textContent = '';
  const inputs = [...form.querySelectorAll('.su-name')];
  inputs.forEach((inp, i) => { f.names[i] = inp.value.trim(); });
  for (let i = 0; i < e.min_size; i++) if (!f.names[i]) { err.textContent = i === 0 ? 'Enter your name.' : `${e.name} needs at least ${e.min_size} people. Add your teammates.`; inputs[i].focus(); return; }
  const btn = form.querySelector('button[type=submit]');
  if (btn.disabled) return; // already checking
  btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.innerHTML = `${SPINNER}Checking names…`;
  // A name already checked OK (when its box lost focus) isn't checked again,
  // which halves the requests during a rush. The server re-checks everything
  // when the sign-up is confirmed anyway.
  const results = await Promise.all(inputs.map((inp, i) => {
    if (!f.names[i]) return null;
    const c = f.checks[i];
    return c && c.ok && c.typed === f.names[i] ? c : checkSignupName(i);
  }));
  if (!state.signupForm) return; // the sign-up code was turned down: the page is asking for it again
  btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = 'Review sign-up';
  const bad = results.findIndex(r => r && !r.ok);
  if (bad >= 0) { err.textContent = 'Fix the name marked above.'; inputs[bad].focus(); return; }
  const names = results.filter(Boolean).map(r => r.name);
  if (new Set(names).size !== names.length) { err.textContent = 'The same person is listed twice.'; return; }
  f.resolved = names;
  openPlainDialog(`Sign up for ${esc(e.name)}`, `
    <p class="su-dmeta">Check that this is right. You won't be able to change it yourself after you confirm.</p>
    <ul class="su-review">${names.map((n, i) => `<li><span>${i === 0 ? 'You' : `Teammate ${i}`}</span><strong>${esc(n)}</strong></li>`).join('')}</ul>
    <p class="su-error" id="su-error" role="alert"></p>
    <div class="su-actions">
      <button class="button secondary" type="button" data-action="signup-back">← Edit names</button>
      <button class="button" type="button" data-action="signup-confirm">Confirm sign-up</button>
    </div>
    <p class="su-wait" id="su-wait" role="status" aria-live="polite"></p>`);
}
// While a sign-up is saving, the pop-up can't be closed and the page warns
// before a refresh, so nobody abandons or re-sends it. During a rush, saving can
// take a while; the message says so instead of looking stuck. All of this is in
// the page: it adds no requests.
const SPINNER = '<span class="su-spin" aria-hidden="true"></span>';
const warnLeave = (event) => { event.preventDefault(); event.returnValue = ''; };
function setSignupBusy(busy) {
  state.signupBusy = busy;
  if (busy) window.addEventListener('beforeunload', warnLeave);
  else window.removeEventListener('beforeunload', warnLeave);
  dialog.querySelectorAll('[data-action="signup-back"], [data-action="dialog-close"]').forEach(b => { b.disabled = busy; });
}
async function confirmSignup(btn) {
  if (state.signupBusy) return;
  const f = state.signupForm, e = signupEvent(f.id);
  setSignupBusy(true);
  btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.innerHTML = `${SPINNER}Saving your spot…`;
  const err = $('#su-error'); err.textContent = '';
  const note = $('#su-wait');
  if (note) note.textContent = "Please wait. Don't tap again, close this, or refresh the page.";
  const slow = setTimeout(() => {
    if (note) note.textContent = 'Still saving. Lots of people are signing up right now, so this can take up to a minute. Keep this page open.';
  }, 4000);
  let out, ok = false;
  try {
    const res = await fetch('/api/public/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event_id: f.id, names: f.names.filter(Boolean), code: state.signupCode }) });
    out = await res.json(); ok = res.ok;
    if (res.status === 403 && out.code_required) { clearTimeout(slow); setSignupBusy(false); signupCodeRejected(); return; }
  } catch (err) { out = { error: 'Could not reach the site. Check your connection and try again.' }; }
  clearTimeout(slow);
  setSignupBusy(false);
  if (!ok) {
    btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = 'Confirm sign-up';
    if (note) note.textContent = '';
    $('#su-error').textContent = out.error || 'Something went wrong. Try again.';
    loadSignup(); // spots may have changed
    return;
  }
  state.signupForm = null;
  openPlainDialog("You're signed up", `
    <p class="su-done"><strong>${esc(out.event_name)}</strong></p>
    <ul class="su-review">${out.people.map(p => `<li><strong>${esc(p.name)}</strong></li>`).join('')}</ul>
    <p class="su-dmeta">This is saved. If anything needs to change, ask an officer.</p>
    <div class="su-actions"><button class="button" type="button" data-action="dialog-close">Done</button></div>`);
  loadSignup();
}

function renderUpdates() {
  const all = D().announcements || [];
  const cats = ['All', ...new Set(all.map(a => a.category || 'Chapter news'))];
  if (!cats.includes(state.updateFilter)) state.updateFilter = 'All';
  const list = all.filter(a => state.updateFilter === 'All' || (a.category || 'Chapter news') === state.updateFilter);
  return `${heading('Announcements', intro('updates'))}
  ${cats.length > 2 ? `<div class="page-toolbar">${tabs(cats, state.updateFilter, 'update-filter', 'Announcement category')}</div>` : ''}
  <div class="updates-page">${list.map(a => `
    <section class="m-section-card ${a.pinned ? 'm-pinned' : ''}">
      <div class="m-ann">
        <h2 class="m-ann-title">${a.pinned ? icon('pin') : ''}${esc(a.title)}</h2>
        ${a.body ? `<div class="m-ann-body">${esc(a.body)}</div>` : ''}
        <div class="m-ann-meta"><span>${esc(postedLabel(a.created_at))}</span><span class="m-ann-cat">${esc(a.category || 'Chapter news')}</span></div>
      </div>
    </section>`).join('') || '<section class="m-section-card"><p class="m-empty">No announcements yet.</p></section>'}</div>`;
}

function resourceResults() {
  const q = state.resourceQuery.trim().toLowerCase();
  const found = (D().resources || []).filter(r => r.kind === 'slideshow' &&
    (!q || `${r.title} ${r.description || ''} ${r.event_name || ''}`.toLowerCase().includes(q)));
  return found.map(resourceCard).join('') || (q
    ? '<div class="empty-state"><h2>No matching resources.</h2></div>'
    : '<div class="empty-state"><h2>No meeting materials yet.</h2></div>');
}
function renderResources() {
  return `${heading('Meeting slides', intro('resources'))}
  <section class="m-section-card">
    <div class="page-toolbar"><label class="input-wrap">${icon('search')}<input id="resource-search" type="search" placeholder="Search meeting resources" value="${esc(state.resourceQuery)}" aria-label="Search meeting resources" /></label></div>
    <div class="m-res-grid" id="resource-results">${resourceResults()}</div>
  </section>`;
}

// ---------- Study & Prep ----------
// Materials tagged "All Events" (topics lists and other references that cover
// every event) sit in their own section at the top; each event's own guides
// follow under "Individual Events". The search box filters both.
// ---------- Study & Prep > Events ----------
// One box per competitive event. The text comes from the chapter's 2026-2027
// Competitive Events Member Guide (public/event-guide.json, loaded only when
// someone opens Study & Prep); the official PA PDF for each event is the
// Study & Prep resource tagged with that event, and its Zoom session comes
// from the Links tab, so officers keep both up to date as before.
let eventGuide = null, eventGuideLoading = false;
function loadEventGuide() {
  if (eventGuide || eventGuideLoading) return;
  eventGuideLoading = true;
  fetch('/event-guide.json?v=7').then(r => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
    .then(g => { eventGuide = g; })
    .catch(() => { eventGuide = { events: [], failed: true }; })
    .finally(() => { eventGuideLoading = false; if (state.page === 'prep') render(); });
}
const evKey = (t) => fold(t).replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const EV_KINDS = {
  test: 'Test', roleplay: 'Role play', present: 'Presentation or project', speech: 'Speech', chapter: 'Chapter project',
};
// After a format, "Individual, grades 9-10 only" reads as "individual, grades 9-10 only".
const lowerFirst = (t) => String(t || '').replace(/^(Individual|One|Team)/, (m) => m.toLowerCase());
const EV_GROUPS = [['test', 'Tests'], ['roleplay', 'Role plays and interviews'], ['present', 'Presentations and projects'], ['speech', 'Speeches'], ['chapter', 'Chapter projects'], ['other', 'More PA events']];
const EV_FILTERS = [['all', 'All events'], ['test', 'Tests'], ['roleplay', 'Role plays'], ['present', 'Presentations and projects'], ['speech', 'Speeches'], ['chapter', 'Chapter projects']];
const studyResources = () => (D().resources || []).filter(r => r.kind === 'resource');
// The official PA PDF (and any other chapter materials) tagged with this event.
function eventMaterials(ev) {
  const k = evKey(ev.name);
  return studyResources().filter(r => evKey(r.competitive_event || '') === k || evKey(r.title) === k);
}
// Its Zoom session(s), from the Links tab: by name, plus the two sessions that
// cover a whole format (objective tests; tests with role plays).
function eventSessions(ev) {
  const k = evKey(ev.name);
  return studyLinks().filter(l => /zoom\.us/i.test(l.url || '')).filter(l => {
    const t = evKey(l.title);
    if (t === 'objective test only events') return ev.format === 'Objective test';
    if (t === 'objective tests with role plays') return ev.format === 'Test and role play';
    return l.title.split('/').map(evKey).some(part => part && (part === k || k.startsWith(part + ' ')));
  });
}
const nextSession = (ev) => eventSessions(ev).find(l => !linkWhen(l).past) || null;
function eventBox(ev) {
  const z = nextSession(ev), w = z ? linkWhen(z) : null;
  const rec = !w && eventSessions(ev).some(l => safeUrl(l.recording_url));
  return `<a class="evb" href="#prep/event/${esc(ev.slug)}">
    <strong class="evb-name">${esc(ev.name)}</strong>
    <span class="evb-meta">${esc(ev.format || EV_KINDS[ev.category] || 'Competitive event')}</span>
    <span class="evb-meta">${esc(ev.entry)}</span>
    <span class="evb-foot">${w ? `<span class="evb-note is-soon">${icon('clock')}Zoom session ${esc(w.day)}</span>` : rec ? `<span class="evb-note">${icon('slides')}Zoom recording</span>` : '<span></span>'}<span class="evb-go" aria-hidden="true">${icon('arrow')}</span></span>
  </a>`;
}
function eventResults() {
  if (!eventGuide) return '<div class="empty-state"><h2>Loading…</h2></div>';
  if (eventGuide.failed) return '<div class="empty-state"><h2>The events didn\'t load.</h2><p>Check your connection and refresh the page.</p></div>';
  const q = evKey(state.prepQuery), f = state.evFilter || 'all';
  const list = eventGuide.events.filter(e => (f === 'all' || e.category === f) && (!state.evYoung || e.grades_9_10)
    && (!q || evKey(`${e.name} ${e.format || ''} ${e.focus || ''}`).includes(q)));
  if (!list.length) return '<div class="empty-state"><h2>No events match.</h2></div>';
  if (f !== 'all') return `<div class="ev-grid evg">${list.map(eventBox).join('')}</div>`;
  // All events: grouped by type, each under its own heading.
  return EV_GROUPS.map(([k, title]) => {
    const items = list.filter(e => (e.category || 'other') === k);
    return items.length ? `<section class="evg-group"><h2 class="evg-title">${title}</h2><div class="ev-grid evg">${items.map(eventBox).join('')}</div></section>` : '';
  }).join('');
}
// Study materials that aren't for one event (e.g. "All Topics for Events").
// Ones with no link yet (events PA hasn't posted guidelines for) stay off the
// page until an officer adds the link.
function otherMaterials() {
  if (!eventGuide || !eventGuide.events) return '';
  const keys = new Set(eventGuide.events.map(e => evKey(e.name)));
  const rest = studyResources().filter(r => safeUrl(r.url) && !keys.has(evKey(r.competitive_event || '')) && !keys.has(evKey(r.title)));
  return rest.length ? `<div class="prep-section ev-other"><h2 class="lk-head">Other study materials</h2><div class="m-res-grid">${rest.map(resourceCard).join('')}</div></div>` : '';
}
function eventStartHere() {
  const g = eventGuide;
  if (!g || !g.choose) return '';
  return `<details class="ev-start"${state.evStartOpen ? ' open' : ''}>
    <summary>New to competitive events? How to pick one and get ready</summary>
    <div class="ev-start-body">
      <p class="ev-start-intro">${esc(g.intro)}</p>
      <div class="ev-start-cols">
        <section><h3>Choosing an event</h3><ul>${g.choose.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
        <section><h3>A simple prep routine</h3><ul>${g.routine.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
        <section><h3>Before you compete</h3><ul class="ev-checklist">${g.checklist.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
      </div>
    </div>
  </details>`;
}
function renderEvents() {
  const f = state.evFilter || 'all';
  return `${eventStartHere()}
    <div class="ev-toolbar">
      <label class="input-wrap">${icon('search')}<input id="prep-search" type="search" placeholder="Search events" value="${esc(state.prepQuery)}" aria-label="Search events" /></label>
      <div class="su-filters" role="group" aria-label="Show">${EV_FILTERS.map(([v, l]) => `<button type="button" class="su-chip ${f === v ? 'is-on' : ''}" data-action="ev-filter" data-value="${v}" aria-pressed="${f === v}">${l}</button>`).join('')}</div>
      <label class="su-hidefull"><input type="checkbox" id="ev-young" ${state.evYoung ? 'checked' : ''} /> 9th-10th grade events only</label>
    </div>
    <div id="prep-results">${eventResults()}</div>
    ${otherMaterials()}`;
}
// One event's page (#prep/event/<slug>).
const PROMPT_FOR = { test: 'Practice an objective test', roleplay: 'Practice a role play', present: 'Review a presentation', speech: 'Practice a speech', chapter: 'Plan a team project' };
const evPlanKey = (slug) => `fbla_ev_plan_${slug}`;
function evPlanDone(slug) { try { return JSON.parse(localStorage.getItem(evPlanKey(slug)) || '[]'); } catch (e) { return []; } }
function renderEventPage(slug) {
  if (!eventGuide) return '<div class="empty-state"><h2>Loading…</h2></div>';
  const ev = (eventGuide.events || []).find(e => e.slug === slug);
  if (!ev) return `<a class="ev-back" href="#prep">${icon('left')}All events</a><div class="empty-state"><h2>That event isn't here.</h2></div>`;
  const mats = eventMaterials(ev), pdf = mats.find(r => /\.pdf($|[?#])/i.test(r.url || '')) || mats.find(r => r.url);
  const extra = mats.filter(r => r !== pdf);
  const scored = ev.category && ev.category !== 'test';
  const sessions = eventSessions(ev);
  const done = evPlanDone(ev.slug);
  const general = (eventGuide.ai_prompts || []).find(x => x.title === (ev.format === 'Production test' ? 'Prepare for software testing' : PROMPT_FOR[ev.category]));
  const promptCard = (title, text) => `<div class="ev-prompt">
      <div class="ev-prompt-head"><h4>${esc(title)}</h4><button type="button" class="ev-copy" data-action="ev-copy">Copy</button></div>
      <p class="ev-prompt-text">${esc(text)}</p>
    </div>`;
  const sessionRow = (l) => { const w = linkWhen(l); return `<li class="${w.past ? 'is-past' : ''}">
      <span class="ev-sess-when">${esc(w.day)}${w.time ? ` at ${esc(w.time)}` : ''}</span>
      ${evKey(l.title) === evKey(ev.name) ? '' : `<span class="ev-sess-title">${esc(l.title)}</span>`}
      ${w.past && safeUrl(l.recording_url) ? `<a href="${safeUrl(l.recording_url)}" target="_blank" rel="noopener">Watch recording${icon('external')}</a>${passcodeLine(l.recording_passcode)}`
        : w.past ? '<span class="ev-sess-wait">Recording not posted yet</span>'
        : safeUrl(l.url) ? `<a href="${safeUrl(l.url)}" target="_blank" rel="noopener">Register${icon('external')}</a>` : ''}
    </li>`; };
  return `<a class="ev-back" href="#prep">${icon('left')}All events</a>
  <header class="ev-hero">
    <h2>${esc(ev.name)}</h2>
    <p class="ev-entry">${esc(ev.format || EV_KINDS[ev.category] || 'Competitive event')}, ${esc(lowerFirst(ev.entry))}</p>
    <div class="ev-actions">
      ${pdf ? `<a class="button" href="${safeUrl(pdf.url)}" target="_blank" rel="noopener">${icon('file')}${!ev.category ? 'Official guideline' : scored ? 'Official guideline and rubric' : 'Official guideline and topics'} (PDF)</a>` : '<span class="ev-nopdf">The official PA guideline for this event isn\'t posted here yet. Check pafbla.org.</span>'}
      <a class="button secondary" href="https://www.fbla.org/hs-ce-26-27/" target="_blank" rel="noopener">National FBLA guidelines${icon('external')}</a>
    </div>
  </header>
  <div class="ev-layout">
    <div class="ev-main">
      ${ev.in_guide ? `
      <section><h3>What to focus on</h3><p>${esc(ev.focus)}</p></section>
      <section><h3>Prep plan</h3><ul class="ev-plan">${ev.plan.map((x, i) => `<li><label><input type="checkbox" class="ev-plan-box" data-slug="${esc(ev.slug)}" data-i="${i}" ${done.includes(i) ? 'checked' : ''} /><span>${esc(x)}</span></label></li>`).join('')}</ul><p class="ev-small">Your ticks are saved on this device.</p></section>
      <section><h3>Going further</h3><p>${esc(ev.beyond)}</p></section>
      <section><h3>Who it's good for</h3><p>${esc(ev.good_for)}</p></section>
      <section><h3>Where it can lead</h3><p>${esc(ev.future)}</p></section>` : `
      <section><h3>About this event</h3><p>Will get added soon.</p></section>`}
    </div>
    <aside class="ev-side evp-side">
      ${sessions.length ? `<section class="evp-sec"><h3>PA FBLA Zoom session</h3><ul class="ev-sessions">${sessions.map(sessionRow).join('')}</ul><p class="ev-small">${sessions.some(l => !linkWhen(l).past) ? 'About 30 minutes with the PA competitive events coordinator. Register first.' : sessions.some(l => safeUrl(l.recording_url)) ? 'This session already happened. Watch the recording with the passcode.' : 'This session already happened. The recording shows here once it\'s posted.'}</p></section>` : ''}
      ${ev.prompt || general ? `<section class="evp-sec"><h3>Practice with a chatbot</h3><p>Copy one into ChatGPT or another chatbot, along with the official guideline.</p>
      ${ev.prompt ? promptCard(`For ${ev.name}`, ev.prompt) : ''}
      ${general ? promptCard(general.title, general.prompt.replace(/\[EVENT\]/g, ev.name)) : ''}</section>` : ''}
      ${signupOpen() ? `<section class="evp-sec"><h3>Event Sign-Up</h3><p>${cfg().event_signup_open ? 'Sign-up for competitive events is open.' : 'See who signed up for each event.'} <a class="evp-link" href="#signup">Go to Event Sign-Up</a></p></section>` : ''}
      ${extra.length ? `<section class="evp-sec"><h3>More from the chapter</h3><ul class="ev-more">${extra.map(r => `<li>${safeUrl(r.url) ? `<a href="${safeUrl(r.url)}" target="_blank" rel="noopener">${esc(r.title)}${icon('external')}</a>` : esc(r.title)}</li>`).join('')}</ul></section>` : ''}
    </aside>
  </div>`;
}
// Study & Prep has two tabs: study materials (#prep) and links (#prep/links).
function prepTabFromHash() { return location.hash.slice(1).split('/')[1] === 'links' ? 'links' : 'events'; }
function prepEventFromHash() { const p = location.hash.slice(1).split('/'); return p[1] === 'event' && p[2] ? decodeURIComponent(p[2]) : null; }
const studyLinks = () => (D().resources || []).filter(r => r.kind === 'link').sort((a, b) => a.id - b.id);
// A link's details can start with when it happens ("Oct 5 · 7:45 PM · ...").
// That date goes in its own column, and sessions that are over move to a
// folded "Past sessions" list. Dates are read within the school year (Aug-Jul).
const LINK_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function linkWhen(r) {
  const m = /^([A-Za-z]{3,9})\.? (\d{1,2})(?:\s*·\s*(\d{1,2}(?::\d{2})?\s*[AaPp]\.?[Mm]\.?))?(?:\s*·\s*(.+))?$/.exec((r.description || '').trim());
  const mon = m ? LINK_MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) : -1;
  if (mon < 0) return { day: '', time: '', note: r.description || '', past: false };
  const now = new Date();
  const start = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1; // school year starts in the summer
  const date = new Date(mon >= 7 ? start : start + 1, mon, Number(m[2]));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Over an hour after it starts (sessions run about 30 minutes); with no
  // time given, over once the day has passed.
  let over = date < today;
  const t = m[3] && /^(\d{1,2})(?::(\d{2}))?\s*([AaPp])/.exec(m[3]);
  if (t) {
    const h = (Number(t[1]) % 12) + (/p/i.test(t[3]) ? 12 : 0);
    const startsAt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, Number(t[2] || 0));
    over = now.getTime() > startsAt.getTime() + 60 * 60 * 1000;
  }
  // The first version of the built-in Zoom links repeated this on every row;
  // the group note says it once now.
  const note = (m[4] || '').replace(/^About 30 minutes, only this event is covered\. Register first\.$/, '');
  return { day: `${m[1].slice(0, 3)} ${m[2]}`, time: (m[3] || '').toUpperCase().replace(/\./g, ''), note, past: over };
}
function passcodeLine(code) {
  return code ? `<span class="lk-pass">Passcode <code>${esc(code)}</code><button type="button" class="lk-copy" data-action="copy-text" data-value="${esc(code)}">Copy</button></span>` : '';
}
function linkRow(r) {
  const href = safeUrl(r.url), w = linkWhen(r), rec = safeUrl(r.recording_url);
  const when = w.day ? `<span class="lk-when"><span>${esc(w.day)}</span>${w.time ? `<span class="lk-time">${esc(w.time)}</span>` : ''}</span>` : '';
  const cls = `lk-row${w.day ? '' : ' no-when'}`;
  // Over, with a recording: watch it (the passcode sits outside the link so it can be copied).
  if (w.past && rec) {
    return `<li><div class="${cls} has-rec">${when}
      <span class="lk-text"><span class="lk-title">${esc(r.title)}</span>${w.note ? `<span class="lk-note">${esc(w.note)}</span>` : ''}${passcodeLine(r.recording_passcode)}</span>
      <a class="lk-go" href="${rec}" target="_blank" rel="noopener">Watch recording${icon('external')}<span class="sr-only"> (opens in a new tab)</span></a></div></li>`;
  }
  // Over, no recording yet: registration is pointless now.
  if (w.past && /zoom\.us\/meeting\/register/i.test(r.url || '')) {
    return `<li><div class="${cls}">${when}
      <span class="lk-text"><span class="lk-title">${esc(r.title)}</span>${w.note ? `<span class="lk-note">${esc(w.note)}</span>` : ''}</span>
      <span class="lk-go lk-wait">No recording yet</span></div></li>`;
  }
  const label = /zoom\.us\/meeting\/register|\/register/i.test(r.url || '') ? 'Register' : 'Open';
  const inner = `${when}
    <span class="lk-text"><span class="lk-title">${esc(r.title)}</span>${w.note ? `<span class="lk-note">${esc(w.note)}</span>` : ''}</span>
    ${href ? `<span class="lk-go">${label}${icon('external')}</span>` : ''}`;
  return `<li>${href ? `<a class="${cls}" href="${href}" target="_blank" rel="noopener">${inner}<span class="sr-only"> (opens in a new tab)</span></a>` : `<div class="${cls}">${inner}</div>`}</li>`;
}
// The member guide's study resources.
function guideResources() {
  const g = eventGuide;
  if (!g || !g.resources) return '';
  const q = evKey(state.prepQuery);
  const list = g.resources.filter(r => !q || evKey(`${r.title} ${r.description}`).includes(q));
  if (!list.length && q) return '';
  return `<section class="lk-group lk-guide">
    <h2 class="lk-head">Study resources</h2>
    <ul class="lk-list">${list.map(r => `<li><a class="lk-row no-when" href="${safeUrl(r.url)}" target="_blank" rel="noopener">
      <span class="lk-text"><span class="lk-title">${esc(r.title)}</span><span class="lk-note">${esc(r.description)}</span></span>
      <span class="lk-go">Open${icon('external')}</span><span class="sr-only"> (opens in a new tab)</span></a></li>`).join('')}</ul>
  </section>`;
}
function linkResults() {
  const q = state.prepQuery.trim().toLowerCase();
  const found = studyLinks().filter(r => !q || `${r.title} ${r.description || ''} ${r.competitive_event || ''}`.toLowerCase().includes(q));
  if (!found.length) {
    return q ? '<div class="empty-state"><h2>No matching links.</h2></div>' : '<div class="empty-state"><h2>No links yet.</h2></div>';
  }
  // Grouped by heading, in the order officers added them.
  const groups = new Map();
  found.forEach(r => { const g = (r.competitive_event || '').trim() || 'Links'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); });
  return [...groups].map(([g, list]) => {
    const upcoming = list.filter(r => !linkWhen(r).past);
    const recorded = list.filter(r => linkWhen(r).past && safeUrl(r.recording_url));
    const past = list.filter(r => linkWhen(r).past && !safeUrl(r.recording_url));
    return `
    <section class="lk-group">
      <h2 class="lk-head">${esc(g)}</h2>
      ${/zoom sessions/i.test(g) ? '<p class="lk-intro">Hosted by Derek Selleck, PA FBLA Competitive Events Coordinator. Open to advisers and students, about 30 minutes each, and each one covers only the events listed. Pre-registration is required, so register for the session you want.</p>' : ''}
      ${upcoming.length ? `<ul class="lk-list">${upcoming.map(linkRow).join('')}</ul>` : '<p class="lk-none">Nothing coming up.</p>'}
      ${recorded.length ? `<h3 class="lk-sub">Recordings</h3><ul class="lk-list">${recorded.map(linkRow).join('')}</ul>` : ''}
      ${past.length ? `<details class="lk-past"${q && !upcoming.length && !recorded.length ? ' open' : ''}><summary>Past sessions (${past.length})</summary><ul class="lk-list">${past.map(linkRow).join('')}</ul></details>` : ''}
    </section>`;
  }).join('');
}
// The chapter's practice sites (KlutchPrep code, ChapterPrep join link, FBLA
// Connect practice tests), at
// the top of Study & Prep. Officers edit them in the portal's Study & Prep tab.
function practiceSites() {
  const g = cfg().practice_sites;
  if (!g) return '';
  const klutch = g.klutch_code || g.klutch_url;
  const chapter = safeUrl(g.chapterprep_url);
  const connect = safeUrl(g.connect_url);
  if (!klutch && !chapter && !connect) return '';
  return `<section class="ps-sites" aria-label="Practice sites">
    ${klutch ? `<div class="ps-site">
      <div class="ps-body"><h2>KlutchPrep</h2>${g.klutch_note ? `<p>${esc(g.klutch_note)}</p>` : ''}</div>
      <div class="ps-foot">
        ${g.klutch_code ? `<div class="ps-code"><span>Chapter code</span><code>${esc(g.klutch_code)}</code></div>` : ''}
        ${safeUrl(g.klutch_url) ? `<a class="button gold" href="${safeUrl(g.klutch_url)}" target="_blank" rel="noopener">Open KlutchPrep${icon('external')}<span class="sr-only"> (opens in a new tab)</span></a>` : ''}
      </div>
    </div>` : ''}
    ${chapter ? `<div class="ps-site">
      <div class="ps-body"><h2>ChapterPrep</h2>${g.chapterprep_note ? `<p>${esc(g.chapterprep_note)}</p>` : ''}</div>
      <a class="button gold" href="${chapter}" target="_blank" rel="noopener">Join ChapterPrep${icon('external')}<span class="sr-only"> (opens in a new tab)</span></a>
    </div>` : ''}
    ${connect ? `<div class="ps-site">
      <div class="ps-body"><h2>FBLA Connect</h2>${g.connect_note ? `<p>${esc(g.connect_note)}</p>` : ''}</div>
      <a class="button gold" href="${connect}" target="_blank" rel="noopener">Open FBLA Connect${icon('external')}<span class="sr-only"> (opens in a new tab)</span></a>
    </div>` : ''}
  </section>`;
}
function renderPrep() {
  const links = state.prepTab === 'links';
  loadEventGuide();
  const head = heading('Study &amp; Prep', intro('prep'));
  if (!links && state.prepEvent) return `${head}<section class="m-section-card ev-page">${renderEventPage(state.prepEvent)}</section>`;
  return `${head}
  ${practiceSites()}
  <section class="m-section-card">
    ${quizVisible() ? '<p class="quiz-pointer">Not sure which event to pick? <a href="#event-quiz">Take the Event Recommendation Quiz</a></p>' : ''}
    <div class="prep-tabs" role="navigation" aria-label="Study & Prep">
      <a href="#prep" class="prep-tab ${links ? '' : 'is-on'}" ${links ? '' : 'aria-current="page"'}>Events</a>
      <a href="#prep/links" class="prep-tab ${links ? 'is-on' : ''}" ${links ? 'aria-current="page"' : ''}>Links</a>
    </div>
    ${links ? `<div class="page-toolbar"><label class="input-wrap">${icon('search')}<input id="prep-search" type="search" placeholder="Search links, e.g. an event name" value="${esc(state.prepQuery)}" aria-label="Search links" /></label></div>
    <div id="prep-results">${linkResults()}</div>${guideResources()}` : renderEvents()}
  </section>`;
}

// ---------- Buddy System ----------
// Every member is in one officer's group. A member types their name and the
// page says who their buddy is; below, every group with its members.
const fold = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const initialsOf = (n) => String(n || '?').trim().split(/\s+/).map(w => w[0] || '').slice(0, 2).join('').toUpperCase();
const buddyGroups = () => ((D().buddy || {}).groups || []);
const firstName = (n) => String(n || '').trim().split(/\s+/)[0];
// Each group keeps a color, in the order of the chapter's buddy sheet
// (soft tint for backgrounds, deep shade for initials).
const BUDDY_COLORS = [
  ['#dde6f0', '#2f4a6b'], ['#fbefc4', '#7a5a00'], ['#e3dcf2', '#4b3a7a'], ['#f5dbe6', '#8a2f5a'],
  ['#f2d6cf', '#8a3a28'], ['#d6e7f7', '#1f4f80'], ['#fde4cc', '#8a4b12'], ['#f6d3d3', '#8a2626'],
  ['#d3e7e9', '#1f5a60'], ['#efe6d2', '#6b5526'], ['#ecd9ef', '#6b2f75'], ['#dcecd5', '#2f5e23'],
];
const buddyColor = (g) => { const [tint, ink] = BUDDY_COLORS[((Number(g.id) || 1) - 1) % BUDDY_COLORS.length]; return `--bd-tint:${tint};--bd-ink:${ink}`; };
// Wrap the part of a name that matches the search in <mark>.
function markMatch(name, q) {
  if (!q) return esc(name);
  const i = fold(name).indexOf(q);
  // fold() keeps the same length for ordinary names; fall back to no mark if not.
  if (i < 0 || fold(name).length !== name.length) return esc(name);
  return `${esc(name.slice(0, i))}<mark>${esc(name.slice(i, i + q.length))}</mark>${esc(name.slice(i + q.length))}`;
}
// Before anyone searches: every buddy, in their group's color. Tapping one
// jumps to that group.
function buddyTeam() {
  const gs = buddyGroups();
  return `<div class="bd-team">
    <div class="bd-team-faces">${gs.map(g => `<button type="button" class="bd-avatar" style="${buddyColor(g)}" data-action="bd-jump" data-value="${g.id}" title="${esc(g.leader_name)}" aria-label="Go to ${esc(g.leader_name)}'s group">${esc(initialsOf(g.leader_name))}</button>`).join('')}</div>
  </div>`;
}
function buddyAnswer() {
  const q = fold(state.buddyQuery);
  if (q.length < 2) return buddyTeam();
  const hits = [];
  buddyGroups().forEach(g => g.members.forEach(m => { if (fold(m).includes(q)) hits.push({ m, g }); }));
  if (!hits.length) {
    const leader = buddyGroups().find(g => fold(g.leader_name).includes(q));
    return leader ? '' : '<p class="bd-note">No member by that name. Check the spelling, or ask an officer.</p>';
  }
  if (hits.length > 4) return `<p class="bd-note">${hits.length} members match. Keep typing your last name too.</p>`;
  return hits.map(({ m, g }) => `
    <div class="bd-result" style="${buddyColor(g)}">
      <span class="bd-avatar" aria-hidden="true">${esc(initialsOf(g.leader_name))}</span>
      <div class="bd-result-copy">
        <p class="bd-result-for">${esc(m)}, your buddy is</p>
        <p class="bd-result-name">${esc(g.leader_name)}</p>
        <p class="bd-result-title">${esc(g.leader_title || 'Officer')}</p>
      </div>
      ${g.leader_email ? `<a class="bd-result-mail" href="mailto:${esc(g.leader_email)}">Email ${esc(firstName(g.leader_name))}</a>` : ''}
    </div>`).join('');
}
function buddyCards() {
  const q = fold(state.buddyQuery);
  const show = buddyGroups().filter(g => q.length < 2 || fold(g.leader_name).includes(q) || g.members.some(m => fold(m).includes(q)));
  if (!show.length) return '';
  return show.map(g => `
    <article class="bd-card" id="bd-group-${g.id}" style="${buddyColor(g)}">
      <header class="bd-head">
        <span class="bd-avatar" aria-hidden="true">${esc(initialsOf(g.leader_name))}</span>
        <div class="bd-who">
          <h3>${markMatch(g.leader_name, q.length < 2 ? '' : q)}</h3>
          <p>${esc(g.leader_title || 'Officer')}</p>
        </div>
      </header>
      ${g.members.length ? `<ul class="bd-members">${g.members.map(m => `<li${q.length >= 2 && fold(m).includes(q) ? ' class="is-hit"' : ''}>${markMatch(m, q.length < 2 ? '' : q)}</li>`).join('')}</ul>` : '<p class="bd-empty">No members in this group yet.</p>'}
      <footer class="bd-foot">
        <span>${g.members.length} ${g.members.length === 1 ? 'member' : 'members'}</span>
        ${g.leader_email ? `<a href="mailto:${esc(g.leader_email)}">Email ${esc(firstName(g.leader_name))}</a>` : ''}
      </footer>
    </article>`).join('');
}
function renderBuddies() {
  const top = heading('Buddy System', intro('buddies'));
  if (!buddyVisible() || !D().buddy) {
    return `${top}<section class="m-section-card"><div class="empty-state"><h2>The Buddy System isn't up yet.</h2><p>Officers will post the buddy groups here.</p></div></section>`;
  }
  if (!buddyGroups().length) {
    return `${top}<section class="m-section-card"><div class="empty-state"><h2>Buddy groups are being set up.</h2><p>Check back soon.</p></div></section>`;
  }
  return `${top}
  <section class="bd-find bd" aria-labelledby="bd-find-title">
    <div class="bd-find-main">
      <h2 id="bd-find-title">Find your buddy</h2>
      <p>Type your name to see which officer is yours.</p>
      <label class="input-wrap">${icon('search')}<input id="bd-search" type="search" placeholder="Your first and last name" autocomplete="off" spellcheck="false" aria-label="Your name" value="${esc(state.buddyQuery || '')}" /></label>
    </div>
    <div class="bd-answers" id="bd-answers" aria-live="polite">${buddyAnswer()}</div>
  </section>
  <section class="m-section-card bd">
    <h2 class="bd-groups-title">Buddy groups</h2>
    <div class="bd-grid" id="bd-grid">${buddyCards()}</div>
  </section>`;
}

// ---------- General Resources ----------
function generalResults() {
  const q = state.generalQuery.trim().toLowerCase();
  const found = (D().resources || []).filter(r => r.kind === 'general' &&
    (!q || `${r.title} ${r.description || ''} ${r.event_name || ''}`.toLowerCase().includes(q)));
  return found.map(resourceCard).join('') || (q
    ? '<div class="empty-state"><h2>No matching resources.</h2></div>'
    : '<div class="empty-state"><h2>No general resources yet.</h2></div>');
}
function renderGeneral() {
  return `${heading('General resources', intro('general'))}
  <section class="m-section-card">
    <div class="page-toolbar"><label class="input-wrap">${icon('search')}<input id="general-search" type="search" placeholder="Search general resources" value="${esc(state.generalQuery)}" aria-label="Search general resources" /></label></div>
    <div class="m-res-grid" id="general-results">${generalResults()}</div>
  </section>`;
}

// ---------- Volunteer & Service (under Resources) ----------
// Officers edit all of it in the portal's Volunteer & Service tab
// (service_page). Dated items leave the page once their last day passes.
const SERVICE_GROUP_KEYS = ['all', 'check', 'adult'];
const serviceCfg = () => cfg().service_page || { intro: '', dates: [], orgs: [], groups: {} };
// Escaped text with any email address turned into a mail link.
const withMailLinks = (text) => esc(text).replace(/([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g, '<a href="mailto:$1">$1</a>');
function serviceDateRow(d) {
  const when = d.end_date ? `${shortDate(d.date)} to ${shortDate(d.end_date)}` : shortDate(d.date);
  const inner = `<span class="lk-when">${esc(when)}${d.time ? `<span class="lk-time">${esc(d.time)}</span>` : ''}</span>
    <span class="lk-text"><span class="lk-title">${esc(d.title)}</span>${d.note ? `<span class="lk-note">${esc(d.note)}</span>` : ''}</span>`;
  const url = safeUrl(d.url);
  return url
    ? `<li><a class="lk-row" href="${url}" target="_blank" rel="noopener">${inner}<span class="lk-go">Details${icon('external')}</span><span class="sr-only"> (opens in a new tab)</span></a></li>`
    : `<li><div class="lk-row">${inner}<span></span></div></li>`;
}
function serviceOrgCard(o) {
  const url = safeUrl(o.url);
  return `<li class="sv-card">
    <h4>${url ? `<a href="${url}" target="_blank" rel="noopener">${esc(o.name)}${icon('external')}<span class="sr-only"> (opens in a new tab)</span></a>` : esc(o.name)}</h4>
    ${o.text ? `<p>${esc(o.text)}</p>` : ''}
    ${o.contact ? `<p class="sv-contact"><span>Contact</span> ${withMailLinks(o.contact)}</p>` : ''}
  </li>`;
}
function renderService() {
  const c = serviceCfg();
  const today = todayISO();
  const upcoming = (c.dates || []).filter(d => (d.end_date || d.date) >= today);
  const groups = SERVICE_GROUP_KEYS.map(k => [k, (c.groups || {})[k] || {}, (c.orgs || []).filter(o => o.group === k)]).filter(([, , list]) => list.length);
  return `${heading('Volunteer &amp; Service', esc(c.intro || ''))}
  <section class="m-section-card">
    <h2 class="sv-title">${esc(c.dates_title || 'Upcoming volunteer dates')}</h2>
    ${upcoming.length ? `<ul class="lk-list sv-dates">${upcoming.map(serviceDateRow).join('')}</ul>` : '<p class="lk-none">No dates right now. Check back soon.</p>'}
  </section>
  ${groups.length ? `<section class="m-section-card sv-orgs">
    <h2 class="sv-title">${esc(c.orgs_title || 'Places to volunteer')}</h2>
    ${groups.map(([k, g, list]) => `<div class="sv-group">
      <h3>${esc(g.title || '')}</h3>${g.note ? `<p class="sv-group-note">${esc(g.note)}</p>` : ''}
      <ul class="sv-grid">${list.map(serviceOrgCard).join('')}</ul>
    </div>`).join('')}
  </section>` : ''}`;
}

function render({ focus = false } = {}) {
  renderNav();
  const title = PAGE_TITLES[state.page] || 'Home';
  $('#breadcrumb').textContent = title;
  document.title = `${title} | ${chapterName()}`;
  const pages = { home: renderHome, calendar: renderCalendar, forms: renderForms, updates: renderUpdates, resources: renderResources, prep: renderPrep, general: renderGeneral, service: renderService, points: renderPoints, 'event-quiz': renderEventQuiz, signup: renderSignup, buddies: renderBuddies };
  const main = $('#main');
  main.innerHTML = (pages[state.page] || renderHome)();
  main.setAttribute('aria-busy', 'false');
  tickCountdowns();
  if (focus) main.focus({ preventScroll: true });
}
function renderError() {
  const main = $('#main');
  main.setAttribute('aria-busy', 'false');
  main.innerHTML = `<div class="hub-error"><h1>This page didn't load.</h1><p>Check your connection and try again. If it keeps happening, let an officer know.</p><button class="button" data-action="retry" type="button">Try again</button></div>`;
}

function route() {
  closeCalPopover();
  const page = location.hash.slice(1).split('/')[0];
  state.page = PAGE_TITLES[page] ? page : 'home';
  const tab = prepTabFromHash();
  if (tab !== state.prepTab) state.prepQuery = ''; // each Study & Prep tab starts with an empty search
  state.prepTab = tab;
  state.prepEvent = prepEventFromHash();
  if (state.page === 'signup') loadSignup();
  hideHubSearch();
  closeMenu();
  if (state.data) render({ focus: !!location.hash });
  window.scrollTo({ top: 0, behavior: 'instant' });
}

let lastPayload = '';
async function load() {
  let text;
  try {
    const res = await fetch('/api/public/hub', { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    text = await res.text();
    // A background refresh with nothing new must not re-render the page (that
    // would wipe whatever a visitor is typing into a search box).
    if (state.data && text === lastPayload) return;
    state.data = JSON.parse(text);
    lastPayload = text;
  } catch (e) {
    if (!state.data) renderError();
    return;
  }
  applyBranding();
  updateBell();
  render();
  maybePopupForm();
}

// ---------- pop-up forms ----------
// Officers can make a Google Form pop up when someone opens the site. There
// are no accounts, so the choice is remembered on this device only:
//   "I've filled it out" -> never pop this form up again here
//   "Remind me later"    -> not again until the next visit (this browser tab)
const POPUP_DONE_KEY = 'fbla_popup_done';
const popupDone = () => { try { return new Set(JSON.parse(store.get(POPUP_DONE_KEY) || '[]')); } catch (e) { return new Set(); } };
const popupLater = new Set(JSON.parse((() => { try { return sessionStorage.getItem('fbla_popup_later') || '[]'; } catch (e) { return '[]'; } })()));
function maybePopupForm() {
  if (dialog.open || !$('#about-overlay').classList.contains('hidden')) return;
  const done = popupDone();
  const next = (D().forms || []).find(f => f.popup && safeUrl(f.url) && !done.has(f.id) && !popupLater.has(f.id));
  if (!next) return;
  const past = next.due_date && next.due_date < todayISO();
  const meta = [next.required ? '<span class="req-note">Required</span>' : '', next.event_name ? esc(next.event_name) : '', next.due_date ? `${past ? 'Was due' : 'Due'} ${esc(shortDate(next.due_date))}` : ''].filter(Boolean);
  openPlainDialog(esc(next.title), `
    ${next.description ? `<p>${esc(next.description)}</p>` : ''}
    ${meta.length ? `<p class="plain-meta">${meta.join(', ')}</p>` : ''}
    <div class="plain-actions">
      <a class="button" href="${safeUrl(next.url)}" target="_blank" rel="noopener" data-action="popup-open" data-id="${next.id}">Open form<span class="sr-only"> (opens in a new tab)</span></a>
      <button class="button secondary" type="button" data-action="popup-later" data-id="${next.id}">Not now</button>
    </div>
    <button class="plain-link" type="button" data-action="popup-done" data-id="${next.id}">I already filled this out</button>`);
  const openBtn = dialog.querySelector('[data-action="popup-open"]');
  if (openBtn) openBtn.focus();
}
function dismissPopup(id, forever) {
  const fid = Number(id);
  if (forever) {
    const done = popupDone(); done.add(fid);
    store.set(POPUP_DONE_KEY, JSON.stringify([...done].slice(-200)));
  } else {
    popupLater.add(fid);
    try { sessionStorage.setItem('fbla_popup_later', JSON.stringify([...popupLater])); } catch (e) { /* storage blocked: fine */ }
  }
  closeDialog();
  // One at a time: show the next pop-up form, if there is one.
  setTimeout(maybePopupForm, 250);
}
function applyBranding() {
  const name = chapterName();
  document.querySelectorAll('[data-brand-name]').forEach(el => { el.textContent = name; });
  const hero = $('#about-hero-title'); if (hero) hero.textContent = name;
  // Footer text and Instagram link (Customization > Home Page).
  const blurb = $('#footer-blurb'); if (blurb) blurb.textContent = homePageCfg().footer || '';
  const ig = $('#footer-instagram');
  if (ig) {
    const url = instagramUrl();
    ig.hidden = !url;
    if (url) { ig.href = url; ig.firstChild.textContent = `Instagram ${instagramHandle(url)}`.trim(); }
  }
}
function instagramUrl() { const v = homePageCfg(); return 'instagram' in v ? v.instagram : HOME_DEFAULTS.instagram; }
// "https://www.instagram.com/statehighfbla/" -> "@statehighfbla"
function instagramHandle(url) { const m = /instagram\.com\/([A-Za-z0-9_.]+)/i.exec(url || ''); return m ? '@' + m[1] : ''; }

// ---------- dialog ----------
const dialog = $('#dialog');
let returnFocus = null;
function openDialog(kicker, title, body) {
  if (!dialog.open) returnFocus = document.activeElement;
  dialog.classList.remove('is-plain');
  $('#dialog-content').innerHTML = `<div class="dialog-header"><p class="eyebrow">${kicker || ''}</p><button class="icon-button" data-action="dialog-close" type="button" aria-label="Close dialog">${icon('close')}</button></div><div class="dialog-body"><h2 id="dialog-title">${title}</h2>${body}</div>`;
  if (!dialog.open) dialog.showModal();
  document.body.style.overflow = 'hidden';
  const first = dialog.querySelector('input:not([type=hidden]), .dialog-body button, .dialog-body a, button');
  if (first) first.focus();
}
// A plainer dialog: just a title, a close button, and the content.
function openPlainDialog(title, body) {
  openDialog('', title, body);
  dialog.classList.add('is-plain');
}
function closeDialog() {
  if (!dialog.open || state.signupBusy) return;
  dialog.close();
  document.body.style.overflow = '';
  if (returnFocus && returnFocus.isConnected && !returnFocus.closest('[inert]')) returnFocus.focus();
  else $('#main').focus({ preventScroll: true });
}
dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeDialog(); });
dialog.addEventListener('click', (event) => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeDialog();
});

function paymentFacts(e) {
  if (!e) return '';
  const rows = [];
  if (Number(e.cost_per_member) > 0) rows.push(`<div><dt>First payment</dt><dd>$${Number(e.cost_per_member).toFixed(2)}${e.first_payment_due ? `, due ${esc(dateLabel(e.first_payment_due))}` : ''}</dd></div>`);
  if (e.second_payment_enabled && Number(e.second_payment_amount) > 0) rows.push(`<div><dt>Second payment</dt><dd>$${Number(e.second_payment_amount).toFixed(2)}${e.second_payment_due ? `, due ${esc(dateLabel(e.second_payment_due))}` : ''}</dd></div>`);
  return rows.join('');
}
function showItem(key) {
  const c = findItem(key);
  if (!c) return;
  const ev = (c.source === 'event' || c.source === 'payment') ? eventById(c.id) : null;
  const meta = kindMeta(c.kind);
  const description = c.source === 'payment' && ev ? ev.description : c.description;
  openDialog(`${esc(meta.label)}`, esc(c.title), `
    ${description ? `<p class="dialog-lead">${esc(description)}</p>` : ''}
    <dl class="dialog-facts">
      <div><dt>Date</dt><dd>${esc(dateLabel(c.date))}${c.end_date ? ` to ${esc(dateLabel(c.end_date))}` : ''}</dd></div>
      <div><dt>Time</dt><dd>${c.time ? esc(fmtTime(c.time)) : 'All day'}</dd></div>
      ${c.location ? `<div><dt>Location</dt><dd>${esc(c.location)}</dd></div>` : ''}
      ${c.source !== 'payment' ? paymentFacts(ev) : ''}
    </dl>
    <div class="dialog-actions">
      <button class="button" data-action="download-item" data-id="${esc(c.key)}" type="button">${icon('download')} Add to my calendar</button>
      ${ev && c.source === 'payment' ? `<button class="button secondary" data-action="event" data-id="${ev.id}" type="button">About ${esc(ev.name)}</button>` : ''}
      <button class="button secondary" data-action="dialog-route" data-value="calendar" type="button">Full calendar</button>
    </div>`);
}
// Countdown banners link to the event itself.
function showEvent(id) {
  const ev = eventById(id);
  if (!ev) return;
  const item = calendarItems().find(c => c.source === 'event' && c.id === ev.id);
  if (item) { showItem(item.key); return; }
  openDialog('Event', esc(ev.name), `${ev.description ? `<p class="dialog-lead">${esc(ev.description)}</p>` : ''}<dl class="dialog-facts">${paymentFacts(ev)}</dl>`);
}
function showUpdate(id) {
  const a = (D().announcements || []).find(x => x.id === Number(id));
  if (!a) return;
  openDialog(`${esc(a.category || 'Chapter news')}, ${esc(postedLabel(a.created_at))}`, esc(a.title), `
    ${a.body ? `<p class="dialog-lead" style="white-space:pre-wrap">${esc(a.body)}</p>` : ''}
    <div class="dialog-actions"><button class="button secondary" data-action="dialog-route" data-value="updates" type="button">All announcements</button></div>`);
}
// The "Need help?" card: the advisor and the officer team with their emails,
// so a visitor knows who to find at a meeting or write to.
function showOfficers() {
  const team = D().leadership || [];
  const initials = (n) => String(n || '?').trim().split(/\s+/).map(w => w[0] || '').slice(0, 2).join('').toUpperCase();
  const row = (o) => `<li class="help-person">
      <span class="help-avatar" aria-hidden="true">${esc(initials(o.name))}</span>
      <span class="help-person-copy"><strong>${esc(o.name)}</strong><span>${esc(o.display_title || '')}</span>${o.email ? `<a href="mailto:${esc(o.email)}">${esc(o.email)}</a>` : ''}</span>
    </li>`;
  const advisors = team.filter(o => o.role === 'advisor');
  const officers = team.filter(o => o.role !== 'advisor');
  openDialog('', 'Who to ask', team.length ? `
    ${advisors.length ? `<h3 class="help-group">${advisors.length === 1 ? 'Advisor' : 'Advisors'}</h3><ul class="help-list">${advisors.map(row).join('')}</ul>` : ''}
    ${officers.length ? `<h3 class="help-group">Officers</h3><ul class="help-list">${officers.map(row).join('')}</ul>` : ''}` : '<p>The officer list will be posted here soon.</p>');
}
function showNotifications() {
  const seen = store.get('fbla_hub_seen') === null ? new Set(updateKeys()) : seenSet();
  const anns = (D().announcements || []).slice(0, 6);
  const newForms = (D().forms || []).filter(f => !seen.has('f' + f.id));
  openDialog('', 'What\'s new', `
    ${newForms.length ? `<p>New ${newForms.length === 1 ? 'form' : 'forms'} to look at:</p><div class="m-resource-list">${newForms.slice(0, 4).map(formRow).join('')}</div>` : ''}
    ${anns.length ? `<div class="updates-list">${anns.map(updateRow).join('')}</div>` : '<p>No announcements yet.</p>'}
    <div class="dialog-actions"><button class="button secondary" data-action="dialog-route" data-value="updates" type="button">All announcements</button></div>`);
  markUpdatesSeen();
}

// ---------- officer sign-in ----------
async function showOfficerLogin() {
  // Already signed in on this browser: go straight to the console.
  try {
    const me = await (await fetch('/api/me')).json();
    if (me && me.loggedIn) { location.href = '/officer'; return; }
  } catch (e) { /* fall through to the form */ }
  openDialog('', 'Officer sign in', `
    <form id="officer-login-form" novalidate>
      <div class="form-field"><label for="officer-name">Name or email</label><input id="officer-name" name="officer_name" autocomplete="username" aria-describedby="officer-login-error" required /></div>
      <div class="form-field"><label for="officer-password">Password</label><input id="officer-password" name="officer_password" type="password" autocomplete="current-password" aria-describedby="officer-login-error" required /></div>
      <p class="login-dialog-error" id="officer-login-error" role="alert" hidden></p>
      <div class="dialog-actions">
        <button class="button" type="submit">Sign in ${icon('arrow')}</button>
        <a class="text-button" href="/officer?forgot=1">Forgot password?</a>
      </div>
    </form>`);
}
async function submitOfficerLogin(form) {
  const err = $('#officer-login-error');
  const nameInput = form.elements.officer_name;
  const pwInput = form.elements.officer_password;
  const name = nameInput.value.trim();
  const password = pwInput.value;
  [nameInput, pwInput].forEach(i => i.removeAttribute('aria-invalid'));
  // Show the message and put the cursor in the field that needs fixing.
  const fail = (msg, field) => {
    err.textContent = msg;
    err.hidden = false;
    const input = field === 'password' ? pwInput : field === 'name' ? nameInput : null;
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      if (field === 'password') input.value = '';
      input.focus();
    }
  };
  if (!name) return fail('Enter your name or email.', 'name');
  if (!password) return fail('Enter your password.', 'password');
  const btn = form.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, password }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return fail(body.error || 'Sign-in failed. Try again.', body.field);
    location.href = '/officer';
  } catch (e) {
    fail('Could not reach the server. Check your connection.');
  } finally {
    btn.disabled = false;
  }
}

// ---------- search ----------
function searchResults(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return '';
  const d = D();
  const all = [
    ...NAV.map(([id, , title]) => ({ title, type: 'Page', action: 'search-route', id })),
    { title: 'About the Chapter', type: 'Page', action: 'about', id: '' },
    ...(d.announcements || []).map(a => ({ title: a.title, text: a.body, type: 'Announcement', action: 'update', id: a.id })),
    ...upcoming().map(c => ({ title: c.title, text: c.description, type: `Calendar, ${shortDate(c.date)}`, action: 'item', id: c.key })),
    ...(d.forms || []).map(f => ({ title: f.title, text: f.description, type: 'Google Form', action: 'open-link', id: f.url })),
    ...(d.resources || []).map(r => ({ title: r.title, text: `${r.description || ''} ${r.competitive_event || ''} ${r.event_name || ''}`, type: kindInfo(r.kind).one, action: r.url ? 'open-link' : 'search-route', id: r.url || kindInfo(r.kind).page })),
  ];
  const found = all.filter(x => `${x.title} ${x.text || ''} ${x.type}`.toLowerCase().includes(q));
  return found.slice(0, 10).map(x => `<button class="search-result" data-action="${x.action}" data-id="${esc(x.id)}" type="button"><span><strong>${esc(x.title)}</strong><small>${esc(x.type)}</small></span>${icon(x.action === 'open-link' ? 'external' : 'arrow')}</button>`).join('') || '<p role="status" style="padding:10px;margin:0;font-size:13px;color:var(--m-muted)">No results. Try another word.</p>';
}
function hideHubSearch() {
  const box = $('#hub-search-results');
  if (box) box.hidden = true;
  const input = $('#hub-search');
  if (input) input.setAttribute('aria-expanded', 'false');
}
function updateHubSearch() {
  const input = $('#hub-search');
  const box = $('#hub-search-results');
  box.hidden = !input.value.trim();
  box.innerHTML = searchResults(input.value);
  input.setAttribute('aria-expanded', String(!box.hidden));
}

// ---------- mobile menu ----------
function closeMenu() {
  closeMoreMenu();
  const sidebar = $('#sidebar');
  sidebar.inert = window.innerWidth <= 780;
  sidebar.classList.remove('open');
  $('.nav-scrim').hidden = true;
  const more = $('#mobile-more');
  if (more) more.setAttribute('aria-expanded', 'false');
  if (!dialog.open) document.body.style.overflow = '';
}

// ---------- add to calendar (.ics, built in the browser) ----------
function downloadItem(key) {
  const c = findItem(key);
  if (!c) return;
  const safe = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const compact = (ds) => ds.replace(/-/g, '');
  const addDay = (ds, n) => { const d = new Date(ds + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//State High FBLA//Calendar//EN', 'BEGIN:VEVENT',
    `UID:${c.source}-${c.id}-${compact(c.date)}@fblahub`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`];
  if (c.time && !c.end_date) {
    const [h, m] = c.time.split(':').map(Number);
    const start = `${compact(c.date)}T${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
    const end = `${compact(c.date)}T${String(Math.min(23, h + 1)).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
    lines.push(`DTSTART;TZID=America/New_York:${start}`, `DTEND;TZID=America/New_York:${end}`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${compact(c.date)}`, `DTEND;VALUE=DATE:${compact(addDay(c.end_date || c.date, 1))}`);
  }
  lines.push(`SUMMARY:${safe(c.title)}`);
  if (c.location) lines.push(`LOCATION:${safe(c.location)}`);
  if (c.description) lines.push(`DESCRIPTION:${safe(c.description)}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${c.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'fbla-event'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Calendar file downloaded. Open it to add the date to your calendar.');
}

let toastTimeout;
function toast(message) {
  clearTimeout(toastTimeout);
  $('#toast').textContent = message;
  $('#toast').classList.add('show');
  toastTimeout = setTimeout(() => $('#toast').classList.remove('show'), 4200);
}
function preserveFocusRender(button) {
  const { action, value } = button.dataset;
  render();
  const target = [...document.querySelectorAll('[data-action]')].find(b => b.dataset.action === action && b.dataset.value === value);
  if (target) target.focus({ preventScroll: true });
}

// ---------- About page (V1's About page, opened over the hub) ----------
const ABOUT_PATHS = ['/about', '/aboutfbla'];
let aboutLoaded = false;
let aboutOpenedFromHub = false;
function showAbout(push = true) {
  closeDialog();
  closeMenu();
  hideHubSearch();
  const overlay = $('#about-overlay');
  overlay.classList.remove('hidden');
  $('#chapter-app').inert = true;
  document.body.style.overflow = 'hidden';
  overlay.scrollTop = 0;
  requestAnimationFrame(refreshAboutGalleries);
  if (push && !ABOUT_PATHS.includes(location.pathname)) {
    aboutOpenedFromHub = true;
    try { history.pushState({ about: true }, '', '/about'); } catch (e) { /* ignore */ }
  }
  document.title = `About | ${chapterName()}`;
  if (!aboutLoaded) loadAboutInfo();
  $('#about-back').focus();
}
function hideAbout(fromPop = false) {
  $('#about-overlay').classList.add('hidden');
  $('#chapter-app').inert = false;
  document.body.style.overflow = '';
  if (!fromPop) {
    if (aboutOpenedFromHub) { aboutOpenedFromHub = false; history.back(); return; }
    try { history.replaceState({}, '', '/#home'); } catch (e) { /* ignore */ }
  }
  route();
}
async function loadAboutInfo() {
  const box = $('#about-leadership');
  try {
    const res = await fetch('/api/public/about');
    if (!res.ok) throw new Error('bad response');
    const data = await res.json();
    aboutLoaded = true;
    if (data.chapter_name) { const h = $('#about-hero-title'); if (h) h.textContent = data.chapter_name; }
    if (!box) return;
    const team = Array.isArray(data.leadership) ? data.leadership : [];
    if (!team.length) {
      box.innerHTML = '<p class="muted">This year\'s officer list will be posted here soon.</p>';
      return;
    }
    // Advisor first: centered above the officer grid, larger card.
    const leaderCard = (o, big) => {
      const initials = (o.name || '?').split(/\s+/).map(s => s[0]).slice(0, 2).join('').toUpperCase();
      return `<div class="about-leader ${big ? 'about-leader-advisor' : ''}">
        <span class="about-leader-avatar">${esc(initials)}</span>
        <span class="about-leader-text"><strong>${esc(o.name)}</strong><small>${esc(o.display_title || '')}</small></span>
      </div>`;
    };
    const advisors = team.filter(o => o.role === 'advisor');
    const officers = team.filter(o => o.role !== 'advisor');
    box.innerHTML = `${advisors.length ? `<div class="about-advisor-row">${advisors.map(o => leaderCard(o, true)).join('')}</div>` : ''}${officers.map(o => leaderCard(o, false)).join('')}`;
  } catch (e) {
    if (box) box.innerHTML = '<p class="muted">We could not load the officer list. Please try again later.</p>';
  }
}
function setupAboutGalleries() {
  document.querySelectorAll('.about-photo-stop').forEach(section => {
    const track = section.querySelector('.about-photo-grid');
    const previous = section.querySelector('[data-gallery-prev]');
    const next = section.querySelector('[data-gallery-next]');
    if (!track || !previous || !next) return;
    const updateArrows = () => {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      previous.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= maxScroll - 2;
    };
    const move = (direction) => {
      const firstPhoto = track.querySelector('a');
      if (!firstPhoto) return;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      track.scrollBy({ left: direction * (firstPhoto.getBoundingClientRect().width + gap), behavior: 'smooth' });
    };
    previous.onclick = () => move(-1);
    next.onclick = () => move(1);
    track.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows);
    track._updateGalleryArrows = updateArrows;
    updateArrows();
  });
}
function refreshAboutGalleries() {
  document.querySelectorAll('.about-photo-grid').forEach(track => {
    if (typeof track._updateGalleryArrows === 'function') track._updateGalleryArrows();
  });
}

// ---------- events ----------
document.addEventListener('toggle', (event) => {
  if (event.target.classList && event.target.classList.contains('ev-start')) state.evStartOpen = event.target.open;
}, true);
document.addEventListener('click', (event) => {
  if (event.target.closest('.skip-link')) { event.preventDefault(); $('#main').focus(); return; }
  if (!event.target.closest('.m-search') && !event.target.closest('#hub-search-results')) hideHubSearch();
  // Any tap outside the More menu (or on one of its items) closes it.
  if (!event.target.closest('#mobile-more') && (!event.target.closest('#m-more-menu') || event.target.closest('#m-more-menu a, #m-more-menu button'))) closeMoreMenu();
  // The header's Menu panel and Resources drop-down close on any other tap.
  if (!event.target.closest('#site-menu-btn') && (!event.target.closest('#site-menu') || event.target.closest('#site-menu a'))) toggleSiteMenu(false);
  document.querySelectorAll('.site-nav-drop.is-open').forEach(d => {
    if (!d.contains(event.target) || event.target.closest('.site-drop-panel a')) { d.classList.remove('is-open'); d.querySelector('button').setAttribute('aria-expanded', 'false'); }
  });
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action, id, value } = button.dataset;
  switch (action) {
    case 'menu-open': {
      const sidebar = $('#sidebar');
      sidebar.inert = false;
      sidebar.classList.add('open');
      $('.nav-scrim').hidden = false;
      button.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      $('.mobile-close').focus();
      break;
    }
    case 'more-menu': if ($('#m-more-menu').hidden) openMoreMenu(); else closeMoreMenu(true); break;
    case 'site-menu': toggleSiteMenu(); break;
    case 'res-menu': {
      const drop = button.closest('.site-nav-drop');
      const open = !drop.classList.contains('is-open');
      drop.classList.toggle('is-open', open);
      button.setAttribute('aria-expanded', String(open));
      break;
    }
    case 'menu-close': closeMenu(); { const more = $('#mobile-more'); if (more) more.focus(); } break;
    case 'sidebar-toggle': {
      const collapsed = $('#chapter-app').classList.toggle('nav-collapsed');
      button.setAttribute('aria-expanded', String(!collapsed));
      button.setAttribute('aria-label', collapsed ? 'Expand menu' : 'Collapse menu');
      break;
    }
    case 'dialog-close': closeDialog(); break;
    case 'item': hideHubSearch(); showItem(id); break;
    case 'event': showEvent(id); break;
    case 'update': hideHubSearch(); showUpdate(id); break;
    case 'notifications': showNotifications(); break;
    case 'officers': closeMenu(); showOfficers(); break;
    case 'ev-filter':
      state.evFilter = value;
      document.querySelectorAll('[data-action="ev-filter"]').forEach(c => { const on = c.dataset.value === value; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
      $('#prep-results').innerHTML = eventResults();
      break;
    case 'copy-text': {
      const done = () => { const t = button.textContent; button.textContent = 'Copied'; setTimeout(() => { button.textContent = t; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(value || '').then(done, () => toast('Select the passcode and copy it.'));
      else toast('Select the passcode and copy it.');
      break;
    }
    case 'ev-copy': {
      const text = button.closest('.ev-prompt').querySelector('.ev-prompt-text').textContent;
      const done = () => { button.textContent = 'Copied'; setTimeout(() => { button.textContent = 'Copy'; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => toast('Select the prompt and copy it.'));
      else toast('Select the prompt and copy it.');
      break;
    }
    case 'bd-jump': {
      const card = document.getElementById(`bd-group-${value}`);
      if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); card.classList.remove('is-flash'); void card.offsetWidth; card.classList.add('is-flash'); }
      break;
    }
    case 'officer-login': closeMenu(); showOfficerLogin(); break;
    case 'about': event.preventDefault(); showAbout(); break;
    case 'open-link': hideHubSearch(); if (/^https?:\/\//i.test(id || '')) window.open(id, '_blank', 'noopener'); break;
    case 'dialog-route': case 'search-route': {
      closeDialog();
      hideHubSearch();
      const input = $('#hub-search'); if (input) input.value = '';
      const target = action === 'search-route' ? id : value;
      if (location.hash === '#' + target) route(); else location.hash = target;
      break;
    }
    case 'retry': $('#main').innerHTML = '<div class="hub-loading">Loading…</div>'; load(); break;
    case 'month-prev': case 'month-next': {
      const d = new Date(state.year, state.month + (action === 'month-prev' ? -1 : 1), 1);
      state.month = d.getMonth(); state.year = d.getFullYear();
      preserveFocusRender(button);
      break;
    }
    case 'calendar-view': state.calendarView = value.toLowerCase(); preserveFocusRender(button); break;
    case 'update-filter': state.updateFilter = value; preserveFocusRender(button); break;
    case 'cal-day': showCalDayPopover(value, button); break;
    case 'cal-pop-close': closeCalPopover(); break;
    case 'download-item': downloadItem(id); break;
    case 'add-calendar': showAddToCalendar(); break;
    // Opening the form counts as "later" (they may not finish it); they can
    // mark it done next time.
    case 'popup-open': dismissPopup(id, false); break;
    case 'popup-done': dismissPopup(id, true); break;
    case 'popup-later': dismissPopup(id, false); break;
    case 'signup-open': openSignupForm(id); break;
    case 'signup-filter':
      state.signupFilter = value;
      document.querySelectorAll('.su-chip').forEach(c => { const on = c.dataset.value === value; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
      $('#signup-results').innerHTML = signupResults();
      break;
    case 'signup-back': openSignupForm(state.signupForm && state.signupForm.id, true); break;
    case 'signup-confirm': confirmSignup(button); break;
    case 'quiz-start': quizGo(0); break;
    case 'quiz-back': quizGo(quizState().step - 1); break;
    case 'quiz-next': {
      const qs = quizState();
      const q = window.EventQuiz.QUESTIONS[qs.step];
      if (q && qs.answers[q.id] !== undefined) quizGo(qs.step + 1);
      break;
    }
    case 'quiz-retake': state.quiz = { step: -1, answers: {} }; quizGo(-1); break;
    default: break;
  }
});
document.addEventListener('input', (event) => {
  const t = event.target;
  if (t.id === 'hub-search') updateHubSearch();
  if (t.id === 'pts-lookup-name') ptsLookup.name = t.value; // kept if the page redraws
  if (t.id === 'resource-search') { state.resourceQuery = t.value; $('#resource-results').innerHTML = resourceResults(); }
  if (t.id === 'bd-search') {
    state.buddyQuery = t.value;
    $('#bd-answers').innerHTML = buddyAnswer();
    $('#bd-grid').innerHTML = buddyCards() || '<div class="empty-state"><h2>No one by that name.</h2></div>';
  }
  if (t.id === 'general-search') { state.generalQuery = t.value; $('#general-results').innerHTML = generalResults(); }
  if (t.id === 'prep-search') { state.prepQuery = t.value; $('#prep-results').innerHTML = state.prepTab === 'links' ? linkResults() : eventResults(); }
  if (t.id === 'su-code') { state.signupCodeDraft = t.value; const e = $('#su-code-error'); if (e) e.textContent = ''; }
  if (t.id === 'signup-search') { state.signupQuery = t.value; $('#signup-results').innerHTML = signupResults(); }
  // Editing a name clears its old check result.
  if (t.classList && t.classList.contains('su-name')) {
    const i = Number(t.dataset.index), out = $(`#su-check-${i}`);
    if (state.signupForm) state.signupForm.checks[i] = null;
    if (out) { out.textContent = ''; out.className = 'su-check'; }
  }
});
document.addEventListener('focusout', (event) => {
  const t = event.target;
  if (t.classList && t.classList.contains('su-name') && t.value.trim()) checkSignupName(Number(t.dataset.index));
});
document.addEventListener('change', (event) => {
  const t = event.target;
  if (t.id === 'ev-young') { state.evYoung = t.checked; $('#prep-results').innerHTML = eventResults(); return; }
  if (t.classList && t.classList.contains('ev-plan-box')) {
    const slug = t.dataset.slug, i = Number(t.dataset.i);
    const done = new Set(evPlanDone(slug)); if (t.checked) done.add(i); else done.delete(i);
    try { localStorage.setItem(evPlanKey(slug), JSON.stringify([...done])); } catch (e) { /* private mode */ }
    return;
  }
  if (t.id === 'signup-hidefull') { state.signupHideFull = t.checked; $('#signup-results').innerHTML = signupResults(); return; }
  if (t.matches && t.matches('.quiz-q input[type="radio"]')) {
    const qs = quizState();
    qs.answers[t.name.replace(/^quiz-/, '')] = t.value;
    saveQuiz();
    // Update in place (no re-render) so keyboard focus stays on the option.
    t.closest('.quiz-q').querySelectorAll('.quiz-opt').forEach(l => l.classList.toggle('is-on', l.contains(t)));
    const next = $('[data-action="quiz-next"]');
    if (next) next.disabled = false;
  }
});
document.addEventListener('submit', (event) => {
  if (event.target.id === 'officer-login-form') { event.preventDefault(); submitOfficerLogin(event.target); }
  if (event.target.id === 'signup-form') { event.preventDefault(); reviewSignup(event.target); }
  if (event.target.id === 'signup-code-form') { event.preventDefault(); submitSignupCode(event.target); }
  if (event.target.id === 'pts-lookup-form') { event.preventDefault(); submitPointsLookup(event.target); }
});
document.addEventListener('keydown', (event) => {
  const day = event.target.closest && event.target.closest('[data-action="cal-day"]');
  if (day && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); showCalDayPopover(day.dataset.value, day); return; }
  if (event.key === 'Escape' && document.getElementById('cal-popover')) { closeCalPopover(); return; }
  if (event.key === 'Escape' && !$('#m-more-menu').hidden) { closeMoreMenu(true); return; }
  if (event.key === 'Escape') {
    hideHubSearch();
    if (!$('#about-overlay').classList.contains('hidden') && !dialog.open) { hideAbout(); return; }
    if ($('#sidebar').classList.contains('open')) { closeMenu(); const more = $('#mobile-more'); if (more) more.focus(); }
  }
  // Keep keyboard focus inside the open mobile menu.
  if (event.key === 'Tab' && $('#sidebar').classList.contains('open')) {
    const els = [...$('#sidebar').querySelectorAll('a,button')].filter(el => el.getClientRects().length);
    const first = els[0], last = els[els.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});
window.addEventListener('hashchange', route);
window.addEventListener('popstate', () => {
  const onAbout = ABOUT_PATHS.includes(location.pathname);
  const open = !$('#about-overlay').classList.contains('hidden');
  if (onAbout && !open) showAbout(false);
  else if (!onAbout && open) { aboutOpenedFromHub = false; hideAbout(true); }
});
window.addEventListener('resize', () => {
  if (window.innerWidth > 780) closeMenu();
  else if (!$('#sidebar').classList.contains('open')) $('#sidebar').inert = true;
});
function updateOnlineStatus() {
  const banner = $('#offline-banner');
  if (banner) banner.classList.toggle('hidden', navigator.onLine);
}
window.addEventListener('online', () => { updateOnlineStatus(); load(); });
window.addEventListener('offline', updateOnlineStatus);
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); }, { once: true });
}

// ---------- start ----------
hydrateIcons();
$('#about-back').addEventListener('click', () => hideAbout());
setupAboutGalleries();
updateOnlineStatus();
closeMenu();
state.page = PAGE_TITLES[location.hash.slice(1).split('/')[0]] ? location.hash.slice(1).split('/')[0] : 'home';
state.prepTab = prepTabFromHash();
state.prepEvent = prepEventFromHash();
renderNav();
if (ABOUT_PATHS.includes(location.pathname)) showAbout(false);
load();
setInterval(tickCountdowns, 1000);
// Pick up officer edits without a reload when someone leaves the tab open.
setInterval(() => { if (document.visibilityState === 'visible') load(); }, 5 * 60 * 1000);
