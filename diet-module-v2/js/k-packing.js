// js/k-packing.js — Kitchen › Packing (live: /kitchen/packing-stations, tabs "Packing Stations" | "Packing Calculations").
// Left container: the stations of a kitchen on a date (or the packing dates); right container: a station's packages (or a date's
// calculation). Live wording throughout; the dialogs are the design system's sheets and confirm.

Object.assign(S, { kKitchen: 1, kDate: null, kType: 'all', kQ: '', kpSt: null, kpf: { site: [], sec: [], area: [], sp: [], label: [] }, kpQ: '', kpStatus: 'all', kpFeed: 'all', kpGroup: 'item', kpMix: 'qty', kpPrint: 'shown', kcRange: 'next7', kcTab: 'results', kcOut: 'all' });
const kDateNow = () => S.kDate || TODAY;
const KPF0 = () => ({ site: [], sec: [], area: [], sp: [], label: [] });
const kLabelOf = p => p.hold ? 'pending' : p.labels ? 'printed' : 'not';
const kName = id => { const a = kArea(id); return a ? a.name : 'Unassigned'; };
const kSiteSec = r => `${site(r.siteId).name} / ${section(r.sectionId).name}`;

/* a compact dropdown (design system Dropdown, compact: 40 tall, in a list toolbar) */
const selC = (id, opts, val, js, title) => sel(id, opts, val, js).replace('class="az-input az-input--select ddf', 'class="az-input az-input--select ddf ddf--compact').replace('__T__', esc(title));
/* ---------- the Diet module's three levels, for Kitchen (owner, 1 Dec 2026: "refer the Design Hub and how we built the Diet module —
   there is no hierarchy in Kitchen"): (1) teal on top — the summary card over a list, the record header over a record, each with its
   figures; (2) a white block of tabs and controls; (3) a page-coloured body of white cards and tables ---------- */
const kSum = items => `<div class="ksumwrap"><div class="sumcard ksum">${items.map(([n, l, c]) => `<span><b${c ? ` class="sumcard__${c}"` : ''}>${n}</b>${l}</span>`).join('')}</div></div>`;
function kHead({ icon, eyebrow, title, sub = '', tags = '', stats = null, acts = '' }) {
  const fb = foldBtn();
  return `<header class="sphead khead${fb || acts ? '' : ' khead--nobar'}">${fb || acts ? `<div class="sphead__bar">${fb}<span class="sphead__sp"></span>${acts}</div>` : ''}
    <div class="sphead__id"><span class="khead__ic">${I(icon, 32)}</span><div class="khead__t"><small>${eyebrow}</small><h2>${title}</h2>${sub ? `<span class="khead__sub">${sub}</span>` : ''}${tags ? `<div class="tags khead__tags">${tags}</div>` : ''}</div></div>
    ${stats ? `<div class="sphead__stats">${stats.map(([n, l]) => `<span><b>${n}</b><small>${l}</small></span>`).join('')}</div>` : ''}</header>`;
}
/* a notice: a white card on the page colour (as Diet's Certified card), its icon in the notice's colour, the action under the text or at its end */
const kNote = (icon, txt, act = '', end = '', tone = 'warn') => `<div class="knote knote--${tone}">${I(icon, 20)}<div><span>${txt}</span>${act}</div>${end}</div>`;
/* a list card (design system List card, as Diet's species card without the photo): the name and its lines, one count tile */
const kCardRow = ({ cls = '', href, js, on, title, lines = [], tags = '', extra = '', n, nl, tone = '' }) => `<a class="row spcard kcrow ${cls}"${href ? ` href="${href}"` : ''}${js ? ` onclick="${js}"` : ''}${on ? ' aria-current="true"' : ''}><div class="row__t"><b>${title}</b>${lines.map(l => `<span>${l}</span>`).join('')}${tags ? `<span class="tags">${tags}</span>` : ''}${extra}</div>${n != null ? `<span class="spcard__n${tone ? ' spcard__n--' + tone : ''}"><b>${n}</b><small>${nl}</small></span>` : ''}</a>`;

/* the date chip: Today · Tomorrow · Other date… (live's DateChip) — a sheet of option rows; Other date steps to the calendar */
function kDateChip(id, val, js) {
  const rel = dayRel(val);
  return `<button type="button" class="az-input az-input--select ddf ddf--compact kdatechip" onclick="kDateSheet('${id}','${val}',${attr(js)})">${I('event', 20)}<span>${rel && rel !== 'Day after tomorrow' ? rel : fmtDate(val, false)}</span>${I('expand_more', 20)}</button>`;
}
function kDateSheet(id, val, js) {
  dfield(id + 'cal', val, js + ';closeSheet()');
  const run = v => `closeSheet();${js.replace(/this\.value/g, `'${v}'`)}`;
  openSheet(() => ({ title: 'Date', body: `<div class="optgrid">${[['Today', TODAY], ['Tomorrow', addDays(TODAY, 1)]].map(([l, d]) => `<button class="az-option" role="radio" aria-checked="${val === d}" onclick="${run(d)}"><span class="az-pickrow__t"><b>${l}</b><span>${dayLabel(d)}</span></span>${I(val === d ? 'radio_button_checked' : 'radio_button_unchecked', 24, val === d)}</button>`).join('')}
      <button class="az-option" role="radio" aria-checked="${val !== TODAY && val !== addDays(TODAY, 1)}" data-title="Other date" onclick="calOpen(event,'${id}cal','${val}')"><span class="az-pickrow__t"><b>Other date…</b><span>${val !== TODAY && val !== addDays(TODAY, 1) ? dayLabel(val) : 'Pick on the calendar'}</span></span>${I('calendar_month', 24)}</button></div>` }));
}

function vPacking(parts) {
  if (!kKitchens().some(k => k.id === S.kKitchen)) S.kKitchen = kKitchens()[0].id;
  return parts[2] === 'calc' ? kCalcPage(parts) : kStationsPage(parts);
}
function kTabs(tab) {
  return `<div class="az-tabs rec__tabs ktabs" role="tablist">${hl(true)}${[['stations', 'Packing Stations', '#/kitchen/packing'], ['calc', 'Packing Calculations', '#/kitchen/packing/calc']].map(([k, l, h]) => `<button class="az-tab" role="tab" aria-selected="${tab === k}" onclick="go('${h}')">${l}</button>`).join('')}</div>`;
}
const kKitchenSel = () => selC('kkit', kKitchens().map(k => [k.id, k.name]), S.kKitchen, 'S.kKitchen=+this.value;S.kpf=KPF0();render()', 'Kitchen');

/* ---------- tab "Packing Stations": left = the stations; right = a station's packages ---------- */
/* station type: a one-of filter, so the design system's Filter by popup */
function kTypeFilter() {
  openSheet(() => ({ title: 'Station type', count: String(K_TYPES.length + 1), body: `<div class="az-fby__l">${[['all', 'All station types'], ...K_TYPES.map(t => [t, t])].map(([k, l]) => `<button class="az-fby__o" role="radio" aria-checked="${S.kType === k}" onclick="S.kType=${attr(k)};closeSheet();render()"><span class="az-fby__radio"></span>${esc(l)}</button>`).join('')}</div>` }), 'filter');
}
function kStationsPage(parts) {
  const k = kitchenOf(S.kKitchen), date = kDateNow(), d = kDay(k.id, date), q = S.kQ.trim().toLowerCase();
  const kiosks = D.k.kiosks.filter(x => x.kitchenId === k.id && !x.deleted && (S.kType === 'all' || x.types.includes(S.kType)));
  const areasOf = x => [...new Set(Object.values(x.areas).flat())];
  const shown = kiosks.filter(x => !q || `${x.name} ${areasOf(x).map(a => `${kName(a)} ${site(kArea(a).siteId).name}`).join(' ')}`.toLowerCase().includes(q));
  const cur = parts[2] === 's' ? +parts[3] : null;
  const changes = d.status === 'READY' ? kChanges(k.id, date) : [], none = d.packages.filter(p => p.stationId == null);
  const banners = (d.status !== 'READY' ? kNote('info', `Packaging calculations are not done for ${dayLabel(date)}.`, `<button class="linkbtn" onclick="go('#/kitchen/packing/calc/${date}')">Calculation status</button>`) : '')
    + (changes.length ? kNote('info', '<b>Diets have changed</b> since these packages were calculated.', `<button class="linkbtn" onclick="kReview('${date}')">Review or recalculate</button>`) : '')
    + (none.length ? kNote('info', `<b>${plural(none.length, 'package has', 'packages have')} no assigned station</b> for ${fmtDate(date, false)}.`, `<button class="linkbtn" onclick="toast('Packing Stations Mgmt comes in the next part')">Assign stations</button>`) : '');
  const ready = d.status === 'READY', mineOf = x => d.packages.filter(p => p.stationId === x.id);
  const card = x => { const pk = mineOf(x), packed = pk.filter(p => p.status === 'PACKED').length, left = pk.length - packed, sites = [...new Set(areasOf(x).map(a => kArea(a).siteId))];
    return kCardRow({ cls: 'kstation', href: `#/kitchen/packing/s/${x.id}`, on: x.id === cur, icon: 'storefront', title: esc(x.name),
      lines: [esc(x.types.join(' · ')), sites.length ? esc(sites.slice(0, 2).map(s => site(s).name).join(', ')) + (sites.length > 2 ? ` +${sites.length - 2} more` : '') : 'No keeper areas assigned'],
      n: !ready ? '—' : pk.length && !left ? pk.length : left, nl: !ready ? 'Packages' : pk.length && !left ? 'All packed' : 'Remaining', tone: !ready || !pk.length ? '0' : !left ? 'ok' : '' }); };
  const all = shown.flatMap(mineOf), allPacked = all.filter(p => p.status === 'PACKED').length;
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="kst">${pageHead()}
    ${kSum([[shown.length, shown.length === 1 ? 'Station' : 'Stations', 'a'], [ready ? all.length : '—', 'Packages'], [ready ? allPacked : '—', 'Packed', 'ok'], [ready ? all.length - allPacked : '—', 'Remaining', 'warn']])}
    ${kTabs('stations')}
    <div class="lc">
      <div class="ktools ktools--2">${kKitchenSel()}${kDateChip('kdt', date, "S.kDate=this.value;render()")}</div>
      <div class="az-searchrow">${searchBox('kq', S.kQ, 'Search', "S.kQ=this.value;render()")}${filterBtn(S.kType !== 'all' ? 1 : 0, 'kTypeFilter()')}</div>
      ${S.kType !== 'all' ? `<div class="az-fchips"><button class="az-fchip" onclick="S.kType='all';render()">${esc(S.kType)}${I('close', 16)}</button></div>` : ''}</div>
    <div class="col__body kbody">${banners ? `<div class="knotes">${banners}</div>` : ''}<div class="lcount">Stations (${shown.length})</div>${shown.length ? shown.map(card).join('') : empty1(kiosks.length ? 'No matching packing stations' : 'No packing stations in this kitchen', '', 'seal', kiosks.length ? btn('Clear filters', "S.kQ='';S.kType='all';render()", 'az-btn--outline') : '')}</div></section>`;
  /* a station of another kitchen (the Kitchen dropdown changed while it was open) closes: its packages belong to its own kitchen */
  const st0 = cur && kKiosk(cur), st = st0 && st0.kitchenId === k.id ? st0 : null;
  if (st0 && !st) history.replaceState(null, '', '#/kitchen/packing');
  return left + (st ? kPackagesCol(st, d) : `<section class="col col--main" data-k="kst-none"><div class="col__body col__body--center">${empty1('Pick a station', '', 'sloth')}</div></section>`);
}

/* ---------- a station's packages (live: StationPackagesDialog) ---------- */
function kFiltered(st, d, ignore = '', f = S.kpf) {
  const q = S.kpQ.trim().toLowerCase();
  return d.packages.filter(p => p.stationId === st.id
    && (!f.site.length || f.site.includes(p.siteId)) && (!f.sec.length || f.sec.includes(p.sectionId)) && (!f.area.length || f.area.includes(String(p.areaId)))
    && (!f.sp.length || f.sp.some(t => p.species[t])) && (ignore === 'status' || S.kpStatus === 'all' || p.status === S.kpStatus)
    && (!f.label.length || f.label.includes(kLabelOf(p)))
    && (ignore === 'feed' || S.kpFeed === 'all' || p.feeding === S.kpFeed)
    && (!q || `${kName(p.areaId)} ${section(p.sectionId).name} ${item(p.itemId).name} ${kSpeciesText(p)}`.toLowerCase().includes(q)));
}
/* ---------- the design system Filter screen: categories on a rail (40 %, page colour), tick boxes beside it; Clear Filters · Apply Filters ---------- */
const KF_CATS = [['site', 'Site'], ['sec', 'Section'], ['area', 'Keeper area'], ['sp', 'Species'], ['label', 'Label status']];
let KF = null;
function kfOpts(st, cat, f) {
  const mine = kDay(st.kitchenId, kDateNow()).packages.filter(p => p.stationId === st.id);
  const inSite = mine.filter(p => !f.site.length || f.site.includes(p.siteId)), inSec = inSite.filter(p => !f.sec.length || f.sec.includes(p.sectionId));
  const uniq = (ps, fn) => [...new Set(ps.map(fn))];
  if (cat === 'site') return uniq(mine, p => p.siteId).map(x => [x, site(x).name]);
  if (cat === 'sec') return uniq(inSite, p => p.sectionId).map(x => [x, section(x).name]);
  if (cat === 'area') return uniq(inSec, p => String(p.areaId)).map(x => [x, x === 'null' ? 'Unassigned keeper area' : kName(+x)]);
  if (cat === 'sp') return uniq(mine.flatMap(p => Object.keys(p.species)), t => t).map(t => [t, kAlias(+t) || sp(+t).name]);
  return [['not', 'Not printed'], ['printed', 'Printed'], ['pending', 'Pending confirmation']];
}
function kFilterScreen(id) { KF = { id, cat: 'site', q: '', f: JSON.parse(JSON.stringify(S.kpf)) }; openSheet(kFilterView, 'screen'); }
function kFilterView() {
  const st = kKiosk(KF.id), f = KF.f, opts = kfOpts(st, KF.cat, f), q = KF.q.trim().toLowerCase();
  return { title: 'Filter',
    body: `<div class="fscr__rail" role="tablist">${KF_CATS.map(([c, l]) => `<button class="fscr__cat" role="tab" aria-selected="${KF.cat === c}" onclick="KF.cat='${c}';KF.q='';drawSheet()"><span>${l}</span>${f[c].length ? `<b>${f[c].length}</b>` : ''}</button>`).join('')}</div>
      <div class="fscr__opts">${opts.length > 7 ? searchBox('kfq', KF.q, 'Search', 'KF.q=this.value;drawSheet()') : ''}<div class="fscr__list">${opts.map(([v, l], i) => !q || l.toLowerCase().includes(q) ? `<button class="az-option" role="checkbox" aria-checked="${f[KF.cat].includes(v)}" onclick="kfTick(${i})">${I(f[KF.cat].includes(v) ? 'check_box' : 'check_box_outline_blank', 24, f[KF.cat].includes(v))}<span>${esc(l)}</span></button>` : '').join('')}</div></div>`,
    foot: `<button class="az-btn az-btn--outline" onclick="KF.f=KPF0();drawSheet()">Clear Filters</button><button class="az-btn" onclick="S.kpf=KF.f;closeSheet();render()">Apply Filters</button>` };
}
function kfTick(i) {
  const st = kKiosk(KF.id), f = KF.f, v = kfOpts(st, KF.cat, f)[i][0], a = f[KF.cat], at = a.indexOf(v);
  if (at < 0) a.push(v); else a.splice(at, 1);
  /* a narrower place drops sections and keeper areas outside it */
  ['sec', 'area'].forEach(c => { const ok = kfOpts(st, c, f).map(o => o[0]); f[c] = f[c].filter(x => ok.includes(x)); });
  drawSheet();
}
const kfCount = () => Object.values(S.kpf).reduce((n, a) => n + a.length, 0);
function kfChips(st) {
  return Object.entries(S.kpf).flatMap(([c, a]) => a.map(v => { const o = kfOpts(st, c, KPF0()).find(x => x[0] === v) || [v, String(v)];
    return `<button class="az-fchip" onclick="S.kpf.${c}=S.kpf.${c}.filter(x=>x!==${attr(v)});render()">${esc(o[1])}${I('close', 16)}</button>`; })).join('');
}
function kPackagesCol(st, d) {
  /* the filters belong to one station: opening another starts it unfiltered (before, a species picked at the Fruit Station emptied the
     Meat Station); a feeding time this date doesn't have falls back to All times */
  if (S.kpSt !== st.id) { S.kpSt = st.id; S.kpf = KPF0(); S.kpStatus = 'all'; S.kpFeed = 'all'; S.kpQ = ''; }
  const date = d.day, mine = d.packages.filter(p => p.stationId === st.id);
  const feeds = [...new Set(mine.map(p => p.feeding))].sort((a, b) => FEED_ORDER(a).localeCompare(FEED_ORDER(b)));
  if (S.kpFeed !== 'all' && !feeds.includes(S.kpFeed)) S.kpFeed = 'all';
  const list = kFiltered(st, d);
  const byStatus = s => kFiltered(st, d, 'status').filter(p => s === 'all' || p.status === s).length;
  const ch = kChanges(st.kitchenId, date).filter(c => c.affected.some(id => mine.some(p => p.id === id))), toCheck = ch.reduce((s, c) => s + c.affected.filter(id => mine.some(p => p.id === id)).length, 0);
    const eyebrow = `Packing station · ${date === TODAY ? 'Today’s packages' : 'Packages'} · ${fmtDate(date, false)}`;
  if (d.status !== 'READY') return `<section class="col col--main" data-k="kpk-${st.id}-${date}">${kHead({ icon: 'storefront', eyebrow, title: esc(st.name), sub: esc(st.types.join(' · ')) })}
    <div class="col__body col__body--center kbody">${empty1('Not calculated', '', 'sloth', btn('Calculation status', `go('#/kitchen/packing/calc/${date}')`, 'az-btn--outline'))}</div></section>`;
  /* the table: a mint row per feeding time, then a row per item (or diet), then its packages */
  const groups = [];
  feeds.filter(f => S.kpFeed === 'all' || f === S.kpFeed).forEach(f => {
    const inF = list.filter(p => p.feeding === f); if (!inF.length) return;
    const gk = p => S.kpGroup === 'item' ? `${p.itemId}|${p.unit}|${p.prep}|${p.cut}` : String(p.ownerId);
    const keys = [...new Set(inF.map(gk))];
    groups.push(`<tr class="mt__band"><td colspan="6"><span>${I('schedule', 18)}${feedText(f)} · ${plural(inF.length, 'package')} · ${kTotals(inF)} · ${inF.filter(p => p.status === 'PACKED').length} of ${inF.length} packed</span></td></tr>`);
    keys.forEach(key => { const g = inF.filter(p => gk(p) === key), p0 = g[0];
      groups.push(`<tr class="kgrp"><td colspan="6"><b>${S.kpGroup === 'item' ? esc(item(p0.itemId).name) + (p0.prep || p0.cut ? ` <small>· ${esc([p0.prep, p0.cut].filter(Boolean).join(' · '))}</small>` : '') : esc(plan(p0.ownerId).name)}</b><span>${kTotals(g)} · ${g.filter(p => p.status === 'PACKED').length} of ${g.length} packed</span></td></tr>`);
      g.forEach(p => groups.push(kPkgRow(p))); });
  });
  const notPrinted = list.filter(p => !p.labels && !p.hold), toPrint = S.kpPrint === 'not' ? notPrinted : list.filter(p => !p.hold), holds = mine.filter(p => p.hold);
  return `<section class="col col--main" data-k="kpk-${st.id}-${date}">
    ${kHead({ icon: 'storefront', eyebrow, title: esc(st.name), sub: esc(st.types.join(' · ')), stats: [[list.length, 'Packages'], [list.filter(p => p.status === 'PACKED').length, 'Packed'], [list.filter(p => p.status !== 'PACKED').length, 'Remaining'], [kTotals(list) || '—', 'Required']] })}
    <div class="lc kpkbar">
      <div class="az-searchrow">${searchBox('kpq', S.kpQ, 'Search area, section, item or species', "S.kpQ=this.value;render()")}${filterBtn(kfCount(), `kFilterScreen(${st.id})`)}</div>
      ${kfCount() ? `<div class="az-fchips">${kfChips(st)}</div>` : ''}
      <div class="chiprow">${[['all', 'All'], ['PENDING', 'To pack'], ['PARTIAL', 'Partly packed'], ['PACKED', 'Packed']].map(([k2, l]) => `<button class="az-chip" aria-selected="${S.kpStatus === k2}" onclick="S.kpStatus='${k2}';render()">${l}<small>${byStatus(k2)}</small></button>`).join('')}<span class="chipdiv"></span>${[['all', 'All times'], ...feeds.map(f => [f, feedText(f)])].map(([k2, l]) => `<button class="az-chip" aria-selected="${S.kpFeed === k2}" onclick="S.kpFeed=${attr(k2)};render()">${l}</button>`).join('')}</div>
    </div>
    <div class="col__body kbody"><div class="rec__pad">${ch.length ? `${kNote('error', `<b>Unresolved diet changes</b> apply to this date · ${plural(toCheck, 'package')} to check`, can('kitchen') || can('super') ? '' : '<span>Ask a packing manager to review or recalculate.</span>', can('kitchen') || can('super') ? `<button class="az-btn az-btn--outline az-btn--compact" onclick="kReview('${date}')">Review / recalculate</button>` : '')}` : ''}
      ${list.length ? `<div class="kview">${seg([['item', 'Time band + Item'], ['diet', 'Time band + Diet']], S.kpGroup, "S.kpGroup='$K';render()", 'kgroupseg')}${mine.some(p => item(p.itemId).mix) ? seg([['qty', 'Quantity'], ['pct', 'Percentage']], S.kpMix, "S.kpMix='$K';render()", 'kgroupseg') : ''}</div>` : ''}
      ${list.length ? `<div class="mt-wrap"><table class="mt kpk"><thead><tr><th>Keeper area</th><th>Species · diet</th><th>Pack item</th><th>Weight / total</th><th>Status / label</th><th></th></tr></thead><tbody>${groups.join('')}</tbody></table></div>` : empty1('No packages match these filters.', '', 'seal', btn('Clear filters', "S.kpf=KPF0();S.kpStatus=S.kpFeed='all';S.kpQ='';render()", 'az-btn--outline'))}</div></div>
    <div class="col__foot kprint">${seg([['shown', `All shown (${list.filter(p => !p.hold).length})`], ['not', `Not printed (${notPrinted.length})`]], S.kpPrint, "S.kpPrint='$K';render()", 'kprintseg')}
      ${holds.length ? `<button class="linkbtn" onclick="kQueue(${st.id},'${date}')">Print queue · ${holds.length}</button>` : ''}${iconBtn('print_connect', 'Printer settings', 'kPrinter()')}
      <button class="az-btn"${toPrint.length ? '' : ' disabled'} onclick="kPrintAsk(${st.id},'${date}')">${I('print', 20)}Print labels (${toPrint.length})</button></div>
  </section>`;
}
function kPkgRow(p) {
  const it = item(p.itemId), lab = p.hold ? 'Print confirmation pending' : p.labels ? `Label printed · ${p.labels}` : 'Label not printed';
  const mixLine = it.mix ? `<small class="kmix">${it.mix.map(m => `${esc(item(m.item).name)}${m.prep ? ` (${esc(m.prep)})` : ''}: ${S.kpMix === 'pct' ? m.pct + '%' : kQty(p.required * m.pct / 100, p.unit)}`).join('; ')}</small>` : '';
  const sps = Object.entries(p.species).map(([t, n]) => `${esc(kAlias(+t) || sp(+t).name)} (${n})`).join(', ');
  return `<tr class="kpkg${p.status === 'PACKED' ? ' kpkg--done' : ''}"><td><b>${esc(kName(p.areaId))}</b><small>${esc(kSiteSec(p))}</small></td>
    <td>${sps}<small>${esc(plan(p.ownerId).name)}</small></td>
    <td><b>${esc(it.name)}</b>${p.prep || p.cut ? `<small>${esc([p.prep, p.cut].filter(Boolean).join(' · '))}</small>` : ''}${mixLine}</td>
    <td><b>${kQty(p.required, p.unit)}</b>${p.unit === 'pcs' && kPieceKg(p.itemId, p.cut) ? `<small>${kQty(p.required * kPieceKg(p.itemId, p.cut) * 1000, 'g')}</small>` : ''}</td>
    <td>${pill(...K_STATUS[p.status])}<small>${lab}</small></td>
    <td class="kact">${iconBtn('visibility', 'Label preview', `kLabel(${p.id})`)}${iconBtn(p.hold ? 'pending_actions' : 'print', p.hold ? 'Check print job' : p.labels ? 'Reprint label' : 'Print label', p.hold ? `kQueue(${p.stationId},'${p.day}')` : `kPrintGo([${p.id}],${p.stationId})`)}</td></tr>`;
}
const kPkg = id => Object.values(D.k.days).flatMap(d => d.packages).find(p => p.id === id);

/* ---------- labels: preview, print, "Did the labels print?" ---------- */
let KL = null;
function kLabel(id) {
  const p = kPkg(id), d = kDay(p.kitchenId, p.day), st = kKiosk(p.stationId);
  KL = { ids: kFiltered(st, d).map(x => x.id), i: 0 }; KL.i = Math.max(0, KL.ids.indexOf(id));
  openSheet(() => { const x = kPkg(KL.ids[KL.i]); return { title: 'Label preview',
    body: `<div class="klabelwrap">${kLabelCard(x)}</div><div class="klabelnav">${iconBtn('chevron_left', 'Previous label', 'KL.i=Math.max(0,KL.i-1);drawSheet()')}<span>${KL.i + 1} of ${KL.ids.length}</span>${iconBtn('chevron_right', 'Next label', 'KL.i=Math.min(KL.ids.length-1,KL.i+1);drawSheet()')}</div>
      <p class="sh__cap">${esc(D.k.printer.method === 'EPOS' ? 'Epson ePOS network printer' : D.k.printer.method === 'LOCAL_AGENT' ? 'Local print agent' : 'Browser / system printer')} · Label ${D.k.printer.w} × ${D.k.printer.h} mm</p>`,
    foot: `<button class="az-btn az-btn--approve" onclick="closeSheet();kPrintGo([${x.id}],${x.stationId})">${I('print', 20)}${x.labels ? 'Reprint label' : 'Print label'}</button>` }; });
}
function kLabelCard(p) {
  const it = item(p.itemId), d = new Date(p.day + 'T12:00'), sps = Object.entries(p.species).filter(([t]) => kAlias(+t)).map(([t, n]) => `${esc(kAlias(+t))} · ${n}`);
  return `<div class="klabel"><div class="klabel__h"><div><b>${esc(kName(p.areaId))}</b><span>${esc(kSiteSec(p))}</span><span>${p.day.split('-').reverse().join('-')} / ${d.toLocaleDateString('en-GB', { weekday: 'long' })}</span></div><span class="klabel__qr">${I('qr_code_2', 40)}</span></div>
    <div class="klabel__t">${feedText(p.feeding)}</div>
    <div class="klabel__sp">${sps.length ? sps.join(', ') : `${Object.values(p.species).reduce((s, n) => s + n, 0)} total`}</div>
    <div class="klabel__i"><span>${esc(it.name)}${p.prep || p.cut ? ` · ${esc([p.prep, p.cut].filter(Boolean).join(' · '))}` : ''}</span><b>${kQtyFull(p)}</b></div>
    ${it.mix ? `<div class="klabel__ing"><small>Ingredients</small>${it.mix.map(m => `<span>${esc(item(m.item).name)}</span>`).join('')}</div>` : ''}
    <div class="klabel__tot"><span>Total</span><b>${kQty(p.required, p.unit)}</b></div></div>`;
}
function kPrintAsk(stId, date) {
  const d = kDay(kitchenOf(kKiosk(stId).kitchenId).id, date), list = kFiltered(kKiosk(stId), d), ids = (S.kpPrint === 'not' ? list.filter(p => !p.labels && !p.hold) : list.filter(p => !p.hold)).map(p => p.id), held = list.filter(p => p.hold).length;
  confirmBox({ icon: 'print', tone: 'navy', title: `Print labels for ${plural(ids.length, 'package')}?`, body: `This prints the available packages matching the current filters. Labels can be reprinted as often as needed. Printing does not change packing status.${held ? ` ${held} awaiting print confirmation are left out.` : ''}`, ok: 'Print labels', js: `kPrintGo(${JSON.stringify(ids)},${stId})` });
}
/* printing holds the packages until the person at the printer says whether the labels came out (live: it can't be closed unanswered) */
let KP = null;
function kPrintGo(ids, stId) {
  ids.forEach(id => { kPkg(id).hold = true; }); KP = { ids, st: stId }; render();
  openSheet(() => ({ title: 'Did the labels print?', locked: true, body: `<div class="kprintq"><b>${plural(KP.ids.length, 'label')} to check</b><span>At the printer · ${esc(kKiosk(KP.st).name)}</span></div>`,
    foot: `<button class="az-btn az-btn--outline az-btn--approve" onclick="kPrinted(false)">Not printed</button><button class="az-btn az-btn--approve" onclick="kPrinted(true)">Confirm printed</button>` }));
}
function kPrinted(ok) { KP.ids.forEach(id => { const p = kPkg(id); p.hold = false; if (ok) { p.labels++; p.labelAt = nowStamp(); } }); closeSheet(); toast(ok ? `${plural(KP.ids.length, 'label')} printed` : 'Left as not printed'); KP = null; render(); }
function kQueue(stId, date) {
  const holds = kDay(kKiosk(stId).kitchenId, date).packages.filter(p => p.stationId === stId && p.hold);
  openSheet(() => ({ title: `Pending print jobs · ${plural(holds.length, 'package')}`, body: holds.length ? `<div class="optgrid">${holds.map(p => `<div class="az-option"><span class="az-pickrow__t"><b>${esc(item(p.itemId).name)} · ${esc(kName(p.areaId))}</b><span>${feedText(p.feeding)} · ${kQty(p.required, p.unit)}</span></span></div>`).join('')}</div>` : empty1('No print jobs are waiting', '', 'meerkat'),
    foot: holds.length ? `<button class="az-btn az-btn--outline" onclick="KP={ids:${JSON.stringify(holds.map(p => p.id))},st:${stId}};kPrinted(false)">Cancel pending jobs</button><button class="az-btn" onclick="KP={ids:${JSON.stringify(holds.map(p => p.id))},st:${stId}};kPrinted(true)">Confirm printed</button>` : '' }));
}
let KPR = null;
function kPrinter() {
  KPR = { ...D.k.printer };
  openSheet(() => ({ title: 'Printer settings', body: `<div class="az-field"><span class="az-label">Print method</span><div class="optgrid">${[['BROWSER', 'Browser / system printer'], ['EPOS', 'Epson ePOS network printer'], ['LOCAL_AGENT', 'Local print agent (USB / installed printer)']].map(([k, l]) => `<button class="az-option" role="radio" aria-checked="${KPR.method === k}" onclick="KPR.method='${k}';drawSheet()"><span>${l}</span>${I(KPR.method === k ? 'radio_button_checked' : 'radio_button_unchecked', 24, KPR.method === k)}</button>`).join('')}</div></div>
      ${KPR.method === 'EPOS' ? `<div class="az-two">${fieldRow('Printer IP or hostname', txt('kpip', KPR.ip || '', 'KPR.ip=this.value', '192.168.1.40'))}${fieldRow('Connection', sel('kpcon', [['https', 'HTTPS · 8043'], ['http', 'HTTP · 8008']], KPR.con || 'https', "KPR.con=this.value;drawSheet()"))}</div>` : ''}
      ${KPR.method === 'LOCAL_AGENT' ? fieldRow('Labels per batch', txt('kpb', KPR.batch || 8, 'KPR.batch=+this.value', '8', 'number', 'min="1" max="32"')) : ''}
      <div class="az-field"><span class="az-label">Label size and padding</span><div class="kthree">${fieldRow('Width (mm)', txt('kpw', KPR.w, 'KPR.w=+this.value', '78', 'number', 'min="30" max="150"'))}${fieldRow('Height (mm)', txt('kph', KPR.h, 'KPR.h=+this.value', '50', 'number', 'min="30" max="200"'))}${fieldRow('Padding (mm)', txt('kppd', KPR.pad, 'KPR.pad=+this.value', '2', 'number', 'min="0" step="0.5"'))}</div></div>
      <button class="linkbtn" onclick="KPR.w=78;KPR.h=50;KPR.pad=2;drawSheet()">Use kiosk default (78 × 50 mm, 2 mm padding)</button>`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button><button class="az-btn" onclick="if(KPR.w<30||KPR.w>150||KPR.h<30||KPR.h>200){toast('Label size: width 30–150 mm, height 30–200 mm');return}D.k.printer={...KPR};closeSheet();toast('Printer settings saved')">Save settings</button>` }));
}

/* ---------- recalculation: the diets that changed, each to approve; protected packages stay ---------- */
let KR = null;
function kReview(date) {
  const ch = kChanges(S.kKitchen, date);
  KR = { date, kitchen: S.kKitchen, sel: ch.map(c => c.ownerId) };
  const reasonText = { DIET_REVISION: 'Diet revised', REQUIREMENTS_CHANGED: 'Quantities changed', NO_LONGER_REQUIRED: 'No longer required', NEW_DIET: 'New diet' };
  openSheet(() => { const sel2 = ch.filter(c => KR.sel.includes(c.ownerId)), printed = sel2.reduce((s, c) => s + c.printed, 0);
    return { title: `Review recalculation · ${fmtDate(date, false)}`,
      body: ch.length ? `<p class="sh__p">Only diets effective on ${dayLabel(date)} are included. Select the diets to update; unchecked diets keep all existing packages. Packages with packing started or print confirmation pending stay protected.</p>
        <div class="optgrid">${ch.map(c => { const o = plan(c.ownerId), on = KR.sel.includes(c.ownerId), saved = kDay(S.kKitchen, date).packages.find(p => p.ownerId === c.ownerId);
          return `<button class="az-option kdiet" role="checkbox" aria-checked="${on}" onclick="KR.sel=${on ? `KR.sel.filter(x=>x!==${c.ownerId})` : `[...KR.sel,${c.ownerId}]`};drawSheet()">${I(on ? 'check_box' : 'check_box_outline_blank', 24, on)}<span class="az-pickrow__t"><b>${esc(o.name)}${saved && saved.ver !== o.ver ? ` · version ${saved.ver} → ${o.ver}` : ''}</b>
            <span>${esc(sp(o.sp).name)} · ${LEVEL_NAME[o.scope]} · ${[...c.reasons].map(r => reasonText[r]).join(', ')}</span><span>${plural(c.affected.length, 'affected existing package')}${c.printed ? ` · ${plural(c.printed, 'printed package')} eligible for replacement` : ''}${c.adds ? ` · ${plural(c.adds, 'new package')}` : ''}</span>${c.blocked.length ? `<span class="kwarn">${plural(c.blocked.length, 'protected package')} will remain: packing started</span>` : ''}</span></button>`; }).join('')}</div>
        ${printed ? `<div class="az-warnline">${I('error', 18)}<span>Approval invalidates old labels for replaced packages. Discard those labels and print new labels before packing.</span></div>` : ''}`
        : empty1('Saved packages already match the effective diets for this date.', '', 'meerkat'),
      foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button>${ch.length ? `<button class="az-btn"${KR.sel.length ? '' : ' disabled'} onclick="kApprove()">Approve ${plural(KR.sel.length, 'selected diet')} & recalculate</button>` : ''}` }; });
}
function kApprove() {
  const date = KR.date, sel2 = KR.sel, kid = KR.kitchen; closeSheet();
  kStart(kid, date, sel2);
}
/* a calculation runs for a moment (live: a background job you can leave), then reports. It belongs to the kitchen it was started for:
   switching the Kitchen dropdown while it runs doesn't move it (before, the timer read the dropdown and calculated the other kitchen,
   leaving this one on "Calculating" for good) */
function kStart(kitchenId, date, approve = null) {
  const d = kDay(kitchenId, date); d.prevStatus = d.status; d.status = 'CALCULATING'; d.startedAt = nowStamp(); render();
  toast(`Calculation started for ${fmtDate(date, false)}. You can leave this page; progress is saved.`);
  setTimeout(() => { const r = kCalculate(kitchenId, date, approve), c = o => r.results.filter(x => x.outcome === o).length, unres = kChanges(kitchenId, date).length;
    toast(`Calculation completed for ${kitchenOf(kitchenId).name}, ${fmtDate(date, false)}. ${c('UPDATED')} created / updated, ${c('RETAINED')} retained, ${unres} unresolved.`); storeSave(); render(); }, 1400);
}
/* a reload while a calculation runs ends it: the date goes back to how it was (live marks the job interrupted; nothing was replaced) */
function kResumeAfterLoad() {
  Object.values((D.k && D.k.days) || {}).forEach(d => { if (d.status === 'CALCULATING') { d.status = d.prevStatus && d.prevStatus !== 'CALCULATING' ? d.prevStatus : d.packages.length ? 'READY' : 'NOT_CALCULATED'; delete d.prevStatus; } });
}

/* ---------- tab "Packing Calculations": left = the packing dates; right = one date ---------- */
const K_RANGES = [['today', 'Today', 0, 0], ['tomorrow', 'Tomorrow', 1, 1], ['dat', 'Day after tomorrow', 2, 2], ['next7', 'Next 7 days', 0, 7], ['around', 'Past & upcoming', -7, 7]];
function kCalcPage(parts) {
  const k = kitchenOf(S.kKitchen), r = K_RANGES.find(x => x[0] === S.kcRange) || K_RANGES[3];
  const dates = []; for (let i = r[2]; i <= r[3]; i++) dates.push(addDays(TODAY, i));
  const cur = parts[3] || null;
  const card = date => { const d = kDay(k.id, date), ch = kChanges(k.id, date), ready = d.status === 'READY';
    return kCardRow({ cls: 'kdate', href: `#/kitchen/packing/calc/${date}`, on: date === cur, icon: 'event', title: dayLabel(date),
      tags: `${dayRel(date) ? `<span class="tag">${dayRel(date)}</span>` : ''}${pill(...K_CALC[d.status])}${ch.length ? '<span class="tag tag--warn">Diet changes to review</span>' : ''}`,
      n: ready ? d.packages.length : '—', nl: 'Packages', tone: ready ? '' : '0' }); };
  const days = dates.map(x => kDay(k.id, x)), nReady = days.filter(x => x.status === 'READY').length, nReview = dates.filter(x => kChanges(k.id, x).length).length;
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="kcl">${pageHead()}
    ${kSum([[dates.length, 'Dates', 'a'], [nReady, 'Ready', 'ok'], [dates.length - nReady, 'Not calculated'], [nReview, 'To review', 'warn']])}
    ${kTabs('calc')}
    <div class="lc"><div class="ktools">${kKitchenSel()}</div>
      <div class="chiprow">${K_RANGES.map(([kk, l]) => `<button class="az-chip" aria-selected="${S.kcRange === kk}" onclick="S.kcRange='${kk}';render()">${l}</button>`).join('')}</div></div>
    <div class="col__body kbody"><div class="lcount">Packing dates (${dates.length})</div>${dates.map(card).join('')}</div></section>`;
  return left + (cur ? kCalcCol(cur) : `<section class="col col--main" data-k="kc-none"><div class="col__body col__body--center">${empty1('Pick a packing date', '', 'sloth')}</div></section>`);
}
function kCalcCol(date) {
  const k = kitchenOf(S.kKitchen), d = kDay(k.id, date), ch = kChanges(k.id, date), past = date < TODAY;
  const prot = d.packages.filter(kProtected).length, packed = d.packages.filter(p => p.status === 'PACKED').length;
  /* a past date keeps the packages saved for it (they were packed against the diets of that day); it can't be recalculated with today's */
  const canRe = (can('kitchen') || can('super')) && d.status !== 'CALCULATING' && !past;
  const act = d.status === 'READY' && ch.length ? `kReview('${date}')` : `kStart(${k.id},'${date}')`;
  const OUT = { UPDATED: ['positive', 'Created / updated'], REMOVED: ['negative', 'Replaced / removed'], RETAINED: ['pending', 'Retained'], UNCHANGED: ['neutral', 'Already current'] };
  const REASON = { EFFECTIVE_REQUIREMENTS: 'Effective diets', SAVED_REQUIREMENTS: 'Saved requirements', SUPERSEDED_REQUIREMENTS: 'Superseded', NOT_APPROVED: 'Not approved', APPROVED_LABEL_REPLACEMENT: 'Print a new label', PRINTED: 'Label printed', PRINT_RESERVED: 'Print reserved', PACKING_STARTED: 'Packing started', RELATED_PROTECTED_WORK: 'Kept with related work', ALREADY_CURRENT: 'Already current' };
  let body, chips = '';
  if (S.kcTab === 'changed') body = ch.length ? `<div class="kcards">${ch.map(c => { const o = plan(c.ownerId); return `<div class="kcard"><b>${esc(o.name)}</b><span>${esc(sp(o.sp).name)} · ${LEVEL_NAME[o.scope]}</span><span class="tags">${[...c.reasons].map(r => `<span class="tag">${{ DIET_REVISION: 'Diet changed', REQUIREMENTS_CHANGED: 'Diet changed', NO_LONGER_REQUIRED: 'Diet changed', NEW_DIET: 'Diet changed' }[r]}</span>`).join('')}${c.blocked.length ? '<span class="tag tag--warn">Requirements remain unresolved after recalculation</span>' : ''}</span></div>`; }).join('')}</div>` : empty1('No changed diets apply to your sites in this kitchen for this packing date.', '', 'meerkat');
  else {
    const rs = d.results.filter(r => S.kcOut === 'all' || r.outcome === S.kcOut), pk = id => d.packages.find(p => p.id === id) || (d.results.find(r => r.id === id) || {}).gone;
    chips = d.results.length ? `<div class="lc"><div class="chiprow">${[['all', 'All', d.results.length], ...Object.entries(OUT).map(([o, [, l]]) => [o, l, d.results.filter(r => r.outcome === o).length])].map(([o, l, n]) => `<button class="az-chip" aria-selected="${S.kcOut === o}" onclick="S.kcOut='${o}';render()">${l}<small>${n}</small></button>`).join('')}</div></div>` : '';
    body = d.results.length ? `<div class="kcards">${rs.slice(0, 60).map(r => { const p = pk(r.id); if (!p) return ''; return `<div class="kcard"><b>${esc(item(p.itemId).name)}: ${kQty(p.required, p.unit)}</b><span>${esc(site(p.siteId).name)} · ${esc(kName(p.areaId))} · ${feedText(p.feeding)} · ${esc(plan(p.ownerId).name)}</span><span class="tags">${pill(...OUT[r.outcome])}${r.reasons.map(x => `<span class="tag">${REASON[x]}</span>`).join('')}</span></div>`; }).join('')}</div>${rs.length > 60 ? `<p class="sh__cap">1–60 of ${rs.length} containers</p>` : ''}`
      : empty1(d.status === 'READY' ? 'Detailed results are not available for this earlier calculation.' : 'Not calculated', '', 'meerkat');
  }
  return `<section class="col col--main" data-k="kc-${date}">
    ${kHead({ icon: 'calculate', eyebrow: `Packing calculation · ${esc(k.name)}${dayRel(date) ? ' · ' + dayRel(date) : ''}`, title: dayLabel(date), tags: `${pill(...K_CALC[d.status])}${ch.length ? '<span class="tag tag--warn">Diet changes to review</span>' : ''}`,
      stats: [[d.status === 'READY' ? d.packages.length : '—', 'Packages'], [d.status === 'READY' ? `${packed} / ${prot}` : '—', 'Packed / Protected'], [d.lastAt ? fmtTime(d.lastAt) : '—', 'Last calculated'], [past ? 'Saved' : 'Effective', past ? 'Requirements' : 'Diets']] })}
    <div class="az-tabs rec__tabs" role="tablist">${hl(true)}${[['results', 'Calculation results'], ['changed', `Changed diets${ch.length ? ' ' + ch.length : ''}`]].map(([t, l]) => `<button class="az-tab" role="tab" aria-selected="${S.kcTab === t}" onclick="S.kcTab='${t}';render()">${l}</button>`).join('')}</div>
    ${chips}<div class="col__body kbody"><div class="rec__pad">${body}</div></div>
    <div class="col__foot">${d.status === 'READY' && d.packages.length ? `<button class="az-btn az-btn--outline" onclick="S.kDate='${date}';go('#/kitchen/packing')">${I('inventory_2', 20)}View packages</button>` : ''}
      <button class="az-btn"${canRe ? '' : ' disabled'} onclick="${act}">${I('calculate', 20)}${d.status === 'CALCULATING' ? 'Calculating…' : d.status === 'READY' ? 'Recalculate' : 'Calculate'}</button></div>
  </section>`;
}
