// js/app.js — router, the page switcher, render, saving in this browser, the prototype controls outside the device, and fitting the frame.
// URL options: ?f=portrait|landscape · ?as=dietitian|manager|kitchen|admin · ?fill (fills a real iPad's screen).

const STORE = 'antz-diet-v2-10';   /* -7: the Site Manager; -8: requests with no dates, one Diet Change, no Section level; -9: the masters perm, Diet Masters (5 Dec 2026); -10: 150 species of review data (5 Dec 2026) */
const AS_KEY = { biologist: 'u-kiran', kiran: 'u-kiran', requester: 'u-kiran', sitemanager: 'u-ravi', ravi: 'u-ravi', nutritionist: 'u-nisha', nisha: 'u-nisha', dietitian: 'u-aparna', aparna: 'u-aparna', manager: 'u-narendra', narendra: 'u-narendra', kitchen: 'u-suresh', suresh: 'u-suresh', admin: 'u-deepa', deepa: 'u-deepa' };
const FRAMES = { portrait: 'tab-p', landscape: 'tab-l' };
/* the Kitchen's packages of past days are made again the same way on every load (kFreeze), so only today's and tomorrow's (packing in
   progress, labels) are kept; with 150 species the whole set was 4.6 MB, past the iPad's storage. If the save is still refused, the rest
   is kept without any packages rather than nothing at all */
function storeSave() {
  const days = (D.k && D.k.days) || {}, keep = {};
  Object.keys(days).forEach(key => { if (days[key].day >= TODAY) keep[key] = days[key]; });
  const put = k => localStorage.setItem(STORE, JSON.stringify({ day: TODAY, D: { ...D, k }, S: { user: S.user, frame: S.frame, site: S.site, pl: S.pl, slw: S.slw } }));
  try { put(D.k ? { ...D.k, days: keep } : D.k); } catch (e) { try { put(D.k ? { ...D.k, days: {} } : D.k); } catch (e2) {} }
}
(function load() {
  let o = null; try { o = JSON.parse(localStorage.getItem(STORE)); } catch (e) {}
  D = o && o.day === TODAY && o.D ? o.D : SEED(TODAY);
  if (!D.k) D.k = KSEED();
  kFreeze(); kResumeAfterLoad();
  if (o && o.D) ITEM_ID = Object.fromEntries(D.items.map(i => [i.name, i.id]));
  if (o && o.S) Object.assign(S, o.S);
  const q = new URLSearchParams(location.search);
  if (AS_KEY[q.get('as')]) S.user = AS_KEY[q.get('as')];
  if (FRAMES[q.get('f')]) S.frame = FRAMES[q.get('f')];
  if (['a', 'b', 'c'].includes(q.get('pl'))) S.pl = q.get('pl');
})();
function resetData() { try { localStorage.removeItem(STORE); } catch (e) {} D = SEED(TODAY); D.k = KSEED(); kFreeze(); IM = null; DU = null; S.shSel = []; closeSheet(); FLOW = null; drawFlow(); toast('Demo data reset'); go('#/home'); }

/* ---------- the pages: no rail (owner, 30 Nov 2026: "I don't want three containers") — the left container's own header switches
   pages (the Antz mark + the page name, opening the Antz Menu), with the viewing-as avatar beside it ---------- */
const PAGES = [
  ['overview', 'Diet Overview', 'space_dashboard', () => true],   /* owner, 5 Dec 2026: "change the name Dashboard to Overview" */   /* owner, 2 Dec 2026: the module opens on a dashboard; its numbers open the species list.
     Owner, 3 Dec 2026: "This Overview is the Diet Dashboard" — the separate Diet Dashboard page is gone (#/dash comes here) */
  ['species', 'Diet by Species', 'pets', () => true],
  ['requests', 'Diet Requests', 'assignment', () => true],
  ['diets', 'Diet Directory', 'menu_book', () => true],
  ['changes', 'Diet Changes', 'history', () => true],
  ['import', 'Import Diet', 'upload_file', () => can('import')],
  ['dupes', 'Diet Duplicates', 'difference', () => can('write') || can('super')],
  ['masters', 'Diet Masters', 'inventory_2', () => can('masters')],   /* owner, 5 Dec 2026: Items · Mixes · Recipes, for the Dietitian and the Head Nutritionist */
];
const curSec = () => { const r = route()[0]; return PAGES.some(p => p[0] === r) ? r : 'species'; };
/* the Kitchen module (owner, 1 Dec 2026: "same way can you make Kitchen"): live's Kitchen menu (Operations: Packing · Packaging list ·
   Prep Sheet · Kitchen Dashboard), each page shown to the roles live shows it to */
const KPAGES = [
  ['kitchen/packing', 'Packing', 'inventory_2', () => can('kitchen') || can('super')],
  ['kitchen/packaging', 'Packaging list', 'list_alt', () => can('super')],
  ['kitchen/prep', 'Prep Sheet', 'restaurant_menu', () => can('kitchen') || can('super')],
  ['kitchen/dashboard', 'Kitchen Dashboard', 'space_dashboard', () => can('super')],
];
const isKitchen = () => route()[0] === 'kitchen';
const curPage = () => isKitchen() ? 'kitchen/' + (route()[1] || '') : curSec();
function vKitchenMod(parts) {
  const vis = KPAGES.filter(p => p[3]());
  if (!vis.length) return `<section class="col col--solo" data-k="kitchen-none"><header class="col__top col__top--app">${iconBtn(BACK(), 'Home', "go('#/home')", ' data-home')}<span class="pgsw__t solo__t">Kitchen</span>
    <button class="whobtn" onclick="whoSheet()" aria-label="Viewing as ${esc(me().name)}. Switch person">${avatar(me().name)}</button></header>
    <div class="col__body col__body--center">${empty1('The Kitchen pages are for the kitchen team', '', 'sloth', btn('View as Suresh Gowda (Kitchen Operator)', "setUser('u-suresh')", 'az-btn--outline'))}</div></section>`;
  if (!vis.some(p => p[0] === 'kitchen/' + parts[1])) { history.replaceState(null, '', '#/' + vis[0][0]); parts = route(); }
  return parts[1] === 'packaging' ? vPackaging(parts) : parts[1] === 'prep' ? vPrep(parts) : parts[1] === 'dashboard' ? vKdash(parts) : vPacking(parts);
}
/* the header of every page's left container: Back · the page's name (no Antz logo: owner, 3 Dec 2026) · (page actions) · avatar */
/* the Antz Home (the live diet module's Home, home/): Diet opens this module, Kitchen opens the Kitchen page (owner, 1 Dec 2026) */
function showHome(on) { const fr = $('#homefr'); if (on && !fr.src) fr.src = 'home/index.html?v=1'; fr.hidden = !on; $('#app').hidden = on; }
addEventListener('message', e => { const d = e.data || {}; if (d.antzWho) { whoSheet(); return; } if (d.antzOpen === 'species') go('#/overview'); else if (d.antzOpen === 'kitchen') go('#/kitchen'); });
function pageHead(extra = '') {
  const list = isKitchen() ? KPAGES : PAGES, pg = list.find(p => p[0] === curPage()) || list[0];
  const short = isKitchen() ? pg[1] : pg[1].replace(/^Diet by /, '').replace(/^Diet |^Import Diet$/, m => m === 'Import Diet' ? 'Import' : '');
  /* the way back: Diet pages go back to the Diet Dashboard; the Dashboard and Kitchen go back to the Antz Home */
  const toHome = isKitchen() || curPage() === 'overview';
  const back = iconBtn(BACK(), toHome ? 'Home' : 'Diet Overview', toHome ? "go('#/home')" : "go('#/overview')", ' data-home');
  /* Diet pages: the page's name only (owner, 3 Dec 2026: "I don't want like these [the page menu], some quick options in a FAB" —
     the Dashboard's Quick Options button reaches the other pages, Back comes home to it); Kitchen keeps its page menu */
  const title = isKitchen()
    ? `<button class="pgsw" onclick="pagesMenu(event)" aria-haspopup="menu" aria-label="${esc(pg[1])}. Switch page"><span class="pgsw__t">${esc(short)}</span>${I('expand_more', 20)}</button>`
    : `<h1 class="pgsw pgsw--static"><span class="pgsw__t">${esc(short)}</span></h1>`;
  return `<header class="col__top col__top--app">${back}${title}
    ${extra}<button class="whobtn" onclick="whoSheet()" aria-label="Viewing as ${esc(me().name)}. Switch person" title="${esc(me().name)} · ${esc(me().title)}">${avatar(me().name)}</button></header>`;
}
function pagesMenu(ev) {
  openMenu(ev, KPAGES.filter(p => p[3]()).map(([k, l, ic]) => ({ icon: curPage() === k ? 'check' : ic, label: l, js: `go('#/${k}')` })), 'left');
}
/* the way back to the list, first in the right container's header:
   portrait A folds the list away · B slides the list in over the record · C goes back to the list */
const foldBtn = () => PL() === 'c' ? iconBtn(BACK(), 'Back to the List', 'showList()', ' data-fold')
  : PL() === 'b' ? iconBtn('left_panel_open', 'Show the List', 'showList()', ' data-fold')
  : S.frame === 'tab-p' || S.listOff ? iconBtn(S.listOff ? 'left_panel_open' : 'left_panel_close', S.listOff ? 'Show the List' : 'Hide the List', 'S.listOff=!S.listOff;render()', ' data-fold') : '';
function showList() { S.pane = 'list'; render(); }
function showMain() { if (render.detail) { S.pane = 'main'; render(); } }
function whoSheet() {
  openSheet(() => ({ title: 'View As', sub: 'Each role sees its own actions', body: `<div class="optlist">${VIEWERS.map(id => { const u = user(id), on = S.user === id;
    return `<button class="az-pickrow" aria-checked="${on}" onclick="setUser('${id}')">${avatar(u.name, '48')}<span class="az-pickrow__t"><b>${esc(u.name)} · ${esc(u.title)}</b><span>${esc(ROLE_DOES[id])}</span></span>${I(on ? 'radio_button_checked' : 'radio_button_unchecked', 24, on)}</button>`; }).join('')}</div>` }), 'pop');
}
/* switching person closes whatever the last person had open (an editor, a form, a confirm), so nobody saves another role's work, and
   leaves a page the new person can't open (Import, Duplicates) */
function setUser(id) {
  S.user = id; closeSheet(); closeMenu();
  S.ovTab = null; S.ovN = 20; S.rWho = null; S.rTab = null; S.rTurn = false;   /* their own Dashboard tab and request chips */
  if (FLOW) { FLOW = null; ED = null; IT = null; RQ = null; AS = null; drawFlow(); }
  storeSave(); toast(`Viewing as ${user(id).name}, ${user(id).title}`);
  const pg = PAGES.find(p => p[0] === route()[0]);
  if (pg && !pg[3]()) go('#/species'); else render();
}

/* ---------- router and render ---------- */
const route = () => (location.hash || '#/home').slice(2).split('?')[0].split('/');
function view(parts) {
  switch (parts[0]) {
    case 'overview': return vOverview(parts);
    case 'kitchen': return vKitchenMod(parts);
    case 'diets': return vDirectory(parts);
    case 'requests': return vRequests(parts);
    case 'changes': return vChanges(parts);
    case 'import': return vImport(parts);
    case 'dupes': return vDupes(parts);
    case 'masters': return vMasters(parts);
    default: return vSpecies(parts);
  }
}
function render() {
  const dev = $('.device'); dev.className = `device ${S.frame}${PL() ? ' pl-' + S.pl : ''}`;
  if (route()[0] === 'dash') history.replaceState(null, '', '#/overview');   /* the old Diet Dashboard page is the Dashboard now */
  const parts = route(), sec = curSec();
  /* filters a dashboard tap set for one visit end when you leave that page: the species list's site from a By Site tile, the requests'
     "Waiting for You" */
  if (parts[0] !== 'species') S.spSite = null;
  if (parts[0] !== 'requests') S.rTurn = false;
  showHome(parts[0] === 'home');
  if (parts[0] === 'home') { storeSave(); drawStage(); return; }
  let html;
  try { html = view(parts); } catch (e) { console.error(e); html = `<section class="col col--main" data-k="err"><div class="col__body col__body--center">${empty1('Something went wrong', esc(e.message), 'sloth')}</div></section>`; }
  /* seamless moves (iPad): the left container pushes when you drill into a species and pops back to where the list was;
     the right container cross-fades to a new record; a new tab's content fades in */
  const app = $('#app'), key = sel => { const c = app.querySelector(sel); return c ? c.getAttribute('data-k') : ''; };
  const oldL = key('.col--list'), oldM = key('.col--main'), oldB = key('.col--main > .col__body');
  if (oldL === 'splist') S.spScroll = app.querySelector('.col--list .col__body').scrollTop;
  /* portrait B and C: is the list or the record in front? */
  const kOf = cls => (html.match(new RegExp(`class="col ${cls}[^"]*" data-k="([^"]*)"`)) || [])[1] || '';
  /* the right container shows something (a record, or a step with a button), not just "Pick a …" */
  const mi = html.indexOf('class="col col--main"'), mh = mi < 0 ? '' : html.slice(mi);
  const nL = kOf('col--list'), nM = kOf('col--main'), detail = mi >= 0 && !(/^[^>]*>\s*(<header[^]*?<\/header>\s*)?<div class="col__body col__body--center"/.test(mh) && !/class="az-btn/.test(mh));
  const wasPane = S.pane;
  if (oneCol()) S.pane = nextPane({ detail, secChanged: render.done && sec !== render.sec, listChanged: render.done && nL !== oldL, mainChanged: render.done && nM !== oldM });
  const paneMoved = render.done && oneCol() && S.pane !== wasPane;
  morph(app, `<div class="cols${oneCol() ? ` pane-${S.pane}${detail ? ' has-detail' : ''}` : ''}" data-k="cols">${html}${PL() === 'b' ? '<button class="cols__dim" aria-label="Close the List" onclick="showMain()"></button>' : ''}</div>`);
  const nB = key('.col--main > .col__body'), depth = k => /^spnav/.test(k) ? 1 : 0;
  if (paneMoved && PL() === 'b' && S.pane === 'main' && !render.detail) enter(app.querySelector('.col--main'), 'push');
  else if (paneMoved && PL() === 'c') enter(app.querySelector(S.pane === 'main' ? '.col--main' : '.col--list'), S.pane === 'main' ? 'push' : 'pop');
  else {
    if (render.done && nL !== oldL) { const c = app.querySelector('.col--list'); enter(c, depth(nL) > depth(oldL) ? 'push' : depth(nL) < depth(oldL) ? 'pop' : 'fadein'); }
    if (render.done && nM !== oldM) enter(app.querySelector('.col--main'), 'xfade');
    else if (render.done && nB !== oldB) enter(app.querySelector('.col--main > .col__body'), 'fadein');
  }
  if (render.done && nL !== oldL && nL === 'splist' && S.spScroll) app.querySelector('.col--list .col__body').scrollTop = S.spScroll;
  render.done = true; render.sec = sec; render.detail = detail; TAP.row = null;
  positionHl($('#app'));
  drawNotch();
  storeSave();
  drawStage();
}

/* ---------- portrait B: the side sheet's width (owner, 3 Dec 2026: "N1 is good, implement") ----------
   A notch grows out of the sheet's edge, one shape with the sheet and in its colour, tapering to its tip (the owner's reference); in it the
   chevron and three dots for the width. Tap = one step wider (Standard 400 → Wide 560 → Widest 720, then back to Standard); drag = any width,
   settling on the nearest when let go; ← / → on a keyboard. Each page keeps its own width (S.slw, saved with the store). */
const SLW = [400, 560, 720], SLW_NAME = { 400: 'Standard', 560: 'Wide', 720: 'Widest' };
const slwKey = () => { const r = route(); return r[0] === 'kitchen' ? 'kitchen/' + (r[1] || 'packing') : r[0]; };
const slwOf = () => SLW.includes(S.slw[slwKey()]) ? S.slw[slwKey()] : SLW[0];
const slwNear = w => SLW.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a);
function setSlw(w) { S.slw[slwKey()] = w; storeSave(); drawNotch(); }
/* the current width as the green pill among the dots; the chevron turns back at Widest */
function slDots(w) {
  const el = $('#slnotch'), i = SLW.indexOf(w); if (!el) return;
  el.querySelectorAll('.slnotch__dots i').forEach((d, n) => d.classList.toggle('on', n === i));
  el.classList.toggle('is-max', i === SLW.length - 1);
  const l = el.querySelector('.slnotch__lbl'); if (l) l.textContent = SLW_NAME[w];
}
function drawNotch() {
  const dev = $('.device'), el = $('#slnotch'); if (!dev || !el) return;
  const w = slwOf(), last = w === SLW[SLW.length - 1], open = PL() === 'b' && S.pane === 'list' && !!render.detail && !!$('#app .cols');
  dev.style.setProperty('--slw', w + 'px'); dev.classList.toggle('sl-open', open);
  if (!open) return;
  /* the notch takes the colour of the sheet's body behind it, so it reads as the sheet itself */
  const bg = e => { const c = e && getComputedStyle(e).backgroundColor; return c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent' ? c : ''; };
  el.style.setProperty('--slbg', bg($('#app .col--list .col__body')) || bg($('#app .col--list')) || '');
  el.setAttribute('aria-label', `${last ? 'Make the list narrower' : 'Make the list wider'}. Now ${SLW_NAME[w]}`);
  if (!el.querySelector('.slnotch__shape')) el.innerHTML = `<svg class="slnotch__shape" viewBox="0 0 30 128" aria-hidden="true"><path d="M-2,0 L0,0 C0,14 30,14 30,28 L30,100 C30,114 0,114 0,128 L-2,128 Z"/></svg>
    <span class="slnotch__in"><span class="slnotch__chev">${I('chevron_right', 20)}</span><span class="slnotch__dots">${SLW.map(() => '<i></i>').join('')}</span></span><span class="slnotch__lbl"></span>`;
  slDots(w);
}
(() => {
  const el = $('#slnotch'); if (!el) return;
  let g = null;
  const k = () => { const d = $('.device'); return d.getBoundingClientRect().width / d.offsetWidth || 1; };
  const step = dir => { const i = SLW.indexOf(slwOf()), j = dir ? Math.max(0, Math.min(SLW.length - 1, i + dir)) : (i + 1) % SLW.length; if (j === i) return;
    setSlw(SLW[j]); enter(el.querySelector('.slnotch__chev'), j > i ? 'nudge-r' : 'nudge-l'); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} g = { x: e.clientX, w: slwOf(), moved: false }; });
  el.addEventListener('pointermove', e => { if (!g) return; const dx = (e.clientX - g.x) / k(); if (!g.moved && Math.abs(dx) < 4) return;
    g.moved = true; document.body.classList.add('sl-drag'); const w = Math.max(320, Math.min(760, g.w + dx)); g.cur = w;
    $('.device').style.setProperty('--slw', w + 'px'); slDots(slwNear(w)); });
  const end = (e, cancel) => { if (!g) return; const d = g; g = null; try { el.releasePointerCapture(e.pointerId); } catch (x) {} document.body.classList.remove('sl-drag');
    if (d.moved) setSlw(slwNear(d.cur)); else if (!cancel) step(0); };
  el.addEventListener('pointerup', e => end(e, false));
  el.addEventListener('pointercancel', e => end(e, true));
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(0); } else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
})();

/* ---------- portrait B and C: which container is in front ----------
   A tap on a list row opens what it picks (the record comes forward); in C drilling into a species keeps the list in front
   (in B it opens the species' diet full page); with nothing picked, the list is the whole page;
   switching pages starts on the list; whatever starts in the record (a link, a menu, a sheet, a flow opened from it) keeps the record.
   Sheets, menus and flows carry on from where they were opened. */
const TAP = { from: '', at: 0, row: null };
document.addEventListener('pointerdown', e => {
  const t = e.target, inherit = t.closest('#ovl, #pop, #flow');
  if (inherit) { if (Date.now() - TAP.at < 600000) TAP.at = Date.now(); return; }
  const row = t.closest('.col--list') && t.closest('.row, .place__h, .addrow, [data-open]');
  /* [data-main]: a tap that opens a record (the Overview's Recent Changes) brings the record forward, as a tap in the record does */
  TAP.from = t.closest('[data-main]') ? 'main' : row ? 'listrow' : t.closest('.col--list') ? 'list' : t.closest('.col--main') ? 'main' : '';
  TAP.row = row || null; TAP.at = Date.now();
}, true);
/* a tap on the row that is already picked: nothing re-renders, so bring the record forward here */
document.addEventListener('click', () => { const r = TAP.row; if (!r || !oneCol()) return;
  setTimeout(() => { if (TAP.row === r && S.pane === 'list' && render.detail && r.getAttribute('aria-current') === 'true') { TAP.row = null; showMain(); } }, 60); });
function nextPane({ detail, secChanged, listChanged, mainChanged }) {
  const from = Date.now() - TAP.at < 4000 ? TAP.from : '';
  if (!detail) return 'list';
  if (!render.done) return S.pane;
  if (secChanged) return from === 'main' ? 'main' : from === 'listrow' && !listChanged ? 'main' : 'list';
  /* B (owner, 1 Dec 2026: "make it full page if I click one species"): a species opens straight onto its diet, full page */
  if (listChanged) return from === 'main' || (PL() === 'b' && from === 'listrow') ? 'main' : 'list';
  if (mainChanged) return from === 'listrow' || from === 'main' ? 'main' : S.pane;
  if (TAP.row && from === 'listrow') return 'main';
  return S.pane;
}

/* ---------- prototype controls: outside the device, not part of the app ---------- */
function drawStage() {
  if (document.body.classList.contains('fill')) return;
  const opt = (on, label, js) => `<button class="stage__opt" aria-current="${on}" onclick="${js}">${label}</button>`;
  $('#stage-bar').innerHTML = `<b class="cap">Prototype controls</b>
    <span class="stage__grp">Frame ${[['tab-l', 'iPad Landscape'], ['tab-p', 'iPad Portrait']].map(([k, l]) => opt(S.frame === k, l, `setFrame('${k}')`)).join(' · ')}</span>
    ${S.frame === 'tab-p' ? `<span class="stage__grp">Portrait layout ${[['a', 'A · Side by side'], ['b', 'B · List slides over'], ['c', 'C · One at a time']].map(([k, l]) => opt(S.pl === k, l, `setPl('${k}')`)).join(' · ')}</span>` : ''}
    <span class="stage__grp">Viewing as ${VIEWERS.map(id => opt(S.user === id, `${user(id).name.split(' ')[0]} (${user(id).title})`, `setUser('${id}')`)).join(' · ')}</span>
    <span class="stage__grp">${opt(false, 'Reset demo data', 'resetData()')}</span>`;
}
function setFrame(f) { S.frame = f; S.listOff = false; S.pane = 'main'; closeSheet(); storeSave(); fit(); if (FLOW) drawFlow(); }
function setPl(k) { S.pl = k; S.listOff = false; S.pane = 'main'; closeSheet(); storeSave(); render(); if (FLOW) drawFlow(); }
function fit() {
  const dev = $('.device'), slot = $('.device-slot'), q = new URLSearchParams(location.search);
  const touch = matchMedia('(pointer: coarse)').matches, fill = q.has('fill') || (touch && Math.min(innerWidth, innerHeight) >= 700);
  document.body.classList.toggle('fill', fill);
  if (fill) { S.frame = innerWidth > innerHeight ? 'tab-l' : 'tab-p'; dev.style.transform = ''; slot.style.width = slot.style.height = ''; render(); return; }
  const W = { 'tab-p': 834, 'tab-l': 1194 }[S.frame], H = { 'tab-p': 1194, 'tab-l': 834 }[S.frame];
  drawStage();
  const k = Math.min(1, (innerHeight - slot.getBoundingClientRect().top - 24) / H, (innerWidth - 48) / W);
  dev.style.transform = k < 1 ? `scale(${k})` : ''; slot.style.width = W * k + 'px'; slot.style.height = H * k + 'px';
  render();
}
addEventListener('resize', fit);
addEventListener('hashchange', () => { closeSheet(); closeMenu(); render(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#pop').innerHTML) closeMenu(); else if (SHEET && !SHEET.locked) { if (SHEET.step) stepBack(); else new Function(SHEET.shut || 'closeSheet()')(); } else if (FLOW) flowClose(); else if (PL() === 'b' && S.pane === 'list') showMain(); } });
/* gestures (touch): swipe right from the left edge of the species navigator → back to the list; drag a sheet down → close;
   portrait B: swipe the list away to the left · B and C: swipe right from the record's left edge → the list */
(() => {
  let g = null;
  document.addEventListener('touchstart', e => {
    const t = e.touches[0], col = e.target.closest('.col--list'), sh = e.target.closest('.az-sheet__handle, .sh__title');
    const main = e.target.closest('.col--main');
    if (oneCol() && main && S.pane === 'main' && t.clientX - main.getBoundingClientRect().left < 32) g = { kind: 'list', x: t.clientX, el: main };
    /* the swipe that puts the list sheet away starts nowhere a finger scrolls sideways (chip rows, switches, fields) */
    else if (PL() === 'b' && col && S.pane === 'list' && render.detail && !e.target.closest('.chiprow, .az-segment, .dayseg, input, textarea') && !(/^spnav/.test(col.getAttribute('data-k')) && t.clientX - col.getBoundingClientRect().left < 40)) g = { kind: 'close', x: t.clientX, y: t.clientY, el: col, lock: null };
    else if (col && /^spnav/.test(col.getAttribute('data-k')) && t.clientX - col.getBoundingClientRect().left < 40) g = { kind: 'back', x: t.clientX, el: col };
    else if (sh && sh.closest('.sh')) g = { kind: 'sheet', y: t.clientY, el: sh.closest('.sh') };
  }, { passive: true });
  document.addEventListener('touchmove', e => { if (!g) return; const t = e.touches[0];
    if (g.kind === 'back') { g.d = Math.max(0, t.clientX - g.x); g.el.style.transform = `translateX(${g.d * .5}px)`; g.el.style.opacity = 1 - Math.min(.5, g.d / 400); }
    /* owner's screenshot, 3 Dec 2026: the sheet stayed half off the screen, the notch left behind. The sheet now moves only once the finger
       goes clearly sideways (a scroll up or down never moves it), the notch hides while it moves, and a cancelled touch puts it back */
    else if (g.kind === 'close') { const dx = g.x - t.clientX, dy = Math.abs(t.clientY - g.y);
      if (g.lock == null) { if (Math.abs(dx) < 10 && dy < 10) return; g.lock = Math.abs(dx) > dy * 1.5 ? 'x' : 'y'; }
      if (g.lock !== 'x') return;
      g.d = Math.max(0, dx); g.el.style.transition = 'none'; g.el.style.transform = `translateX(${-g.d}px)`; const dv = $('.device'); if (dv) dv.classList.add('sl-moving'); }
    else if (g.kind === 'list') { g.d = Math.max(0, t.clientX - g.x); if (PL() === 'c') g.el.style.transform = `translateX(${g.d * .5}px)`; }
    else { g.d = t.clientY - g.y; if (g.d > 0) g.el.style.transform = `translateY(${g.d}px)`; } }, { passive: true });
  const end = cancel => { if (!g) return; const { kind, el } = g, d = cancel ? 0 : g.d || 0; g = null; el.style.transition = 'transform .25s, opacity .25s'; el.style.transform = ''; el.style.opacity = '';
    const dv = $('.device'); if (dv) dv.classList.remove('sl-moving');
    setTimeout(() => { el.style.transition = ''; }, 260);
    if (kind === 'back' && d > 80) go('#/species'); if (kind === 'sheet' && d > 90 && SHEET && !SHEET.locked) { if (SHEET.step) stepBack(); else new Function(SHEET.shut || 'closeSheet()')(); }
    if (kind === 'close' && d > 60) showMain(); if (kind === 'list' && d > 60) showList();
    if (kind === 'sheet' && d < -50 && SHEET && !SHEET.full) { SHEET.full = true; drawSheet(); } };
  document.addEventListener('touchend', () => end(false));
  document.addEventListener('touchcancel', () => end(true));
})();
/* the link always opens on Home (owner, 3 Dec 2026: "when the link opens it goes straight to the Species list, it has to come to Home"):
   a page address kept in the tab (#/species…) is not reopened on a fresh load or a reload. Home opened on its own passes ?open=species
   or ?open=kitchen, the same two ways in as its icons inside the frame */
(() => { const q = new URLSearchParams(location.search), to = { species: '#/overview', kitchen: '#/kitchen' }[q.get('open')] || '#/home';
  q.delete('open'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + to); })();
fit();
