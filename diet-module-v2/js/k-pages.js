// js/k-pages.js — Kitchen › Packaging list, Prep Sheet, Kitchen Dashboard (live: /kitchen/packaging-list, /kitchen/prep-sheet,
// /kitchen/dashboard). Left container chooses (a place, the filters, a site), right container shows. Live wording.

Object.assign(S, { kgSite: 29, kgSec: 'all', kgArea: 'all', kgTab: 'diet', kgDate: null, kgDone: {}, kgType: 'all', kgFeed: 'all', kgCls: 'all', kgSpQ: '', kgIngQ: '', kgEncQ: '',
  kgFc: 'next7', kgFcDone: {}, kgWs: 'record', kgWsDate: null, kgWsFeed: 'all', kgWsLoaded: false, kgWsDraft: {}, kgWsGroup: 'item', kgPwSw: 'missing',
  prRange: 'today', prFrom: null, prTo: null, prSite: 'all', prSp: 'all', prItem: 'all', prPrep: 'all', prSort: 'name', prDir: 1,
  kdTab: 'diet', kdWh: 'all', kdSite: 'all', kdQ: '', kdStatus: 'all' });

/* ---------- a place: a site, one of its sections, one keeper area (or the section's unassigned enclosures) ---------- */
function kgEncs() {
  const secs = D.sections.filter(s => s.site === S.kgSite && (S.kgSec === 'all' || s.id === +S.kgSec)).map(s => s.id);
  let encs = D.enclosures.filter(e => secs.includes(e.section));
  if (S.kgArea === 'none') encs = encs.filter(e => !kAreaOfEnc(e.id));
  else if (S.kgArea !== 'all') encs = encs.filter(e => kArea(+S.kgArea).enclosureIds.includes(e.id));
  return encs;
}
const kgAnimals = () => { const ids = new Set(kgEncs().map(e => e.id)); return D.animals.filter(a => ids.has(a.enc)); };
function kgLines(date) {
  const ids = new Set(kgEncs().map(e => e.id));
  return kLines(date, { sites: [S.kgSite] }).filter(r => r.encs.some(e => ids.has(e)));
}
const kgPlaceName = () => [site(S.kgSite).name, S.kgSec !== 'all' ? section(+S.kgSec).name : '', S.kgArea === 'none' ? 'Unassigned' : S.kgArea !== 'all' ? kName(+S.kgArea) : ''].filter(Boolean).join(' / ');

function vPackaging(parts) {
  const secs = D.sections.filter(s => s.site === S.kgSite), an = kgAnimals(), encs = kgEncs();
  const unassigned = encs.filter(e => !kAreaOfEnc(e.id)).length, cur = `${S.kgSec}|${S.kgArea}`;
  const secCard = (id, name, lines, n, nl) => kCardRow({ cls: 'kplace', js: `S.kgSec='${id}';S.kgArea='all';render()`, on: S.kgSec === String(id) && S.kgArea === 'all', icon: id === 'all' ? 'apps' : 'grid_view', title: esc(name), lines, n, nl });
  const areaCard = (id, name, line, n, warn = false) => kCardRow({ cls: 'kplace kplace--area', js: `S.kgArea='${id}';render()`, on: S.kgArea === String(id), icon: id === 'none' ? 'help' : 'fence', title: warn ? `<span class="kwarn">${esc(name)}</span>` : esc(name), lines: [line], n, nl: n === 1 ? 'Enclosure' : 'Enclosures', tone: warn ? '0' : '' });
  const anIn = secId => D.animals.filter(a => enc(a.enc).section === secId).length;
  const secCards = secs.map(s => { const as = D.k.areas.filter(a => a.sectionId === s.id), un = D.enclosures.filter(e => e.section === s.id && !kAreaOfEnc(e.id)).length;
    return secCard(s.id, s.name, [plural(as.length, 'keeper area')], anIn(s.id), anIn(s.id) === 1 ? 'Animal' : 'Animals')
      + (S.kgSec === String(s.id) ? `<div class="kcsub">${as.map(a => areaCard(a.id, a.name, a.active ? 'Keeper area' : 'Inactive', a.enclosureIds.length)).join('') + (un ? areaCard('none', 'Unassigned', 'Enclosures without a keeper area', un, true) : '')}</div>` : ''); }).join('');
  const nSp = new Set(an.map(a => a.sp)).size;
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="kgl">${pageHead()}
    ${kSum([[secs.length, secs.length === 1 ? 'Section' : 'Sections', 'a'], [nSp, 'Species'], [an.length, 'Animals', 'ok'], ...(unassigned ? [[unassigned, 'Unassigned', 'warn']] : [])])}
    <div class="lc"><div class="ktools">${selC('kgsite', D.sites.filter(x => D.sections.some(s => s.site === x.id)).map(x => [x.id, x.name]), S.kgSite, "S.kgSite=+this.value;S.kgSec='all';S.kgArea='all';render()", 'Site')}</div></div>
    <div class="col__body kbody"><div class="lcount">Sections (${secs.length})</div>${secCard('all', 'All sections', [plural(D.k.areas.filter(a => secs.some(x => x.id === a.sectionId)).length, 'keeper area')], an.length, an.length === 1 ? 'Animal' : 'Animals')}${secCards}</div></section>`;
  return left + kgRight();
}
function kgRight() {
  const inactive = S.kgArea !== 'all' && S.kgArea !== 'none' && !kArea(+S.kgArea).active, una = S.kgArea === 'none';
  const dietN = kgDietRows().length, spN = new Set(kgAnimals().map(a => a.sp)).size, encN = kgEncs().length;
  const tabs = [['packaging', 'Packaging list', una || inactive], ['diet', `Diet ${dietN}`], ['species', `Species ${spN}`], ['ingredients', 'Ingredients'], ['enclosures', `Enclosures ${encN}`], ['forecast', 'Forecast', una || inactive], ['wastage', 'Wastage', una || inactive], ['pieces', 'Piece Weights']];
  if (tabs.find(t => t[0] === S.kgTab)[2]) S.kgTab = 'diet';
  const body = { packaging: kgPackaging, diet: kgDiet, species: kgSpecies, ingredients: kgIngredients, enclosures: kgEnclosures, forecast: kgForecast, wastage: kgWastage, pieces: kgPieces }[S.kgTab]();
  const sup = S.kgSec !== 'all' ? (D.k.supervisors.find(x => x.sectionId === +S.kgSec) || { ids: [] }).ids.map(id => kStaff(id).name) : [];
  const keepers = S.kgArea !== 'all' && S.kgArea !== 'none' ? kArea(+S.kgArea).keeperIds.map(id => kStaff(id).name) : [];
  return `<section class="col col--main" data-k="kg-${S.kgSite}-${S.kgSec}-${S.kgArea}">
    ${kHead({ icon: 'list_alt', eyebrow: 'Packaging list', title: esc(kgPlaceName()), sub: keepers.length ? `Keepers: ${esc(keepers.join(', '))}` : sup.length ? `Supervisor: ${esc(sup.join(', '))}` : '', tags: inactive ? '<span class="tag">Inactive</span>' : '',
      stats: [[spN, 'Species'], [kgAnimals().length, 'Animals'], [encN, 'Enclosures'], [dietN, dietN === 1 ? 'Diet' : 'Diets']] })}
    <div class="az-tabs rec__tabs kgtabs" role="tablist">${hl(true)}${tabs.map(([k, l, off]) => `<button class="az-tab" role="tab" aria-selected="${S.kgTab === k}"${off ? ' disabled' : ''} onclick="S.kgTab='${k}';render()">${l}</button>`).join('')}</div>
    <div class="col__body kbody" data-k="kgb-${S.kgTab}"><div class="rec__pad">${body}</div></div></section>`;
}

/* tab Packaging list: one date; calculate, then per station type a table of keeper area | pack item | weight / total */
function kgPackaging() {
  const date = S.kgDate || TODAY, key = `${S.kgSite}|${S.kgSec}|${S.kgArea}|${date}`;
  const dateCtl = `<div class="kdatebar">${iconBtn('chevron_left', 'Previous day', `S.kgDate='${addDays(date, -1)}';render()`)}${kDateChip('kgdt', date, "S.kgDate=this.value;render()")}${iconBtn('chevron_right', 'Next day', `S.kgDate='${addDays(date, 1)}';render()`)}</div>`;
  if (!S.kgDone[key]) return `<div class="ktools">${dateCtl}</div>${empty1('Select the location and dates, then calculate.', '', 'sloth', btn('Calculate packaging list', `S.kgDone['${key}']=1;render()`, '', 'calculate'))}`;
  const all = kgLines(date), types = [...new Set(all.map(r => r.type))].sort((a, b) => K_TYPES.indexOf(a) - K_TYPES.indexOf(b));
  const feeds = [...new Set(all.map(r => r.feeding))].sort((a, b) => FEED_ORDER(a).localeCompare(FEED_ORDER(b)));
  const rows = all.filter(r => (S.kgType === 'all' || r.type === S.kgType) && (S.kgFeed === 'all' || r.feeding === S.kgFeed));
  const tools = `<div class="ktools">${selC('kgtype', [['all', 'All station types'], ...types.map(t => [t, t])], S.kgType, "S.kgType=this.value;render()", 'Station type')}${dateCtl}<span class="ksp"></span>${iconBtn('print', 'Print packaging list', 'kgPrint()')}<button class="az-btn az-btn--outline az-btn--compact" onclick="toast('Packaging list recalculated')">${I('refresh', 20)}Recalculate</button></div>
    <div class="chiprow">${[['all', 'All times'], ...feeds.map(f => [f, feedText(f)])].map(([k, l]) => `<button class="az-chip" aria-selected="${S.kgFeed === k}" onclick="S.kgFeed=${attr(k)};render()">${l}</button>`).join('')}</div>`;
  if (!all.length) return tools + empty1('No items to pack for these dates and location.', '', 'meerkat', btn('Change date', `S.kgDate='${addDays(date, 1)}';render()`, 'az-btn--outline'));
  if (!rows.length) return tools + empty1('No items for this station type at the selected time.', '', 'seal', btn('Clear filters', "S.kgType='all';S.kgFeed='all';render()", 'az-btn--outline'));
  const sections = types.filter(t => rows.some(r => r.type === t)).map(t => { const tr = rows.filter(r => r.type === t);
    const body = feeds.filter(f => tr.some(r => r.feeding === f)).map(f => { const fr = tr.filter(r => r.feeding === f), groups = [...new Set(fr.map(r => `${r.areaId}|${r.ownerId}`))];
      return `<tr class="mt__band"><td colspan="3"><span>${I('schedule', 18)}${feedText(f)}</span></td></tr>` + groups.map(g => { const gr = fr.filter(r => `${r.areaId}|${r.ownerId}` === g), r0 = gr[0];
        return gr.map((r, i) => `<tr>${i === 0 ? `<td rowspan="${gr.length}"><b>${esc(r0.areaId ? kName(r0.areaId) : section(r0.sectionId).name + ' / Unassigned')}</b><small>${esc(plan(r0.ownerId).name)}</small><small>${esc(kSpeciesText(r0))}</small></td>` : ''}
          <td><i>${esc(item(r.itemId).name)}</i>${r.prep || r.cut ? ` · ${esc([r.prep, r.cut].filter(Boolean).join(' · '))}` : ''}${item(r.itemId).mix ? `<small class="kmix">${item(r.itemId).mix.map(m => `${esc(item(m.item).name)}${m.prep ? ` (${esc(m.prep)})` : ''}: ${kQty(r.required * m.pct / 100, r.unit)}`).join('; ')}</small>` : ''}</td><td><b>${kQtyFull(r)}</b></td></tr>`).join(''); }).join(''); }).join('');
    return `<div class="kgsec"><h3>${esc(t)} · ${kTotals(tr)}</h3><div class="mt-wrap"><table class="mt"><thead><tr><th>Keeper area</th><th>Pack item</th><th>Weight / total</th></tr></thead><tbody>${body}</tbody></table></div></div>`; }).join('');
  return tools + sections;
}
function kgPrint() {
  openSheet(() => ({ title: 'Print packaging list', body: `${fieldRow('Station type', sel('kgpt', [['all', 'All station types'], ...K_TYPES.map(t => [t, t])], S.kgType, "S.kgType=this.value;drawSheet()"))}
      <div class="az-field"><span class="az-label">Feeding times</span><div class="optgrid">${[['all', 'All feeding times'], ...TIME_BANDS.map(b => [b.start, feedText(b.start)])].map(([k, l]) => `<button class="az-option" role="radio" aria-checked="${S.kgFeed === k}" onclick="S.kgFeed=${attr(k)};drawSheet()"><span>${l}</span>${I(S.kgFeed === k ? 'radio_button_checked' : 'radio_button_unchecked', 24, S.kgFeed === k)}</button>`).join('')}</div></div>`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button><button class="az-btn" onclick="closeSheet();render();toast('Packaging list sent to print · A4 portrait')">Print</button>` }));
}

/* tab Diet: the diets the animals here eat today, each with its counts */
function kgDietRows() {
  const by = new Map(); kgAnimals().forEach(a => { const p = dietOf(a); const k = p ? p.id : 0; let x = by.get(k); if (!x) by.set(k, x = { p, animals: [], sps: new Set(), encs: new Set(), areas: new Set(), secs: new Set() });
    x.animals.push(a); x.sps.add(a.sp); x.encs.add(a.enc); const ar = kAreaOfEnc(a.enc); if (ar) x.areas.add(ar.id); x.secs.add(enc(a.enc).section); });
  return [...by.values()];
}
function kgDiet() {
  const rows = kgDietRows(), none = rows.find(r => !r.p), withD = rows.filter(r => r.p && (S.kgCls === 'all' || [...r.sps].some(t => clsKey(sp(t).cls) === S.kgCls)));
  const cls = [['all', 'All'], ['mammalia', 'Mammalia'], ['aves', 'Aves'], ['reptilia', 'Reptilia'], ['other', 'Other']];
  return `<div class="ktools"><div class="chiprow">${cls.map(([k, l]) => `<button class="az-chip" aria-selected="${S.kgCls === k}" onclick="S.kgCls='${k}';render()">${l}<small>${rows.filter(r => r.p && (k === 'all' || [...r.sps].some(t => clsKey(sp(t).cls) === k))).length}</small></button>`).join('')}</div>${none ? `<span class="tag tag--warn">No diet · ${plural(none.sps.size, 'species', 'species')} · ${plural(none.animals.length, 'animal')}</span>` : ''}<span class="ksp"></span>${can('super') ? `<button class="az-btn az-btn--outline az-btn--compact" onclick="toast('Download needs the Operations download add-on')">${I('download', 20)}Download</button>` : ''}</div>
    ${withD.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Diet</th><th>Scope</th><th>Species</th><th>Time blocks</th><th>Items</th><th>Animals</th><th>Encl</th><th>Keeper areas</th><th>Sections</th></tr></thead><tbody>${withD.map(r => { const o = owner(r.p), cert = isCertified(r.p);
      return `<tr class="tap" onclick="go('${planHref(r.p)}')"><td><b><span class="kdot${cert ? ' kdot--ok' : ''}" title="${cert ? `Certified — ${esc(user(certOwner(r.p).dietitian || certOwner(r.p).kitchenBy).name)}` : 'Uncertified — no dietitian assigned'}"></span>${esc(dname(r.p))}</b></td><td>${LEVEL_NAME[r.p.scope]}</td><td>${[...r.sps].map(t => esc(sp(t).name)).join(', ')}</td><td>${o.feeds.length}</td><td>${o.feeds.reduce((s, f) => s + f.items.length, 0)}</td><td>${r.animals.length}</td><td>${r.encs.size}</td><td>${r.areas.size}</td><td>${r.secs.size}</td></tr>`; }).join('')}</tbody></table></div>`
      : empty1('No diets in this scope.', '', 'seal', btn('Open Diet by Species', "go('#/species')", 'az-btn--outline'))}`;
}
function kgSpecies() {
  const q = S.kgSpQ.toLowerCase(), an = kgAnimals(), tsns = [...new Set(an.map(a => a.sp))].filter(t => !q || `${sp(t).name} ${(dietOf(an.find(a => a.sp === t)) || {}).name || ''}`.toLowerCase().includes(q));
  return `<div class="ktools">${searchBox('kgspq', S.kgSpQ, 'Search species or diet', "S.kgSpQ=this.value;render()")}</div>
    ${tsns.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Species</th><th>Diet</th><th>Time blocks</th><th>Section</th><th>Keeper areas</th><th>Encl</th><th>Animals</th></tr></thead><tbody>${tsns.map(t => { const as = an.filter(a => a.sp === t), p = dietOf(as[0]);
      return `<tr><td><b>${esc(sp(t).name)}</b><small><i>${esc(sp(t).sci)}</i></small></td><td>${p ? esc(dname(p)) : '<span class="tag tag--warn">No diet</span>'}</td><td>${p ? owner(p).feeds.length : '—'}</td><td>${[...new Set(as.map(a => section(enc(a.enc).section).name))].join(', ')}</td><td>${new Set(as.map(a => (kAreaOfEnc(a.enc) || {}).id).filter(Boolean)).size}</td><td>${new Set(as.map(a => a.enc)).size}</td><td>${as.length}</td></tr>`; }).join('')}</tbody></table></div>` : empty1('No species match', '', 'seal')}`;
}
function kgIngredients() {
  const q = S.kgIngQ.toLowerCase(), used = new Map();
  kgDietRows().filter(r => r.p).forEach(r => owner(r.p).feeds.forEach(f => f.items.forEach(l => { if (!l.item) return; const it = item(l.item); let x = used.get(it.id); if (!x) used.set(it.id, x = { it, forms: new Set(), diets: new Set() }); x.forms.add([l.prep, l.cut].filter(Boolean).join(' · ') || '—'); x.diets.add(owner(r.p).id); })));
  const rows = [...used.values()].filter(x => !q || x.it.name.toLowerCase().includes(q)).sort((a, b) => (!!b.it.mix - !!a.it.mix) || a.it.name.localeCompare(b.it.name));
  return `<div class="ktools">${searchBox('kgiq', S.kgIngQ, 'Search ingredients', "S.kgIngQ=this.value;render()")}</div>
    ${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ingredient</th><th>Preparation / cut</th><th>Diets</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.it.name)}</b>${x.it.mix ? ` <span class="tag tag--mix">${x.it.kind === 'recipe' ? 'Recipe' : 'Mix'}</span>` : ''}</td><td>${[...x.forms].map(esc).join('<br>')}</td><td>${x.diets.size}</td></tr>`).join('')}</tbody></table></div>` : empty1('No diets in this scope call for any ingredient yet.', '', 'meerkat')}`;
}
function kgEnclosures() {
  const q = S.kgEncQ.toLowerCase(), list = kgEncs().filter(e => !q || `${e.name} ${section(e.section).name}`.toLowerCase().includes(q));
  return `<div class="ktools">${searchBox('kgeq', S.kgEncQ, 'Search enclosures', "S.kgEncQ=this.value;render()")}</div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Encl</th><th>Section</th><th>Keeper area</th><th>Keepers</th><th>Species</th><th>Animals</th></tr></thead><tbody>${list.map(e => { const a = kAreaOfEnc(e.id), an = D.animals.filter(x => x.enc === e.id);
      return `<tr><td><b>${esc(e.name)}</b></td><td>${esc(section(e.section).name)}</td><td>${a ? esc(a.name) : '<span class="tag tag--warn">Unassigned</span>'}</td><td>${a ? esc(a.keeperIds.map(id => kStaff(id).name).join(', ')) || '—' : '—'}</td><td>${[...new Set(an.map(x => sp(x.sp).name))].join(', ') || '—'}</td><td>${an.length}</td></tr>`; }).join('')}</tbody></table></div>`;
}
/* tab Forecast: what the place needs over a period, ingredient by ingredient (mixes first; kg / ltr) */
const K_FC = [['today', 'Today', 0, 0], ['week', 'This week', 0, 6 - ((new Date(TODAY + 'T12:00').getDay() + 6) % 7)], ['next7', 'Next 7 days', 0, 6], ['next15', 'Next 15 days', 0, 14], ['next30', 'Next 30 days', 0, 29]];
function kgForecast() {
  const r = K_FC.find(x => x[0] === S.kgFc), key = `${S.kgSite}|${S.kgSec}|${S.kgArea}|${S.kgFc}`;
  const head = `<div class="ktools"><div class="chiprow">${K_FC.map(([k, l]) => `<button class="az-chip" aria-selected="${S.kgFc === k}" onclick="S.kgFc='${k}';render()">${l}</button>`).join('')}</div><span class="ksp"></span>${S.kgFcDone[key] ? `<span class="tag">Calculated ${fmtTime(S.kgFcDone[key])}</span>` : ''}<button class="az-btn az-btn--compact" onclick="S.kgFcDone['${key}']=nowStamp();render()">${I('calculate', 20)}Calculate forecast</button></div>`;
  if (!S.kgFcDone[key]) return head + empty1('Calculate the forecast for this place and period', '', 'sloth');
  const dates = []; for (let i = r[2]; i <= r[3]; i++) dates.push(addDays(TODAY, i));
  /* Animals (peak/day): the most animals fed the ingredient on one day — every row of that day counted, each animal once (before, it
     showed the largest single row) */
  const tot = new Map(), per = new Map(), spOf = new Map(), anDay = new Map(), anOf = new Map();
  dates.forEach(d => kgLines(d).forEach(l => { const k = `${l.itemId}|${l.unit === 'g' ? 'kg' : l.unit === 'ml' ? 'ltr' : l.unit}`, q = l.unit === 'g' || l.unit === 'ml' ? l.required / 1000 : l.required;
    tot.set(k, (tot.get(k) || 0) + q); per.set(`${k}|${d}`, (per.get(`${k}|${d}`) || 0) + q); spOf.set(k, new Set([...(spOf.get(k) || []), ...Object.keys(l.species)]));
    const dk = `${k}|${d}`, s = anDay.get(dk) || new Set(); l.aids.forEach(a => s.add(a)); anDay.set(dk, s); anOf.set(k, Math.max(anOf.get(k) || 0, s.size)); }));
  const keys = [...tot.keys()].sort((a, b) => { const ia = item(+a.split('|')[0]), ib = item(+b.split('|')[0]); return (!!ib.mix - !!ia.mix) || (ia.cat || '').localeCompare(ib.cat || '') || ia.name.localeCompare(ib.name); });
  const fmt = (q, u) => u === 'kg' ? (q < 1 ? `${Math.round(q * 1000)} gm` : `${fmtNum(q)} kg`) : u === 'ltr' ? (q < 1 ? `${Math.round(q * 1000)} ml` : `${fmtNum(q)} ltr`) : `${fmtNum(q)} ${u}`;
  const many = dates.length > 1 && dates.length <= 7;
  return head + (keys.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ingredients</th><th>Species</th><th>${dates.length > 1 ? 'Animals (peak/day)' : 'Animals'}</th><th>Total</th>${many ? dates.map(d => `<th>${fmtDate(d, false)}</th>`).join('') : ''}</tr></thead><tbody>${keys.map(k => { const [id, u] = k.split('|'), it = item(+id);
    return `<tr><td><b>${esc(it.name)}</b>${it.mix ? ` <span class="tag tag--mix">${it.kind === 'recipe' ? 'Recipe' : 'Mix'}</span>` : ''}<small>${esc(it.cat || '')}</small></td><td>${spOf.get(k).size}</td><td>${anOf.get(k)}</td><td><b>${fmt(tot.get(k), u)}</b></td>${many ? dates.map(d => `<td>${per.get(`${k}|${d}`) ? fmt(per.get(`${k}|${d}`), u) : '—'}</td>`).join('') : ''}</tr>`; }).join('')}</tbody></table></div>` : empty1('Nothing is fed here in this period', '', 'meerkat'));
}
/* tab Wastage: Record (what came back after a feeding) | Report (delivered, uneaten, inedible, share) */
function kgWastage() {
  const sw = `<div class="ktools">${seg([['record', 'Record'], ['report', 'Report']], S.kgWs, "S.kgWs='$K';render()", 'kgroupseg')}</div>`;
  if (S.kgWs === 'report') return sw + kgWsReport();
  if (S.kgSec === 'all') return sw + empty1('Pick a section or a keeper area in the title to record wastage.', '', 'sloth', btn('Open Report', "S.kgWs='report';render()", 'az-btn--outline'));
  const date = S.kgWsDate || TODAY, lines = kgLines(date), feeds = [...new Set(lines.map(l => l.feeding))].sort((a, b) => FEED_ORDER(a).localeCompare(FEED_ORDER(b)));
  const tools = `<div class="ktools">${kDateChip('kgwd', date, "S.kgWsDate=this.value;S.kgWsLoaded=false;render()")}${selC('kgwf', [['all', 'All feedings'], ...feeds.map(f => [f, feedText(f)])], S.kgWsFeed, "S.kgWsFeed=this.value;render()", 'Feeding')}<span class="ksp"></span><button class="az-btn az-btn--outline az-btn--compact" onclick="S.kgWsLoaded=true;render()">Load day</button></div>`;
  if (!S.kgWsLoaded) return sw + tools + empty1('Choose a date, then load the day', '', 'sloth');
  const rows = lines.filter(l => S.kgWsFeed === 'all' || l.feeding === S.kgWsFeed);
  if (!rows.length) return sw + tools + empty1('Nothing was delivered for this feeding, so there is nothing to record.', '', 'meerkat', btn('Show all feedings', "S.kgWsFeed='all';render()", 'az-btn--outline'));
  /* one record per keeper area, feeding time (or the whole day) and item: the 3 PM figure no longer shows or overwrites the 7 AM one */
  const areas = [...new Set(rows.map(r => `${r.areaId}|${r.sectionId}`))], fk = S.kgWsFeed === 'all' ? 'day' : S.kgWsFeed;
  const blocks = areas.map(ak => { const [aid, secId] = ak.split('|'), ar = rows.filter(r => `${r.areaId}|${r.sectionId}` === ak), byItem = new Map(); ar.forEach(r => { const k = `${r.itemId}|${r.unit}`; byItem.set(k, (byItem.get(k) || 0) + r.required); });
    return `<div class="kgsec"><h3>${esc(aid === 'null' ? `${section(+secId).name} / Unassigned` : kName(+aid))} <span class="tag">Keeper area</span><span class="tag">Item-wise</span><span class="tag">${S.kgWsFeed === 'all' ? 'Whole day' : feedText(S.kgWsFeed)}</span></h3>
      <div class="tbl-wrap"><table class="tbl kws"><thead><tr><th>Item</th><th>Delivered</th><th>Uneaten</th><th>Inedible</th><th>Note</th></tr></thead><tbody>${[...byItem.entries()].map(([k, q]) => { const [id, u] = k.split('|'), dk = `${date}|${aid}|${secId}|${fk}|${k}`, v = S.kgWsDraft[dk] || {};
        return `<tr><td><b>${esc(item(+id).name)}</b></td><td>${kQty(q, u)}</td><td><label class="qin"><input type="number" min="0" value="${v.w ?? ''}" oninput="kgWs('${dk}','w',this.value)"><span>${u === 'g' ? 'gm' : u}</span></label></td><td><label class="qin"><input type="number" min="0" value="${v.i ?? ''}" oninput="kgWs('${dk}','i',this.value)"><span>${u === 'g' ? 'gm' : u}</span></label></td><td><input class="az-input fin kwsnote" value="${esc(v.n || '')}" oninput="kgWs('${dk}','n',this.value)"></td></tr>`; }).join('')}</tbody></table></div></div>`; }).join('');
  return sw + tools + blocks + `<div class="kwsfoot"><button class="az-btn" onclick="kgWsSave('${date}')">Save wastage</button></div>`;
}
function kgWs(k, f, v) { (S.kgWsDraft[k] = S.kgWsDraft[k] || {})[f] = f === 'n' ? v : v === '' ? undefined : +v; }
function kgWsSave(date) {
  const ks = Object.keys(S.kgWsDraft).filter(k => k.startsWith(date + '|') && (S.kgWsDraft[k].w != null || S.kgWsDraft[k].i != null));
  if (!ks.length) { toast('Nothing to save yet.'); return; }
  ks.forEach(k => { const [day, aid, secId, feed, id, u] = k.split('|'), v = S.kgWsDraft[k]; D.k.wastage = D.k.wastage.filter(x => x.key !== k);
    D.k.wastage.push({ key: k, day, siteId: section(+secId).site, sectionId: +secId, areaId: aid === 'null' ? null : +aid, feeding: feed, itemId: +id, unit: u, uneaten: v.w || 0, inedible: v.i || 0, note: v.n || '', by: S.user }); });
  toast(`Saved ${plural(ks.length, 'figure')}.`); render();
}
function kgWsReport() {
  const from = addDays(TODAY, -6), dates = []; for (let i = -6; i <= 0; i++) dates.push(addDays(TODAY, i));
  const delivered = new Map(); dates.forEach(d => kgLines(d).forEach(l => { const k = `${l.itemId}|${l.unit}`; delivered.set(k, (delivered.get(k) || 0) + l.required); }));
  /* the entries of the place in the title only (a section's report used to count its whole site's waste against its own deliveries) */
  const wSec = w => w.sectionId != null ? w.sectionId : w.areaId != null && kArea(w.areaId) ? kArea(w.areaId).sectionId : null;
  const ent = D.k.wastage.filter(w => w.day >= from && w.siteId === S.kgSite && (S.kgSec === 'all' || wSec(w) === +S.kgSec)
    && (S.kgArea === 'all' || (S.kgArea === 'none' ? w.areaId == null : w.areaId === +S.kgArea))), by = new Map();
  ent.forEach(w => { const k = `${w.itemId}|${w.unit}`; let x = by.get(k); if (!x) by.set(k, x = { w: 0, i: 0, n: 0 }); x.w += w.uneaten; x.i += w.inedible; x.n++; });
  const keys = [...delivered.keys()].filter(k => by.has(k) || S.kgWsGroup === 'item');
  return `<div class="ktools">${seg([['item', 'By item'], ['place', 'By place'], ['feeding', 'By feeding'], ['day', 'By day']], S.kgWsGroup, "S.kgWsGroup='$K';render()", 'kgroupseg')}<span class="tag">${fmtDate(from, false)} – ${fmtDate(TODAY, false)}</span><span class="tag">${new Set(ent.map(w => `${w.day}|${w.areaId}`)).size} of ${dates.length * Math.max(1, new Set(kgLines(TODAY).map(l => l.areaId)).size)} place-days recorded</span></div>
    ${ent.length || keys.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Item</th><th>Unit</th><th>Delivered</th><th>Uneaten</th><th>Inedible</th><th>Share</th><th>Entries</th></tr></thead><tbody>${keys.map(k => { const [id, u] = k.split('|'), x = by.get(k) || { w: 0, i: 0, n: 0 }, del = delivered.get(k), share = del ? x.w / del * 100 : 0;
      return `<tr><td><b>${esc(item(+id).name)}</b></td><td>${u === 'g' ? 'gm' : u}</td><td>${kQty(del, u)}</td><td>${x.w ? kQty(x.w, u) : '—'}</td><td>${x.i ? kQty(x.i, u) : '—'}</td><td${share >= 25 ? ' class="kwarn"' : ''}>${x.n ? fmtNum(Math.round(share * 10) / 10) + '%' : '—'}</td><td>${x.n}</td></tr>`; }).join('')}</tbody></table></div>`
      : empty1('No wastage recorded for these dates and location.', '', 'meerkat', btn('Record wastage', "S.kgWs='record';render()", 'az-btn--outline'))}`;
}
/* tab Piece Weights: the piece-fed items this place's diets ask for */
function kgPieces() {
  const used = new Map(); kgDietRows().filter(r => r.p).forEach(r => owner(r.p).feeds.forEach(f => f.items.forEach(l => { if (l.item && l.unit === 'pcs') { const k = `${l.item}|${l.cut || ''}`; used.set(k, (used.get(k) || new Set()).add(owner(r.p).id)); } })));
  const rows = [...used.entries()].map(([k, ds]) => { const [id, cut] = k.split('|'), it = item(+id), w = (D.k.pieces[it.name] || {})[cut]; return { it, cut, w, ds, st: w == null ? 'missing' : 'set' }; })
    .filter(r => S.kgPwSw === 'all' || r.st === S.kgPwSw);
  return `<div class="ktools">${seg([['missing', 'Missing'], ['set', 'Set'], ['all', 'All']], S.kgPwSw, "S.kgPwSw='$K';render()", 'kgroupseg')}</div>
    ${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Item</th><th>Category</th><th>Main UOM</th><th>Cut size</th><th>1 piece =</th><th>Used in</th></tr></thead><tbody>${rows.map(r => `<tr><td><b><span class="kdot${r.st === 'set' ? ' kdot--ok' : ''}"></span>${esc(r.it.name)}</b></td><td>${esc(r.it.cat || '—')}</td><td>${esc(r.it.unit)}</td><td>${esc(r.cut || '1 pcs (no cut chosen)')}</td><td>${r.w != null ? kQty(r.w * 1000, 'g') : '<span class="kwarn">Not set</span>'}</td><td>${plural(r.ds.size, 'diet here', 'diets here')}</td></tr>`).join('')}</tbody></table></div>`
      : empty1(S.kgPwSw === 'missing' ? 'Every piece-fed ingredient this scope orders can be weighed.' : 'No diet in this scope asks for anything by the piece.', '', 'meerkat', S.kgPwSw === 'missing' ? btn('Show all', "S.kgPwSw='all';render()", 'az-btn--outline') : '')}`;
}

/* ---------- Prep Sheet: left = the filters; right = item × cut size × preparation with pieces and amount ---------- */
/* To never comes before From (moving From past To moves To with it) */
function prDates() { const f = S.prRange === 'today' ? TODAY : S.prRange === 'tomorrow' ? addDays(TODAY, 1) : S.prFrom || TODAY, t0 = S.prRange === 'custom' ? S.prTo || f : f, t = t0 < f ? f : t0, out = []; for (let d = f; d <= t && out.length < 31; d = addDays(d, 1)) out.push(d); return out; }
/* a line's amount in the row's unit (the item's main unit): kg ↔ g, ltr ↔ ml, and pieces ↔ weight through the piece weight of the cut.
   Before, a kg line on a gram item and a gram line on a piece item were added as if they were the same unit. */
const PR_G = { g: 1, kg: 1000, ml: 1, ltr: 1000 };
function prConv(q, from, to, pieceKg) {
  if (from === to) return q;
  const g = from === 'pcs' ? (pieceKg ? q * pieceKg * 1000 : null) : PR_G[from] != null ? q * PR_G[from] : null;
  if (g == null) return 0;
  if (to === 'pcs') return pieceKg ? g / (pieceKg * 1000) : 0;
  return PR_G[to] ? g / PR_G[to] : 0;
}
function prRows() {
  const map = new Map();
  prDates().forEach(d => kLines(d, { sites: S.prSite === 'all' ? null : [+S.prSite] }).forEach(l => {
    if (S.prSp !== 'all' && !l.species[S.prSp]) return; if (S.prItem !== 'all' && l.itemId !== +S.prItem) return; if (S.prPrep !== 'all' && l.prep !== S.prPrep) return;
    if (!l.cut && !l.prep) return;
    const it = item(l.itemId), k = `${l.itemId}|${l.cut}|${l.prep}`; let x = map.get(k); if (!x) map.set(k, x = { it, cut: l.cut, prep: l.prep, pieces: 0, amount: 0, unit: it.mix ? 'kg' : it.unit });
    const kg = kPieceKg(l.itemId, l.cut);
    if (l.unit === 'pcs' && kg) x.pieces += l.required;
    x.amount += prConv(l.required, l.unit, x.unit, kg);
  }));
  const rows = [...map.values()], dir = S.prDir;
  return rows.sort((a, b) => S.prSort === 'pieces' ? dir * (b.pieces - a.pieces) : S.prSort === 'amount' ? dir * (b.amount - a.amount) : S.prSort === 'cut' ? dir * (a.cut || '').localeCompare(b.cut || '') : S.prSort === 'prep' ? dir * (a.prep || '').localeCompare(b.prep || '') : dir * (a.it.name.localeCompare(b.it.name) || (a.cut || '').localeCompare(b.cut || '') || (a.prep || '').localeCompare(b.prep || '')));
}
function vPrep() {
  const rows = prRows(), d = prDates();
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="prl">${pageHead()}
    ${kSum([[rows.length, 'Rows', 'a'], [new Set(rows.map(r => r.it.id)).size, 'Items'], [d.length, d.length === 1 ? 'Day' : 'Days', 'ok']])}
    <div class="col__body"><div class="rec__pad prfilters">
      ${fieldRow('Date range', `<div class="chiprow">${[['today', 'Today'], ['tomorrow', 'Tomorrow'], ['custom', 'Custom range…']].map(([k, l]) => `<button class="az-chip" aria-selected="${S.prRange === k}" onclick="S.prRange='${k}';render()">${l}</button>`).join('')}</div>`)}
      ${S.prRange === 'custom' ? `<div class="az-two">${fieldRow('From', dfield('prf', S.prFrom || TODAY, "S.prFrom=this.value;if(S.prTo&&S.prTo<S.prFrom)S.prTo=S.prFrom;render()"))}${fieldRow('To', dfield('prt', S.prTo || S.prFrom || TODAY, "S.prTo=this.value;render()", { min: S.prFrom || TODAY }))}</div>` : ''}
      ${fieldRow('Site', sel('prsite', [['all', 'All sites'], ...D.sites.filter(x => D.sections.some(s => s.site === x.id)).map(x => [x.id, x.name])], S.prSite, "S.prSite=this.value;render()"))}
      ${fieldRow('Species & plan', sel('prsp', [['all', 'All species'], ...D.species.map(x => [x.id, x.name])], S.prSp, "S.prSp=this.value;render()"))}
      ${fieldRow('Diet item', sel('pritem', [['all', 'All items'], ...D.items.map(x => [x.id, x.name])], S.prItem, "S.prItem=this.value;render()"))}
      ${fieldRow('Preparation', sel('prprep', [['all', 'All preparations'], ...PREPS.map(x => [x, x])], S.prPrep, "S.prPrep=this.value;render()"))}
    </div></div></section>`;
  const th = (k, l) => `<th class="tap" onclick="S.prDir=S.prSort==='${k}'?-S.prDir:1;S.prSort='${k}';render()">${l}${S.prSort === k ? I(S.prDir > 0 ? 'arrow_downward' : 'arrow_upward', 16) : ''}</th>`;
  const fmt = (q, u) => u === 'g' ? kQty(q, 'g') : `${fmtNum(Math.round(q * 1000) / 1000)} ${u}`;
  return left + `<section class="col col--main" data-k="prm">${kHead({ icon: 'restaurant_menu', eyebrow: 'Prep Sheet', title: d.length > 1 ? `${fmtDate(d[0], false)} – ${fmtDate(d[d.length - 1], false)}` : dayLabel(d[0]), acts: iconBtn('refresh', 'Refresh', "toast('Forecast is up to date');render()"),
      stats: [[rows.length, 'Rows'], [new Set(rows.map(r => r.it.id)).size, 'Items'], [new Set(rows.map(r => r.prep).filter(Boolean)).size, 'Preparations'], [new Set(rows.map(r => r.cut).filter(Boolean)).size, 'Cut sizes']] })}
    <div class="col__body kbody"><div class="rec__pad">${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr>${th('name', 'Item')}${th('cut', 'Cut size')}${th('prep', 'Prep')}${th('pieces', 'Pieces')}${th('amount', 'Amount')}</tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.it.name)}</b><small>${esc(String(r.it.id))}</small></td><td>${esc(r.cut || '—')}</td><td>${esc(r.prep || '—')}</td><td><b>${r.pieces ? fmtNum(r.pieces) : '—'}</b></td><td>${fmt(r.amount, r.unit)}</td></tr>`).join('')}</tbody></table></div>`
      : empty1('No preparation quantities match.', '', 'seal', btn('Clear filters', "S.prSite=S.prSp=S.prItem=S.prPrep='all';render()", 'az-btn--outline'))}</div></div></section>`;
}

/* ---------- Kitchen Dashboard: tabs Diet dashboard · Overview · Follow-ups & receipts ---------- */
function kdSiteRows(siteId) {
  return D.species.filter(s => speciesAnimals(s.id).some(a => section(enc(a.enc).section).site === siteId)).map(s => {
    const ps = D.plans.filter(p => p.sp === s.id && inForce(p) && p.scope === 'site' && p.ref === siteId), use = ps.length ? ps : D.plans.filter(p => p.sp === s.id && inForce(p) && p.scope === 'species');
    return { sp: s, siteId, plans: use, done: use.length > 0 && use.every(isCertified) }; });
}
/* certification status: a one-of filter, so the design system's Filter by popup */
const KD_ST = [['all', 'All statuses'], ['pending', 'Pending certification'], ['done', 'Certification done'], ['none', 'No diet']];
function kdStatusFilter() {
  openSheet(() => ({ title: 'Certification', count: String(KD_ST.length), body: `<div class="az-fby__l">${KD_ST.map(([k, l]) => `<button class="az-fby__o" role="radio" aria-checked="${S.kdStatus === k}" onclick="S.kdStatus='${k}';closeSheet();render()"><span class="az-fby__radio"></span>${l}</button>`).join('')}</div>` }), 'filter');
}
function vKdash(parts) {
  const sites = D.sites.filter(x => D.animals.some(a => section(enc(a.enc).section).site === x.id) && (S.kdWh === 'all' || (kitchenOf(+S.kdWh) || { sites: [] }).sites.includes(x.id)));
  const all = sites.flatMap(x => kdSiteRows(x.id)), tsns = [...new Set(all.map(r => r.sp.id))], doneSp = tsns.filter(t => all.filter(r => r.sp.id === t).every(r => r.done));
  const tab = `<div class="az-tabs rec__tabs ktabs" role="tablist">${hl(true)}${[['diet', 'Diet dashboard'], ['overview', 'Overview'], ['follow', 'Follow-ups & receipts']].map(([k, l]) => `<button class="az-tab" role="tab" aria-selected="${S.kdTab === k}" onclick="S.kdTab='${k}';go('#/kitchen/dashboard')">${l}</button>`).join('')}</div>`;
  const wh = selC('kdwh', [['all', 'All kitchens · all zoo species'], ...D.k.kitchens.map(k => [k.id, k.name])], S.kdWh, "S.kdWh=this.value;render()", 'Warehouse');
  let leftBody, right, sum = '';
  if (S.kdTab === 'diet') {
    sum = kSum([[tsns.length, 'Species', 'a'], [doneSp.length, 'Certified', 'ok'], [tsns.length - doneSp.length, 'Uncertified', 'warn']]);
    leftBody = `<div class="lcount">By site (${sites.length})</div>${sites.map(x => { const rs = kdSiteRows(x.id), d = rs.filter(r => r.done).length;
        return kCardRow({ cls: 'kdsite', js: `S.kdSite='${x.id}';render()`, on: S.kdSite === String(x.id), icon: 'location_on', title: esc(x.name), lines: [`${rs.filter(r => r.plans.length).length} / ${rs.length} with diet`],
          extra: shareBar({ total: rs.length, cert: d, uncert: rs.filter(r => r.plans.length && !r.done).length, none: rs.filter(r => !r.plans.length).length }), n: rs.length - d, nl: 'Uncertified', tone: rs.length - d ? '' : 'ok' }); }).join('')}`;
    const q = S.kdQ.toLowerCase(), rows = all.filter(r => (S.kdSite === 'all' || r.siteId === +S.kdSite) && (!q || `${r.sp.name} ${r.sp.family} ${r.sp.genus}`.toLowerCase().includes(q)) && (S.kdStatus === 'all' || (S.kdStatus === 'none' ? !r.plans.length : S.kdStatus === 'done' ? r.done : r.plans.length && !r.done)));
    const nDone = rows.filter(r => r.done).length, nNone = rows.filter(r => !r.plans.length).length;
    right = `<section class="col col--main" data-k="kd-diet-${S.kdSite}">${kHead({ icon: 'verified', eyebrow: `Diet certification · current as of ${fmtDate(TODAY)}`, title: S.kdSite === 'all' ? 'All sites' : esc(site(+S.kdSite).name), acts: S.kdSite !== 'all' ? iconBtn('close', 'All sites', "S.kdSite='all';render()") : '',
      stats: [[rows.length, 'Species rows'], [nDone, 'Done'], [rows.length - nDone - nNone, 'Pending'], [nNone, 'No diet']] })}
      <div class="lc"><div class="az-searchrow">${searchBox('kdq', S.kdQ, 'Search species, family or genus', "S.kdQ=this.value;render()")}${filterBtn(S.kdStatus !== 'all' ? 1 : 0, 'kdStatusFilter()')}</div>${S.kdStatus !== 'all' ? `<div class="az-fchips"><button class="az-fchip" onclick="S.kdStatus='all';render()">${KD_ST.find(x => x[0] === S.kdStatus)[1]}${I('close', 16)}</button></div>` : ''}</div>
      <div class="col__body kbody"><div class="rec__pad">${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Species</th><th>Family / Genus</th><th>Site</th><th>Diet / scope</th><th>Certification</th><th>Dietician</th><th>Kitchen</th></tr></thead><tbody>${rows.map(r => { const p = r.plans[0], o = p ? certOwner(p) : null;
        return `<tr${p ? ` class="tap" onclick="go('${planHref(p)}')"` : ''}><td><b>${esc(r.sp.name)}</b></td><td>${esc(r.sp.family)}<small>${esc(r.sp.genus)}</small></td><td>${esc(site(r.siteId).name)}</td><td>${p ? `${esc(dname(p))}<small>${p.scope === 'site' ? 'Site-wide' : 'Species-wide'}</small>` : '<span class="tag tag--warn">No diet</span>'}</td><td>${p ? pill(r.done ? 'positive' : 'pending', r.done ? 'Done' : 'Pending') : '—'}</td><td>${o && o.dietitian ? `Certified<small>${esc(user(o.dietitian).name)}</small>` : p ? 'Not fully signed' : '—'}</td><td>${o && o.kitchenBy ? `Certified<small>${esc(user(o.kitchenBy).name)}</small>` : p ? 'Not fully signed' : '—'}</td></tr>`; }).join('')}</tbody></table></div>` : empty1('No species match', '', 'seal')}</div></div></section>`;
  } else {
    /* inventory belongs to the Inventory module; the dashboard shows its figures */
    const stock = [['Products in store', 64, 'inventory_2', 'turquoise'], ['Containers in store', 212, 'deployed_code', 'green'], ['Expired containers', 3, 'event_busy', 'coral'], ['Expiring within 7 days', 9, 'schedule', 'amber']];
    sum = kSum([[64, 'Products', 'a'], [212, 'Containers'], [3, 'Expired', 'warn'], [9, 'Expiring', 'ok']]);
    leftBody = `<div class="lcount">Needs attention</div>${[['Pending challans', 'local_shipping', 2], ['Missing signed DC', 'draft', 1], ['Expired · view expiry watchlist', 'event_busy', 3]].map(([l, ic, n]) => kCardRow({ icon: ic, title: l, n, nl: n === 1 ? 'Item' : 'Items' })).join('')}`;
    const rows = S.kdTab === 'overview'
      ? [['Carrot', '42 kg'], ['Banana', '36 kg'], ['Chicken', '28 kg'], ['Spinach', '19 kg'], ['Rice', '18 kg'], ['Mealworm', '4 kg']].map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join('')
      : [['30 Nov, 16:10', 'DC-2231 · KA 05 AB 1234', 'Green Farms', '1 day', 'Main Store'], ['1 Dec, 07:40', 'DC-2236 · KA 01 C 5521', 'Daily Fresh', '6 h', 'Central Kitchen']].map(r => `<tr>${r.map((c, i) => `<td>${i === 0 ? `<b>${c}</b>` : c}</td>`).join('')}</tr>`).join('');
    right = `<section class="col col--main" data-k="kd-${S.kdTab}">${kHead({ icon: S.kdTab === 'overview' ? 'inventory_2' : 'local_shipping', eyebrow: 'Inventory · refreshes every minute', title: S.kdTab === 'overview' ? 'Top items by quantity' : 'Pending delivery challans' })}
      <div class="col__body kbody"><div class="rec__pad"><div class="tbl-wrap"><table class="tbl"><thead><tr>${(S.kdTab === 'overview' ? ['Item', 'In store'] : ['Arrived', 'DC / vehicle', 'Vendor', 'Waiting', 'Warehouse']).map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div></div></section>`;
  }
  return `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="kdl">${pageHead()}${sum}${tab}<div class="lc"><div class="ktools">${wh}</div></div><div class="col__body kbody">${leftBody}</div></section>` + right;
}
