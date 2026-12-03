// js/v-tools.js — Import Diet ("Bring legacy diet exports in, one species at a time — resolve missing masters, review, save.")
// and Diet Duplicates ("Compare diets, review differences, and consolidate matching plans."). Both: a queue on the left, the one
// you are working on at the right.

/* ---------- Import Diet ---------- */
/* the demo files, as antz-diet-import@2 exports: what each one brings */
const IMPORT_FILES = () => [
  { file: 'blackbuck-diet.json', sci: 'Antilope cervicapra', name: 'Base Blackbuck Diet', sp: 625070,
    rows: [[2, 'Lucerne', 800, 'g', 'Chopped', 'Chunks 5 cm'], [2, 'Carrot', 300, 'g', 'Washed', 'Cubes 2 cm'], [2, 'Maize', 150, 'g', 'Raw', 'Whole'], [4, 'Lucerne', 600, 'g', 'Chopped', 'Chunks 5 cm'], [4, 'Apple', 150, 'g', 'Washed', 'Cubes 2 cm']],
    missing: [{ kind: 'Foods', value: 'Lucerne', match: '' }, { kind: 'Preparations', value: 'Soaked overnight', match: 'Soaked' }] },
  { file: 'koi-diet.json', sci: 'Cyprinus rubrofuscus', name: 'Year Round Koi Diet', sp: 235859,
    rows: [[2, 'Fish', 30, 'g', 'Raw', 'Diced 1 cm'], [2, 'Rice', 20, 'g', 'Boiled', ''], [4, 'Spinach', 15, 'g', 'Washed', 'Shredded']], missing: [] },
  { file: 'meerkat-diet.json', sci: 'Suricata suricatta', name: 'Meerkat Diet', sp: 195022,
    rows: [[2, 'Chicken', 90, 'g', 'Raw', 'Chunks 5 cm'], [2, 'Egg', 1, 'pcs', 'Boiled', 'Halved'], [4, 'Mealworm', 25, 'g', 'Raw', 'Whole'], [4, 'Carrot', 20, 'g', 'Washed', 'Diced 1 cm']], missing: [] },
  { file: 'parakeet-diet.json', sci: 'Psittacula krameri', name: 'Year Round Parakeet Diet', sp: 177478, also: [134467],
    rows: [[2, 'Sunflower Seeds', 15, 'g', 'Raw', 'Whole'], [2, 'Guava', 20, 'g', 'Washed', 'Diced 1 cm'], [4, 'Ragi', 10, 'g', 'Soaked', 'Whole'], [4, 'Spinach', 8, 'g', 'Washed', 'Shredded']], missing: [] },
  { file: 'ostrich-legacy.json', sci: 'Struthio camelus', name: 'Ostrich Diet', sp: null, rows: [[2, 'Spinach', 900, 'g', 'Washed', 'Leaves']], missing: [] },
  { file: 'iguana-seasonal.json', sci: 'Iguana iguana', name: 'Summer Iguana Diet', sp: 132735, skip: 'No species-level diet', rows: [] },
];
let IM = null;
function imStart() {
  IM = { files: IMPORT_FILES().map((f, i) => ({ ...f, i, state: f.skip ? 'skipped' : 'waiting', step: 'resolve', off: [], alsoKeep: {}, apply: f.also ? [...f.also] : [] })), cur: null };
  IM.cur = IM.files.find(f => f.state === 'waiting').i; render();
}
const IM_PILL = { waiting: ['neutral', 'Waiting'], saved: ['positive', 'Created'], overridden: ['positive', 'Overridden'], skipped: ['neutral', 'Skipped'], kept: ['neutral', 'Species Kept'], failed: ['negative', 'Failed'] };
function vImport() {
  if (!can('import')) return `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="im-nol">${pageHead()}<div class="col__body"></div></section><section class="col col--main" data-k="im-no"><div class="col__body col__body--center">${empty1('Import Diet is for diet managers', 'Your role can view diets but not import them.', 'sloth')}</div></section>`;
  const head = pageHead();
  if (!IM) {
    return `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="iml0">${head}<div class="col__body"><div class="rec__pad">
      <div class="az-upload">${I('upload_file')}<b>Diet Exports (.json)</b></div>
      <div class="imbtns"><button class="az-btn" onclick="imStart()">${I('folder_open', 20)}Choose Files</button><button class="az-btn az-btn--outline" onclick="imMass()">${I('bolt', 20)}Mass Import — Automatic Matches</button><button class="linkbtn" onclick="toast('masters.json downloaded')">${I('download', 18)}Download Masters JSON</button></div></div></div></section>
      <section class="col col--main" data-k="im-intro"><div class="col__body col__body--center">${empty1('Choose the files to import', '', 'meerkat')}</div></section>`;
  }
  const done = IM.files.every(f => f.state !== 'waiting');
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="iml">${head}<div class="col__body"><div class="lcount">Files (${IM.files.length})</div>
    ${IM.files.map(f => `<button class="row" aria-current="${IM.cur === f.i}" onclick="IM.cur=${f.i};render()"><span class="place__ic">${I('description', 20)}</span><div class="row__t"><b>${esc(f.file)}</b><span>${f.sp ? esc(sp(f.sp).name) : `<i>${esc(f.sci)}</i>`}${f.skip ? ' · ' + esc(f.skip) : ''}</span></div>${pill(...IM_PILL[f.state])}</button>`).join('')}
    <div class="padbtn">${done ? `<button class="az-btn" onclick="IM.cur='sum';render()">${I('summarize', 20)}Import Summary</button>` : ''}<button class="az-btn az-btn--outline" onclick="IM=null;render()">${I('restart_alt', 20)}Start Over</button></div></div></section>`;
  return left + (IM.cur === 'sum' ? imSummary() : imFileCol(IM.files[IM.cur]));
}
function imPlanRows(f) { return f.rows.map((r, i) => ({ i, band: r[0], item: r[1], qty: r[2], unit: r[3], prep: r[4], cut: r[5] })); }
function imFileCol(f) {
  const s = f.sp ? sp(f.sp) : null, ex = s ? livePlansOf(s.id).filter(isBase) : [];
  const headCard = `<header class="rec__head">${foldBtn()}<span class="place__ic place__ic--40">${I('description')}</span><div class="rec__t"><small class="eyebrow">Diet from ${esc(f.file)}</small><h2>${s ? esc(s.name) : esc(f.sci)}</h2><div class="tags"><span class="tag">${f.i + 1} / ${IM.files.length}</span>${s ? `<span class="tag">TSN ${s.id}</span>` : '<span class="tag tag--err">Species not found</span>'}<span class="tag">Diet ${esc(f.name)}</span></div></div></header>`;
  if (f.state === 'skipped' && f.skip) return `<section class="col col--main" data-k="imf-${f.i}">${headCard}<div class="col__body col__body--center">${empty1('Skipped automatically', `${esc(f.skip)}. Only a standard species base diet can be imported.`, 'seal')}</div></section>`;
  if (f.state !== 'waiting') return `<section class="col col--main" data-k="imf-${f.i}">${headCard}<div class="col__body col__body--center">${empty1(IM_PILL[f.state][1], f.state === 'saved' ? `${esc(f.name)} is the base diet of ${esc(s.name)} now.` : f.state === 'overridden' ? `${esc(ex[0] ? dname(ex[0]) : 'The existing diet')} was replaced with the imported diet.` : 'Nothing was saved from this file.', f.state === 'saved' || f.state === 'overridden' ? 'meerkat' : 'seal', f.state === 'saved' || f.state === 'overridden' ? btn('Open Diet', `go('#/species/${f.sp}')`, 'az-btn--outline', 'open_in_new') : '')}</div></section>`;
  if (!s) return `<section class="col col--main" data-k="imf-${f.i}">${headCard}<div class="col__body"><div class="rec__pad">
    <div class="az-warnline">${I('error', 18)}<span>No held species matches <i>${esc(f.sci)}</i>. Pick the species, or skip this file.</span></div>
    ${fieldRow('Species', sel('ims', [['', 'Pick a Species'], ...D.species.slice().sort(spSort).map(x => [x.id, `${x.name} · ${x.sci}`])], '', `IM.files[${f.i}].sp=+this.value||null;render()`))}</div></div>
    <div class="col__foot"><span class="foot__t"></span><button class="az-btn az-btn--outline" style="flex:none;width:auto;padding:0 24px" onclick="imSkip(${f.i})">Skip This Species</button></div></section>`;
  const rows = imPlanRows(f);
  /* compare with the diet the species already has */
  let cmp = '';
  if (ex.length) { const o = owner(ex[0]), same = rows.filter(r => o.feeds.some(x => x.band === r.band && x.items.some(l => item(l.item) && item(l.item).name === r.item && l.qty === r.qty))).length;
    cmp = `<div class="az-hintline">${I('compare_arrows', 18)}<span>Already configured: <a class="tag tag--link" href="#/diets/${o.id}">${esc(o.name)}</a> ${same === rows.length ? pill('positive', 'Same Diet') : pill('pending', `Differs · ${same}/${rows.length} Rows`)}</span></div>`; }
  else cmp = `<div class="az-hintline">${I('info', 18)}<span>No diet configured for this species yet.</span></div>`;
  const also = f.apply.length ? `<section class="insp__sec"><h3>${I('share', 20)}Also Apply This Diet to Other Species</h3>${f.apply.map(sid => { const b = livePlansOf(sid).find(isBase);
    return `<div class="asrow">${spThumb(sid)}<div class="row__t"><b>${esc(sp(sid).name)}</b><span>${b ? `Already has ${esc(dname(b))}` : 'Will be linked (adopts this diet)'}</span></div>${b ? `<div class="az-segment seg-sm">${hl()}<button aria-selected="${!f.alsoKeep[sid]}" onclick="IM.files[${f.i}].alsoKeep[${sid}]=false;render()">Replace Its Diet</button><button aria-selected="${!!f.alsoKeep[sid]}" onclick="IM.files[${f.i}].alsoKeep[${sid}]=true;render()">Keep Its Diet</button></div>` : ''}${iconBtn('close', 'Remove', `IM.files[${f.i}].apply=IM.files[${f.i}].apply.filter(x=>x!==${sid});render()`)}</div>`; }).join('')}</section>` : '';
  let body, foot;
  if (f.step === 'resolve') {
    const open = f.missing.filter(m => !m.done).length;
    body = `${cmp}${also}<section class="insp__sec"><h3>${I('rule', 20)}Master Values — ${open ? `${open} Missing` : 'All Resolved ✓'}</h3>${f.missing.length ? f.missing.map((m, mi) => `<div class="resrow"><div class="row__t"><small>${esc(m.kind)}</small><b>${esc(m.value)}</b></div>
        <div class="az-segment seg-sm">${hl()}${[['match', 'Match Existing'], ['create', 'Will Be Created'], ['ignore', 'Ignore']].map(([k, l]) => `<button aria-selected="${m.done === k}" onclick="IM.files[${f.i}].missing[${mi}].done='${k}';render()">${l}</button>`).join('')}</div>
        ${m.done === 'match' ? sel(`imm${mi}`, (m.kind === 'Foods' ? D.items.map(x => x.name) : PREPS).map(x => [x, x]), m.match, `IM.files[${f.i}].missing[${mi}].match=this.value;render()`, 'Match Existing…').replace('__T__', `Match ${esc(m.value)}`) : ''}</div>`).join('') : ''}</section>`;
    foot = `<button class="az-btn az-btn--outline" onclick="imSkip(${f.i})">Skip This Species</button><button class="az-btn"${open ? ' disabled' : ''} onclick="IM.files[${f.i}].step='preview';render()">Continue to Preview</button>`;
  } else {
    const kept = rows.filter(r => !f.off.includes(r.i));
    body = `${cmp}<section class="insp__sec"><h3>${I('preview', 20)}Preview — This Is Exactly What Will Be Saved</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Time</th><th>Day</th><th>Item</th><th>Daily Amt</th><th></th></tr></thead><tbody>
      ${rows.map(r => { const off = f.off.includes(r.i), it = imItemName(f, r.item); return `<tr class="${off ? 'row--skip' : ''}"><td>${band(r.band).start} – ${band(r.band).end}</td><td>Every day</td><td><b>${esc(it)}</b>${it !== r.item ? `<small>Was ${esc(r.item)}</small>` : ''}<small>${esc([r.prep, r.cut].filter(Boolean).join(' · '))}</small></td><td>${qtyText(r.qty, r.unit)}</td><td>${iconBtn(off ? 'undo' : 'remove_circle_outline', off ? 'Restore Row' : 'Skip Row', `imRow(${f.i},${r.i})`)}</td></tr>`; }).join('')}</tbody></table></div>
      ${!kept.length ? `<div class="az-warnline">${I('error', 18)}<span><b>Can’t save yet:</b> keep at least one row.</span></div>` : ''}</section>`;
    foot = `<button class="az-btn az-btn--outline" onclick="IM.files[${f.i}].step='resolve';render()">Back</button><button class="az-btn az-btn--outline" onclick="imSkip(${f.i})">Skip This Species</button><button class="az-btn"${kept.length ? '' : ' disabled'} onclick="imSave(${f.i})">Save Diet & Continue</button>`;
  }
  return `<section class="col col--main" data-k="imf-${f.i}-${f.step}">${headCard}<div class="col__body"><div class="rec__pad">${body}</div></div><div class="col__foot">${foot}</div></section>`;
}
function imItemName(f, n) { const m = f.missing.find(x => x.kind === 'Foods' && x.value === n); return m && m.done === 'match' && m.match ? m.match : n; }
function imRow(fi, ri) { const f = IM.files[fi]; f.off = f.off.includes(ri) ? f.off.filter(x => x !== ri) : [...f.off, ri]; render(); }
function imSkip(fi) { IM.files[fi].state = IM.files[fi].sp && livePlansOf(IM.files[fi].sp).length ? 'kept' : 'skipped'; imNext(); }
function imNext() { const n = IM.files.find(f => f.state === 'waiting'); IM.cur = n ? n.i : 'sum'; render(); }
function imBuild(f) {
  const d = blankPlan(f.sp); d.name = f.name;
  imPlanRows(f).filter(r => !f.off.includes(r.i)).forEach(r => { let fd = d.feeds.find(x => x.band === r.band); if (!fd) d.feeds.push(fd = { band: r.band, adlib: false, note: '', items: [] });
    let name = imItemName(f, r.item); if (!ITEM_ID[name]) { const id = 4000 + D.items.length; D.items.push({ id, name, unit: 'kg', preps: [r.prep], nutri: null, pieceG: null }); ITEM_ID[name] = id; }
    fd.items.push({ item: ITEM_ID[name], qty: r.qty, unit: r.unit, prep: r.prep, cut: r.cut, days: 127, alt: '', note: '' }); });
  d.feeds.sort((a, b) => a.band - b.band); return d;
}
function imSave(fi, override = false) {
  const f = IM.files[fi], ex = livePlansOf(f.sp).find(isBase);
  if (ex && !override) return confirmBox({ icon: 'compare_arrows', tone: 'warn', title: 'This Species Already Has This Diet', body: `${esc(sp(f.sp).name)} has ${esc(owner(ex).name)}. Skip this species, or override that diet with the imported one.`, ok: 'Override Diet', js: `imSave(${fi},true)` });
  const d = imBuild(f); let p;
  if (ex) { p = savePlan(ex, { ...owner(ex), feeds: d.feeds, reason: 'Transition', remarks: `Imported from ${f.file}` }, { forAll: true }); f.state = 'overridden'; }
  else { p = createPlan(d); f.state = 'saved'; }
  f.apply.forEach(sid => { const b = livePlansOf(sid).find(isBase); if (!b) adopt(sid, p); else if (!f.alsoKeep[sid]) replaceWith(b, p); });
  toast(`${f.name} saved for ${sp(f.sp).name}`); imNext();
}
function imSummary() {
  const c = k => IM.files.filter(f => f.state === k).length;
  return `<section class="col col--main" data-k="im-sum"><header class="rec__head">${foldBtn()}<span class="davatar">${I('summarize')}</span><div class="rec__t"><h2>Import Summary</h2><div class="tags"><span class="tag tag--yr">${c('saved')} Created</span><span class="tag">${c('overridden')} Overridden</span><span class="tag">${c('kept')} Species Kept</span><span class="tag">${c('skipped')} Files Skipped</span><span class="tag tag--err">${c('failed')} Failed</span></div></div></header>
    <div class="col__body">${IM.files.map(f => `<div class="actrow"><span class="place__ic">${I('description', 20)}</span><div class="row__t"><b>${esc(f.file)}</b><span>${f.sp ? esc(sp(f.sp).name) : esc(f.sci)}${f.apply.length && ['saved', 'overridden'].includes(f.state) ? ` · linked: ${f.apply.map(x => `${esc(sp(x).name)} (${f.alsoKeep[x] ? 'kept (skipped)' : livePlansOf(x).length ? 'replaced' : 'linked (new)'})`).join(', ')}` : ''}${f.skip ? ' · ' + esc(f.skip) : ''}</span></div>${pill(...IM_PILL[f.state])}</div>`).join('')}</div>
    <div class="col__foot"><span class="foot__t"></span><button class="az-btn" style="flex:none;width:auto;padding:0 24px" onclick="IM=null;render()">${I('upload_file', 20)}Import More</button></div></section>`;
}
/* Mass import: automatic matches only — refuses a species that has any active diet, creates nothing new */
function imMass() {
  const files = IMPORT_FILES(), res = files.map(f => { if (f.skip) return [f, 'Skipped', f.skip]; if (!f.sp) return [f, 'Unconfirmed', 'Species not found'];
    if (livePlansOf(f.sp).length) return [f, 'Already existing', `Has ${dname(livePlansOf(f.sp)[0])}`]; if (f.missing.length) return [f, 'Unconfirmed', 'Missing masters']; return [f, 'Uploaded', 'Created']; });
  openSheet(() => ({ title: 'Mass Diet Import', sub: `${res.filter(r => r[1] === 'Uploaded').length} uploaded · ${res.filter(r => r[1] === 'Already existing').length} already existing · ${res.filter(r => r[1] === 'Skipped').length} skipped · ${res.filter(r => r[1] === 'Unconfirmed').length} unconfirmed`, wide: true,
    body: `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>File / Diet</th><th>Species</th><th>Result</th><th>Details</th></tr></thead><tbody>${res.map(([f, r, d]) => `<tr><td><b>${esc(f.file)}</b><small>${esc(f.name)}</small></td><td>${f.sp ? esc(sp(f.sp).name) : `<i>${esc(f.sci)}</i>`}</td><td>${pill(r === 'Uploaded' ? 'positive' : r === 'Already existing' ? 'neutral' : r === 'Skipped' ? 'neutral' : 'pending', r)}</td><td>${esc(d)}</td></tr>`).join('')}</tbody></table></div>`,
    foot: `<button class="az-btn az-btn--outline" onclick="toast('Mass import report downloaded (Excel)')">${I('download', 20)}Download Excel</button><button class="az-btn" onclick="imMassGo()">Start Mass Import (${res.filter(r => r[1] === 'Uploaded').length} Files)</button>` }), 'pop');
}
function imMassGo() { const fs = IMPORT_FILES().filter(f => !f.skip && f.sp && !livePlansOf(f.sp).length && !f.missing.length); fs.forEach(f => createPlan(imBuild({ ...f, off: [] }))); closeSheet(); toast(`${plural(fs.length, 'diet')} imported`); render(); }

/* ---------- Diet Duplicates ---------- */
let DU = null;
S.duRange = 'all';
function similarity(a, b) {
  const lines = p => owner(p).feeds.flatMap(f => f.items.map(l => ({ ...l, band: f.band })));
  const A = lines(a), B = lines(b), ids = x => new Set(x.map(l => l.item)), IA = ids(A), IB = ids(B);
  const uni = [...new Set([...IA, ...IB])], inter = uni.filter(x => IA.has(x) && IB.has(x));
  if (!inter.length) return 0;
  const g = (L, it) => L.filter(l => l.item === it).reduce((s, l) => s + grams(l.qty, l.unit, item(l.item)), 0);
  const ing = inter.length / uni.length;
  const qty = uni.reduce((s, it) => { const x = g(A, it), y = g(B, it); return s + (x && y ? Math.min(x, y) / Math.max(x, y) : 0); }, 0) / uni.length;
  const key = l => `${l.band}|${l.item}|${l.days}`, KA = new Set(A.map(key)), KB = new Set(B.map(key)), ku = new Set([...KA, ...KB]);
  const sched = [...ku].filter(k => KA.has(k) && KB.has(k)).length / ku.size;
  const pc = l => `${l.item}|${l.prep}|${l.cut}`, PA = new Set(A.map(pc)), PB = new Set(B.map(pc)), pu = new Set([...PA, ...PB]);
  const prep = [...pu].filter(k => PA.has(k) && PB.has(k)).length / pu.size;
  const alt = A.some(l => l.alt) === B.some(l => l.alt) ? 1 : 0;
  return Math.round(ing * 45 + qty * 25 + sched * 15 + prep * 10 + alt * 5);
}
function duScan() {
  const ps = D.plans.filter(p => isLive(p) && !p.shareOf && p.feeds.length), pairs = [];
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const s = similarity(ps[i], ps[j]); if (s >= 50) pairs.push({ a: Math.min(ps[i].id, ps[j].id), b: Math.max(ps[i].id, ps[j].id), s }); }
  pairs.sort((x, y) => y.s - x.s); const first = !DU; DU = { pairs, scanned: ps.length, cur: 0 }; if (!first) render();
}
const DU_RANGES = [['all', 'All', 0, 101], ['100', '100%', 100, 101], ['95', '95–<100%', 95, 100], ['90', '90–<95%', 90, 95], ['80', '80–<90%', 80, 90], ['70', '70–<80%', 70, 80], ['50', '50–<70%', 50, 70]];
function vDupes() {
  const head = pageHead();
  if (!DU && can('write')) { duScan(); return vDupes(); }
  if (!DU) return `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="dul0">${head}<div class="col__body"><div class="rec__pad"><button class="az-btn" onclick="duScan()">${I('search', 20)}Scan for Duplicates</button></div></div></section>
    <section class="col col--main" data-k="du-intro"><div class="col__body col__body--center">${empty1('Scan for duplicate diets', '', 'meerkat')}</div></section>`;
  const [, , lo, hi] = DU_RANGES.find(r => r[0] === S.duRange), list = DU.pairs.map((p, i) => ({ ...p, i })).filter(p => p.s >= lo && p.s < hi);
  if (!list.some(p => p.i === DU.cur) && list[0]) DU.cur = list[0].i;
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="dul">${head}<div class="lc"><span class="fhint">Scanned ${DU.scanned} diets · ${plural(DU.pairs.length, 'matching pair')}</span><div class="chiprow">${DU_RANGES.map(([k, l]) => `<button class="az-chip" aria-selected="${S.duRange === k}" onclick="S.duRange='${k}';render()">${l}</button>`).join('')}</div><button class="linkbtn" onclick="duScan()">${I('refresh', 18)}Re-Scan After Edits</button></div>
    <div class="col__body">${list.length ? list.map(p => { const a = plan(p.a), b = plan(p.b); return `<button class="row" aria-current="${DU.cur === p.i}" onclick="DU.cur=${p.i};render()"><span class="dupct">${p.s}%</span><div class="row__t"><b>${esc(a.name)}</b><span>${esc(b.name)}</span></div></button>`; }).join('') : empty1('No matching pairs in this range.', 'Pairs below 50% are not shown.', 'seal')}</div></section>`;
  const p = DU.pairs[DU.cur];
  if (!p || !list.length) return left + `<section class="col col--main" data-k="du-none"><div class="col__body col__body--center">${empty1(DU.pairs.length ? 'No pair in this range' : 'Done — reviewed all groups', '', 'meerkat', btn('Re-Scan', 'duScan()', 'az-btn--outline', 'refresh'))}</div></section>`;
  return left + duPairCol(p, list);
}
function duPairCol(p, list) {
  const a = plan(p.a), b = plan(p.b), keep = a, drop = b, pos = list.findIndex(x => x.i === DU.cur);
  const diffs = duDiffs(a, b);
  const card = (x, k) => `<div class="ducard${k ? ' ducard--keep' : ''}"><div class="row__t"><b>${esc(x.name)}</b><span class="tags">${kindTag(x)}<span class="tag">${esc(CLASS_NAME[sp(x.sp).cls] || 'Other')}</span>${k ? '<span class="tag tag--yr">Proposed Keeper</span>' : ''}</span><span>${plural(sharers(x).length, 'species', 'species')} · ${x.dietitian ? 'Dietitian ' + esc(user(x.dietitian).name) : 'Uncertified'}</span></div><button class="linkbtn" onclick="go('#/diets/${x.id}')">${can('write') ? 'Open Diet to Edit' : 'View Diet'}</button></div>`;
  const warn = [a.dietitian !== b.dietitian ? 'The two diets have different dietitians.' : '', (a.note || '') !== (b.note || '') ? 'Their kitchen notes differ.' : '', sp(a.sp).cls !== sp(b.sp).cls ? 'The diets belong to different classes.' : ''].filter(Boolean);
  const mergeLbl = !can('super') ? 'Only Super Admins Can Merge' : `Merge Into ${esc(keep.name)}`;
  return `<section class="col col--main" data-k="dup-${p.a}-${p.b}"><header class="rec__head">${foldBtn()}<span class="dupct dupct--40">${p.s}%</span><div class="rec__t"><small class="eyebrow">Pair ${pos + 1} of ${list.length}</small><h2>${p.s}% Match</h2><div class="tags"><span class="tag">2 diets</span></div></div></header>
    <div class="col__body"><div class="rec__pad"><section class="insp__sec"><h3>${I('group_work', 20)}Diets in This Group</h3><div class="ducards">${card(a, true)}${card(b, false)}</div>${warn.map(w => `<div class="az-warnline">${I('warning', 18)}${esc(w)}</div>`).join('')}</section>
      ${diffs.length ? `<section class="insp__sec"><h3>${I('difference', 20)}Differences to Review</h3>${diffs.map(([c, t]) => `<div class="diffrow"><small>${esc(c)}</small><span>${esc(t)}</span></div>`).join('')}</section>` : ''}
      <section class="insp__sec"><h3>${I('table_view', 20)}Current Content</h3><div class="sbs"><div><b class="sbs__h">${esc(a.name)}</b>${mealTable(a, { wide: false })}</div><div><b class="sbs__h">${esc(b.name)}</b>${mealTable(b, { wide: false })}</div></div></section></div></div>
    <div class="col__foot"><button class="az-btn az-btn--outline" style="flex:none;width:auto;padding:0 16px"${pos > 0 ? '' : ' disabled'} onclick="DU.cur=${pos > 0 ? list[pos - 1].i : 0};render()">${I('chevron_left', 20)}Previous Pair</button><button class="az-btn az-btn--outline" style="flex:none;width:auto;padding:0 16px"${pos < list.length - 1 ? '' : ' disabled'} onclick="DU.cur=${pos < list.length - 1 ? list[pos + 1].i : 0};render()">Next Pair${I('chevron_right', 20)}</button><span class="foot__t"></span>
      <button class="az-btn" style="flex:none;width:auto;padding:0 24px"${can('super') ? '' : ' disabled'} onclick="confirmBox({icon:'merge',tone:'navy',title:'Merge Into ${esc(keep.name)}?',body:'Every species on ${esc(drop.name)} will follow ${esc(keep.name)}. This is hard to undo.',ok:'Merge',js:'duMerge(${keep.id},${drop.id})'})">${I('merge', 20)}${mergeLbl}</button></div></section>`;
}
function duDiffs(a, b) {
  const out = [], A = owner(a).feeds, B = owner(b).feeds, names = fs => fs.flatMap(f => f.items.map(l => l.item));
  names(A).filter(x => !names(B).includes(x)).forEach(x => out.push(['Item only in first diet', item(x).name]));
  names(B).filter(x => !names(A).includes(x)).forEach(x => out.push(['Item only in second diet', item(x).name]));
  if (A.map(f => f.band).join() !== B.map(f => f.band).join()) out.push(['Feeding schedule', `${A.map(bandText).join(', ')} vs ${B.map(bandText).join(', ')}`]);
  names(A).filter(x => names(B).includes(x)).forEach(x => { const la = A.flatMap(f => f.items).find(l => l.item === x), lb = B.flatMap(f => f.items).find(l => l.item === x);
    if (la.qty !== lb.qty || la.unit !== lb.unit) out.push(['Quantity / UOM', `${item(x).name}: ${qtyText(la.qty, la.unit)} vs ${qtyText(lb.qty, lb.unit)}`]);
    if (la.prep !== lb.prep || la.cut !== lb.cut) out.push(['Preparation / cut size', `${item(x).name}: ${[la.prep, la.cut].filter(Boolean).join(' · ')} vs ${[lb.prep, lb.cut].filter(Boolean).join(' · ')}`]); });
  if (owner(a).qmode !== owner(b).qmode) out.push(['Quantity mode / age or weight bands', `${owner(a).qmode} vs ${owner(b).qmode}`]);
  return out;
}
function duMerge(k, d) { const n = mergeInto(plan(k), plan(d)); toast(`Repointed ${plural(n, 'species', 'species')} onto ${plan(k).name}`); duScan(); }
