// js/editor.js — create and edit a diet, as the live Kitchen & Diet web app does (DietPlanEditorDrawer; rebuilt 2 Dec 2026, owner: "Diet
// Configuration has to be proper… don't add any additional features… make the end-to-end flow"). Every field, label and rule is live's;
// only the layout is the tablet's. The tablet pattern follows the owner's medical iPad flow: choose the foods for each feeding time, then
// fill the amounts for all of them, then save.
//   Create = live's one-page popup: three steps, Basic Information → Feeding Times → Daily Amounts → Create Plan → "When should this diet
//            take effect?". Start: New Diet | Adopt Existing (Adopt is one step).
//   Edit   = live's drawer: one page → Next → "Why This Change?" → Save Changes → "When should this diet take effect?".
// Amounts are typed in the table (live); the item sheet holds the food, Prep / Cut, Alternatives, Feeding Days and the Note.

let ED = null;
const STEPS = ['Basic Information', 'Feeding Times', 'Daily Amounts'];

/* the kinds the popup offers (live sheetKindOptions): no base yet → Base only (the others shown, disabled) */
function kindsFor(spId, scope, ref) {
  const hasBase = livePlansOf(spId).some(isBase);
  if (!hasBase) return ['base'];
  if (scope === 'species') return ['seasonal', 'timebound', 'age', 'weight'];
  const yr = plansAt(spId, scope, ref).some(p => isLive(p) && !p.sex && !p.target && !p.from && !p.to);
  return [...(yr ? [] : ['base']), 'seasonal', 'timebound'];
}
/* picking a kind proposes dates that avoid a clash (live proposeDates): seasonal from this month's 1st to the end of month + 2, moving a
   month at a time past an active seasonal diet here; time-bound today → +30 days, sliding past an active time-bound diet here */
/* owner, 7 Dec 2026 (Basic Information D1): When (Year-Round / Seasonal / Time-Bound) and Animals (All / Age Group / Weight Group) are
   two questions, so a seasonal age-group diet is possible (the model already matches, ranks and checks it: spec, gates, checkNew).
   ED.kind now holds the When only ('base' | 'seasonal' | 'timebound'); the group lives on d.target. Picking a When keeps the group;
   'age' / 'weight' (Make a Copy, older callers) set the group and make it year-round. */
function setKind(d, k) {
  const keep = k === 'age' || k === 'weight' ? null : d.target;
  d.from = d.to = null; d.rec = false; d.target = keep;
  const here = D.plans.filter(p => p.active && p.sp === d.sp && p.scope === d.scope && (d.scope === 'species' || p.ref === d.ref) && !p.sex && !p.target);
  if (k === 'seasonal') {
    for (let i = 0; i < 12; i++) {
      const m = ((+TODAY.slice(5, 7) - 1 + i) % 12) + 1, m3 = ((m + 1) % 12) + 1, from = i ? `${pad(m)}-01` : TODAY.slice(5);   /* the 1st of this month, clamped to today */
      const to = `${pad(m3)}-${pad(new Date(2025, m3, 0).getDate())}`, cand = { from, to, rec: true };
      if (!here.some(p => p.rec && seasonsOverlap(p, cand)) || i === 11) { d.from = from; d.to = to; break; }
    }
    d.rec = true;
  }
  if (k === 'timebound') {
    let from = TODAY;
    for (let i = 0; i < 8; i++) { const to = addDays(from, 30), clash = here.find(p => !p.rec && p.from && p.to && p.from <= to && p.to >= from); if (!clash) break; from = addDays(clash.to, 1); }
    d.from = from; d.to = addDays(from, 30);
  }
  if (k === 'age') d.target = { kind: 'age', from: null, to: null, unit: 'months' };   /* live: Months by default; the range starts blank */
  if (k === 'weight') d.target = { kind: 'weight', from: null, to: null, unit: 'kg' };
  ED.kind = k === 'age' || k === 'weight' ? 'base' : k;
}
/* Animals: all of them, or an age / weight group (live: Months by default for age; the range starts blank) */
function setWho(d, k) {
  d.target = k === 'age' ? { kind: 'age', from: null, to: null, unit: 'months' } : k === 'weight' ? { kind: 'weight', from: null, to: null, unit: 'kg' } : null;
}
const newLine = () => ({ item: null, qty: 0, unit: 'g', prep: '', cut: '', days: 127, alt: '', note: '' });
/* a new plan starts on one "Any time" band (live) */
function freshFeeds() { return [{ band: null, adlib: false, note: '', items: [] }]; }
function openEditor(o) {
  ED = { sel: null, step: 0, seen: 0, start: 'new', tried: false, adQ: '', adCls: 'all', adSp: null, adPlan: null, ...o };
  if (!ED.draft.purpose) ED.draft.purpose = purposeOf(ED.draft);   /* the diet's kind: Maintenance unless it has one */
  ED.orig = JSON.stringify(ED.draft); ACT_LAST = null; IT = null;
  openFlow({ k: 'ed' + (openEditor.n = (openEditor.n || 0) + 1), view: editorView, dirty: () => ED && JSON.stringify(ED.draft) !== ED.orig });
}
/* entry points */
function startBase(spId, { from = null } = {}) {
  const d = blankPlan(spId); d.feeds = freshFeeds();
  if (from) pasteInto(d, from);
  openEditor({ mode: 'base', draft: d, kind: 'base' });
  if (from) pastedNote(from);
}
/* Paste Diet: the copied diet's feeding times, items, Daily amounts and notes (as Make a Copy: not the name, group, band amounts or mode) */
function pasteInto(d, from) { const o = owner(from); Object.assign(d, { feeds: clone(o.feeds), note: o.note, siteNote: o.siteNote, remark: o.remark, purpose: purposeOf(from) });
  d.feeds.forEach(f => f.items.forEach(l => { delete l.qf; delete l.qm; delete l.bq; })); }
const pastedNote = from => toast(`Pasted ${plural(linesOf(from), 'item')} from ${dname(from)}`);
function startNew(spId, scope, ref, { kind = null, from = null, paste = false } = {}) {
  if (!livePlansOf(spId).some(isBase)) return startBase(spId);   /* base first (live onCreatePlan) */
  const d = blankPlan(spId, scope, ref); d.feeds = freshFeeds();
  ED = { draft: d }; const ks = kindsFor(spId, scope, ref); setKind(d, kind && ks.includes(kind) ? kind : ks[0]);
  /* Make a copy (live): the bands, items, Daily amounts and the notes; not the name, the group, the band amounts or the quantity mode */
  if (from) pasteInto(d, from);
  openEditor({ mode: 'new', draft: d, kind: ED.kind, copyOf: from && !paste ? from.id : null });
  if (paste) pastedNote(from);
}
function startEdit(id, forAll = null) {
  const p = plan(id), o = owner(p), n = sharers(p).length;
  if (n > 1 && forAll == null) return sharedEditChoice(id);
  const tgt = forAll === false ? p : o, cur = tgt.next ? { ...tgt, ...tgt.next.draft } : tgt;   /* a scheduled revision is edited, as live */
  const d = clone({ ...cur, ...(forAll === false && p.shareOf ? { feeds: o.next ? o.next.draft.feeds : o.feeds, qmode: o.qmode, bands: o.bands, bandUnit: o.bandUnit, note: o.note, siteNote: o.siteNote, remark: o.remark, name: o.name.replace(sp(o.sp).name, sp(p.sp).name) } : {}) });
  d.reason = ''; d.remarks = '';   /* live: the reason and remarks always start blank */
  openEditor({ mode: 'edit', draft: d, kind: kindOf(tgt), planId: id, forAll: forAll !== false, origFrom: d.from, origTo: d.to });
}
/* SharedDietEditChoice (live) */
function sharedEditChoice(id) {
  const p = plan(id), list = sharers(p), others = list.filter(x => x.sp !== p.sp), n = others.length;
  openSheet(() => ({ title: 'Edit a Shared Diet?',
    body: `<p class="shlead">${n === 1 ? '1 other species follows this schedule — editing it changes the diet for both:' : `${n} other species follow this schedule — editing it changes the diet for all of them:`}</p>
      <div class="cardlist">${others.map(x => `<div class="lrow">${spThumb(x.sp)}<div class="row__t"><b>${esc(sp(x.sp).name)}</b><i>${esc(sp(x.sp).sci)}</i></div></div>`).join('')}</div>`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet();startEdit(${id},false)">${I('call_split', 20)}Only for ${esc(sp(p.sp).name)} (Make a Copy)</button><button class="az-btn" onclick="closeSheet();startEdit(${id},true)">${I('public', 20)}Edit for All ${list.length} Species</button>` }));
}

/* ---------- the cover ---------- */
/* "New Seasonal Age-Group Breeding Diet": the When, the group (or the sex, older diets), then the diet's kind. The same in New Diet and
   Adopt Existing (owner, 7 Dec 2026: "Why the top view was changing. Please make it consistent") */
function edTitle() {
  const d = ED.draft, w = edWhenOf(d);
  const ww = w === 'seasonal' ? 'Seasonal ' : w === 'timebound' ? 'Time-Bound ' : '';
  const gw = d.target ? (d.target.kind === 'age' ? 'Age-Group ' : 'Weight-Group ') : d.sex ? `${sexText(d.sex)}-Only ` : '';
  const sw = d.scope === 'species' ? (ww || gw ? '' : 'Base ') : d.scope === 'animal' ? 'Animal ' : `${LEVEL_ONE[d.scope]}-Wide `;
  return `${ED.mode === 'edit' ? 'Edit' : 'New'} ${sw}${ww}${gw}${esc(purposeName(d))} Diet`;
}
/* the When of a draft: create follows ED.kind (dates are proposed for it); edit reads the diet */
const edWhenOf = d => ED.mode !== 'edit' ? (ED.kind === 'seasonal' || ED.kind === 'timebound' ? ED.kind : 'base') : d.rec ? 'seasonal' : d.from || d.to ? 'timebound' : 'base';
function edSub() {
  const d = ED.draft, where = d.scope === 'species' ? 'Species-wide' : `${LEVEL_NAME[d.scope]} · ${placeName(d.scope, d.ref)}`;
  const n = ED.mode === 'edit' && ED.forAll ? sharers(plan(ED.planId)).length : 0;
  return `${esc(sp(d.sp).name)} · ${esc(where)}${n > 1 ? ` · <button class="linkbtn linkbtn--sub" onclick="sharedList(${ED.planId})">Shared With ${n} Species</button>` : ''}`;
}
function sharedList(id) {
  const list = sharers(plan(id));
  openSheet(() => ({ title: `Shared With ${list.length} Species`, body: `<div class="cardlist">${list.map(x => `<div class="lrow">${spThumb(x.sp)}<div class="row__t"><b>${esc(sp(x.sp).name)}</b><i>${esc(sp(x.sp).sci)}</i></div></div>`).join('')}</div>` }));
}
function editorView() {
  if (IT && IT.screen) return itemScreen();   /* the item screen pushes over the editor */
  const create = ED.mode !== 'edit', adopt = create && ED.start === 'adopt';
  let body;
  if (!create) body = editBody();
  else if (adopt) body = ED.step ? adoptCard() : setupCard();   /* Adopt: 1 Basic Information → 2 Choose Diet (owner, 7 Dec 2026: the top stays the same) */
  else body = [setupCard, feedingCard, amountsStep][ED.step]();
  return { title: edTitle(), sub: edSub(), strip: create ? stepStrip() : '', body: `<div class="cfg" data-k="cfg-${create ? (adopt ? 'a' + ED.step : ED.step) : 'e'}">${body}</div>`, foot: edFoot() };
}
const ADOPT_STEPS = ['Basic Information', 'Choose Diet'];
const stepsNow = () => ED.start === 'adopt' ? ADOPT_STEPS : STEPS;
/* live's step navigation: a step shows ✓ once seen with nothing left to fix; only steps already seen can be tapped */
function stepStrip() {
  return `<nav class="cfsteps" aria-label="Steps">${stepsNow().map((l, i) => { const cur = i === ED.step, seen = i <= ED.seen, ok = seen && !cur && !stepErrors(i).length;
    return `${i ? '<i class="cfsteps__line"></i>' : ''}<button class="cfstep${cur ? ' cfstep--on' : ''}${ok ? ' cfstep--ok' : ''}"${seen && !cur ? ` onclick="edGo(${i})"` : ' disabled'}><span class="cfstep__n">${ok ? I('check', 18) : i + 1}</span><span class="cfstep__l">${l}</span></button>`; }).join('')}</nav>`;
}
function edGo(i) { ED.step = i; ED.seen = Math.max(ED.seen, i); ED.tried = false; ED.err = ''; drawFlow(); const b = $('.flow .cfg'); if (b) b.scrollTop = 0; }
function edFoot() {
  const err = ED.err ? `<span class="ferr">${I('error', 20)}<span>${esc(ED.err)}</span></span>` : '<span class="ferr"></span>';
  if (ED.mode === 'edit') {
    const p = plan(ED.planId);
    return `${p.scope !== 'species' ? `<button class="az-btn az-btn--text az-btn--danger" onclick="edDeleteOverride()">${I('delete', 20)}Delete Override</button>` : ''}${err}
      <button class="az-btn az-btn--outline" onclick="flowClose()">Cancel</button><button class="az-btn" onclick="edNextEdit()">Next</button>`;
  }
  if (ED.start === 'adopt') return ED.step ? `${err}<button class="az-btn az-btn--outline" onclick="edGo(0)">Back</button><button class="az-btn"${ED.adPlan ? '' : ' disabled'} onclick="edCreate()">Create Plan</button>` : `${err}<button class="az-btn" onclick="edNext()">Next</button>`;
  const last = ED.step === STEPS.length - 1, items = ED.draft.feeds.some(f => f.items.some(l => l.item));
  const off = (ED.step === 1 && !items) || (last && reasonNeeded() && !ED.draft.reason);
  return `${err}${ED.step ? '<button class="az-btn az-btn--outline" onclick="edGo(ED.step-1)">Back</button>' : ''}<button class="az-btn"${off ? ' disabled' : ''} onclick="${last ? 'edCreate()' : 'edNext()'}">${last ? 'Create Plan' : 'Next'}</button>`;
}
const reasonNeeded = () => ED.mode !== 'base' || (ED.start !== 'adopt' && ((!!ED.kind && ED.kind !== 'base') || !!ED.draft.target));   /* live includeReason: everything but a Year-Round first diet (and Adopt) */

/* ---------- shared bits ---------- */
function fieldRow(label, ctrl) { const t = String(label).replace(/<[^>]+>/g, '').replace(/\s*\*$/, '').trim(); return `<div class="az-field"><span class="az-label">${label}</span>${ctrl.replace(/__T__/g, esc(t))}</div>`; }
const txt = (id, val, js, ph = '', type = 'text', extra = '') => {
  if (type === 'date') { const mn = (extra.match(/min="([^"]*)"/) || [])[1] || '', mx = (extra.match(/max="([^"]*)"/) || [])[1] || ''; return dfield(id, val, js, { min: mn, max: mx }); }
  return `<input class="az-input fin" id="${id}" type="${type}" value="${esc(val ?? '')}" placeholder="${esc(ph)}" oninput="${js}" ${extra}>`;
};
const area = (id, val, js, ph = '') => `<textarea class="az-input az-textarea fin" rows="2" id="${id}" placeholder="${esc(ph)}" oninput="${js}">${esc(val || '')}</textarea>`;
const seg = (opts, cur, js, cls = '') => `<div class="az-segment seg-sm segfill ${cls}">${hl()}${opts.map(([k, l]) => `<button aria-selected="${String(cur) === String(k)}" onclick="${js.replace(/\$K/g, k)}">${l}</button>`).join('')}</div>`;
const QMODES = [['standard', 'Standard'], ['sex', 'By Sex'], ['age', 'By Age'], ['weight', 'By Weight']];
const fmtD = v => v ? new Date(v + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
/* a plain row: grey label, the answer, a chevron (used by Import) */
function frow(label, value, js, { req = false, id = '', title = '', ph = 'Add', bad = false } = {}) {
  return `<button type="button" class="frow${bad ? ' frow--bad' : ''}"${id ? ` id="${id}"` : ''}${title ? ` data-title="${esc(title)}"` : ''} onclick="${js}"><span class="frow__l">${esc(label)}${req ? ' <span class="az-req">*</span>' : ''}</span><span class="frow__v${value ? '' : ' frow__v--ph'}">${esc(value || ph)}</span>${I('chevron_right', 20)}</button>`;
}
/* one row of a settings card (live settingRow): the title on the left, the control on the right */
const crow = (label, ctrl, cls = '') => `<div class="cfrow ${cls}"><span class="cfrow__l">${label}</span><div class="cfrow__c">${ctrl}</div></div>`;
const num = v => String(v).replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');   /* live DecimalField: digits and one point */
const cfwarn = m => m ? `<div class="az-warnline">${I('error', 18)}<span>${esc(m)}</span></div>` : '';

/* ---------- step 1 · Basic Information (also the edit page's top card) ----------
   Owner's pick E · Contextual (7 Dec 2026, from five layouts on the exploration page: "E build it in v2"). Basic Information asks who the
   diet is for and when, as property rows (the label left, the answers right as plain radios, no boxes; the fields a choice opens right
   under it, problems under the field they are about); no "Basic Information" heading in New / Adopt (the step strip names the step):
     Start          New Diet · Adopt Existing
     Kind           Maintenance · Breeding · (kinds added since) · + New Kind (Diet Masters people) — saved on the diet, in its name
     When           Year-Round · Seasonal · Time-Bound        → From | To (Seasonal: day + month, no year; Time-Bound: dates)
     Animals        All Animals · Age Group · Weight Group    → From | To | Unit (species-wide diets: groups only gate there)
   How much (Standard · By Sex · By Age · By Weight and the bands) is set in the Daily Amounts step, next to the amounts it changes
   (amountsStep). The edit page has no steps, so its card keeps a Daily Amounts row. Each choice keeps its own values while you switch
   (ED.memo: Seasonal / Time-Bound dates, the age / weight group, age / weight bands). An edit locks When and Animals (live: who and when
   a diet is for is set at creation) and a base diet's Daily Amounts. Adopt asks the same minus Daily Amounts. */
const WHEN_OPTS = [['base', 'Year-Round'], ['seasonal', 'Seasonal'], ['timebound', 'Time-Bound']];
const WHO_OPTS = [['all', 'All Animals'], ['age', 'Age Group'], ['weight', 'Weight Group']];
const START_OPTS = [['new', 'New Diet'], ['adopt', 'Adopt Existing']];
/* plain radios (the radio glyph and the words); lock = shown, not changeable (an edit) */
function radios(opts, cur, fn, { lock = false, extra = '' } = {}) {
  return `<div class="cfradios" role="radiogroup">${opts.map(([k, l]) => { const on = String(cur) === String(k);
    return `<button class="cfradio" role="radio" aria-checked="${on}"${lock ? (on ? ' aria-disabled="true"' : ' disabled') : ` onclick="${fn}('${k}')"`}>${I(on ? 'radio_button_checked' : 'radio_button_unchecked', 24, on)}<span>${esc(l)}</span></button>`; }).join('')}${extra}</div>`;
}
const fieldErr = m => m ? `<div class="cferr" role="alert">${I('error', 18)}<span>${esc(m)}</span></div>` : '';
function whenFields(create, w) {
  const d = ED.draft;
  const f = w === 'seasonal' ? `${fieldRow('From', mdField('from'))}${fieldRow('To', mdField('to'))}`
    : w === 'timebound' ? `${fieldRow(create ? 'From' : 'Valid From', dfield('edfrom', d.from, 'ED.draft.from=this.value;edLive()', { min: create ? TODAY : (ED.origFrom && ED.origFrom < TODAY ? ED.origFrom : TODAY) }))}${fieldRow(create ? 'To' : 'Valid To', dfield('edto', d.to, 'ED.draft.to=this.value;edLive()', { min: d.from || TODAY }))}` : '';
  return f ? `<div class="cfsub"><div class="cfpair2">${f}</div>${fieldErr(datesError())}</div>` : '';
}
function setupCard() {
  const d = ED.draft, create = ED.mode !== 'edit', base = ED.mode === 'base', adopt = create && ED.start === 'adopt', isBaseEdit = !create && isBase(d);
  const row = (k, label, ctrl) => `<div class="cfprow" data-k="cfp-${k}"><span class="cfprow__l">${label}</span><div class="cfprow__c">${ctrl}</div></div>`;
  const add = can('masters') ? `<button class="addb" onclick="newDietKind()">${I('add', 20)}New Kind</button>` : '';
  const rows = [];
  if (create) rows.push(row('start', 'Start', radios(START_OPTS, ED.start, 'edStart')));
  rows.push(row('kind', 'Kind', radios(dietKinds().map(x => [x.id, x.name]), d.purpose, 'edPurpose', { extra: add })));
  if (!(base && adopt)) {   /* adopting a species' first diet makes it the base: year-round, every animal */
    const w = edWhenOf(d), who = d.target ? d.target.kind : d.sex ? 'sex' : 'all';
    rows.push(row('when', 'When', radios(WHEN_OPTS, w, 'edWhen', { lock: !create }) + whenFields(create, w)));
    if (d.scope === 'species') rows.push(row('who', 'Animals', radios(d.sex ? [WHO_OPTS[0], ['sex', `${sexText(d.sex)} Only`], ...WHO_OPTS.slice(1)] : WHO_OPTS, who, 'edWho', { lock: !create }) + (d.target ? groupFields() : '')));
  }
  if (!create && d.scope !== 'animal') { const be = bandsEditor(); rows.push(row('amt', 'Daily Amounts', radios(QMODES, d.qmode, 'edQmode', { lock: isBaseEdit }) + (be ? `<div class="cfsub">${be}</div>` : ''))); }
  return `<section class="cfcard">${create ? '' : '<header class="cfcard__h"><b>Basic Information</b></header>'}<div class="cfprops">${rows.join('')}</div></section>`;
}
function edPurpose(k) { ED.draft.purpose = k; drawFlow(); }
/* each choice keeps its own values while you switch (owner's brief: "Preserve entered values when switching") */
const edMemo = () => ED.memo || (ED.memo = { dates: {}, target: {}, bands: {} });
function edWhen(k) {
  const d = ED.draft, cur = edWhenOf(d); if (cur === k) return;
  if (cur !== 'base') edMemo().dates[cur] = { from: d.from, to: d.to };
  setKind(d, k);
  const m = edMemo().dates[k]; if (m) { d.from = m.from; d.to = m.to; }
  ED.err = ''; drawFlow();
}
function edWho(k) {
  const d = ED.draft, cur = d.target ? d.target.kind : 'all'; if (cur === k) return;
  if (d.target) edMemo().target[cur] = clone(d.target);
  if (k === 'all') d.target = null; else if (edMemo().target[k]) d.target = clone(edMemo().target[k]); else setWho(d, k);
  ED.err = ''; drawFlow();
}
/* + New Kind (Diet Masters people): a centred popup with one field; a name already there picks that kind */
let NK = '';
function newDietKind() {
  NK = '';
  confirmBox({ icon: 'add', tone: 'navy', title: 'Add a Diet Kind', ok: 'Add', need: true, js: 'newDietKindGo()',
    field: `<div class="az-field"><span class="az-label">Name</span><input class="az-input" id="nkname" maxlength="30" oninput="NK=this.value;$('#cfm-ok').disabled=!this.value.trim()"></div>` });
}
function newDietKindGo() {
  const name = NK.trim().replace(/\s+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()); if (!name) return;
  const have = dietKinds().find(x => x.name.toLowerCase() === name.toLowerCase());
  if (!have) { dietKinds().push({ id: 'k' + Date.now().toString(36), name }); storeSave(); }
  ED.draft.purpose = (have || dietKinds()[dietKinds().length - 1]).id; drawFlow();
  toast(have ? `${have.name} is already a kind` : `Added ${name}`);
}
function edStart(k) { ED.start = k; ED.step = 0; ED.seen = 0; ED.err = ''; if (k === 'new') { ED.adSp = null; ED.adPlan = null; } drawFlow(); }
function edLive() { if (ED.err) ED.err = ''; drawFlow(); }
/* the seasonal overlap shows live under the rows (live: "Dates overlap with D-x. Two seasonal diets cannot cover the same period.") */
function seasonalClash() {
  const d = ED.draft; if (!d.rec || !d.from || !d.to) return null;
  return D.plans.find(x => x.active && x.rec && x.sp === d.sp && x.scope === d.scope && (d.scope === 'species' || x.ref === d.ref) && !x.sex && sameAnimals(x, d) && x.id !== ED.planId && x.id !== (ED.planId && plan(ED.planId).shareOf) && seasonsOverlap(x, d)) || null;
}
/* the problem with the dates, under them: the seasonal overlap as you go; empty dates once Next was tried */
function datesError() {
  const d = ED.draft, w = edWhenOf(d); if (w === 'base') return '';
  const c = seasonalClash(); if (c) return `Dates overlap with ${dname(c)}. Two seasonal diets cannot cover the same period.`;
  if (w === 'timebound' && d.from && d.to && d.from > d.to) return 'Valid from must not be after Valid to';
  if (ED.tried && (!d.from || !d.to)) return 'Pick the dates.';
  return '';
}
/* the age or weight group (live TargetGroupFields): From | To (Not Included) | Unit for age (Months / Years); weight is kg, live's only unit */
function groupFields() {
  const t = ED.draft.target, age = t.kind === 'age';
  const inp = (id, v, key, ph) => `<input class="az-input" id="${id}" inputmode="decimal" value="${v ?? ''}" placeholder="${ph}" oninput="this.value=num(this.value);ED.draft.target.${key}=this.value===''?null:+this.value;edLive()">`;
  const err = (t.from != null && t.from !== '') || ED.tried ? groupError(t) : '';
  return `<div class="cfsub"><div class="cfrange${age ? '' : ' cfrange--kg'}">${fieldRow(age ? 'From Age' : 'From Weight (kg)', inp('edtf', t.from, 'from', '0'))}${fieldRow(age ? 'To Age (Not Included)' : 'To Weight (kg, Not Included)', inp('edtt', t.to, 'to', age ? 'And Older' : 'And Above'))}${age ? fieldRow('Unit', sel('edtu', [['months', 'Months'], ['years', 'Years']], t.unit, 'ED.draft.target.unit=this.value;edLive()')) : ''}</div>${fieldErr(err)}</div>`;
}
/* validateTargetGroup (live) */
function groupError(t) {
  const age = t.kind === 'age', ok = v => v != null && v !== '' && (age ? Number.isInteger(+v) && +v >= 0 : +v >= 0 && Math.abs(Math.round(+v * 100) - +v * 100) < 1e-9);
  if (!ok(t.from)) return age ? 'Enter the age group start as a whole number (0 = from birth).' : 'Enter the weight group start in kg, up to 2 decimals (0 = up to the end weight).';
  if (t.to != null && t.to !== '' && !ok(t.to)) return age ? 'Enter the age group end as a whole number, or leave it empty for "and older".' : 'Enter the weight group end in kg (up to 2 decimals), or leave it empty for "and above".';
  if (t.to != null && t.to !== '' && !(+t.to > +t.from)) return `The ${age ? 'age group' : 'weight group'} end must be greater than its start.`;
  if (+t.from === 0 && (t.to == null || t.to === '')) return age ? 'An age group from 0 with no end covers every animal — edit the base diet instead.' : 'A weight group from 0 with no end covers every animal — edit the base diet instead.';
  return '';
}

/* a seasonal day: a field that opens a Bottom sheet with the months and the days, Cancel + Done */
function mdField(which) {
  const v = ED.draft[which] || '01-01';
  return `<button type="button" class="az-input az-input--select ddf ddf--date" id="md${which}" onclick="mdOpen(event,'${which}')"><span>${fmtMD(v)}</span>${I('calendar_month', 20)}</button>`;
}
let MD = null;
function mdOpen(ev, which) { MD = { which, v: ED.draft[which] || '01-01', step: !!SHEET }; if (SHEET) sheetStep(mdView); else openSheet(mdView); }
function mdView() {
  const [m, d] = MD.v.split('-').map(Number), n = new Date(2025, m, 0).getDate();
  return { title: MD.which === 'from' ? 'From' : 'To', body: `<div class="monthpanel"><div class="mgrid">${MONTHS.map((x, i) => `<button class="mchip${i + 1 === m ? ' on' : ''}" onclick="MD.v='${pad(i + 1)}-'+String(Math.min(${d},new Date(2025,${i + 1},0).getDate())).padStart(2,'0');drawSheet()">${x}</button>`).join('')}</div>
      <div class="cgrid cgrid--md">${[...Array(n)].map((_, i) => `<button class="cday${i + 1 === d ? ' on' : ''}" onclick="MD.v='${pad(m)}-${pad(i + 1)}';drawSheet()">${i + 1}</button>`).join('')}</div></div>`,
    foot: `<button class="az-btn az-btn--outline az-btn--approve" onclick="${MD.step ? 'stepBack()' : 'closeSheet()'}">Cancel</button><button class="az-btn az-btn--approve" onclick="${MD.set ? 'MD.set(MD.v)' : 'ED.draft[MD.which]=MD.v'};${MD.step ? 'SHEET.step=null;drawSheet()' : 'closeSheet()'};${MD.set ? 'drawFlow()' : 'edLive()'}">Done</button>` };
}
/* the age or weight bands (live QuantityBandEditor rules: bands follow on without gaps, only the highest is open-ended — bandsError).
   Owner's brief (7 Dec 2026): "configure continuous ranges without entering the same boundary twice": each boundary is typed once —
   Band 1 starts at the value typed (usually 0); a band's end is typed and the next band starts there by itself; the last band reads
   "and older / and above". Add Band splits the last band; removing a band joins it to the next. Saved as before: d.bands [{from, to}]. */
function bandsEditor() {
  const d = ED.draft; if (d.qmode !== 'age' && d.qmode !== 'weight') return '';
  const age = d.qmode === 'age', u = age ? (d.bandUnit === 'months' ? 'months' : 'years') : 'kg', short = age ? (u === 'months' ? 'mo' : 'y') : 'kg', last = d.bands.length - 1;
  const box = (id, v, i, key, label) => `<label class="qin"><input id="${id}" inputmode="decimal" value="${v ?? ''}" placeholder="${key === 'from' ? '0' : ''}" aria-label="${label}" oninput="this.value=num(this.value);edCut(${i},'${key}',this.value)"><span>${short}</span></label>`;
  const rows = d.bands.map((b, i) => `<div class="cfcut"><span class="cfcut__n">Band ${i + 1}</span>${i === 0 ? box('bf0', b.from, 0, 'from', 'Band 1 from') : `<span class="cfcut__v">${b.from == null ? '—' : fmtNum(b.from)} ${short}</span>`}<i>–</i>${i === last ? `<span class="cfcut__v cfcut__v--end">${age ? 'and older' : 'and above'}</span>` : box('bt' + i, b.to, i, 'to', `Band ${i + 1} to`)}${d.bands.length > 1 ? iconBtn('close', `Remove Band ${i + 1}`, `edCutDel(${i})`) : '<span></span>'}</div>`).join('');
  const unit = age ? `<div class="az-segment cfuseg">${hl()}${[['years', 'Years'], ['months', 'Months']].map(([k, l]) => `<button aria-selected="${u === k}" onclick="edBandUnit('${k}')">${l}</button>`).join('')}</div>` : '';
  return `<div class="cfbandsed"><div class="cfbandsed__h"><span class="az-label">${age ? 'Age Bands' : 'Weight Bands'}</span>${unit}</div>${rows}<button class="addb" onclick="edCutAdd()">${I('add', 20)}Add Band</button>${fieldErr(bandsError(d))}</div>`;
}
function edCut(i, k, v) { const d = ED.draft, n = v === '' ? null : +v; d.bands[i][k] = n; if (k === 'to' && d.bands[i + 1]) d.bands[i + 1].from = n; ED.err = ''; drawFlow(); }
function edCutAdd() {
  const d = ED.draft, b = d.bands, L = b[b.length - 1], P = b[b.length - 2];
  const step = P && P.to != null && P.from != null && P.to > P.from ? P.to - P.from : 1, cut = (L.from ?? 0) + step;
  L.to = cut; b.push({ from: cut, to: null });
  d.feeds.forEach(f => f.items.forEach(l => { if (l.bq) l.bq.push(null); }));
  drawFlow(); setTimeout(() => { const x = document.getElementById('bt' + (b.length - 2)); if (x) x.focus(); }, 0);
}
function edCutDel(i) {
  const d = ED.draft, b = d.bands; if (b.length < 2) return;
  if (i === b.length - 1) b[i - 1].to = null; else b[i + 1].from = b[i].from;
  b.splice(i, 1); d.feeds.forEach(f => f.items.forEach(l => { if (l.bq) l.bq.splice(i, 1); })); drawFlow();
}
function edQmode(k) {
  const d = ED.draft; if (d.qmode === k) return;
  const has = d.feeds.some(f => f.items.some(l => l.qf != null || l.qm != null || (l.bq && l.bq.some(v => v != null))));
  if (has) confirmBox({ icon: 'swap_horiz', tone: 'navy', title: 'Switch Quantity Mode?', body: 'Switching quantity mode will clear the quantity values entered for the current mode.', ok: 'Switch', danger: true, js: `edQmodeGo('${k}')` });
  else edQmodeGo(k);
}
function edQmodeGo(k) {
  const d = ED.draft; if (d.qmode === 'age' || d.qmode === 'weight') edMemo().bands[d.qmode] = { bands: clone(d.bands), unit: d.bandUnit };   /* age and weight bands each kept */
  const m = edMemo().bands[k];
  d.qmode = k; d.bandUnit = m ? m.unit : k === 'age' ? 'years' : k === 'weight' ? 'kg' : null;
  d.bands = m ? clone(m.bands) : k === 'age' ? [{ from: 0, to: 1 }, { from: 1, to: 5 }, { from: 5, to: null }] : k === 'weight' ? [{ from: 0, to: 10 }, { from: 10, to: 50 }, { from: 50, to: null }] : [];
  d.feeds.forEach(f => f.items.forEach(l => { delete l.qm; delete l.qf; delete l.bq; if (k === 'sex') { l.qm = null; l.qf = null; } if (k === 'age' || k === 'weight') l.bq = d.bands.map(() => null); }));
  ED.err = ''; drawFlow(); if (SHEET) drawSheet();
}
/* live QuantityBandEditor: the Years | Months switch converts the bands (×12 / ÷12), so 0–5 years becomes 0–60 months, not 0–5 months */
function edBandUnit(u) {
  const d = ED.draft, cur = d.bandUnit === 'months' ? 'months' : 'years'; if (u === cur) return;
  const f = u === 'months' ? 12 : 1 / 12, cv = v => v == null ? v : Math.round(v * f * 1000) / 1000;
  d.bands = d.bands.map(b => ({ ...b, from: cv(b.from), to: cv(b.to) }));
  d.bandUnit = u; ED.err = ''; drawFlow();
}
/* validateQuantityBands (live) */
function bandsError(d) {
  if (d.qmode !== 'age' && d.qmode !== 'weight') return '';
  const b = d.bands, w = d.qmode === 'age' ? 'age' : 'weight';
  if (!b.length) return 'Add at least one band.';
  if (b.some(x => x.from == null || x.from < 0)) return `Please enter a valid ${w} range.`;
  for (let i = 0; i < b.length; i++) {
    const x = b[i], last = i === b.length - 1;
    if (x.to == null && !last) return b.slice(i + 1).some(y => y.to == null) ? 'Each band needs an upper bound, or leave the highest band blank for open-ended.' : 'Only the highest band may be open-ended.';
    if (x.to != null && !(x.to > x.from)) return 'Each band\'s upper bound must be greater than its lower bound.';
    if (!last && x.to !== b[i + 1].from) return 'Bands must be contiguous — no gaps or overlaps.';
  }
  if (b[b.length - 1].to != null) return 'Exactly one band (the highest) must be open-ended (leave its “To” blank).';
  return '';
}

/* ---------- Adopt Existing (live: an inline picker under Basic Information; Create Plan saves a sharing slot) ---------- */
function rankOf(a, b) { return a.genus === b.genus ? 0 : a.family === b.family ? 1 : a.order === b.order ? 2 : a.cls === b.cls ? 3 : 4; }
const RANK_NAME = ['Same Genus', 'Same Family', 'Same Order', 'Same Class', 'Other Classes'];
function adoptCard() {
  /* the same picker as Copy Another Diet (live uses PrefillFromDietDialog for both): species left, the chosen diet right */
  return `<section class="cfcard cfcard--split">${dietSplit('ED', { k: { q: 'adQ', cls: 'adCls', sp: 'adSp', plan: 'adPlan' }, exclude: [ED.draft.sp], near: sp(ED.draft.sp), redraw: 'drawFlow()' })}</section>`;
}
function edAdoptSp(id) { ED.adSp = id; const ps = D.plans.filter(p => p.sp === id && isLive(p) && !p.shareOf); ED.adPlan = (ps.find(isBase) || ps[0]).id; ED.err = ''; drawFlow(); }

/* ---------- step 2 · Feeding Times: one block per time band ---------- */
function feedingCard() {
  const d = ED.draft, create = ED.mode !== 'edit', base = livePlansOf(d.sp).find(isBase);
  const btns = `${create && base && ED.mode !== 'base' ? `<button class="az-btn az-btn--tonal az-btn--compact" onclick="edPrefillBase()">${I('content_paste', 20)}Prefill From Base Diet</button>` : ''}${create ? `<button class="az-btn az-btn--tonal az-btn--compact" onclick="prefillPicker()">${I('file_copy', 20)}Prefill From Diet</button>` : ''}<button class="az-btn az-btn--tonal az-btn--compact" onclick="edAddBand()">${I('add', 20)}Add Time Band</button>`;
  return `<section class="cfcard"><header class="cfcard__h"><b>${create ? 'Feeding Times' : `Feeding Times (${d.feeds.length})`}</b><span class="grow"></span>${btns}</header>
    <div class="cfbands">${d.feeds.map((f, fi) => bandBlock(f, fi, 'build')).join('')}</div></section>`;
}
/* the lines of a band, a choice group counted once (its primary first) */
const groupLines = f => f.items.map((l, li) => ({ l, li })).filter(({ l }, i, a) => !l.alt || a.findIndex(x => x.l.alt === l.alt) === i);
const altsOf = (f, l) => l.alt ? f.items.filter(x => x !== l && x.alt === l.alt) : [];
function bandBlock(f, fi, view) {
  const lines = groupLines(f), n = lines.length;
  const head = view === 'build'
    ? `<div class="cfband__h"><button class="tpill" data-title="Feeding Time" aria-haspopup="listbox" aria-expanded="false" onclick="bandPick(event,${fi})">${I(f.adlib ? 'all_inclusive' : 'schedule', 18)}<span>${bandText(f)}</span>${I('expand_more', 18)}</button><span class="grow"></span>
        <span class="cfband__adds">${FOOD_KINDS.map(([k, l]) => `<button class="addb" onclick="openAdd(${fi},'${k}')">${I('add', 20)}${l}</button>`).join('')}</span>${iconBtn('more_vert', 'Band Options', `bandMenu(event,${fi})`)}</div>`
    : `<div class="cfband__h cfband__h--ro"><span class="tpill tpill--ro">${I(f.adlib ? 'all_inclusive' : 'schedule', 18)}<span>${bandText(f)}</span></span></div>`;
  /* the band's note (owner, 3 Dec 2026: "band Notes is not working" — it only showed as grey text after the item count): its own line
     under the band's header; a tap edits it */
  const note = f.note ? (view === 'build' ? `<button class="bandnote" onclick="bandNote(${fi})">${I('sticky_note_2', 18)}<span>${esc(f.note)}</span>${I('edit', 18)}</button>` : `<div class="bandnote bandnote--ro">${I('sticky_note_2', 18)}<span>${esc(f.note)}</span></div>`) : '';
  return `<div class="cfband${ED && ED.newBand === fi ? ' cfband--new' : ''}" data-k="band-${fi}">${head}${note}${lineTable(f, fi, view)}</div>`;
}
/* the amount columns (live): Standard "Daily Amount" · By age / weight "Daily" + one per band · By sex "Female", "Male", "Unknown Sex" */
function amtCols(d) {
  if (d.qmode === 'sex') return [{ h: 'Female', get: l => l.qf, set: 'qf', ph: l => l.qty }, { h: 'Male', get: l => l.qm, set: 'qm', ph: l => l.qty }, { h: 'Unknown Sex', get: l => l.qty, set: 'qty' }];
  if (d.qmode === 'age' || d.qmode === 'weight') {
    const u = d.qmode === 'age' ? (d.bandUnit === 'months' ? 'Mo' : 'Y') : 'kg';
    return [{ h: 'Daily', get: l => l.qty, set: 'qty' }, ...d.bands.map((b, i) => ({ h: b.to == null ? `${b.from ?? 0}+ ${u}` : `${b.from ?? 0}–${b.to} ${u}`, get: l => l.bq ? l.bq[i] : null, set: i, ph: l => l.qty }))];
  }
  return [{ h: 'Daily Amount', get: l => l.qty, set: 'qty' }];
}
const UNIT_OPTS = it => it.mix ? [] : it.unit === 'pcs' ? (it.pieceG ? ['pcs', 'g'] : ['pcs']) : it.unit === 'ltr' ? ['ml', 'ltr'] : ['g', 'kg'];
const UNIT_G = (u, it) => u === 'kg' || u === 'ltr' ? 1000 : u === 'pcs' ? (it.pieceG || 1) : 1;
/* the feeding-days cell = the Day column of the diet's table (owner, 3 Dec 2026: "these days have to be proper, the Day column kind
   only"): the same words from daysText ("Every day", "Mon–Fri", "Sat, Sun", "Every 3 days", "Monthly, day 1", "Last day of month"),
   the same grey, and "From 3 Dec" under an every-few-days cadence, as in the Day column */
function daysCell(l) {
  const from = l.cad && l.cad.kind === 'every' && l.cad.anchor ? `<span class="mt__sub">From ${fmtDate(l.cad.anchor, false)}</span>` : '';
  return `<span class="ddays">${esc(daysText(l))}${from}</span>`;
}
function lineErr(l, f) {
  if (!l.item) return 'item';
  if (!(l.qty > 0)) return 'qty';
  if (l.cad && l.cad.kind === 'every' && (!Number.isInteger(+l.cad.n) || l.cad.n < 1 || l.cad.n > 365 || !l.cad.anchor)) return 'days';
  if (l.cad && l.cad.kind === 'monthly' && !l.cad.day) return 'days';
  if (!l.cad && !l.days) return 'days';
  return '';
}
function lineTable(f, fi, view) {
  const d = ED.draft, cols = amtCols(d), lines = groupLines(f), build = view === 'build', bad = ED.tried;
  const head = `<tr><th class="c-no">No.</th><th class="c-item">Item</th>${build ? '<th class="c-prep">Preparation</th><th class="c-days">Feeding Days</th>' : ''}<th class="c-unit">Unit</th>${cols.map(c => `<th class="c-amt">${esc(c.h)}</th>`).join('')}${build ? '<th class="c-note">Notes</th><th class="c-x"><span class="vh">Remove</span></th>' : ''}</tr>`;
  const rows = lines.map(({ l, li }, m) => {
    const it = item(l.item) || { name: 'Pick an item', unit: 'g' }, alts = altsOf(f, l), er = bad ? lineErr(l, f) : '';
    const prep = it.mix ? mixLine(it) : [l.prep, l.cut].filter(Boolean).join(' · ');
    const unit = it.mix || UNIT_OPTS(it).length < 2 ? `<span class="cfunit">${esc(l.unit)}</span>` : sel(`u${fi}-${li}`, UNIT_OPTS(it).map(u => [u, u]), l.unit, `edUnit(${fi},${li},this.value)`).replace('__T__', 'Unit').replace('class="az-input az-input--select ddf', 'class="az-input az-input--select ddf ddf--unit');
    const amts = cols.map((c, ci) => { const v = c.get(l), ph = c.ph ? c.ph(l) : 0, miss = er === 'qty' && c.set === 'qty';
      return `<td class="c-amt"><input class="amt${miss ? ' amt--bad' : ''}" id="a${fi}-${li}-${ci}" inputmode="decimal" value="${v == null || (c.set === 'qty' && !v) ? '' : v}" placeholder="${ph ? fmtNum(ph) : '0'}" aria-label="${esc(it.name)} ${esc(c.h)}" onclick="event.stopPropagation()" oninput="this.value=num(this.value);edAmt(${fi},${li},'${c.set}',this.value)"></td>`; }).join('');
    const sub = `<span class="ln__sub ln__prep">${esc(prep)}</span><span class="ln__sub ln__days">${esc(daysText(l))}</span>${l.note ? `<span class="ln__sub ln__note">${esc(l.note)}</span>` : ''}${alts.length ? `<span class="ln__alt">${alts.map(a => `or ${esc(item(a.item) ? item(a.item).name : '')}`).join(' · ')}</span>` : ''}`;
    return `<tr class="ln${er ? ' ln--bad' : ''}${ED.fresh === `${fi}-${li}` ? ' ln--in' : ''}"${build ? ` onclick="openLine(${fi},${li})"` : ''}><td class="c-no">${m + 1}</td>
      <td class="c-item"><b>${esc(it.name)}</b>${mixTag(it)}${build ? sub : `<span class="ln__sub ln__prep ln__show">${esc(prep)}</span>${alts.length ? `<span class="ln__alt">${alts.map(a => `or ${esc(item(a.item).name)}`).join(' · ')}</span>` : ''}`}</td>
      ${build ? `<td class="c-prep">${esc(prep) || '—'}</td><td class="c-days${er === 'days' ? ' bad' : ''}">${daysCell(l)}</td>` : ''}<td class="c-unit" onclick="event.stopPropagation()">${unit}</td>${amts}
      ${build ? `<td class="c-note">${esc(l.note) || '—'}</td><td class="c-x">${iconBtn('delete', `Remove ${esc(it.name)}`, `event.stopPropagation();edRemoveLine(${fi},${li})`)}</td>` : ''}</tr>`;
  }).join('');
  if (!rows) return '<div class="ln__none">No items yet</div>';   /* an empty band: live's "No items yet", no empty header */
  return `<div class="cftw"><table class="cft${cols.length > 1 ? ' cft--multi' : ''}${build ? '' : ' cft--amounts'}">${head}<tbody>${rows}</tbody></table></div>`;
}
function edAmt(fi, li, key, v) {
  const l = ED.draft.feeds[fi].items[li], n = v === '' ? null : +v;
  if (key === 'qty') l.qty = n || 0; else if (key === 'qf' || key === 'qm') l[key] = n; else { l.bq = l.bq || ED.draft.bands.map(() => null); l.bq[key] = n; }
  if (ED.err) ED.err = '';
  drawFlow();
}
/* changing a line's unit converts its amounts (live InlineUnitCell) */
function edUnit(fi, li, u) {
  const l = ED.draft.feeds[fi].items[li], it = item(l.item), k = UNIT_G(l.unit, it) / UNIT_G(u, it), c = v => v == null ? v : Math.round(v * k * 1000) / 1000;
  l.qty = c(l.qty) || 0; if (l.qf != null) l.qf = c(l.qf); if (l.qm != null) l.qm = c(l.qm); if (l.bq) l.bq = l.bq.map(c); l.unit = u; drawFlow();
}
/* removing a line removes its whole choice group, with no confirm (live) */
function edRemoveLine(fi, li) { const f = ED.draft.feeds[fi], l = f.items[li]; f.items = f.items.filter(x => x !== l && !(l.alt && x.alt === l.alt)); drawFlow(); }

/* a band's time (live: Any time, Ad libitum, then the saved Time Bands; no typed times) */
let BP = null;
const bandKey = f => f.adlib ? 'adlib' : f.band ? String(f.band) : 'any';
/* Feeding Time: the band's pill opens the shared dropdown list under it (owner, 8 Dec 2026: "apply overall"); a time another band has is off */
function bandPick(ev, fi) {
  const d = ED.draft, f = d.feeds[fi]; if (!f) return;
  const cur = bandKey(f), used = d.feeds.filter(x => x !== f).map(bandKey);
  const opts = [['any', 'Any Time'], ['adlib', 'Ad Libitum'], ...TIME_BANDS.map(b => [String(b.id), `${b.start} – ${b.end}`])];
  SELS['bp' + fi] = { opts: opts.map(([v, l]) => [v, l, used.includes(v)]), js: `BP=${fi};edBandTime(v)`, vjs: true, val: cur };
  pickOpen(ev, 'bp' + fi);
}
function edBandTime(v) { const f = ED.draft.feeds[BP]; f.adlib = v === 'adlib'; f.band = v === 'adlib' || v === 'any' ? null : +v; closeSheet(); if (ED.err) ED.err = ''; drawFlow(); }
/* the band's ⋮ (live): Band Note, Copy Band, Delete Band */
function bandMenu(ev, fi) {
  openMenu(ev, [{ label: ED.draft.feeds[fi].note ? 'Edit Band Note' : 'Band Note', icon: 'sticky_note_2', js: `bandNote(${fi})` }, { label: 'Copy Band', icon: 'content_copy', js: `edCopyBand(${fi})` }, { label: 'Delete Band', icon: 'delete', danger: true, js: `edDeleteBand(${fi})` }]);
}
let BN = null;
function bandNote(fi) { BN = { fi, v: ED.draft.feeds[fi].note || '' };
  openSheet(() => ({ title: 'Band Note', body: area('bnv', BN.v, 'BN.v=this.value', 'e.g. warm before serving · hand-feed the chick · scatter for foraging'),
    foot: `<button class="az-btn az-btn--outline az-btn--approve" onclick="closeSheet()">Cancel</button><button class="az-btn az-btn--approve" onclick="ED.draft.feeds[BN.fi].note=BN.v.trim();closeSheet();drawFlow()">Done</button>` }));
  setTimeout(() => { const x = document.getElementById('bnv'); if (x) x.focus(); }, 320); }
/* a new band takes the first free time (live copies the last band's time, which then fails the duplicate check until changed) */
function freeBand(except = null) { const used = ED.draft.feeds.filter(x => x !== except).map(bandKey); const opts = ['any', 'adlib', ...TIME_BANDS.map(b => String(b.id))]; const v = opts.find(o => !used.includes(o)) || 'any'; return { band: /^\d+$/.test(v) ? +v : null, adlib: v === 'adlib' }; }
function edAddBand() { ED.draft.feeds.push({ ...freeBand(), note: '', items: [] }); drawFlow(); setTimeout(() => { const b = $(`.flow [data-k="band-${ED.draft.feeds.length - 1}"]`); if (b) b.scrollIntoView({ block: 'nearest' }); }, 60); }
/* Copy Band: the copy comes in right under it, with the next free time, scrolled to and flashed (owner, 3 Dec 2026: "when I Copy the Band
   one more band has to come automatically" — it did, with nothing to show it) */
/* owner, 3 Dec 2026: "Copy Band — another time band with the same copy of items has to come": the copy takes the next free feeding
   time after the original's (05:00 · 07:00 · 12:00 · 16:00, round again), never Any Time or Ad Libitum while a time is free */
function copyBandTime(src) {
  const used = ED.draft.feeds.map(bandKey), ids = TIME_BANDS.map(b => b.id), at = src.band ? ids.indexOf(src.band) + 1 : 0;
  const id = [...ids.slice(at), ...ids.slice(0, at)].find(i => !used.includes(String(i)));
  return id ? { band: id, adlib: false } : freeBand();
}
function edCopyBand(fi) { const src = ED.draft.feeds[fi], f = clone(src); const stamp = Date.now().toString(36); f.items.forEach(l => { if (l.alt) l.alt += stamp; }); Object.assign(f, copyBandTime(src)); ED.draft.feeds.splice(fi + 1, 0, f);
  ED.newBand = fi + 1; drawFlow(); toast(`Band copied · ${bandText(f)}`);
  setTimeout(() => { const b = $(`.flow [data-k="band-${fi + 1}"]`); if (b) b.scrollIntoView({ block: 'nearest' }); }, 60);
  setTimeout(() => { if (ED && ED.newBand === fi + 1) { ED.newBand = null; } }, 1400); }
/* Delete Band: no confirm; the last band is never removed, it empties (live) */
function edDeleteBand(fi) { const d = ED.draft; if (d.feeds.length === 1) d.feeds = freshFeeds(); else d.feeds.splice(fi, 1); drawFlow(); }

/* ---------- step 3 · Daily Amounts: the amounts for every food, the reason, the notes ---------- */
function amountsStep() {
  const d = ED.draft, withItems = d.feeds.map((f, fi) => ({ f, fi })).filter(({ f }) => f.items.some(l => l.item));
  /* E (owner, 7 Dec 2026): how much is set here, next to the amounts it changes — the mode in the header, the bands right above the table */
  const mode = d.scope !== 'animal' ? seg(QMODES, d.qmode, "edQmode('$K')", 'cfhseg') : '', be = d.scope !== 'animal' ? bandsEditor() : '';
  return `<section class="cfcard"><header class="cfcard__h"><b>Daily Amounts</b>${mode}</header>${be ? `<div class="cfamtbands">${be}</div>` : ''}<div class="cfbands">${withItems.map(({ f, fi }) => bandBlock(f, fi, 'amounts')).join('')}</div></section>
    ${reasonNeeded() ? whyCard() : ''}${notesCard()}`;
}
function whyCard() {
  const d = ED.draft;
  return `<section class="cfcard"><header class="cfcard__h"><b>Why This Change?</b></header><div class="cfpad az-two">${fieldRow('Reason <span class="az-req">*</span>', sel('edreason', CHANGE_REASONS.map(r => [r, r]), d.reason, 'ED.draft.reason=this.value;ED.err=\'\';drawFlow()', 'Search Reasons'))}${fieldRow('Remarks', area('edrem', d.remarks, 'ED.draft.remarks=this.value', 'Optional'))}</div></section>`;
}
function notesCard() {
  const d = ED.draft;
  return `<section class="cfcard"><header class="cfcard__h"><b>Notes</b></header><div class="cfpad cfnotes">${fieldRow('Kitchen Note', area('ednote', d.note, 'ED.draft.note=this.value', 'Optional'))}${fieldRow('Site Note', area('edsite', d.siteNote, 'ED.draft.siteNote=this.value', 'Optional'))}${fieldRow('Remark', area('edremark', d.remark, 'ED.draft.remark=this.value', 'Optional'))}</div></section>`;
}

/* ---------- the edit page (live's drawer): the dates, group and amounts mode · the feeding time bands · the notes ---------- */
function editBody() { return `${setupCard()}${feedingCard()}${notesCard()}`; }
function edDeleteOverride() { askDeactivate(ED.planId, 'ED=null;FLOW=null;drawFlow();'); }

/* ---------- the item screen (live ItemSheet), as the design system's full form screen (a long form is not a bottom sheet):
   Add / Edit Item · Mix · Recipe. Cards: the food (Picker field → its chooser, a bottom sheet of fixed height) with Prep | Cut ·
   Alternatives (inline Add button) · Feeding Days · Notes. Amounts are typed in the table, as live. ---------- */
const FOOD_KINDS = [['item', 'Item'], ['mix', 'Mix'], ['recipe', 'Recipe']];
const kindOfFood = x => x.mix ? (x.kind || 'mix') : 'item';
const usedInDiets = id => D.plans.filter(p => isLive(p) && !p.shareOf && p.feeds.some(f => f.items.some(l => l.item === id))).length;
const mixLine = x => x.kind === 'recipe' ? x.mix.map(m => item(m.item).name).join(', ') : x.mix.map(m => `${item(m.item).name} ${m.pct}%`).join(' · ');
const NOUN = { item: 'Item', mix: 'Mix', recipe: 'Recipe' };
let IT = null;
function openAdd(fi, kind) {
  /* owner, 2 Dec 2026: "once I select it changes to full page — simplify": adding is the chooser alone. Tick one or more foods,
     Add N Items puts them in the band (every day, no prep or cut yet); the amounts are typed in the table, and a tap on a row opens
     its details. */
  IT = { screen: false, multi: true, fi, li: null, kind, sel: [], line: newLine(), alts: [], q: '', cat: 'all', err: '' };
  openSheet(itemChooser);
}
function openLine(fi, li) {
  const f = ED.draft.feeds[fi], l = f.items[li], it = item(l.item);
  IT = { screen: true, multi: false, fi, li, kind: it ? kindOfFood(it) : 'item', line: clone(l), alts: altsOf(f, l).map(a => ({ ...clone(a), noteOn: !!a.note })), q: '', cat: 'all', err: '', tried: false, noteOn: !!l.note };
  IT.orig = JSON.stringify([IT.line, IT.alts]);
  drawFlow();
}
const itDirty = () => IT && JSON.stringify([IT.line, IT.alts]) !== IT.orig;
function itBack() { IT = null; closeSheet(); drawFlow(); }
function itClose() { if (itDirty()) confirmBox({ icon: 'warning', tone: 'warn', title: 'Discard the Changes to This Item?', body: '', ok: 'Discard', danger: true, js: 'itBack()' }); else itBack(); }
/* the chooser: search, the category chips, option rows with a radio; items by item type, mixes and recipes by category, most used first */
function itChoose() { IT.q = ''; IT.cat = 'all'; IT.multi = false; openSheet(itemChooser); }
function itemChooser() {
  if (!IT) return null;
  const q = IT.q.trim().toLowerCase(), k = IT.kind, noun = NOUN[k];
  const ofKind = D.items.filter(x => kindOfFood(x) === k), use = Object.fromEntries(ofKind.map(x => [x.id, x.mix ? usedInDiets(x.id) : 0]));
  const cats = k === 'item' ? ITEM_CATS.map(c => c[0]).filter(c => ofKind.some(x => x.cat === c))
    : [...new Set(ofKind.map(x => x.cat))].sort((a, b) => ofKind.filter(x => x.cat === b).reduce((s, x) => s + use[x.id], 0) - ofKind.filter(x => x.cat === a).reduce((s, x) => s + use[x.id], 0) || a.localeCompare(b));
  if (IT.cat !== 'all' && !cats.includes(IT.cat)) IT.cat = 'all';
  const shown = ofKind.filter(x => (IT.cat === 'all' || x.cat === IT.cat) && (!q || x.name.toLowerCase().includes(q) || (x.mix && x.mix.some(m => item(m.item).name.toLowerCase().includes(q)))));
  const altIds = IT.alts.map(a => a.item);
  const opt = x => { const sub = x.mix ? `${mixLine(x)} · ${plural(use[x.id], 'diet')}` : '';
    if (IT.multi) { const on = IT.sel.includes(x.id);
      return `<button class="az-option itopt" role="checkbox" aria-checked="${on}" onclick="itTick(${x.id})">${I(on ? 'check_box' : 'check_box_outline_blank', 24, on)}<span class="az-pickrow__t"><b>${esc(x.name)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</span></button>`; }
    const on = x.id === IT.line.item, taken = altIds.includes(x.id);
    return `<button class="az-option" role="radio" aria-checked="${on}"${taken ? ' disabled' : ''} onclick="itPickGo(${x.id})"><span class="az-pickrow__t"><b>${esc(x.name)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</span>${I(on ? 'radio_button_checked' : 'radio_button_unchecked', 24, on)}</button>`; };
  /* one list in a stable order, no group headings (owner, 2 Dec 2026: "Fruit — remove the label"); items two per line (design system
     Checkbox, tablet), mixes and recipes one per line with their make-up */
  const order = k === 'item' ? ITEM_CATS.flatMap(([, t]) => Object.keys(t)) : cats;
  const list = shown.slice().sort((a, b) => k === 'item' ? order.indexOf(a.type) - order.indexOf(b.type) || a.name.localeCompare(b.name) : order.indexOf(a.cat) - order.indexOf(b.cat) || use[b.id] - use[a.id] || a.name.localeCompare(b.name));
  const body = list.length ? `<div class="optgrid${k === 'item' ? ' optgrid--2' : ''}">${list.map(opt).join('')}</div>` : '';
  const chips = `<div class="chiprow">${[['all', k === 'item' ? 'All' : `All ${noun === 'Mix' ? 'Mixes' : 'Recipes'}`, ofKind.length], ...cats.map(c => [c, c, ofKind.filter(x => x.cat === c).length])].map(([v, l, n]) => `<button class="az-chip" aria-selected="${IT.cat === v}" onclick="IT.cat=${attr(v)};drawSheet()">${esc(l)}<small>${n}</small></button>`).join('')}</div>`;
  const n = IT.multi ? IT.sel.length : 0, plN = noun === 'Mix' ? 'Mixes' : `${noun}s`;
  /* Diet Masters (owner, 5 Dec 2026): for the Dietitian and the Head Nutritionist, a Create row on top — Create "…" when the search finds no food by
     that name, else New Item · Mix · Recipe; it opens the Diet Masters add page and comes back here with the food ticked (v-masters.js) */
  const typed = IT.q.trim(), known = typed && D.items.some(x => x.name.trim().toLowerCase() === typed.toLowerCase());
  const make = can('masters') ? `<div class="dmcreate-w"><button class="az-option dmcreate" onclick="dmFromChooser()"><span class="davatar davatar--s">${I('add', 20)}</span><span class="az-pickrow__t"><b>${typed && !known ? `Create “${esc(typed)}”` : `New ${noun}`}</b></span>${I('chevron_right', 24)}</button></div>` : '';
  return { title: IT.multi ? `Add ${noun === 'Item' ? 'Items' : plN}` : `Diet ${noun}`, fixed: true, close: IT.multi ? 'IT=null;closeSheet()' : undefined,
    top: `<div class="sh__tools">${searchBox('itemq', IT.q, k === 'item' ? 'Search or Create Item' : `Search by ${noun.toLowerCase()} name or item…`, 'IT.q=this.value;drawSheet()')}${chips}</div>`,
    body: make + (body || empty1(k === 'item' ? `No item matches “${esc(IT.q)}”` : `No ${noun === 'Mix' ? 'mixes' : 'recipes'} match “${esc(IT.q)}”`, '', 'seal')),
    foot: IT.multi ? `<button class="az-btn"${n ? '' : ' disabled'} onclick="itDetails()">${!n ? `Pick ${noun === 'Item' ? 'Items' : plN}` : `Next · ${plural(n, noun, plN)}`}</button>` : undefined };
}
/* ---------- owner, 2 Dec 2026: "once I select, the item comes into the table; again I have to select it in the table — I don't want that,
   the user doesn't know". Picked on 3 Dec 2026: A · Details before adding — Next turns the ticked foods into one short form in the same
   sheet (Daily Amount, Prep, Cut and the Feeding Days, Mon–Sun, for each), then Add puts them in the band complete; alternatives, other
   cadences (every few days, monthly) and notes stay on the row. Owner, 3 Dec: "where is Days Selection?" — the days are the item sheet's
   seven day buttons with All · Weekdays · Weekend, not a three-way choice ---------- */
function itDetails() {
  IT.det = IT.det || {};
  IT.sel.forEach(id => { const it = item(id); if (!IT.det[id]) IT.det[id] = { qty: '', unit: it.unit === 'pcs' ? 'pcs' : it.unit === 'ltr' ? 'ml' : 'g', prep: (it.preps || []).length === 1 ? it.preps[0] : '', cut: '', days: 127, cad: null, alts: [], note: '', noteOn: false }; });
  IT.open = IT.sel[0];
  SHEET.fn = itDetailsView; SHEET.step = null; drawSheet(); const b = $('#ovl .sh__body'); if (b) b.scrollTop = 0;
}
function itDetailsBack() { SHEET.fn = itemChooser; drawSheet(); }
/* owner, 3 Dec 2026: "when I select the Feeding days it closes that and opens Feeding days — same for Daily amount, preparations, cut size;
   if multiple items are there, once I filled an item it has to close, next it can be open" and "have you checked the web: every few
   days, monthly":
   · one food open at a time (an accordion): the rest are one line each — its amount, prep, cut and days, or what is missing; Next · <food>
     closes it and opens the next; a tap on a line opens that food;
   · nothing opens a step over the form: the unit is a small switch by the amount, Prep and Cut are chips, Feeding Days is the web's
     Weekly | Every few days | Monthly with the days, "Every n days · Starting", or the day of the month under it.
   Then: "give a dropdown for Prep & Cut, it's getting more space; remove Next: …" — Prep, Cut and the unit are dropdowns whose list opens
   at the field (popSel), Daily Amount · Prep · Cut on one line, no next-feeds line */
function itdErr(id) {
  const dt = IT.det[id], c = dt.cad, noun = NOUN[IT.kind].toLowerCase();
  if (!c && !dt.days) return 'Pick at least one feeding day.';
  if (c && c.kind === 'every' && (!Number.isInteger(+c.n) || c.n < 1 || c.n > 365)) return 'Every how many days? (1 to 365)';
  if (c && c.kind === 'every' && !c.anchor) return 'Pick the first feeding date.';
  if (c && c.kind === 'monthly' && !c.day) return 'Pick the day of the month.';
  if ((dt.alts || []).some(a => !a.item)) return `Pick the alternative ${noun}.`;
  return '';
}
const itdLine = (id) => { const it = item(id), dt = IT.det[id], n = (dt.alts || []).filter(a => a.item).length;
  return [dt.qty !== '' && +dt.qty ? `${dt.qty} ${dt.unit}` : 'No amount yet', !it.mix && dt.prep, !it.mix && dt.cut, daysText(dt), n && plural(n, 'alternative'), dt.note && dt.note.trim() && 'Note'].filter(Boolean).join(' · '); };
function itdOpen(id) { itdMove(IT.open === id ? null : id); }
function itdNext(id) {
  if (itdErr(id)) { IT.tried = true; drawSheet(); return; }
  const next = IT.sel[IT.sel.indexOf(id) + 1];
  IT.tried = false; itdMove(next == null ? null : next);
}
/* the filled food folds to its line while the next one unfolds under it (owner, 3 Dec 2026: "once I filled, Next moving has to
   have a proper animation"). Each card's height eases from what it was to what it is now, so the cards below slide with it; the
   opened card's fields fade in, one after another; then the opened card scrolls into view. Reduced motion: no animation. */
function itdMove(to) {
  const was = new Map(); document.querySelectorAll('#ovl .itds > [data-itd]').forEach(c => was.set(c.dataset.itd, c.offsetHeight));
  IT.open = to; drawSheet();
  const show = () => { const c = to != null && $(`#ovl .itd--open[data-itd="${to}"]`); if (c) c.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); };
  if (calm() || !was.size) { show(); return; }
  const ease = 'cubic-bezier(.2,.8,.2,1)', T = 360;
  document.querySelectorAll('#ovl .itds > [data-itd]').forEach(c => {
    const h0 = was.get(c.dataset.itd), h1 = c.offsetHeight; if (h0 == null || Math.abs(h0 - h1) < 2) return;
    /* a folding card keeps its line where it will rest (top), so nothing jumps when the animation ends */
    const top = c.getBoundingClientRect().top + c.clientTop + parseFloat(getComputedStyle(c).paddingTop);
    const pins = c.classList.contains('itd--closed') ? [...c.children].map(k => [k, k.getBoundingClientRect().top - top]) : [];
    if (pins.length) { c.style.alignItems = 'flex-start'; pins.forEach(([k, t]) => { k.style.marginTop = t + 'px'; }); }
    c.style.overflow = 'hidden';
    const a = c.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: T, easing: ease });
    a.onfinish = a.oncancel = () => { c.style.overflow = ''; c.style.alignItems = ''; pins.forEach(([k]) => { k.style.marginTop = ''; }); };
  });
  const o = to != null && $(`#ovl .itd--open[data-itd="${to}"]`);
  if (o) [...o.children].slice(1).forEach((k, i) => k.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: 100 + i * 40, easing: 'ease-out', fill: 'backwards' }));
  setTimeout(show, T);
}
function itdCad(id, k) {
  const dt = IT.det[id];
  if (k === 'weekly') { dt.days = dt.keepDays || dt.days || 127; dt.cad = null; }
  else { if (!dt.cad) dt.keepDays = dt.days; dt.cad = k === 'every' ? { kind: 'every', n: 3, anchor: TODAY } : { kind: 'monthly', day: 1 }; }
  drawSheet();
}
const itdAmount = (id, key, o, units) => `<div class="az-input cfqty"><input id="${id}" inputmode="decimal" value="${o.qty || ''}" placeholder="0" oninput="this.value=num(this.value);${key}.qty=this.value">${popUnit(id + 'u', o.unit, units, `${key}.unit=$K;drawSheet()`)}</div>`;
/* Feeding Days (owner, 3 Dec 2026, mockup B): one page-colour panel; "Feeding Days" and the Weekly | Every few days | Monthly
   switch on one line (the switch on a white track); the week as seven white tiles, teal when fed; no Every day / Weekdays /
   Weekend links ("remove"). Used by Add Items and by the food's own Add / Edit screen. */
function feedDays(o, k, cadJs, redraw, ids, dmin = '') {
  const c = o.cad, cad = c ? (c.kind === 'every' ? 'every' : 'monthly') : 'weekly';
  let body;
  if (cad === 'weekly') body = `<div class="fdays__d" role="group" aria-label="Days">${DAYS.map((x, d) => `<button class="fdays__day" aria-pressed="${!!(o.days & (1 << d))}" onclick="${k}.days^=${1 << d};${redraw}">${x}</button>`).join('')}</div>`;
  else if (cad === 'every') body = `<div class="itd__pair">${fieldRow('Every', `<div class="az-input cfqty"><input id="${ids.n}" inputmode="numeric" value="${c.n ?? ''}" placeholder="3" oninput="this.value=this.value.replace(/\\D/g,'');${k}.cad.n=this.value===''?null:+this.value"><span class="az-unit az-unit--fixed">days</span></div>`)}${fieldRow('Starting', dfield(ids.st, c.anchor, `${k}.cad.anchor=this.value;${redraw}`, { min: dmin }))}</div>`;
  else body = `<div class="itd__pair">${fieldRow('Day of the month', `<div class="itd__amt"><div class="az-input cfqty"><input id="${ids.md}" inputmode="numeric" value="${c.day > 0 ? c.day : ''}" placeholder="1" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,2);${k}.cad.day=this.value===''?null:Math.min(28,Math.max(1,+this.value))"></div><button class="fdays__day fdays__last" aria-pressed="${c.day === -1}" onclick="${k}.cad.day=${c.day === -1 ? 1 : -1};${redraw}">Last day</button></div>`)}</div>`;
  return `<div class="fdays"><div class="fdays__h"><span class="fdays__t">Feeding Days</span>${seg([['weekly', 'Weekly'], ['every', 'Every few days'], ['monthly', 'Monthly']], cad, cadJs, 'fdays__seg')}</div>${body}</div>`;
}
const itdDaysBlock = id => feedDays(IT.det[id], `IT.det[${id}]`, `itdCad(${id},'$K')`, 'drawSheet()', { n: `itdn_${id}`, st: `itdst_${id}`, md: `itdmd_${id}` }, TODAY);
function itDetailsView() {
  if (!IT) return null;
  const noun = NOUN[IT.kind], plN = noun === 'Mix' ? 'Mixes' : `${noun}s`, n = IT.sel.length;
  const rows = IT.sel.map((id, i) => { const it = item(id), dt = IT.det[id], k = `IT.det[${id}]`, err = itdErr(id), open = IT.open === id;
    const title = `<b>${esc(it.name)}</b>${mixTag(it)}`;
    if (!open) return `<button class="itd itd--closed" data-itd="${id}" onclick="itdOpen(${id})"><span class="itd__st${err ? ' itd__st--bad' : ''}">${I(err ? 'error' : 'check_circle', 22)}</span><span class="itd__sum">${title}<span class="${err ? 'itd__bad' : ''}">${esc(err || itdLine(id))}</span></span>${I('expand_more', 24)}</button>`;
    const noteOn = dt.noteOn || !!dt.note, units = it.mix ? [dt.unit] : UNIT_OPTS(it), prepOpts = it.mix ? [] : [...new Set([...(it.preps || []), ...PREPS])];
    const acts = `<span class="itd__acts"><button class="linkbtn" onclick="itdAlt(${id})">${I('add', 18)}Alternative</button>${noteOn ? '' : `<button class="linkbtn" onclick="${k}.noteOn=true;drawSheet();setTimeout(()=>{const x=document.getElementById('itdn${id}');if(x)x.focus()},60)">${I('add', 18)}Note</button>`}</span>`;
    /* owner, 3 Dec 2026: "give a dropdown for Prep & Cut, now it's getting more space": Daily Amount · Prep · Cut on one line */
    const fields = `${fieldRow('Daily Amount', itdAmount(`itdq${id}`, k, dt, units))}${it.mix ? '' : fieldRow('Prep', popSel(`itdp${id}`, [['', 'None'], ...prepOpts.map(x => [x, x])], dt.prep, `${k}.prep=$K;drawSheet()`)) + fieldRow(dt.unit === 'pcs' ? 'Cut <span class="az-req">*</span>' : 'Cut', popSel(`itdc${id}`, [['', 'None'], ...CUTS.map(x => [x, x])], dt.cut, `${k}.cut=$K;drawSheet()`))}`;
    const nextId = IT.sel[i + 1], last = nextId == null;
    return `<div class="itd itd--open" data-itd="${id}"><div class="itd__h"><span class="itd__name"><span class="itd__nm">${title}</span><small>${esc(it.mix ? mixLine(it) : foodDetail(it))}</small></span><span class="grow"></span>${acts}${iconBtn('close', `Remove ${esc(it.name)}`, `IT.sel=IT.sel.filter(x=>x!==${id});if(IT.open===${id})IT.open=IT.sel[0];IT.sel.length?drawSheet():itDetailsBack()`)}</div>
      <div class="itd__f${it.mix ? ' itd__f--mix' : ''}">${fields}</div>${itdDaysBlock(id)}
      ${itdMore(id, it, noun)}
      ${IT.tried && err ? `<span class="ferr">${I('error', 20)}<span>${esc(err)}</span></span>` : ''}
      ${n > 1 ? `<div class="itd__foot"><button class="az-btn az-btn--compact${last ? ' az-btn--outline' : ''}" onclick="itdNext(${id})">${last ? 'Done' : `Next · ${esc(item(nextId).name)}`}${last ? '' : I('arrow_forward', 20)}</button></div>` : ''}</div>`; }).join('');
  const bad = IT.sel.some(id => itdErr(id));
  return { title: `Add ${plural(n, noun, plN)}`, fixed: true, close: 'IT=null;closeSheet()',
    body: `<div class="itds">${rows}</div>`,
    foot: `<button class="az-btn az-btn--outline az-btn--approve" onclick="itDetailsBack()">${I(BACK(), 20)}Back</button><button class="az-btn az-btn--approve"${bad ? ' disabled' : ''} onclick="itAddPicked()">Add ${plural(n, noun, plN)}</button>` };
}
/* each food's alternatives ("or" another food of the same kind: its amount, prep and cut, inline like the food's) and its note */
function itdMore(id, it, noun) {
  const dt = IT.det[id], k = `IT.det[${id}]`, noteOn = dt.noteOn || !!dt.note;
  const pool = a => D.items.filter(x => kindOfFood(x) === IT.kind && x.id !== id && (x.id === a.item || !dt.alts.some(b => b.item === x.id)));
  const alts = dt.alts.map((a, ai) => { const ai2 = a.item ? item(a.item) : null, uo = ai2 && !ai2.mix ? UNIT_OPTS(ai2) : [a.unit], ak = `${k}.alts[${ai}]`;
    const prepOpts = ai2 && !ai2.mix ? [...new Set([...(ai2.preps || []), ...PREPS])] : [];
    return `<div class="itd__alt"><div class="itd__af">${fieldRow(`Or ${noun} ${ai + 1} <span class="az-req">*</span>`, sel(`itda${id}_${ai}`, pool(a).map(x => [x.id, x.name]), a.item, `itdAltSet(${id},${ai},+this.value)`, `Select an Alternative ${noun}`))}
        ${fieldRow('Daily Amount', itdAmount(`itdaq${id}_${ai}`, ak, a, uo))}${ai2 && !ai2.mix ? fieldRow('Prep', popSel(`itdap${id}_${ai}`, [['', 'None'], ...prepOpts.map(x => [x, x])], a.prep, `${ak}.prep=$K;drawSheet()`)) + fieldRow('Cut', popSel(`itdac${id}_${ai}`, [['', 'None'], ...CUTS.map(x => [x, x])], a.cut, `${ak}.cut=$K;drawSheet()`)) : ''}${iconBtn('close', `Remove Alternative ${ai + 1}`, `${k}.alts.splice(${ai},1);drawSheet()`, ' data-altx')}</div></div>`; }).join('');
  const note = noteOn ? fieldRow('Note', `<textarea class="az-input az-textarea fin cfnote" rows="2" id="itdn${id}" placeholder="Note for ${esc(it.name)}" oninput="${k}.note=this.value">${esc(dt.note || '')}</textarea>`) : '';
  return `${alts ? `<div class="itd__alts">${alts}</div>` : ''}${note}`;
}
function itdAlt(id) { const dt = IT.det[id]; dt.alts.push({ item: null, qty: dt.qty, unit: dt.unit, prep: '', cut: '' }); drawSheet(); }
function itdAltSet(id, ai, itemId) { const a = IT.det[id].alts[ai], it = item(itemId); a.item = itemId;
  if (!it.mix) { const uo = UNIT_OPTS(it); if (!uo.includes(a.unit)) a.unit = uo[0]; a.prep = (it.preps || []).length === 1 ? it.preps[0] : (it.preps || []).includes(IT.det[id].prep) ? IT.det[id].prep : ''; a.cut = IT.det[id].cut || ''; }
  drawSheet(); }
function itTick(id) { IT.sel = IT.sel.includes(id) ? IT.sel.filter(x => x !== id) : [...IT.sel, id]; drawSheet(); }
/* the ticked foods join the band in the order they were ticked; the first new amount takes the focus */
function itAddPicked() {
  const f = ED.draft.feeds[IT.fi], fi = IT.fi, at = f.items.length, d = ED.draft, det = IT.det || {}, added = [];
  IT.sel.forEach(id => { const it = item(id), dt = det[id], l = { ...newLine(), item: id, unit: it.unit === 'pcs' ? 'pcs' : it.unit === 'ltr' ? 'ml' : 'g' };
    if (dt) Object.assign(l, { qty: +dt.qty || 0, unit: dt.unit, prep: dt.prep, cut: dt.cut, days: dt.cad ? (dt.keepDays || 127) : dt.days, note: (dt.note || '').trim(), ...(dt.cad ? { cad: clone(dt.cad) } : {}) });
    /* its alternatives join as one choice group ("or"), on the same days */
    const alts = dt ? (dt.alts || []).filter(a => a.item) : [];
    const group = [l, ...alts.map(a => ({ ...newLine(), item: a.item, qty: +a.qty || 0, unit: a.unit, prep: a.prep || '', cut: a.cut || '', days: l.days, ...(l.cad ? { cad: clone(l.cad) } : {}) }))];
    if (alts.length) { const key = 'g' + Date.now().toString(36) + id; group.forEach(g => { g.alt = key; }); }
    group.forEach(g => { if (d.qmode === 'sex') { g.qf = null; g.qm = null; } if (d.qmode === 'age' || d.qmode === 'weight') g.bq = d.bands.map(() => null); });
    f.items.push(...group); added.push(l); });
  IT = null; closeSheet(); if (ED.err) ED.err = '';
  ED.fresh = `${fi}-${at}`; drawFlow();
  setTimeout(() => { if (!ED) return; ED.fresh = null; const x = document.getElementById(`a${fi}-${at}-0`); if (x && !x.value) x.focus({ preventScroll: false }); }, 380);
}
/* picking: changing the item clears the unit, cut and prep (live) */
function itPickGo(id) {
  const it = item(id), l = IT.line;
  Object.assign(l, { item: id, unit: it.mix ? (it.unit === 'ltr' ? 'ml' : 'g') : it.unit === 'pcs' ? 'pcs' : it.unit === 'ltr' ? 'ml' : 'g', prep: '', cut: '' });
  IT.err = ''; closeSheet(); drawFlow();
}
function itClear() { Object.assign(IT.line, { item: null, prep: '', cut: '' }); drawFlow(); }
const foodDetail = it => it.mix ? `${it.cat} · ${mixLine(it)}` : `${it.type} · ${it.cat}`;
const foodInitials = n => esc(n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase());
/* a quantity with its unit at the right end (design system Text field "with unit choice": the unit opens a short list) */
function qtyField(id, val, js, unit, units, unitJs) {
  const u = units.length > 1 ? (sel(id + 'u', units.map(x => [x, x]), unit, unitJs), `<button type="button" class="az-unit" id="${id}u" data-title="Unit" onclick="pickOpen(event,'${id}u')">${esc(unit)}${I('expand_more', 20)}</button>`) : `<span class="az-unit az-unit--fixed">${esc(unit)}</span>`;
  return `<div class="az-input cfqty"><input id="${id}" inputmode="decimal" value="${val || ''}" placeholder="0" oninput="this.value=num(this.value);${js}">${u}</div>`;
}
function itemScreen() {
  const f = ED.draft.feeds[IT.fi], l = IT.line, it = item(l.item), noun = NOUN[IT.kind], edit = IT.li != null;
  const prepOpts = it && !it.mix ? [...new Set([...(it.preps || []), ...PREPS])] : [];
  const prepCut = (o, key, idp) => `<div class="az-two">${fieldRow('Prep', sel(`${idp}p`, [['', 'None'], ...prepOpts.map(x => [x, x])], o.prep, `${key}.prep=this.value;drawFlow()`, 'Search or Create Prep'))}${fieldRow(o.unit === 'pcs' ? 'Cut <span class="az-req">*</span>' : 'Cut', sel(`${idp}c`, [['', 'None'], ...CUTS.map(x => [x, x])], o.cut, `${key}.cut=this.value;drawFlow()`, 'Search or Create Cut'))}</div>`;
  /* 1 · the food */
  const picked = it ? { thumb: `<span class="pkav">${foodInitials(it.name)}</span>`, name: esc(it.name), detail: esc(foodDetail(it)) } : null;
  const food = (sched) => `<section class="cfcard cfsec">${pickerField(`Diet ${noun} <span class="az-req">*</span>`, picked, 'itChoose()', 'itClear()', `Select a Diet ${noun}`)}${it && !it.mix ? prepCut(l, 'IT.line', 'itp') : ''}${it ? sched : ''}</section>`;
  /* 2 · alternatives (live): "or" an item of the same kind, its Qty and Unit, its own Prep / Cut and note */
  const altPool = D.items.filter(x => kindOfFood(x) === IT.kind && x.id !== l.item);
  const alts = IT.alts.map((a, ai) => { const ai2 = item(a.item), uo = ai2 && !ai2.mix ? UNIT_OPTS(ai2) : [a.unit];
    return `<div class="altblk"><div class="altblk__h"><b>Alternative ${ai + 1}</b>${iconBtn('more_vert', 'Alternative Options', `altMenu(event,${ai})`)}</div>
      <div class="az-two">${fieldRow(`Alternative ${noun}`, sel(`alt${ai}`, altPool.filter(x => x.id === a.item || !IT.alts.some(b => b.item === x.id)).map(x => [x.id, x.name]), a.item, `itAlt(${ai},{item:+this.value});drawFlow()`, `Select an Alternative ${noun}`))}${fieldRow('Qty', qtyField(`altq${ai}`, a.qty, `IT.alts[${ai}].qty=this.value===''?0:+this.value`, a.unit, uo, `IT.alts[${ai}].unit=this.value;drawFlow()`))}</div>
      ${ai2 && !ai2.mix ? prepCut(a, `IT.alts[${ai}]`, `alt${ai}`) : ''}${a.noteOn ? fieldRow('Note', `<textarea class="az-input az-textarea fin cfnote" rows="2" id="altn${ai}" placeholder="Note for ${esc(ai2 ? ai2.name : 'this alternative')}" oninput="IT.alts[${ai}].note=this.value">${esc(a.note || '')}</textarea>`) : ''}</div>`; }).join('');
  const noteOn = IT.noteOn || !!l.note;
  const more = `<section class="cfcard cfsec">${IT.alts.length ? `<h3 class="cfsec__t">Alternatives <small>${IT.alts.length}</small></h3>${alts}` : ''}${noteOn ? fieldRow('Note', `<textarea class="az-input az-textarea fin cfnote" rows="2" id="itnote" placeholder="Optional instructions…" oninput="IT.line.note=this.value">${esc(l.note || '')}</textarea>`) : ''}
    <div class="cfmore"><button class="addb cfaddbtn" onclick="itAltAdd()">${I('add', 20)}Add Alternative</button>${noteOn ? '' : `<button class="addb" onclick="IT.noteOn=true;drawFlow();setTimeout(()=>{const x=document.getElementById('itnote');if(x)x.focus()},60)">${I('add', 20)}Add Note</button>`}</div></section>`;
  /* 3 · feeding days: the same panel as Add Items (owner, 3 Dec 2026) */
  const daySec = feedDays(l, 'IT.line', "itCad('$K')", 'drawFlow()', { n: 'itn', st: 'ita', md: 'itmd' });
  const err = IT.err ? `<span class="ferr">${I('error', 20)}<span>${esc(IT.err)}</span></span>` : '<span class="ferr"></span>';
  return { title: `${edit ? 'Edit' : 'Add'} ${noun}`, sub: esc(`Band ${IT.fi + 1} · ${bandText(f)}`), back: 'itClose()',
    body: `<div class="cfg cfg--item" data-k="item-${IT.fi}-${IT.li}">${food(daySec)}${it ? more : ''}</div>`,
    foot: edit ? `<button class="az-btn az-btn--text az-btn--danger" onclick="itRemove()">${I('delete', 20)}Remove</button>${err}<button class="az-btn az-btn--outline" onclick="itClose()">Cancel</button><button class="az-btn" onclick="itSave()">Save</button>`
      : `${err}<button class="az-btn az-btn--outline" onclick="itClose()">Cancel</button><button class="az-btn" onclick="itSave()">Add to Band</button>` };
}
function itCad(k) {
  const l = IT.line;
  if (k === 'weekly') { l.days = l.keepDays || l.days || 127; delete l.cad; }
  else { if (!l.cad) l.keepDays = l.days; l.cad = k === 'every' ? { kind: 'every', n: 3, anchor: TODAY } : { kind: 'monthly', day: 1 }; }
  drawFlow();
}
/* "Next: Wed, 2 Dec · Thu, 3 Dec · Fri, 4 Dec" (live), or why there is none */
function nextFeeds(l) {
  if (!l.cad && !l.days) return 'No feeding day picked';
  if (l.cad && l.cad.kind === 'every' && (!l.cad.n || !l.cad.anchor)) return 'Fill in to see the next feeding days';
  const out = []; let d = TODAY;
  for (let i = 0; i < 400 && out.length < 3; i++, d = addDays(d, 1)) { const dow = (new Date(d + 'T12:00').getDay() + 6) % 7 + 1; if (l.cad && l.cad.kind === 'every' && d < l.cad.anchor) continue; if (fedOn(l, dow, d)) out.push(new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/^(\w{3}) /, '$1, ')); }
  return `Next: ${out.join(' · ')}`;
}
function itNext() { const x = document.getElementById('itnext'); if (x) x.textContent = nextFeeds(IT.line); }
function itAltAdd() { const l = IT.line; IT.alts.push({ ...newLine(), qty: l.qty || 0, unit: l.unit, note: '', noteOn: false }); drawFlow(); }
function itAlt(ai, o) {
  const a = IT.alts[ai]; Object.assign(a, o);
  if (o.item) { const it = item(o.item), p = item(IT.line.item); if (!it.mix) { const uo = UNIT_OPTS(it); if (!uo.includes(a.unit)) a.unit = uo[0];
    a.prep = (it.preps || []).length === 1 ? it.preps[0] : (it.preps || []).includes(IT.line.prep) ? IT.line.prep : ''; a.cut = IT.line.cut && p && !p.mix ? IT.line.cut : ''; } }
}
function altMenu(ev, ai) { const a = IT.alts[ai]; openMenu(ev, [{ label: a.noteOn ? 'Edit Note' : 'Add Note', icon: 'sticky_note_2', js: `IT.alts[${ai}].noteOn=true;drawFlow()` }, { label: 'Remove', icon: 'delete', danger: true, js: `IT.alts.splice(${ai},1);drawFlow()` }]); }
/* validateItemDraft (live) */
function itErrors() {
  const l = IT.line, noun = IT.kind === 'item' ? 'item' : IT.kind;
  if (!l.item) return `Pick a diet ${noun}.`;
  if (!l.cad && !l.days) return 'Pick at least one day for this item.';
  if (l.cad && l.cad.kind === 'every' && (!l.cad.n || l.cad.n < 1 || l.cad.n > 365 || !l.cad.anchor)) return 'Complete the cadence: interval and first feed date.';
  if (l.cad && l.cad.kind === 'monthly' && !l.cad.day) return 'Complete the cadence: pick the day of the month.';
  const alts = IT.alts.filter(a => a.item);
  if (alts.some(a => a.item === l.item)) return 'The main selection cannot also be its own alternative.';
  if (new Set(alts.map(a => a.item)).size !== alts.length) return 'Choose each alternative only once.';
  if (alts.some(a => !(a.qty > 0))) return 'Enter a quantity greater than zero for each alternative.';
  return '';
}
/* saving: the line and its alternatives become one choice group (the primary first; alternatives copy its schedule) */
function itSave() {
  const e = itErrors(); if (e) { IT.err = e; IT.tried = true; drawFlow(); return; }
  const f = ED.draft.feeds[IT.fi], l = IT.line, alts = IT.alts.filter(a => a.item);
  delete l.keepDays; const key = alts.length ? (l.alt || 'g' + Date.now().toString(36)) : '';
  const group = [{ ...l, alt: key }, ...alts.map(a => ({ item: a.item, qty: a.qty, unit: a.unit, prep: a.prep || '', cut: a.cut || '', days: l.days, ...(l.cad ? { cad: clone(l.cad) } : {}), alt: key, note: a.noteOn ? (a.note || '') : '' }))];
  if (ED.draft.qmode === 'sex') group.forEach((g, i) => { if (i) { g.qf = null; g.qm = null; } else { g.qf = g.qf ?? null; g.qm = g.qm ?? null; } });
  if (ED.draft.qmode === 'age' || ED.draft.qmode === 'weight') group.forEach((g, i) => { g.bq = i ? ED.draft.bands.map(() => null) : (g.bq || ED.draft.bands.map(() => null)); });
  let at;
  if (IT.li == null) { at = f.items.length; f.items.push(...group); }
  else { const old = f.items[IT.li]; at = f.items.indexOf(old); f.items = f.items.filter(x => x !== old && !(old.alt && x.alt === old.alt)); f.items.splice(at, 0, ...group); }
  const isNew = IT.li == null, fi = ED.draft.feeds.indexOf(f); IT = null; ED.fresh = `${fi}-${at}`; if (ED.err) ED.err = '';
  drawFlow();
  setTimeout(() => { if (!ED) return; ED.fresh = null; if (isNew) { const x = document.getElementById(`a${fi}-${at}-0`); if (x) x.focus({ preventScroll: false }); } }, 380);
}
function itRemove() { confirmBox({ icon: 'delete', tone: 'err', title: 'Remove This Item From the Band?', body: '', ok: 'Remove', danger: true, js: 'itRemoveGo()' }); }
function itRemoveGo() { const f = ED.draft.feeds[IT.fi], old = f.items[IT.li]; f.items = f.items.filter(x => x !== old && !(old.alt && x.alt === old.alt)); IT = null; drawFlow(); }

/* ---------- checks (live): the step checks, validateBandsContent, the group range, the reason ---------- */
function contentErrors(d) {
  const out = [], seen = new Map();
  d.feeds.forEach((f, i) => {
    const n = i + 1, lines = groupLines(f).filter(({ l }) => l.item || !l.alt);
    if (!f.items.length) out.push(`Band ${n}: add at least one item`);
    lines.forEach(({ l }, m) => { const row = `Item ${m + 1}${l.item ? ` (${item(l.item).name})` : ''}`;
      if (!l.item) out.push(`Band ${n} · ${row}: pick a diet item, mix, or recipe.`);
      else if (!(l.qty > 0)) out.push(`Band ${n} · ${row}: qty must be > 0`);
      if (l.cad && l.cad.kind === 'every' && (!Number.isInteger(+l.cad.n) || l.cad.n < 1 || l.cad.n > 365)) out.push(`Band ${n} · ${row}: cadence interval must be a whole number of days (1–365)`);
      if (l.cad && l.cad.kind === 'every' && !l.cad.anchor) out.push(`Band ${n} · ${row}: pick the first feed date for the every-N-days cadence`);
      if (l.cad && l.cad.kind === 'monthly' && !l.cad.day) out.push(`Band ${n} · ${row}: pick a day of the month (1–28 or last day)`); });
    const k = bandKey(f); if (seen.has(k)) out.push(`Band ${n} (${bandText(f)}) is already used. Each time band can only be added once — put its items in the existing band instead.`); seen.set(k, n);
  });
  const be = bandsError(d); if (be) out.push(be);
  return out;
}
function stepErrors(i) {
  const d = ED.draft, k = ED.kind, out = [];
  if (i === 0) {
    if ((k === 'seasonal' || k === 'timebound') && (!d.from || !d.to)) out.push('Pick the dates.');
    if (k === 'timebound' && d.from && d.to && d.from > d.to) out.push('Valid from must not be after Valid to');
    const c = seasonalClash(); if (c) out.push(`Dates overlap with ${dname(c)}.`);
    if (d.target) { const g = groupError(d.target); if (g) out.push(g); }
  }
  if (ED.start === 'adopt') { if (i === 1 && !ED.adPlan) out.push('Pick a diet.'); return out; }
  if (i === 1 && !d.feeds.some(f => f.items.some(l => l.item))) out.push('Add an item.');
  if (i === 2) { out.push(...contentErrors(d)); if (reasonNeeded() && !d.reason) out.push('Pick a reason.'); }
  return out;
}
function edNext() {
  const e = stepErrors(ED.step); if (e.length) { ED.tried = true; ED.err = e[0]; drawFlow(); return; }
  edGo(ED.step + 1);
}
/* the server's rules at Create (diet-plans.service create()): duplicates, base first, overlaps, a dated diet the same as the base */
function serverErrors(d) {
  const r = checkNew({ ...d, id: -1 }); if (r) return r;
  if (ED.mode !== 'base' && (d.from || d.to)) { const b = livePlansOf(d.sp).find(isBase), sig = p => JSON.stringify(owner(p).feeds.map(f => [bandKey(f), f.items.map(l => [l.item, l.qty, l.unit])]));
    if (b && sig(b) === JSON.stringify(d.feeds.map(f => [bandKey(f), f.items.map(l => [l.item, l.qty, l.unit])]))) return `This diet has the same items and quantities as the base diet (${dname(b)}). A seasonal or time-bound diet must differ from the base diet — change its items or quantities.`; }
  return '';
}
/* Adopt: the new sharing slot as it will be saved, for live's checks (duplicates, age or weight groups — not both, group overlaps) */
function adoptDraft() {
  const d = ED.draft, k = ED.kind, dated = k === 'seasonal' || k === 'timebound';
  return { ...d, id: -1, shareOf: ED.adPlan, from: dated ? d.from : null, to: dated ? d.to : null, rec: k === 'seasonal', target: d.target ? clone(d.target) : null, sex: null };
}
function edCreate() {
  if (!can('write')) { ED.err = 'You can’t create diets.'; drawFlow(); return; }
  if (ED.start === 'adopt') { const e = [...stepErrors(0), ...stepErrors(1)]; if (e.length) { ED.err = e[0]; drawFlow(); return; }
    const se = checkNew(adoptDraft()); if (se) { ED.err = se; drawFlow(); return; }
    return activationDialog(edAdoptGo, { end: ED.draft.rec ? null : ED.draft.to }); }
  for (let i = 0; i < STEPS.length; i++) { const e = stepErrors(i); if (e.length) { ED.tried = true; ED.err = e[0]; if (i !== ED.step) { ED.step = i; ED.seen = Math.max(ED.seen, i); } drawFlow(); return; } }
  const d = ED.draft, se = serverErrors(d); if (se) { ED.err = se; drawFlow(); return; }
  activationDialog(() => { const p = createPlan({ ...cleanDraft(d), activation: ACT.date }); ED = null; FLOW = null; drawFlow(); go(planHref(p)); }, { end: d.rec ? null : d.to });
}
function edAdoptGo() {
  const d = ED.draft, src = plan(ED.adPlan), k = ED.kind;
  const p = adopt(d.sp, src, d.scope, d.ref, { from: k === 'seasonal' || k === 'timebound' ? d.from : null, to: k === 'seasonal' || k === 'timebound' ? d.to : null, rec: k === 'seasonal', activation: ACT.date });
  if (d.target) p.target = clone(d.target);
  p.purpose = d.purpose;   /* the kind picked in Basic Information */
  ED = null; FLOW = null; drawFlow(); go(planHref(p));
}
/* what is saved: the other modes' amounts are cleared; an empty Female / Male / band amount stays blank (= the Daily amount) */
function cleanDraft(d) {
  const c = clone(d);
  c.feeds.forEach(f => { f.items = f.items.filter(l => l.item); f.items.forEach(l => { delete l.keepDays; if (c.qmode !== 'sex') { delete l.qf; delete l.qm; } if (c.qmode !== 'age' && c.qmode !== 'weight') delete l.bq; }); });
  if (c.qmode !== 'age' && c.qmode !== 'weight') { c.bands = []; c.bandUnit = null; }
  ['note', 'siteNote', 'remark'].forEach(k => { c[k] = (c[k] || '').trim(); });
  return c;
}
/* edit: Next → the checks → "Why This Change?" → Save Changes → "When should this diet take effect?" */
function editErrors() {
  const d = ED.draft, out = [];
  if (d.target) { const g = groupError(d.target); if (g) out.push(g); }
  if (d.from && d.to && !d.rec && d.from > d.to) out.push('Valid from must not be after Valid to');
  if (!d.rec && d.from && d.from < TODAY && d.from !== ED.origFrom) out.push('Valid from cannot be in the past');
  if (!d.rec && d.to && d.to < TODAY && d.to !== ED.origTo) out.push('Valid to cannot be in the past');
  const c = seasonalClash(); if (c) out.push(`Dates overlap with ${dname(c)}.`);
  out.push(...contentErrors(d));
  /* live runs the duplicate and age / weight group rules on an update too (BE:1831-1863) */
  if (!out.length) { const se = checkNew({ ...d }, edTarget().id, { edit: true }); if (se) out.push(se); }
  return out;
}
/* the diet an edit saves into: the shared diet (Edit for All) or this one */
const edTarget = () => { const p = plan(ED.planId); return p.shareOf && ED.forAll ? owner(p) : p; };
function edNextEdit() { const e = editErrors(); if (e.length) { ED.tried = true; ED.err = e[0]; drawFlow(); return; } whyDialog(); }
function whyDialog() {
  ED.why = ED.why || { reason: '', remarks: '' };
  openSheet(() => ({ title: 'Why This Change?',
    body: `${fieldRow('Reason <span class="az-req">*</span>', sel('whyr', CHANGE_REASONS.map(r => [r, r]), ED.why.reason, 'ED.why.reason=this.value;drawSheet()', 'Search Reasons'))}${fieldRow('Remarks', area('whym', ED.why.remarks, 'ED.why.remarks=this.value', 'Optional'))}`,
    foot: `<button class="az-btn az-btn--outline az-btn--approve" onclick="closeSheet()">Back</button><button class="az-btn az-btn--approve"${ED.why.reason ? '' : ' disabled'} onclick="edSaveEdit()">Save Changes</button>` }));
}
function edSaveEdit() {
  const d = ED.draft, p = plan(ED.planId), tgt = edTarget();
  if (!canEdit(p)) { closeSheet(); ED.err = 'You can’t edit this diet.'; drawFlow(); return; }   /* the save checks who is saving, not who opened it */
  d.reason = ED.why.reason; d.remarks = (ED.why.remarks || '').trim(); closeSheet();
  /* a change to the dates, the group or the sex can only take effect today (live refuses a scheduled revision that changes them) */
  setTimeout(() => activationDialog(() => { const r = savePlan(p, cleanDraft(d), { forAll: ED.forAll, activation: ACT.date }); if (typeof r === 'string') { ED.err = r; drawFlow(); return; } ED = null; FLOW = null; drawFlow(); go(planHref(p)); },
    { end: d.rec ? null : d.to, pending: tgt.next ? tgt.next.at : null, idLock: identityChanged(tgt, d) }), 240);
}

/* ---------- DietActivationDialog (live): "When should this diet take effect?" — Today | Tomorrow | Pick a date ---------- */
let ACT = null, ACT_LAST = null;
function activationDialog(then, { end = null, pending = null, idLock = false } = {}) {
  const def = ACT_LAST || pending || TODAY;
  ACT = { date: def, pick: def === TODAY ? 'today' : def === addDays(TODAY, 1) ? 'tomorrow' : 'pick', then, end, pending, idLock };
  openSheet(() => {
    const err = !ACT.date ? 'Select a valid activation date.' : ACT.date < TODAY ? 'Activation cannot be before today in the zoo’s timezone.' : ACT.end && ACT.date > ACT.end ? 'Activation cannot be after this diet’s end date.'
      : ACT.idLock && ACT.date > TODAY ? SCHED_ID_MSG : '';
    const day = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(/^(\w{3}) /, '$1, ');
    const opt = (k, l, sub, js) => `<button class="az-option" role="radio" aria-checked="${ACT.pick === k}" onclick="${js}"><span class="az-pickrow__t"><b>${l}</b><span>${sub}</span></span>${I(ACT.pick === k ? 'radio_button_checked' : 'radio_button_unchecked', 24, ACT.pick === k)}</button>`;
    return { title: 'When Should This Diet Take Effect?',
      body: `<div class="optgrid">${opt('today', 'Today', day(TODAY), "ACT.pick='today';ACT.date=TODAY;drawSheet()")}${opt('tomorrow', 'Tomorrow', day(addDays(TODAY, 1)), "ACT.pick='tomorrow';ACT.date=addDays(TODAY,1);drawSheet()")}${opt('pick', 'Pick a Date', ACT.pick === 'pick' ? `${day(ACT.date)}${ACT.pending === ACT.date ? ' · Currently scheduled' : ''}` : 'Any later day', `ACT.pick='pick';ACT.date=ACT.date>addDays(TODAY,1)?ACT.date:addDays(TODAY,2);drawSheet()`)}</div>
        ${ACT.pick === 'pick' ? fieldRow('Date', dfield('actd', ACT.date, 'ACT.date=this.value;drawSheet()', { min: TODAY, max: ACT.end || '' })) : ''}${cfwarn(err)}`,
      foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back to Editing</button><button class="az-btn"${err ? ' disabled' : ''} onclick="ACT_LAST=ACT.date;closeSheet();ACT.then()">Save Diet</button>` };
  });
}

/* ---------- prefill (create only) ---------- */
/* Prefill From Base Diet: the base's bands and items, not its band amounts */
function edPrefillBase() { const b = livePlansOf(ED.draft.sp).find(isBase); if (b) edPrefill(b.id, true); }
function edPrefill(id, fromBase = false) {
  const has = ED.draft.feeds.length > 1 || ED.draft.feeds.some(f => f.items.some(l => l.item));
  if (has) confirmBox({ icon: 'content_paste', tone: 'navy', title: 'Replace the Current Feeding Time Bands?', body: `They will be replaced with ${fromBase ? 'the base diet' : 'the selected diet'}’s.`, ok: 'Replace', js: `edPrefillGo(${id},${fromBase})` });
  else edPrefillGo(id, fromBase);
}
/* Prefill From Diet: bands, items, Daily amounts and line notes; band amounts only when the source has the same mode and the same bands */
function edPrefillGo(id, fromBase) {
  const d = ED.draft, src = owner(plan(id)), same = !fromBase && src.qmode === d.qmode && JSON.stringify(src.bands) === JSON.stringify(d.bands);
  d.feeds = clone(src.feeds);
  d.feeds.forEach(f => f.items.forEach(l => {
    if (d.qmode !== 'sex' || !same) { delete l.qf; delete l.qm; } if (d.qmode === 'sex') { l.qf = same ? l.qf ?? null : null; l.qm = same ? l.qm ?? null : null; }
    if (d.qmode === 'age' || d.qmode === 'weight') { if (!same || !l.bq) l.bq = d.bands.map(() => null); } else delete l.bq;
  }));
  closeSheet(); drawFlow();
  if (!fromBase && d.qmode === 'sex' && !same) toast('Items copied with their Daily amounts. Fill the Female and Male amounts in the table.');
  else if (!fromBase && (d.qmode === 'age' || d.qmode === 'weight') && !same) { const w = d.qmode === 'age' ? 'age group' : 'weight band'; toast(src.qmode === d.qmode ? `Items copied. The source diet's ${w}s differ from this diet's, so fill each ${w} amount in the table.` : `Items copied with their Daily amounts. Fill each ${w}'s amount in the table.`); }
}
/* the picker (live PrefillFromDietDialog): species (class, search) → the species' diets with a preview → Copy This Diet */
const PF = { q: '', cls: 'all', sp: null, plan: null };
/* who certified a diet (live: the certification line; "Certified by …" is what decides whether to copy it) */
function certLine(p) {
  const o = certOwner(p);
  if (o.dietitian) return `<span class="cert1 cert1--ok">${I('verified', 18, true)}Certified by ${esc(user(o.dietitian).name)}${o.dietAt ? ` · ${fmtDate(o.dietAt, false)}` : ''}</span>`;
  if (o.kitchenBy) return `<span class="cert1 cert1--ok">${I('verified', 18, true)}Kitchen confirmed by ${esc(user(o.kitchenBy).name)}</span>`;
  return `<span class="cert1 cert1--no">${I('pending', 18)}Uncertified</span>`;
}
const linesOf = p => owner(p).feeds.reduce((s, f) => s + groupLines(f).length, 0);
function prefillPicker() { PF.q = ''; PF.cls = 'all'; PF.sp = null; PF.plan = null; openSheet(pfView); }
const pfDietsOf = id => D.plans.filter(p => p.sp === id && isLive(p) && !p.shareOf);
/* owner, 2 Dec 2026: "Copy Another Diet — left list, right side preview": one screen, no second step */
function pfView() {
  const body = dietSplit('PF', { exclude: [], near: ED && ED.draft ? sp(ED.draft.sp) : null, redraw: 'drawSheet()' });
  return { title: 'Copy Another Diet', fixed: true, body,
    foot: `<button class="az-btn az-btn--outline az-btn--approve" onclick="closeSheet()">Cancel</button><button class="az-btn az-btn--approve"${PF.plan ? '' : ' disabled'} onclick="edPrefill(PF.plan)">Copy This Diet</button>` };
}

/* ---------- one picker for another species' diet (owner, 2 Dec 2026: "Copy Another Diet — left list, right side preview"; "Adopt Another
   Species' Diet — the Adopt button has to come down, use the proper Search component, page not looking good"). Left: the design system's
   Search and filter row, the class chips, the species as the list's species cards (the picked one has the picked outline). Right: the
   species, its diets as chips, the chosen diet's facts with who certified it, and its table. Used by Copy Another Diet, Adopt Existing,
   Adopt Another Species' Diet and Replace. v = the state's global name; k maps q / cls / sp / plan to its keys. ---------- */
function dietSplit(v, { k = {}, exclude = [], near = null, lockCls = false, mode = null, redraw = 'drawFlow()' } = {}) {
  const st = eval(v), K = { q: 'q', cls: 'cls', sp: 'sp', plan: 'plan', ...k }, set = (key, val) => `${v}.${K[key]}=${val}`;
  const q = (st[K.q] || '').trim().toLowerCase(), cls = st[K.cls] || 'all';
  const all = D.species.filter(s => !exclude.includes(s.id) && pfDietsOf(s.id).length);
  const list = all.filter(s => (lockCls || cls === 'all' || clsKey(s.cls) === cls) && (!q || `${s.name} ${s.sci}`.toLowerCase().includes(q)))
    .sort((a, b) => (near ? rankOf(near, a) - rankOf(near, b) : 0) || a.name.localeCompare(b.name));
  const dietsOf = id => pfDietsOf(id).sort((a, b) => (mode ? (b.qmode === mode) - (a.qmode === mode) : 0) || KIND_ORDER[kindOf(a)] - KIND_ORDER[kindOf(b)]);
  /* the first species is picked at once, so the preview is never empty */
  if (!st[K.sp] && list.length) { st[K.sp] = list[0].id; st[K.plan] = null; }
  const ps = st[K.sp] ? dietsOf(st[K.sp]) : [];
  if (st[K.sp] && (!st[K.plan] || !ps.some(p => p.id === st[K.plan]))) st[K.plan] = (ps.find(isBase) || ps[0] || {}).id || null;
  const cnt = c => all.filter(s => c === 'all' || clsKey(s.cls) === c).length;
  const row = s => { const n = pfDietsOf(s.id).length, on = s.id === st[K.sp];
    return `<button class="row spcard dsp__sp"${on ? ' aria-current="true"' : ''} onclick="${set('sp', s.id)};${set('plan', 'null')};${redraw}">${spThumb(s.id, 'spcard__ph')}<div class="row__t"><b>${esc(s.name)}</b><i>${esc(s.sci)}</i></div><span class="spcard__n"><b>${n}</b><small>${n === 1 ? 'Diet' : 'Diets'}</small></span></button>`; };
  const left = `<div class="dsp__l"><div class="dsp__tools"><div class="az-searchrow">${searchBox(v.toLowerCase() + 'q', st[K.q] || '', 'Search', `${set('q', 'this.value')};${redraw}`)}</div>
      ${lockCls ? '' : `<div class="chiprow">${[['all', 'All'], ['mammalia', 'Mammalia'], ['aves', 'Aves'], ['reptilia', 'Reptilia'], ['other', 'Other']].map(([c, l]) => `<button class="az-chip" aria-selected="${cls === c}" onclick="${set('cls', `'${c}'`)};${redraw}">${l}<small>${cnt(c)}</small></button>`).join('')}</div>`}</div>
    <div class="dsp__list">${list.length ? list.map(row).join('') : empty1(q ? `No species match “${esc(st[K.q])}”` : 'No other species has a diet yet', '', 'seal')}</div></div>`;
  const p = st[K.plan] && plan(st[K.plan]);
  if (!p) return `<div class="dsp">${left}<div class="dsp__r dsp__r--none">${empty1('Pick a species to see its diets', '', 'sloth')}</div></div>`;
  const s = sp(st[K.sp]), o = owner(p);
  const right = `<div class="dsp__r"><div class="dsp__head">${spThumb(s.id)}<div class="row__t"><b>${esc(s.name)}</b><i>${esc(s.sci)}</i></div></div>
    ${ps.length > 1 ? `<div class="chiprow dsp__diets">${ps.map(x => `<button class="az-chip" aria-selected="${x.id === p.id}" onclick="${set('plan', x.id)};${redraw}">${esc(x.name)}${mode && x.qmode === mode ? '<small>Same Mode</small>' : ''}</button>`).join('')}</div>` : ''}
    <div class="dsp__body"><div class="dsp__card"><span class="davatar">${I('restaurant')}</span><div class="dsp__t"><b>${esc(p.name)}</b><span>${KIND_LABEL[kindOf(p)]} · ${LEVEL_NAME[p.scope]}${p.scope !== 'species' ? ` · ${esc(placeName(p.scope, p.ref))}` : ''} · ${plural(o.feeds.length, 'feeding time')} · ${plural(linesOf(p), 'item')}</span>${certLine(p)}</div></div>
      ${mealTable(p, { wide: true })}</div></div>`;
  return `<div class="dsp">${left}${right}</div>`;
}
