// js/ui.js — state, small helpers, in-place redraw (morph), and the overlays every screen uses:
// the full-screen flow (an iPad full-screen cover), the sheet (Antz bottom sheet, or a centred popup for short choices),
// the menu (Antz Menu under its more icon), the confirm box and the toast. All parts come from assets/antz.css.

const S = {
  user: 'u-aparna', frame: 'tab-l', site: 'all',
  sec: 'species',            // dash · species · diets · changes
  listOff: false,            // the list column folded away (portrait A: the record takes the whole width)
  pl: 'b',                   // portrait layout being tried (owner, 1 Dec 2026): a side by side · b the list slides over · c one at a time
  pane: 'list',
  spQ: '', spCls: 'all', spHas: 'all', spCert: 'all',
  dQ: '', dCls: 'all', dStatus: 'all',
  cQ: '', cType: 'all', cDay: null, cWeek: 0,
  scope: {},                 // per species: { level, ref }
  plan: {},                  // per species + scope: the plan shown
  tab: 'items',              // items · nutrition · shared · history
  day: 0,                    // 0 = full week, 1..7 = Mon..Sun
  inactive: {},              // per species + scope: show inactive plans
  dashSel: null,             // a My Work item open in the right column
  dashBy: 'class',
  slw: {},                  // portrait B: the side sheet's width per page (Standard 400 · Wide 560 · Widest 720)
};
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const attr = s => esc(JSON.stringify(s));
const isLand = () => S.frame === 'tab-l';
const PL = () => S.frame === 'tab-p' ? S.pl : '';                 // the portrait layout, '' in landscape
const oneCol = () => PL() === 'b' || PL() === 'c';                  // portrait B and C: the record gets the whole width
const wideMain = () => isLand() || S.listOff || oneCol();
/* the way back: the design system's arrow (owner, 3 Dec 2026: Feel · Current picked; the Apple feel and its chevron are gone) */
const BACK = () => 'arrow_back';
const go = h => { if (location.hash === h) render(); else location.hash = h; };
const I = (name, size = 24, fill = false) => `<span class="az-i az-i--${size}${fill ? ' az-i--fill' : ''}" aria-hidden="true">${name}</span>`;
const initials = n => String(n).split(/[\s-]+/).filter(w => /^[A-Za-z0-9]/.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const avatar = (name, sz = '') => `<span class="az-avatar${sz ? ' az-avatar--' + sz : ''}" aria-hidden="true">${initials(name)}</span>`;
const pill = (tone, text) => `<span class="az-pill az-pill--${tone}">${esc(text)}</span>`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;
const cap = s => { s = String(s ?? ''); return s.charAt(0).toUpperCase() + s.slice(1); };
const iconBtn = (icon, label, js, extra = '') => `<button class="az-iconbtn" onclick="${js}" aria-label="${esc(label)}"${extra}>${I(icon)}</button>`;
const btn = (label, js, cls = '', icon = '') => `<button class="az-btn ${cls}" onclick="${js}">${icon ? I(icon, 20) : ''}${esc(label)}</button>`;

/* the Antz empty state: one of the three animals, by meaning (meerkat nothing yet · seal no match · sloth a step first) */
const empty1 = (t, sub = '', art = 'meerkat', action = '') => `<div class="empty1"><img src="assets/empty/${art}.png" alt="" width="150" height="150"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}${action}</div>`;

function toast(msg) {
  const t = $('#toast');
  t.innerHTML = `${I('check_circle', 24, true)}<span class="az-toast__msg">${esc(msg)}</span>`;
  t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2800);
}

/* ---------- in-place redraw: only what differs changes, so nothing flashes and scroll stays ---------- */
function morph(el, html) { const t = document.createElement('template'); t.innerHTML = html; patchKids(el, t.content); }
const sameNode = (o, n) => o.nodeType === n.nodeType && o.nodeName === n.nodeName && (o.nodeType !== 1 || o.getAttribute('data-k') === n.getAttribute('data-k'));
function patchKids(a, b) {
  const an = [...a.childNodes], bn = [...b.childNodes];
  bn.forEach((n, i) => { const o = an[i]; if (!o) a.appendChild(n); else if (!sameNode(o, n)) a.replaceChild(n, o); else patchNode(o, n); });
  for (let i = an.length - 1; i >= bn.length; i--) a.removeChild(an[i]);
}
function patchNode(o, n) {
  if (o.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
  for (const { name } of [...o.attributes]) if (!n.hasAttribute(name) && name !== 'style') o.removeAttribute(name);
  for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
  if (o.tagName === 'TEXTAREA') { if (document.activeElement !== o && o.value !== n.textContent) o.value = n.textContent; return; }
  if (o.tagName === 'INPUT') { if (document.activeElement !== o) { const v = n.getAttribute('value') ?? ''; if (o.type === 'checkbox') o.checked = n.hasAttribute('checked'); else if (o.value !== v) o.value = v; } return; }
  if (o.tagName === 'SELECT') { patchKids(o, n); const sel = n.querySelector('option[selected]'); if (sel) o.value = sel.value; return; }
  patchKids(o, n);
}

/* ---------- motion (Antz Design · Motion), off with Reduce motion ---------- */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function enter(el, cls) { if (calm() || !el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); el.addEventListener('animationend', () => el.classList.remove(cls), { once: true }); }
/* the sliding highlight under a tab row or a switch: <i class="hl"> first in the row */
const hl = (line = false) => `<i class="hl${line ? ' hl--line' : ''}" aria-hidden="true"></i>`;
function positionHl(root = document) {
  root.querySelectorAll('.hl').forEach(t => {
    const sel = t.parentElement.querySelector(':scope > [aria-selected="true"]');
    if (!sel || !sel.offsetWidth) { t.style.opacity = 0; return; }
    const first = !t.dataset.on, line = t.classList.contains('hl--line');
    if (first) t.style.transition = 'none';
    Object.assign(t.style, { opacity: 1, left: sel.offsetLeft + 'px', width: sel.offsetWidth + 'px', top: (line ? sel.offsetTop + sel.offsetHeight - 2 : sel.offsetTop) + 'px', height: (line ? 2 : sel.offsetHeight) + 'px' });
    if (first) { void t.offsetWidth; t.style.transition = ''; t.dataset.on = '1'; }
  });
}

/* ---------- the sheet: one at a time (design system: "a sheet never opens another sheet"); a second step swaps its content ----------
   kind 'pop' = a centred popup for a short choice (the Filter by popup's size); 'sheet' = the Antz bottom sheet for a list with search */
let SHEET = null;
function openSheet(fn, kind = 'sheet') { SHEET = { fn, kind, k: (openSheet.n = (openSheet.n || 0) + 1), step: null }; drawSheet(true); }
function sheetStep(fn) { if (!SHEET) return; SHEET.step = fn; drawSheet(); const b = $('#ovl .sh__body, #ovl .popcard__body'); if (b) b.scrollTop = 0; }
function stepBack() { if (SHEET) { SHEET.step = null; drawSheet(); } }
function closeSheet() { SHEET = null; drawSheet(); }
function drawSheet(fresh = false) {
  const el = $('#ovl');
  if (!SHEET) { const c = el.firstElementChild; if (!c) return; if (calm()) { el.innerHTML = ''; return; } c.classList.add('out'); setTimeout(() => { if (!SHEET && c.parentNode === el) el.innerHTML = ''; }, 220); return; }
  const s = SHEET.step ? SHEET.step() : SHEET.fn(); if (!s) { closeSheet(); return; }
  const act = document.activeElement, fid = act && act.id && el.contains(act) ? act.id : null, pos = fid ? act.selectionStart : null;
  const dim = $('#flow').firstElementChild ? ' scrim--lift' : '';
  /* design system Bottom sheet title bar: the title only (no subtitle line), Close; Back when a step is open */
  /* a sheet may ask before it closes (live's item panel: "Discard the changes to this item?"): s.close is what ✕ and the dim run */
  const shut = s.close || 'closeSheet()'; SHEET.shut = shut;
  const head = `<div class="sh__title">${SHEET.step ? iconBtn(BACK(), 'Back', 'stepBack()') : ''}<span>${s.title}</span>${s.locked ? '' : iconBtn('close', 'Close', SHEET.step ? 'stepBack()' : shut)}</div>`;
  SHEET.locked = !!s.locked;   /* a sheet that needs an answer (live: "Did the labels print?") can't be closed by the dim, Escape or a drag */
  /* design system: the Filter by popup (326, centred) for a one-of filter; everything else is the Bottom sheet (full width, up to 90 %) */
  /* design system Filter screen: full screen, white, title "Filter" with Close; the category rail and the options; Clear Filters · Apply Filters */
  const html = SHEET.kind === 'screen'
    ? `<div class="scrim scrim--screen${dim}" data-k="s${SHEET.k}"><div class="fscr" role="dialog" aria-label="${esc(String(s.title).replace(/<[^>]+>/g, ''))}"><div class="fscr__h"><span>${s.title}</span>${iconBtn('close', 'Close', 'closeSheet()')}</div><div class="fscr__b">${s.body}</div>${s.foot ? `<div class="fscr__f">${s.foot}</div>` : ''}</div></div>`
    : SHEET.kind === 'filter' && !SHEET.step
    ? `<div class="scrim scrim--mid${dim}" data-k="s${SHEET.k}" onclick="if(event.target===this)closeSheet()"><div class="az-fby" role="dialog" aria-label="${esc(String(s.title).replace(/<[^>]+>/g, ''))}"><div class="az-fby__h"><span>${s.title}</span><span>${s.count || ''}</span></div>${s.body}</div></div>`
    : `<div class="scrim${dim}" data-k="s${SHEET.k}" onclick="if(event.target===this&&!SHEET.locked){${SHEET.step ? 'stepBack()' : shut}}"><div class="sh${SHEET.full || s.fixed ? ' sh--full' : ''}" role="dialog" aria-label="${esc(String(s.title).replace(/<[^>]+>/g, ''))}"><div class="az-sheet__handle" role="button" tabindex="0" aria-label="Resize" onclick="SHEET.full=!SHEET.full;drawSheet()"></div>${head}${s.top || ''}<div class="sh__body">${s.body}</div>${s.foot ? `<div class="sh__foot">${s.foot}</div>` : ''}</div></div>`;
  morph(el, html);
  if (fresh) enter(el.firstElementChild, 'in');
  if (fid && document.getElementById(fid)) { const f = document.getElementById(fid); f.focus({ preventScroll: true }); try { if (pos != null) f.setSelectionRange(pos, pos); } catch (e) {} }
  positionHl(el);
}

/* ---------- the menu: the Antz Menu, opened under its more icon, right edges lined up; a tap runs the item and closes it ---------- */
function openMenu(ev, items, align = 'right') {
  ev.stopPropagation();
  const b = ev.currentTarget.getBoundingClientRect(), dev = $('.device').getBoundingClientRect(), k = dev.width / $('.device').offsetWidth;
  const list = items.filter(Boolean);
  const html = `<div class="menuveil" onclick="closeMenu()"></div><div class="az-menu menu" role="menu">${list.map((it, i) => `<a href="javascript:void 0" role="menuitem" class="${it.danger ? 'az-danger' : ''}${it.off ? ' off' : ''}" onclick="closeMenu();${it.off ? '' : it.js}">${it.icon ? I(it.icon) : ''}${esc(it.label)}${it.badge ? `<b class="menu__n" title="${esc(it.badgeTitle || '')}">${it.badge}</b>` : ''}</a>`).join('')}</div>`;
  const el = $('#pop'); el.innerHTML = html;
  const m = el.querySelector('.menu'), right = (dev.right - b.right) / k, top = (b.bottom - dev.top) / k + 4;
  if (align === 'left') m.style.left = (b.left - dev.left) / k + 'px'; else m.style.right = right + 'px';
  const h = m.offsetHeight, H = $('.device').offsetHeight;
  m.style.top = (top + h > H - 12 ? Math.max(12, (b.top - dev.top) / k - h - 4) : top) + 'px';
  enter(m, 'in');
}
/* Prep / Cut in the food sheet and the unit inside a quantity box: the same dropdown as every other field (sel(), below). Their js
   writes the value as $K (kjs) where sel()'s writes this.value */
function popSel(id, opts, val, js, ph = 'Select') {
  SELS[id] = { opts: opts.map(o => [String(o[0]), String(o[1]), false]), js, kjs: true, val: val == null ? '' : String(val) };
  const cur = opts.find(o => String(o[0]) === String(val));
  return `<button type="button" class="az-input az-input--select ddf${cur ? '' : ' ddf--ph'}" id="${id}" data-title="__T__" aria-haspopup="listbox" aria-expanded="false" onclick="pickOpen(event,'${id}')"><span>${esc(cur ? cur[1] : ph)}</span>${I('expand_more', 24)}</button>`;
}
const popUnit = (id, unit, units, js) => { if (units.length < 2) return `<span class="az-unit az-unit--fixed">${esc(unit)}</span>`; SELS[id] = { opts: units.map(u => [u, u, false]), js, kjs: true, val: unit }; return `<button type="button" class="az-unit" id="${id}" data-title="Unit" aria-haspopup="listbox" aria-expanded="false" onclick="pickOpen(event,'${id}')">${esc(unit)}${I('expand_more', 20)}</button>`; };
function closeMenu() { POPV = null; document.querySelectorAll('.ddf--open').forEach(e => { e.classList.remove('ddf--open'); e.setAttribute('aria-expanded', 'false'); }); const p = $('#pop'); p.innerHTML = ''; p.classList.remove('qo-out'); document.querySelectorAll('.qo-src').forEach(e => e.classList.remove('qo-src')); }

/* ---------- the confirm box (owner, 2 Dec 2026: "as the reference image"; 3 Dec 2026: "these popups need no close icon, Cancel has to be
   outlined; apply all places"): the hero icon, the question, one sentence, then the action full width and Cancel outlined under it. A tap
   outside or Escape also closes it. A notice with nothing to do (js empty) shows its one button only.
   field (owner, 5 Dec 2026: the Reject box as a centred popup): one field under the sentence; with need, the action waits for it (its
   oninput sets #cfm-ok's disabled) and the field takes the focus ---------- */
function confirmBox({ icon = 'help', tone = '', title, body = '', ok = 'Confirm', danger = false, js, field = '', need = false }) {
  const el = $('#pop'), only = !js;
  el.innerHTML = `<div class="scrim scrim--top" onclick="if(event.target===this)closeMenu()"><div class="az-confirm cfm" role="alertdialog" aria-labelledby="cfm-t">
    <span class="az-i az-confirm__icon${tone ? ' tone-' + tone : ''}${danger ? ' tone-err' : ''}">${icon}</span>
    <div class="az-confirm__title" id="cfm-t">${title}</div>${body ? `<div class="az-confirm__body">${body}</div>` : ''}${field ? `<div class="cfm__field">${field}</div>` : ''}
    <div class="cfm__acts"><button class="az-btn${danger ? ' az-btn--reject' : ''}" id="cfm-ok"${need ? ' disabled' : ''} onclick="closeMenu();${js || ''}">${esc(ok)}</button>${only ? '' : '<button class="az-btn az-btn--outline cfm__cancel" onclick="closeMenu()">Cancel</button>'}</div></div></div>`;
  enter(el.querySelector('.az-confirm'), 'in');
  const f = field && el.querySelector('.cfm__field textarea, .cfm__field input'); if (f) f.focus({ preventScroll: true });
}

/* ---------- the full-screen flow: an iPad full-screen cover with its own top bar (Close · title · main action) ---------- */
let FLOW = null;
function openFlow(f) { FLOW = f; closeSheet(); drawFlow(true); }
function closeFlow() { FLOW = null; drawFlow(); if (typeof TAP === 'object' && TAP.from) TAP.at = Date.now(); render(); }
function drawFlow(fresh = false) {
  const el = $('#flow');
  if (!FLOW) { const c = el.firstElementChild; if (!c) return; if (calm()) { el.innerHTML = ''; return; } c.classList.add('out'); setTimeout(() => { if (!FLOW && c.parentNode === el) el.innerHTML = ''; }, 260); return; }
  const act = document.activeElement, fid = act && act.id && el.contains(act) ? act.id : null, pos = fid ? act.selectionStart : null;
  const f = FLOW.view();
  morph(el, `<section class="flow" data-k="${FLOW.k}" role="dialog" aria-label="${esc(f.title)}">
    <header class="az-topbar flow__bar">${f.back ? iconBtn(BACK(), 'Back', f.back) : iconBtn('close', 'Close', 'flowClose()')}<h1 class="az-topbar__title">${esc(f.title)}${f.sub ? `<small>${f.sub}</small>` : ''}</h1>${f.actions || ''}</header>
    ${f.strip || ''}<div class="flow__body">${f.body}</div>${f.foot ? `<footer class="flow__foot">${f.foot}</footer>` : ''}</section>`);
  if (fresh) enter(el.firstElementChild, 'up');
  if (fid && document.getElementById(fid)) { const x = document.getElementById(fid); x.focus({ preventScroll: true }); try { if (pos != null) x.setSelectionRange(pos, pos); } catch (e) {} }
  positionHl(el);
}
function flowClose() {
  if (typeof IT !== 'undefined' && IT && IT.screen) return itClose();   /* the editor's item screen goes back first */
  if (FLOW && FLOW.dirty && FLOW.dirty()) confirmBox({ icon: 'warning', tone: 'warn', title: 'Leave Without Saving?', body: 'What you changed here will be lost.', ok: 'Leave', danger: true, js: 'closeFlow()' });
  else closeFlow();
}
/* redraw whatever is open after a change in data */
function redraw() { if (FLOW) drawFlow(); if (SHEET) drawSheet(); render(); }

/* ---------- the popover: anchored to the control that opened it (iPad: quick, light choices) ---------- */
let POPV = null;
function openPopover(ev, fn, w = 280) {
  ev && ev.stopPropagation();
  const a = (ev && ev.currentTarget) || document.activeElement, dev = $('.device'), d = dev.getBoundingClientRect(), k = d.width / dev.offsetWidth, r = a.getBoundingClientRect();
  POPV = { fn, w, x: (r.left - d.left) / k, y: (r.bottom - d.top) / k, top: (r.top - d.top) / k, aw: r.width / k };
  drawPopover(true);
}
function drawPopover(fresh = false) {
  const el = $('#pop'); if (!POPV) { el.innerHTML = ''; return; }
  const act = document.activeElement, fid = act && act.id && el.contains(act) ? act.id : null;
  const H = $('.device').offsetHeight, W = $('.device').offsetWidth, w = Math.max(POPV.w, Math.min(POPV.aw, 420));
  morph(el, `<div class="menuveil" onclick="closePopover()"></div><div class="popv" role="dialog" style="width:${w}px">${POPV.fn()}</div>`);
  const p = el.querySelector('.popv'), h = p.offsetHeight;
  const left = Math.min(Math.max(12, POPV.x), W - w - 12), below = POPV.y + 6, above = POPV.top - h - 6;
  p.style.left = left + 'px'; p.style.top = (below + h < H - 12 || above < 12 ? Math.min(below, H - h - 12) : above) + 'px';
  if (fresh) enter(p, 'in');
  if (fid && document.getElementById(fid)) document.getElementById(fid).focus({ preventScroll: true });
}
function closePopover() { POPV = null; $('#pop').innerHTML = ''; }

/* ---------- the dropdown field (owner, 8 Dec 2026: "use the proper Antz component", "I asked proper dropdown only", then "apply overall"):
   every dropdown — on a page, in a sheet, compact in a toolbar, the unit inside a quantity box — opens its list right under the field as the
   design system's Select, open (library select.html): white, corners 5, the menu shadow, 8 top and bottom; plain rows (6 / 16, Body 16), the
   chosen row tinted Primary at 8 %, the pressed row the grey Hover, a disabled row at 38 %; no tick, no lines; the field outlined green with
   its arrow up while open. One tap chooses and closes; a tap outside or Escape closes and keeps the choice. A sheet under it stays put.
   More than seven options: the searchable Select (the library's Autocomplete): the field turns into a text box where you type, the options
   that match under it (corners 10, the card shadow), × clears what you typed, Enter takes the first. No list ever opens as a sheet. ---------- */
const SELS = {};
let PICK = null;
function sel(id, opts, val, js, ph = '') {
  SELS[id] = { opts: opts.map(o => [String(o[0]), String(o[1]), !!o[2]]), js, val: val == null ? '' : String(val) };
  const cur = opts.find(o => String(o[0]) === String(val));
  return `<button type="button" class="az-input az-input--select ddf${cur ? '' : ' ddf--ph'}" id="${id}" data-title="__T__" aria-haspopup="listbox" aria-expanded="false" onclick="pickOpen(event,'${id}')"><span>${esc(cur ? cur[1] : 'Select')}</span>${I('expand_more', 24)}</button>`;
}
function pickOpen(ev, id) {
  ev.stopPropagation();
  const s = SELS[id]; if (!s) return;
  const f = ev.currentTarget, dv = $('.device'), b = f.getBoundingClientRect(), dev = dv.getBoundingClientRect(), k = dev.width / dv.offsetWidth;
  const W = dv.offsetWidth, H = dv.offsetHeight, L = (b.left - dev.left) / k, T = (b.top - dev.top) / k, fw = b.width / k, fh = b.height / k;
  const name = (f.getAttribute('data-title') || '').replace('__T__', '') || 'Options', search = s.opts.length > 7;
  const cur = s.opts.find(o => o[0] === s.val);
  PICK = { id, q: '' };
  $('#pop').innerHTML = `<div class="menuveil" onclick="closeMenu()"></div>${search ? `<label class="selac" style="left:${L}px;top:${T}px;width:${fw}px;height:${fh}px">
      <input id="selq" type="text" autocomplete="off" placeholder="${esc(cur ? cur[1] : 'Search')}" aria-label="Search ${esc(name)}" aria-controls="selist" oninput="PICK.q=this.value;pickRows()" onkeydown="if(event.key==='Enter'){event.preventDefault();const r=document.querySelector('#selist > button:not(:disabled)');if(r)r.click()}">
      <button type="button" class="selac__x" hidden aria-label="Clear" onclick="const q=$('#selq');q.value='';PICK.q='';pickRows();q.focus()">${I('close', 20)}</button></label>` : ''}<div class="menu selist${search ? ' selist--ac' : ''}" id="selist" role="listbox" aria-label="${esc(name)}"></div>`;
  f.classList.add('ddf--open'); f.setAttribute('aria-expanded', 'true');
  const m = $('#selist'), w = Math.max(fw, 96), left = Math.max(12, Math.min(L, W - w - 12));
  m.style.minWidth = w + 'px'; m.style.maxWidth = (W - left - 12) + 'px'; m.style.left = left + 'px';
  /* under the field when the list fits there (or there is more room there), else over it; anchored to the field, so a search that
     narrows the list keeps it against the field */
  const room = H - (T + fh + 4) - 12, roomUp = T - 4 - 12;
  pickRows();
  const down = m.scrollHeight <= room || room >= roomUp;
  m.style.maxHeight = Math.max(down ? room : roomUp, 120) + 'px';
  if (down) m.style.top = (T + fh + 4) + 'px'; else m.style.bottom = (H - T + 4) + 'px';
  const on = m.querySelector('[aria-selected="true"]'); if (on) on.scrollIntoView({ block: 'nearest' });
  enter(m, 'in');
  if (search) $('#selq').focus();
}
function pickRows() {
  const s = SELS[PICK.id], q = PICK.q.trim().toLowerCase(), list = s.opts.filter(o => !q || o[1].toLowerCase().includes(q));
  $('#selist').innerHTML = (s.add ? `<button type="button" class="selist__add" onclick="closeMenu();${s.add.js}">${I('add', 20)}${esc(s.add.label)}</button>` : '') + (list.length ? list.map(([v, l, dis]) => `<button type="button" role="option" aria-selected="${v === s.val}"${dis ? ' disabled' : ''} onclick="pickSet('${PICK.id}',${JSON.stringify(v).replace(/"/g, '&quot;')})">${esc(l)}</button>`).join('') : '<div class="selist__none">No options</div>');
  const x = $('#pop .selac__x'); if (x) x.hidden = !PICK.q;
}
function pickSet(id, v) {
  const s = SELS[id]; closeMenu(); PICK = null;
  try { if (s.kjs) new Function(s.js.replace(/\$K/g, JSON.stringify(v)))(); else if (s.vjs) new Function('v', s.js)(v); else new Function('v', s.js.replace(/\+this\.value/g, '(+v)').replace(/this\.value/g, 'v'))(v); } catch (e) { console.error(e); }
  if (SHEET) drawSheet();
}

let PICK_IN_SHEET = false;   /* the date field: its month panel is the open sheet's next step when it sits in a sheet */
/* ---------- the date field (design system Date field, tablet): opens a Bottom sheet titled with its label — a month panel (white, 36 round
   days, the chosen one Antz green), Cancel + Done; days outside the range can't be chosen ---------- */
const DFS = {};
let CAL = null;
function dfield(id, val, js, { min = '', max = '' } = {}) {
  DFS[id] = { js, min, max };
  return `<button type="button" class="az-input az-input--select ddf ddf--date${val ? '' : ' ddf--ph'}" id="${id}" data-title="__T__" onclick="calOpen(event,'${id}','${val || ''}')"><span>${val ? new Date(val + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'DD Mon YYYY'}</span>${I('calendar_month', 24)}</button>`;
}
function calOpen(ev, id, val) {
  const title = (ev.currentTarget.getAttribute('data-title') || '').replace('__T__', '') || 'Date';
  CAL = { id, m: (val || DFS[id].min || TODAY).slice(0, 7), val: val || '', pick: val || '', title };
  PICK_IN_SHEET = !!SHEET;
  if (SHEET) sheetStep(calView); else openSheet(calView);
}
function calView() {
  const f = DFS[CAL.id], [y, m] = CAL.m.split('-').map(Number), first = new Date(y, m - 1, 1), lead = (first.getDay() + 6) % 7, n = new Date(y, m, 0).getDate();
  const prev = `${m === 1 ? y - 1 : y}-${pad(m === 1 ? 12 : m - 1)}`, next = `${m === 12 ? y + 1 : y}-${pad(m === 12 ? 1 : m + 1)}`;
  const cells = [...Array(lead)].map(() => '<span></span>').join('') + [...Array(n)].map((_, i) => { const d = `${CAL.m}-${pad(i + 1)}`, off = (f.min && d < f.min) || (f.max && d > f.max);
    return `<button class="cday${d === CAL.pick ? ' on' : ''}${d === TODAY ? ' today' : ''}"${off ? ' disabled' : ''} onclick="CAL.pick='${d}';drawSheet()">${i + 1}</button>`; }).join('');
  return { title: esc(CAL.title), body: `<div class="monthpanel"><div class="calhd">${iconBtn('chevron_left', 'Earlier Month', `CAL.m='${prev}';drawSheet()`)}<b>${MONTHS[m - 1]} ${y}</b>${iconBtn('chevron_right', 'Later Month', `CAL.m='${next}';drawSheet()`)}</div>
    <div class="cgrid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<small>${x}</small>`).join('')}${cells}</div></div>`,
    foot: `<button class="az-btn az-btn--outline az-btn--approve" onclick="${PICK_IN_SHEET ? 'stepBack()' : 'closeSheet()'}">Cancel</button><button class="az-btn az-btn--approve"${CAL.pick ? '' : ' disabled'} onclick="calSet()">Done</button>` };
}
function calSet() { const f = DFS[CAL.id], d = CAL.pick; if (PICK_IN_SHEET && SHEET) SHEET.step = null; else closeSheet(); PICK_IN_SHEET = false; try { new Function('v', f.js.replace(/this\.value/g, 'v'))(d); } catch (e) { console.error(e); } if (SHEET) drawSheet(); }

/* ---------- the picker field (design system Picker field): for records (a diet, a species); once picked, the record's row takes the
   field's place, with its thumbnail and a Coral remove icon; a tap on the row opens the chooser again ---------- */
function pickerField(label, picked, openJs, clearJs, hint = 'Select') {
  return `<div class="az-field"><span class="az-label">${label}</span>${picked
    ? `<div class="pickedrow" role="button" tabindex="0" onclick="${openJs}">${picked.thumb}<div class="row__t"><b>${picked.name}</b><span>${picked.detail}</span></div>${clearJs ? `<button class="pickedrow__x" aria-label="Remove" onclick="event.stopPropagation();${clearJs}">${I('cancel', 24)}</button>` : ''}</div>`
    : `<button type="button" class="az-input pickerf" onclick="${openJs}"><span>${esc(hint)}</span>${I('add_circle', 24)}</button>`}</div>`;
}
