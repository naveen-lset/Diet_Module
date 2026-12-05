// js/v-masters.js — Diet Masters: Items · Mixes · Recipes (owner, 5 Dec 2026: "Adding new Item, Mixes, Recipe and I want masters… as simple";
// picked Version A, the Masters page; "Adding Master it has to be a separate page… Need proper flow. Don't add any additional explanation
// sentences. New things have to use proper field components."; "That is called Diet Masters. Yes if Head Nutritionist or Dietitian can access").
// Fields and rules follow the live Kitchen & Diet Masters (antz_kitchen_admin: Masters › Diet Items, Mixes, Recipes, Diet categories, Item types):
//   Item   — Name, Category, Item Type (a category's types), Unit of Measure (kg · g · ltr · ml; pieces are never an item's main unit).
//   Mix    — Name, Mix Category, Unit of Measure (kg · g · ltr · ml); at least two items whose shares make 100% (±0.5, as live).
//   Recipe — Name, Unit of Measure; no category (live files every recipe under Other); at least one ingredient, each an amount per 1 unit of the
//            recipe in its own unit; Instructions optional.
// #/masters lists them (Items | Mixes | Recipes, search, category chips, New); #/masters/new/<kind> and #/masters/edit/<id> are the add page,
// stepped as the create-diet flow (Item: Details · Mix: Details → Items & Shares · Recipe: Details → Ingredients → Instructions). A diet's
// Add Item opens the same page from its Create "…" row and comes back with the food ticked. Only can('masters') (Dietitian, Head
// Nutritionist, Super Admin) sees the page, the Quick Options tile and the Create row.

S.dmTab = 'item'; S.dmQ = ''; S.dmCat = 'all';
let DM = null, DMP = null, DMC = null, DM_BACK = null;
const DM_KIND = { item: ['Item', 'Items', 'nutrition'], mix: ['Mix', 'Mixes', 'blender'], recipe: ['Recipe', 'Recipes', 'soup_kitchen'] };
const DM_UOM = ['kg', 'g', 'ltr', 'ml'];               /* live: units enabled for diet items, weight or volume, never pieces as the main unit */
const DM_ROW_UNITS = ['kg', 'g', 'ltr', 'ml', 'pcs'];  /* a recipe row may be in any unit that converts to its item's */
const DM_STEPS = { item: ['Details'], mix: ['Details', 'Items & Shares'], recipe: ['Details', 'Ingredients', 'Instructions'] };
const dmOf = k => D.items.filter(x => kindOfFood(x) === k);
const dmNew_ = () => { D.mcats = D.mcats || { item: [], mix: [] }; D.mtypes = D.mtypes || {}; };
const dmCats = k => { dmNew_(); return k === 'item' ? [...new Set([...ITEM_CATS.map(c => c[0]), ...dmOf('item').map(x => x.cat).filter(c => c && c !== 'Other'), ...D.mcats.item])]
  : [...new Set([...dmOf(k).map(x => x.cat).filter(Boolean), ...(k === 'mix' ? D.mcats.mix : [])])].sort(); };
const dmTypes = cat => { dmNew_(); const c = ITEM_CATS.find(x => x[0] === cat); return [...new Set([...(c ? Object.keys(c[1]) : []), ...dmOf('item').filter(x => x.cat === cat).map(x => x.type).filter(t => t && t !== 'Other'), ...(D.mtypes[cat] || [])])]; };
const dmSub = x => { const k = kindOfFood(x); return k === 'item' ? [x.type, x.cat, x.unit].filter(Boolean).join(' · ') : k === 'mix' ? mixLine(x) : x.mix.map(m => item(m.item).name).join(', '); };
const dmPl = k => DM_KIND[k][1];
const dmUsed = id => usedInDiets(id);

/* ---------- the draft ---------- */
const dmData = () => DM && JSON.stringify([DM.name, DM.cat, DM.type, DM.unit, DM.parts, DM.method]);
function dmInit(key) {
  const [mode, a] = key.split('/'), x = mode === 'edit' ? item(+a) : null, k = x ? kindOfFood(x) : a;
  DM = { key, kind: k, id: x ? x.id : null, name: x ? x.name : '', cat: x ? (k === 'recipe' ? 'Other' : x.cat || '') : (k === 'recipe' ? 'Other' : ''), type: x ? x.type || '' : '',
    unit: x ? x.unit || 'kg' : 'kg', method: x ? x.method || '' : '',
    parts: x && x.mix ? x.mix.map(m => ({ item: m.item, pct: m.pct, qty: m.qty != null ? m.qty : '', unit: m.unit || 'g' })) : [],
    step: 0, seen: x ? DM_STEPS[k].length - 1 : 0, tried: false };
  DM.orig = dmData();
}
const dmDup = () => { const n = DM.name.trim().toLowerCase(); return n ? D.items.find(x => x.id !== DM.id && x.name.trim().toLowerCase() === n) || null : null; };
const dmTotal = () => Math.round(DM.parts.reduce((s, p) => s + (+p.pct || 0), 0) * 10) / 10;
const dmFull = () => Math.abs(dmTotal() - 100) <= 0.5;   /* live: a mix's shares make 100% within ±0.5 */
/* a step's errors by field (errors only: one line, starting with a verb) */
function dmErr(step) {
  const e = {}, k = DM.kind, d = dmDup();
  if (step === 0) {
    if (!DM.name.trim()) e.name = 'Enter a name'; else if (d) e.name = `Use another name: ${d.name} is already in ${dmPl(kindOfFood(d))}`;
    if (k !== 'recipe' && !DM.cat) e.cat = 'Choose a category';
    if (k === 'item' && DM.cat && !DM.type) e.type = 'Choose an item type';
    if (!DM.unit) e.unit = 'Choose a unit';
  }
  if (step === 1 && k !== 'item') {
    if (k === 'mix' && DM.parts.length < 2) e.parts = 'Add at least two items';
    else if (k === 'recipe' && !DM.parts.length) e.parts = 'Add an ingredient';
    else if (k === 'mix' && !dmFull()) e.parts = 'Make the shares add up to 100%';
    DM.parts.forEach((p, i) => { if (!(+(k === 'mix' ? p.pct : p.qty) > 0)) e['q' + i] = k === 'mix' ? 'Enter a share' : 'Enter an amount'; });
  }
  return e;
}
const dmStepOk = i => !Object.keys(dmErr(i)).length;

/* ---------- fields: the design system's Text Field, Dropdown (a bottom sheet) and the amount field with its unit inside ---------- */
const dmMsg = m => m ? `<span class="dmerr">${esc(m)}</span>` : '';
const dmText = (label, id, val, js, { req = false, err = '', multi = false } = {}) => `<div class="az-field"><label class="az-label" for="${id}">${label}${req ? ' <span class="az-req">*</span>' : ''}</label>${multi
  ? `<textarea class="az-input az-textarea fin dmarea${err ? ' az-input--warn' : ''}" id="${id}" rows="5" oninput="${js}">${esc(val || '')}</textarea>`
  : `<input class="az-input fin${err ? ' az-input--warn' : ''}" id="${id}" value="${esc(val || '')}" oninput="${js}" autocomplete="off">`}${dmMsg(err)}</div>`;
/* Category and Item Type: the Dropdown's sheet, with + New Category / + New Type on top (owner, 5 Dec 2026: "New Category") */
const DMS = {};
function dmDrop(label, id, opts, val, js, { err = '', add = '', off = false } = {}) {
  DMS[id] = { label, opts, js, val, add };
  const btn = off ? `<button type="button" class="az-input az-input--select ddf ddf--ph" id="${id}" disabled><span>Select</span>${I('expand_more', 24)}</button>`
    : `<button type="button" class="az-input az-input--select ddf${val ? '' : ' ddf--ph'}${err ? ' az-input--warn' : ''}" id="${id}" aria-haspopup="dialog" onclick="dmPick('${id}')"><span>${esc(val || 'Select')}</span>${I('expand_more', 24)}</button>`;
  return `<div class="az-field"><span class="az-label">${label} <span class="az-req">*</span></span>${btn}${dmMsg(err)}</div>`;
}
/* the form redraws where it sits: the edit bottom sheet (owner, 5 Dec 2026: "Edit item, mix & recipe has to be a proper bottom sheet") or the add page */
const dmRedraw = () => { if (DM && DM.sheet) drawSheet(); else render(); };
let DMQ = '';
/* inside the edit sheet a picker is a step of the same sheet (no sheet on a sheet) */
function dmPick(id) { DMQ = ''; if (SHEET && DM && DM.sheet) sheetStep(() => dmPickView(id)); else openSheet(() => dmPickView(id)); }
function dmPickView(id) {
  const s = DMS[id]; if (!s) return null;
  const list = s.opts.filter(o => !DMQ || o.toLowerCase().includes(DMQ.toLowerCase()));
  const add = s.add ? `<button class="az-option dmnew" onclick="dmAddOpen('${id}')"><span class="az-pickrow__t"><b>${I('add_circle', 24, true)}New ${s.add}</b></span></button>` : '';
  return { title: esc(s.label), top: s.opts.length > 7 ? `<div class="sh__tools">${searchBox('dmq', DMQ, 'Search', 'DMQ=this.value;drawSheet()')}</div>` : '',
    body: `<div class="optgrid">${add}${list.map(o => `<button class="az-option" role="radio" aria-checked="${o === s.val}" onclick="dmPickSet('${id}',${attr(o)})"><span>${esc(o)}</span>${I(o === s.val ? 'radio_button_checked' : 'radio_button_unchecked', 24, o === s.val)}</button>`).join('')}</div>${list.length ? '' : empty1('Nothing matches', '', 'seal')}` };
}
function dmPickSet(id, v) { const s = DMS[id]; if (DM && DM.sheet) stepBack(); else closeSheet(); if (!s || !DM) return; new Function('v', s.js)(v); dmRedraw(); }
/* + New Category / + New Type: a centred popup with a Name field (no ×, outlined Cancel, no body line); a name already there, in any case, is refused */
function dmAddOpen(id) {
  const s = DMS[id]; if (DM && DM.sheet) stepBack(); else closeSheet();
  DMC = { id, what: s.add, have: s.opts.map(o => o.trim().toLowerCase()), name: '' };
  confirmBox({ icon: 'add_circle', title: `New ${s.add}`, ok: 'Add', need: true, js: 'dmAddGo()',
    field: `<div class="az-field"><label class="az-label" for="dmcn">Name <span class="az-req">*</span></label><input class="az-input fin" id="dmcn" autocomplete="off" oninput="dmAddType(this)"><span class="dmerr" id="dmcn-err"></span></div>` });
}
function dmAddType(el) {
  DMC.name = el.value; const n = el.value.trim().toLowerCase(), dup = !!n && DMC.have.includes(n);
  document.getElementById('cfm-ok').disabled = !n || dup; el.classList.toggle('az-input--warn', dup);
  document.getElementById('dmcn-err').textContent = dup ? `Use another name: ${el.value.trim()} is already there` : '';
}
function dmAddGo() {
  const c = DMC; DMC = null; if (!c || !DM) return; const n = c.name.trim(); if (!n || c.have.includes(n.toLowerCase())) return;
  dmNew_();
  if (c.what === 'Category') { D.mcats[DM.kind === 'mix' ? 'mix' : 'item'].push(n); DM.cat = n; DM.type = ''; }
  else { (D.mtypes[DM.cat] = D.mtypes[DM.cat] || []).push(n); DM.type = n; }
  storeSave(); toast(`${n} added`); dmRedraw();
}
/* an amount with its unit inside the field; a unit with a choice opens the units as a dropdown sheet (the number stays) */
function dmNum(label, id, val, js, unit, { err = '', unitJs = '' } = {}) {
  let u = `<span class="az-unit">${esc(unit)}</span>`;
  if (unitJs) { SELS[id + 'u'] = { opts: DM_ROW_UNITS.map(x => [x, x, false]), js: unitJs, val: unit }; u = `<button type="button" class="az-unit" data-title="Unit" onclick="pickOpen(event,'${id}u')" aria-label="Unit: ${esc(unit)}">${esc(unit)}${I('expand_more', 20)}</button>`; }
  return `<div class="az-field"><label class="az-label" for="${id}">${esc(label)}</label><div class="az-input cfqty${err ? ' az-input--warn' : ''}"><input id="${id}" inputmode="decimal" value="${esc(val ?? '')}" oninput="${js}">${u}</div>${dmMsg(err)}</div>`;
}

/* one step's fields (the add page shows one step at a time; the edit sheet shows them all, one after the other) */
function dmFields(step, e) {
  const k = DM.kind, unitOpts = DM_UOM.includes(DM.unit) ? DM_UOM : [...DM_UOM, DM.unit];
  const unit = fieldRow('Unit of Measure <span class="az-req">*</span>', sel('dmunit', unitOpts.map(u => [u, u]), DM.unit, 'DM.unit=this.value;dmRedraw()') + dmMsg(e.unit));
  let body;
  if (step === 0) {
    const name = dmText('Name', 'dmname', DM.name, 'DM.name=this.value', { req: true, err: e.name });
    /* every field the full width of the card unless two belong together (the library's tablet Dropdown): Category | Item Type, Mix Category | Unit */
    if (k === 'item') body = `${name}<div class="az-two">${dmDrop('Category', 'dmcat', dmCats('item'), DM.cat, "DM.cat=v;DM.type=''", { err: e.cat, add: 'Category' })}${dmDrop('Item Type', 'dmtype', DM.cat ? dmTypes(DM.cat) : [], DM.type, 'DM.type=v', { err: e.type, add: 'Type', off: !DM.cat })}</div>${unit}`;
    else if (k === 'mix') body = `${name}<div class="az-two">${dmDrop('Mix Category', 'dmcat', dmCats('mix'), DM.cat, 'DM.cat=v', { err: e.cat, add: 'Category' })}${unit}</div>`;
    else body = `${name}${unit}`;
  } else if (step === 1) {
    const mix = k === 'mix', t = dmTotal();
    const rows = DM.parts.map((p, i) => { const it = item(p.item);
      const f = mix ? dmNum(it.name, `dmp${i}`, p.pct, `this.value=num(this.value);DM.parts[${i}].pct=this.value;dmRedraw()`, '%', { err: e['q' + i] })
        : dmNum(it.name, `dmp${i}`, p.qty, `this.value=num(this.value);DM.parts[${i}].qty=this.value`, p.unit, { err: e['q' + i], unitJs: `DM.parts[${i}].unit=this.value;dmRedraw()` });
      return `<div class="dmpart">${f}<button class="az-iconbtn dmpart__x" onclick="DM.parts.splice(${i},1);dmRedraw()" aria-label="Remove ${esc(it.name)}">${I('cancel', 24, true)}</button></div>`; }).join('');
    /* the figure beside the Add button: a mix's total share; a recipe's batch (its amounts are per 1 unit of the recipe, as live) */
    const fig = mix ? `<span class="dmtot${dmFull() ? ' dmtot--ok' : t > 100 ? ' dmtot--over' : ''}"><span>Total</span><b>${t}%</b></span>` : `<span class="dmtot dmtot--plain"><span>Makes</span><b>1 ${esc(DM.unit)}</b></span>`;
    body = `<div class="dmparts__h"><button class="az-btn az-btn--add dmadd" onclick="dmPartsOpen()">${I('add_circle', 20)}${mix ? 'Add Item' : 'Add Ingredient'}</button>${fig}</div>
      ${DM.parts.length ? `<div class="dmparts">${rows}</div>` : ''}${dmMsg(e.parts)}`;
  } else body = dmText('Instructions (Optional)', 'dmmethod', DM.method, 'DM.method=this.value', { multi: true });
  return body;
}
/* ---------- the add page ---------- */
function dmForm() {
  const k = DM.kind, N = DM_KIND[k][0], steps = DM_STEPS[k], last = DM.step === steps.length - 1, e = DM.tried ? dmErr(DM.step) : {};
  const strip = steps.length > 1 ? `<nav class="cfsteps" aria-label="Steps">${steps.map((l, i) => { const cur = i === DM.step, seen = i <= DM.seen, ok = seen && !cur && dmStepOk(i);
    return `${i ? '<i class="cfsteps__line"></i>' : ''}<button class="cfstep${cur ? ' cfstep--on' : ''}${ok ? ' cfstep--ok' : ''}"${seen && !cur ? ` onclick="dmGo(${i})"` : ' disabled'}><span class="cfstep__n">${ok ? I('check', 18) : i + 1}</span><span class="cfstep__l">${l}</span></button>`; }).join('')}</nav>` : '';
  const body = dmFields(DM.step, e);
  const foot = `<footer class="flow__foot dmfoot"><span class="ferr"></span>${DM.step ? `<button class="az-btn az-btn--outline" onclick="dmGo(${DM.step - 1})">Back</button>` : ''}<button class="az-btn dmgo" onclick="${last ? 'dmSave()' : 'dmNext()'}">${last ? (DM.id ? 'Save Changes' : `Create ${N}`) : 'Next'}</button></footer>`;
  return `<section class="col col--solo dmform" data-k="dmform-${DM.key}"><header class="col__top col__top--app">${iconBtn(BACK(), 'Back', 'dmBack()', ' data-home')}<h1 class="pgsw pgsw--static"><span class="pgsw__t">${DM.id ? `Edit ${N}` : `New ${N}`}</span></h1></header>
    ${strip}<div class="col__body dmpage"><div class="dmcol" data-k="dms-${DM.step}"><section class="rqs dmcard">${body}</section></div></div>${foot}</section>`;
}
function dmGo(i) { DM.step = i; DM.seen = Math.max(DM.seen, i); DM.tried = false; render(); const b = $('.dmpage'); if (b) b.scrollTop = 0; }
function dmNext() { if (!dmStepOk(DM.step)) { DM.tried = true; render(); return; } dmGo(DM.step + 1); }
/* leaving with changes asks first (the centred confirm: no ×, outlined Cancel) */
function dmBack() {
  if (DM && dmData() !== DM.orig) return confirmBox({ icon: 'warning', tone: 'warn', title: DM.id ? 'Discard Your Changes?' : `Discard This ${DM_KIND[DM.kind][0]}?`, ok: 'Discard', danger: true, js: 'dmLeave()' });
  dmLeave();
}
function dmLeave(id = null) { const inSheet = DM && DM.sheet; DM = null; if (inSheet) { closeSheet(); render(); return; } if (DM_BACK) return dmBackToDiet(id); go('#/masters'); }
/* the items of a mix or a recipe: a searchable bottom sheet, ticks two a row, Add n at the foot */
function dmPartsOpen() { DMP = { q: '', cat: 'all', sel: [] }; if (SHEET && DM && DM.sheet) sheetStep(dmPartsView); else openSheet(dmPartsView); }
function dmPartsView() {
  if (!DM || !DMP) return null;
  const have = DM.parts.map(p => p.item), q = DMP.q.trim().toLowerCase(), all = dmOf('item').filter(x => !have.includes(x.id));
  const cats = [...new Set(all.map(x => x.cat))].sort((a, b) => ITEM_CATS.findIndex(c => c[0] === a) - ITEM_CATS.findIndex(c => c[0] === b));
  const list = all.filter(x => (DMP.cat === 'all' || x.cat === DMP.cat) && (!q || x.name.toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name));
  const n = DMP.sel.length, noun = DM.kind === 'mix' ? ['Item', 'Items'] : ['Ingredient', 'Ingredients'];
  return { title: `Add ${noun[1]}`, fixed: true,
    top: `<div class="sh__tools">${searchBox('dmpq', DMP.q, 'Search', 'DMP.q=this.value;drawSheet()')}<div class="chiprow">${[['all', 'All', all.length], ...cats.map(c => [c, c, all.filter(x => x.cat === c).length])].map(([v, l, c]) => `<button class="az-chip" aria-selected="${DMP.cat === v}" onclick="DMP.cat=${attr(v)};drawSheet()">${esc(l)}<small>${c}</small></button>`).join('')}</div></div>`,
    body: list.length ? `<div class="optgrid optgrid--2">${list.map(x => { const on = DMP.sel.includes(x.id); return `<button class="az-option itopt" role="checkbox" aria-checked="${on}" onclick="DMP.sel=DMP.sel.includes(${x.id})?DMP.sel.filter(y=>y!==${x.id}):[...DMP.sel,${x.id}];drawSheet()">${I(on ? 'check_box' : 'check_box_outline_blank', 24, on)}<span class="az-pickrow__t"><b>${esc(x.name)}</b></span></button>`; }).join('')}</div>` : empty1(`No item matches “${esc(DMP.q)}”`, '', 'seal'),
    foot: `<button class="az-btn"${n ? '' : ' disabled'} onclick="dmPartsAdd()">${n ? `Add ${plural(n, noun[0], noun[1])}` : `Add ${noun[1]}`}</button>` };
}
function dmPartsAdd() {
  DMP.sel.forEach(id => { const it = item(id); DM.parts.push({ item: id, pct: '', qty: '', unit: it.unit === 'pcs' ? 'pcs' : it.unit === 'ltr' ? 'ltr' : 'kg' }); });
  DMP = null; DM.tried = false; if (DM.sheet) stepBack(); else closeSheet(); dmRedraw();
}
/* Create / Save: every step checked; saving a food diets use asks first (a centred confirm, no sentence) */
const dmGrams = p => { const it = item(p.item), q = +p.qty || 0; return p.unit === 'kg' || p.unit === 'ltr' ? q * 1000 : p.unit === 'pcs' ? q * (it.pieceG || 50) : q; };
function dmSave() {
  if (!DM || !can('masters')) return;
  for (let i = 0; i < DM_STEPS[DM.kind].length; i++) if (!dmStepOk(i)) { if (!DM.sheet) { DM.step = i; DM.seen = Math.max(DM.seen, i); } DM.tried = true; dmRedraw(); return; }
  const n = DM.id ? dmUsed(DM.id) : 0;
  if (n) return confirmBox({ icon: 'edit', title: `Save Changes in ${plural(n, 'Diet')}?`, ok: 'Save Changes', js: 'dmCommit()' });
  dmCommit();
}
function dmCommit() {
  if (!DM) return;
  const k = DM.kind, name = DM.name.trim();
  let parts = null;
  if (k !== 'item') { const G = DM.parts.reduce((s, p) => s + dmGrams(p), 0) || 1;
    parts = DM.parts.map(p => k === 'mix' ? { item: p.item, pct: +p.pct, prep: '', cut: '' } : { item: p.item, pct: Math.round(dmGrams(p) / G * 100), qty: +p.qty, unit: p.unit, prep: '', cut: '' }); }
  const nutri = parts ? NUTRIENTS.map((_, i) => parts.reduce((s, p) => s + (((item(p.item).nutri) || [])[i] || 0) * p.pct / 100, 0)) : null;
  const data = k === 'item' ? { name, cat: DM.cat, type: DM.type, unit: DM.unit }
    : { name, cat: k === 'recipe' ? 'Other' : DM.cat, kind: k, unit: DM.unit, preps: ['Mixed'], mix: parts, method: k === 'recipe' ? DM.method.trim() : '', nutri };
  let x = DM.id ? item(DM.id) : null; const isNew = !x;
  if (x) { delete ITEM_ID[x.name]; Object.assign(x, data); } else { x = { id: Math.max(...D.items.map(i => i.id)) + 1, preps: [], nutri: null, pieceG: null, ...data, added: true }; D.items.push(x); }
  ITEM_ID[name] = x.id; storeSave();
  toast(isNew ? `${name} added to ${dmPl(k)}` : `${name} saved`);
  S.dmTab = k; S.dmQ = ''; S.dmCat = 'all';
  dmLeave(x.id);
}

/* ---------- from a diet's Add Item (editor.js itemChooser's Create row): the same page, then back to the diet with the food ticked ---------- */
function dmFromChooser() {
  if (!IT || !can('masters')) return;
  const q = IT.q.trim(), exact = q && D.items.some(x => x.name.trim().toLowerCase() === q.toLowerCase()), key = `new/${IT.kind}`;
  DM_BACK = { hash: location.hash, FLOW, ED, IT };
  FLOW = null; drawFlow(); closeSheet();
  dmInit(key); if (!exact) { DM.name = q; DM.orig = dmData(); }
  go(`#/masters/${key}`);
}
function dmBackToDiet(id) {
  const st = DM_BACK; DM_BACK = null;
  const back = () => { FLOW = st.FLOW; ED = st.ED; IT = st.IT; IT.q = ''; IT.cat = 'all'; drawFlow();
    if (id && !IT.multi) return itPickGo(id);
    if (id && !IT.sel.includes(id)) IT.sel.push(id);
    openSheet(itemChooser); };
  if (location.hash === st.hash) return back();
  addEventListener('hashchange', function once() { removeEventListener('hashchange', once); setTimeout(back, 0); }); go(st.hash);
}

/* ---------- the Diet Masters page ---------- */
function dmTab(k) { S.dmTab = k; S.dmCat = 'all'; S.dmQ = ''; render(); }
function dmNew() { if (!can('masters')) return; DM = null; go(`#/masters/new/${S.dmTab}`); }
function dmOpen(id) { if (!can('masters')) return; dmInit(`edit/${id}`); DM.sheet = true; openSheet(dmEditView); }
/* Edit Item · Mix · Recipe: one bottom sheet with every field, one after the other (Details, then Items & Shares or Ingredients, then
   Instructions); Cancel and Save Changes at the foot; leaving with changes asks first */
function dmEditView() {
  if (!DM || !DM.sheet) return null;
  const k = DM.kind, e = DM.tried ? Object.assign({}, ...DM_STEPS[k].map((_, i) => dmErr(i))) : {};
  const more = k === 'item' ? '' : `<h3 class="dmsec">${DM_STEPS[k][1]}</h3>${dmFields(1, e)}${k === 'recipe' ? dmFields(2, e) : ''}`;
  return { title: `Edit ${DM_KIND[k][0]}`, close: 'dmEditClose()', body: `<div class="dmsheet">${dmFields(0, e)}${more}</div>`,
    foot: `<button class="az-btn az-btn--outline" onclick="dmEditClose()">Cancel</button><button class="az-btn" onclick="dmSave()">Save Changes</button>` };
}
function dmEditClose() {
  if (DM && dmData() !== DM.orig) return confirmBox({ icon: 'warning', tone: 'warn', title: 'Discard Your Changes?', ok: 'Discard', danger: true, js: 'DM=null;closeSheet()' });
  DM = null; closeSheet();
}
function dmList() {
  const k = S.dmTab, all = dmOf(k), q = S.dmQ.trim().toLowerCase(), cats = [...new Set(all.map(x => x.cat).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  if (S.dmCat !== 'all' && !cats.includes(S.dmCat)) S.dmCat = 'all';
  const list = all.filter(x => (S.dmCat === 'all' || x.cat === S.dmCat) && (!q || x.name.toLowerCase().includes(q) || (x.mix && x.mix.some(m => item(m.item).name.toLowerCase().includes(q)))))
    .sort((a, b) => (b.added ? 1 : 0) - (a.added ? 1 : 0) || a.name.localeCompare(b.name));
  return { k, all, list, cats };
}
/* a food's card (v2's diet card): its icon, the name, then what it is (type · category · unit, or what a mix or recipe is made of) on its
   own line, the tags (New, used in n diets) under it (owner, 5 Dec 2026: "Items, Mixes and Recipes have to be proper cards; spacing between the text") */
const dmCard = x => { const n = dmUsed(x.id), k = kindOfFood(x);
  return `<button class="dcard dmfood" onclick="dmOpen(${x.id})"><span class="davatar">${I(DM_KIND[k][2])}</span><div class="dcard__t"><b>${esc(x.name)}</b><span class="dmfood__l">${esc(dmSub(x))}</span>${n || x.added ? `<span class="tags">${x.added ? '<span class="tag tag--share">New</span>' : ''}${n ? `<span class="tag">${plural(n, 'Diet')}</span>` : ''}</span>` : ''}</div></button>`; };
function vMasterList() {
  const L = dmList(), N = DM_KIND[L.k][0];
  /* the tabs as on the species page (owner, 5 Dec 2026: "in the Masters also the tabs have to follow"), with the search and the chips in the
     white band under them; both stay on top while the cards scroll */
  const tabs = `<div class="az-tabs rec__tabs" role="tablist">${hl(true)}${['item', 'mix', 'recipe'].map(k => `<button class="az-tab" role="tab" aria-selected="${S.dmTab === k}" onclick="dmTab('${k}')">${dmPl(k)}</button>`).join('')}</div>`;
  const chips = `<div class="chiprow">${[['all', 'All', L.all.length], ...L.cats.map(c => [c, c, L.all.filter(x => x.cat === c).length])].map(([v, l, n]) => `<button class="az-chip" aria-selected="${S.dmCat === v}" onclick="S.dmCat=${attr(v)};render()">${esc(l)}<small>${n}</small></button>`).join('')}</div>`;
  const empty = L.all.length ? empty1(`No ${dmPl(L.k).toLowerCase()} match`, '', 'seal') : empty1(`No ${dmPl(L.k).toLowerCase()} yet`, '', 'meerkat', btn(`New ${N}`, 'dmNew()', 'az-btn--outline', 'add'));
  const bar = `<div class="ovbar">${tabs}<div class="ovband dmband">${searchBox('dmq2', S.dmQ, 'Search', 'S.dmQ=this.value;render()')}${chips}</div></div>`;
  return `<section class="col col--solo" data-k="masters">${pageHead()}<div class="col__body ov__body">${bar}
    <div class="ov dmv"><div class="ovcount">${dmPl(L.k)} (${L.list.length})</div>${L.list.length ? `<div class="ovgrid${S.frame === 'tab-p' ? ' ovgrid--1' : ''}">${L.list.map(dmCard).join('')}</div>` : `<div class="ovempty">${empty}</div>`}</div></div>
    <button class="az-fab az-fab--pill az-fab--no-nav spfab" onclick="dmNew()">${I('add_circle', 20)}New ${N}</button></section>`;
}
/* #/masters · #/masters/new/<kind> · #/masters/edit/<id>; only for can('masters') — anyone else lands on the Dashboard */
function vMasters(parts) {
  if (!can('masters')) { history.replaceState(null, '', '#/overview'); DM = null; return vOverview(['overview']); }
  if (parts[1] === 'new' || parts[1] === 'edit') {
    const key = `${parts[1]}/${parts[2]}`, ok = parts[1] === 'new' ? !!DM_KIND[parts[2]] : !!item(+parts[2]);
    if (!ok) { history.replaceState(null, '', '#/masters'); DM = null; return vMasterList(); }
    if (!DM || DM.key !== key) dmInit(key);
    return dmForm();
  }
  return vMasterList();
}
