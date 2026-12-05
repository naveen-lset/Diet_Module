// js/v-species.js — Diet by Species. Left column: the species list, which drills into one species (its band, the five scopes,
// the places and their plans). Right column: the diet that is picked, or what to do when there is none.
// Routes: #/species · #/species/:tsn · #/species/:tsn/:scope[/:ref][/:plan] · #/species/:tsn/history

const KIND_ORDER = { base: 0, sex: 1, age: 2, weight: 3, seasonal: 4, combined: 5, timebound: 6 };
const sortPlans = a => a.sort((x, y) => (isLive(y) - isLive(x)) || KIND_ORDER[kindOf(x)] - KIND_ORDER[kindOf(y)] || x.id - y.id);
const livePlansOf = spId => D.plans.filter(p => p.sp === spId && isLive(p));
const hasDiet = spId => livePlansOf(spId).length > 0;
const spCertified = spId => { const l = livePlansOf(spId); return l.length && l.every(isCertified); };
const spSort = (a, b) => a.cls.localeCompare(b.cls) || a.order.localeCompare(b.order) || a.family.localeCompare(b.family) || a.genus.localeCompare(b.genus) || a.name.localeCompare(b.name);

/* ---------- the species list ---------- */
/* the site the list shows: one picked on the Overview's By Site for this visit (S.spSite), else the module's location filter */
const spSiteNow = () => S.spSite || S.site;
function speciesFiltered({ ignoreHas = false } = {}) {
  const q = S.spQ.trim().toLowerCase();
  return D.species.filter(s => inSite(s.id, spSiteNow()) && (S.spCls === 'all' || clsKey(s.cls) === S.spCls) && (!q || (s.name + ' ' + s.sci).toLowerCase().includes(q))
    && (S.spCert === 'all' || (S.spCert === 'none' ? !hasDiet(s.id) : hasDiet(s.id) && (S.spCert === 'cert') === !!spCertified(s.id)))
    && (ignoreHas || S.spHas === 'all' || (S.spHas === 'with') === hasDiet(s.id))).sort(spSort);
}
function locBtn() { return `<button class="az-filterbtn${S.site !== 'all' ? ' az-filterbtn--on' : ''}" onclick="siteSheet()" aria-label="Location: ${esc(S.site === 'all' ? 'All Sites' : site(S.site).name)}" title="Filter by Location">${I('location_on', 20)}</button>`; }
const siteChip = () => S.site !== 'all' ? `<button class="az-fchip" onclick="S.site='all';render()">${I('location_on', 16)}${esc(site(S.site).name)}${I('close', 16)}</button>` : '';
function filterBtn(n, js) { return `<button class="az-filterbtn${n ? ' az-filterbtn--on' : ''}" onclick="${js}" aria-label="Filter${n ? `, ${n} on` : ''}">${I('tune', 20)}${n ? `<span>${n}</span>` : ''}</button>`; }
function searchBox(id, val, ph, js) {
  return `<label class="az-search">${I('search', 20)}<input id="${id}" value="${esc(val)}" placeholder="${esc(ph)}" oninput="${js}" autocomplete="off">${val ? `<button onclick="event.preventDefault();${js.replace('this.value', "''")};document.getElementById('${id}').value=''" aria-label="Clear search">${I('close', 18)}</button>` : ''}</label>`;
}
/* ---------- Diet by Species, as the live diet module's iPad page (owner, 1 Dec 2026: "Diet by Species needs more improvement",
   with the live page as the reference): the left container lists the species under a summary card (Species · Diets · Certified ·
   Uncertified), each a card with its diet count; the right container is the species page (a teal header with Population · Sites ·
   Enclosures (no Sections: owner, 5 Dec 2026), Diets | Version History, the scope chips, the diets as cards); a diet opens its Diet Details there. ---------- */
function speciesListCol(cur) {
  const all = speciesFiltered({ ignoreHas: true }), list = speciesFiltered();
  const plans = all.flatMap(x => livePlansOf(x.id)), nCert = plans.filter(isCertified).length;
  const cls = [['all', 'All'], ['mammalia', 'Mammalia'], ['aves', 'Aves'], ['reptilia', 'Reptilia'], ['other', 'Other']];
  const nCls = k => speciesFiltered({ ignoreHas: true }).filter(x => k === 'all' || clsKey(x.cls) === k).length;
  return `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="splist">
    ${pageHead(locBtn())}
    <div class="lc">
      <div class="sumcard"><span><b class="sumcard__a">${all.length}</b>Species</span><span><b>${plans.length}</b>Diets</span><span><b class="sumcard__ok">${nCert}</b>Certified</span><span><b class="sumcard__warn">${plans.length - nCert}</b>Uncertified</span></div>
      <div class="az-searchrow">${searchBox('spq', S.spQ, 'Search', "S.spQ=this.value;render()")}${filterBtn(S.spCert !== 'all' ? 1 : 0, 'certFilter()')}</div>
      <div class="chiprow">${cls.map(([k, l]) => `<button class="az-chip" aria-selected="${S.spCls === k}" onclick="S.spCls='${k}';render()">${l}<small>${nCls(k)}</small></button>`).join('')}</div>
    </div>
    ${S.spCert !== 'all' || spSiteNow() !== 'all' ? `<div class="az-fchips">${S.spSite ? `<button class="az-fchip" onclick="S.spSite=null;render()">${I('location_on', 16)}${esc(site(S.spSite).name)}${I('close', 16)}</button>` : siteChip()}${S.spCert !== 'all' ? `<button class="az-fchip" onclick="S.spCert='all';render()">${{ cert: 'Certified', uncert: 'Uncertified', none: 'No Diet' }[S.spCert]}${I('close', 16)}</button>` : ''}</div>` : ''}
    <div class="col__body splist">
      <div class="lcount">Species (${list.length})</div>
      ${list.length ? list.map(x => speciesRow(x, x.id === cur)).join('') : empty1(S.spQ ? `No species match “${esc(S.spQ)}”` : 'No species match the filters', '', 'seal')}
    </div></section>`;
}
/* a species card: photo, name and scientific name, its diet count (live's species card) */
function speciesRow(x, on) {
  const n = livePlansOf(x.id).length;
  return `<a class="row spcard" href="#/species/${x.id}"${on ? ' aria-current="true"' : ''}>${spThumb(x.id, 'spcard__ph')}<div class="row__t"><b>${esc(x.name)}</b><i>${esc(x.sci)}</i></div>
    <span class="spcard__n${n ? '' : ' spcard__n--0'}"><b>${n}</b><small>${n === 1 ? 'Diet' : 'Diets'}</small></span></a>`;
}

/* ---------- the species page (right) ---------- */
function plansAt(spId, scope, ref) { return sortPlans(D.plans.filter(p => p.sp === spId && p.scope === scope && (scope === 'species' || p.ref === ref))); }
function scopeCounts(spId) { const o = {}; LEVELS.forEach(l => { o[l] = livePlansOf(spId).filter(p => p.scope === l).length; }); return o; }
const planHref = p => `#/species/${p.sp}/${p.scope}${p.scope === 'species' ? '' : '/' + p.ref}/${p.id}`;
const spHref = (spId, scope = 'species', ref = null) => `#/species/${spId}${scope === 'species' ? '' : '/' + scope + (ref != null ? '/' + ref : '')}`;
function speciesHead(s) {
  const old = (D.oldPdfs || []).filter(x => x.sp === s.id), stat = (n, l, js) => js ? `<button onclick="${js}"><b>${n}</b><small>${l}</small></button>` : `<span><b>${n}</b><small>${l}</small></span>`;
  return `<header class="sphead"><div class="sphead__bar">${foldBtn()}<span class="sphead__sp"></span>${old.length ? `<button class="sphead__link" onclick="oldPdfs(${s.id})">${I('picture_as_pdf', 20)}${plural(old.length, 'Old PDF')}</button>` : ''}</div>
    <div class="sphead__id">${spThumb(s.id, 'sphead__ph')}<div><small>Species</small><h2>${esc(s.name)}</h2><i>${esc(s.sci)}</i></div></div>
    <div class="sphead__stats">${stat(speciesAnimals(s.id).length, 'Population')}${stat(placesOf(s.id, 'site').length, placesOf(s.id, 'site').length === 1 ? 'Site' : 'Sites', `sitesSheet(${s.id})`)}${stat(placesOf(s.id, 'enclosure').length, 'Enclosures')}</div></header>`;
}
function speciesPage(s, scope, ref, hist) {
  const tabs = `<div class="az-tabs rec__tabs" role="tablist">${hl(true)}${[['diets', 'Diets', spHref(s.id, scope, ref)], ['history', 'Version History', `#/species/${s.id}/history`]].map(([k, l, h]) => `<button class="az-tab" role="tab" aria-selected="${(k === 'history') === hist}" onclick="go('${h}')">${l}</button>`).join('')}</div>`;
  /* one floating New Plan button for the page (design system Add button, tablet pill; owner, 2 Dec 2026: "New Plan — can you give me
     a FAB"), in place of a New Plan link under every place */
  const fab = !hist && can('write') && livePlansOf(s.id).some(isBase) ? `<button class="az-fab az-fab--pill az-fab--no-nav spfab" onclick="newPlanFab(${s.id},'${scope}')">${I('add_circle', 20)}New Plan</button>` : '';
  return `<section class="col col--main" data-k="sppage-${s.id}">${speciesHead(s)}${tabs}
    <div class="col__body sppage${fab ? ' sppage--fab' : ''}" data-k="spb-${hist ? 'h' : scope}">${hist ? speciesHistoryBody(s) : speciesDiets(s, scope, ref)}</div>${hist ? '' : pasteBar(s.id, { scope, ref })}${fab}</section>`;
}
function speciesDiets(s, scope, ref) {
  const cnt = scopeCounts(s.id), hasBase = livePlansOf(s.id).some(isBase), wr = can('write');
  const chips = `<div class="chiprow scopechips">${LEVELS.map(l => `<button class="az-chip" aria-selected="${scope === l}" onclick="go('${spHref(s.id, l)}')">${LEVEL_ONE[l]}<small>${cnt[l]}</small></button>`).join('')}</div>`;
  let body;
  if (!hasBase && !plansAt(s.id, 'species').length) body = empty1(`${esc(s.name)} has no base diet yet`, '', 'sloth', wr ? btn('Create Species Diet', `startBase(${s.id})`, '', 'add') : '');
  else if (scope === 'species') body = planGroup(s.id, 'species', null) || empty1(`No species-wide diet for ${esc(s.name)}`, '', 'meerkat');
  else if (scope === 'animal') {
    const custom = [...new Set(D.plans.filter(p => p.sp === s.id && p.scope === 'animal').map(p => p.ref))];
    if (ref && !custom.includes(ref)) custom.unshift(ref);
    body = `${custom.length ? custom.map(r => placeGroup(s.id, 'animal', r, ref)).join('') : ''}<div class="padbtn"><button class="az-btn az-btn--outline" onclick="pickAnimal(${s.id})">${I('search', 20)}${custom.length ? 'Pick Another Animal' : 'Pick an Animal'}</button></div>`;
  } else {
    /* the place search belongs to one species and scope, and only applies where its box shows (more than 6 places): before, a search
       carried over and could hide every place with no box to clear it */
    if (S.plKey !== `${s.id}|${scope}`) { S.plKey = `${s.id}|${scope}`; S.plQ = ''; }
    const places = placesOf(s.id, scope), q = places.length > 6 ? (S.plQ || '').toLowerCase() : '', shown = places.filter(r => !q || placeName(scope, r).toLowerCase().includes(q));
    body = `${places.length > 6 ? `<div class="padsearch">${searchBox('plq', S.plQ || '', `Search ${LEVEL_ONE[scope]}s`, "S.plQ=this.value;render()")}</div>` : ''}
      ${shown.length ? placeList(s.id, scope, shown, ref) : empty1(places.length ? `No ${scope}s match your search.` : `No ${scope}s on record for this species.`, '', 'seal')}`;
  }
  return `<div class="sppage__chips">${chips}</div><div class="sppage__list">${body}</div>`;
}
/* the diets at one place, as cards; inactive and expired fold behind "Show Inactive" */
function planGroup(spId, scope, ref) {
  const all = plansAt(spId, scope, ref), live = all.filter(isLive), off = all.filter(p => !isLive(p)), k = `${spId}|${scope}|${ref}`;
  const rows = [...live, ...(S.inactive[k] ? off : [])].map(planRow).join('');
  if (!rows && !off.length) return '';
  return `<div class="plans">${rows}${off.length ? `<button class="offtoggle" onclick="S.inactive['${k}']=!${!!S.inactive[k]};render()">${I(S.inactive[k] ? 'expand_less' : 'expand_more', 20)}${S.inactive[k] ? 'Hide' : 'Show'} Inactive (${off.length})</button>` : ''}</div>`;
}
/* a diet card: its kind, when it runs, where it stands (live's diet card) */
function planRow(p) {
  const st = stateOf(p), when = whenText(p).replace('Every year, ', '');
  const status = !isLive(p) ? `<span class="tag">${esc(st.label)}</span>` : st.k === 'active' && (p.rec || p.from) ? '<span class="tag tag--yr">Currently Active</span>' : st.k !== 'active' ? `<span class="tag">${esc(st.label)}</span>` : '';
  const cert = isLive(p) && !p.shareOf && !isCertified(p) ? '<span class="tag tag--warn">Uncertified</span>' : '';
  return `<a class="dcard${isLive(p) ? '' : ' dcard--off'}" href="${planHref(p)}"><span class="davatar${isLive(p) ? '' : ' davatar--off'}">${I('restaurant')}</span>
    <div class="dcard__t"><b>${esc(dname(p))}</b><span class="dcard__m">${kindTag(p)}${forText(p) ? `<span>${esc(forText(p))}</span>` : ''}${when ? `<span>${esc(when)}</span>` : ''}</span>${status || cert || p.shareOf ? `<span class="tags">${status}${cert}${p.shareOf ? `<span class="tag tag--share">${I('link', 16)}Follows ${esc(sp(owner(p).sp).name)}</span>` : ''}</span>` : ''}</div>${I('chevron_right', 20)}</a>`;
}
const placeSub = (spId, scope, r) => scope === 'animal' ? (() => { const a = animal(r); return `${SEX[a.sex][1]} · ${enc(a.enc).name}`; })() : scope === 'site' ? plural(animalsAt(spId, 'site', r).length, 'animal') : placePath(scope, r).split(' › ').slice(0, -1).join(' › ');
/* a place and its diets (the animal scope, and version A) */
function placeGroup(spId, scope, r, ref) {
  const g = planGroup(spId, scope, r), n = plansAt(spId, scope, r).filter(isLive).length;
  return `<div class="place pcard${r === ref ? ' place--on' : ''}${g ? '' : ' pcard--none'}"><div class="place__h"><span class="place__ic">${I(LEVEL_ICON[scope], 20)}</span><div class="row__t"><b>${esc(placeName(scope, r))}</b><span>${esc(placeSub(spId, scope, r))}</span></div>${n ? '' : `<span class="pcard__n">No ${LEVEL_NAME[scope].toLowerCase()} diet</span>`}</div>${g}</div>`;
}
/* Site and Enclosure (no Section level since 5 Dec 2026) (owner, 2 Dec 2026: "Site, Section that need improvement"; picked on 3 Dec 2026: A · Place cards):
   one card per place, its name and diet count, its diets inside; a place with none is one short row */
function placeList(spId, scope, places, ref) {
  return places.map(r => placeGroup(spId, scope, r, ref)).join('');
}
/* New Plan from the floating button: the species-wide diet at once; at a place, pick the place first (an animal: pick the animal) */
function newPlanFab(spId, scope, pasteId = null) {
  const opt = pasteId ? `{from:plan(${pasteId}),paste:true}` : '{}', o = pasteId ? { from: plan(pasteId), paste: true } : {};
  if (scope === 'species') return startNew(spId, 'species', null, o);
  if (scope === 'animal') return pickAnimal(spId, true, pasteId);
  const places = placesOf(spId, scope);
  if (places.length === 1) return startNew(spId, scope, places[0], o);
  openSheet(() => ({ title: `Choose a ${LEVEL_ONE[scope]}`,
    body: `<div class="optgrid">${places.map(r => { const n = plansAt(spId, scope, r).filter(isLive).length; return `<button class="az-option" onclick="closeSheet();setTimeout(()=>startNew(${spId},'${scope}',${r},${opt}),240)"><span class="place__ic">${I(LEVEL_ICON[scope], 20)}</span><span class="az-pickrow__t"><b>${esc(placeName(scope, r))}</b><span>${esc(placeSub(spId, scope, r))} · ${n ? plural(n, 'diet') : 'No diet yet'}</span></span>${I('chevron_right', 24)}</button>`; }).join('')}</div>` }));
}
function vSpecies(parts) {
  const tsn = +parts[1], s = tsn ? sp(tsn) : null;
  if (!s) return speciesListCol(null) + `<section class="col col--main" data-k="sp-none"><div class="col__body col__body--center">${empty1('Pick a species', '', 'sloth')}</div></section>`;
  if (parts[2] === 'history') return speciesListCol(tsn) + speciesPage(s, 'species', null, true);
  const scope = LEVELS.includes(parts[2]) ? parts[2] : 'species';
  let ref = null, pid = null;
  if (scope === 'species') pid = +parts[3] || null; else { ref = parts[3] != null ? +parts[3] : null; pid = +parts[4] || null; }
  S.scope[tsn] = { level: scope, ref };
  const p = pid ? plan(pid) : null;
  return speciesListCol(tsn) + (p ? recordCol(p, { key: 'sprec', back: `go('${spHref(tsn, scope)}')` }) : speciesPage(s, scope, ref, false));
}

/* ---------- species diet history (SpeciesDietHistoryDrawer), in the right column ---------- */
S.shScope = 'all'; S.shKind = 'all'; S.shStatus = 'all';
/* owner, 2 Dec 2026: "Version History — show proper icon, show proper sentence" (a version timeline as the reference): what happened to
   this species' diets, newest first, as the design system's History; a saved version shows its number (the diet's newest in Teal ink),
   other events their icon; each says in a sentence what changed, then the diet it belongs to, then who • when */
function speciesHistoryBody(s) {
  const all = D.plans.filter(p => p.sp === s.id);
  const kindGrp = p => ['base', 'sex', 'age', 'weight'].includes(kindOf(p)) ? 'yr' : kindOf(p) === 'seasonal' ? 'sea' : 'tb';
  const okPlan = p => (S.shKind === 'all' || kindGrp(p) === S.shKind) && (S.shStatus === 'all' || (S.shStatus === 'active') === isLive(p));
  const evAll = D.events.filter(e => { const p = plan(e.plan); return p && p.sp === s.id && e.type !== 'shared'; });
  const list = evAll.filter(e => { const p = plan(e.plan); return (S.shScope === 'all' || p.scope === S.shScope) && okPlan(p); }).sort((a, b) => b.at.localeCompare(a.at));
  const tabs = [['all', 'All'], ...LEVELS.map(l => [l, LEVEL_ONE[l]])];
  const item1 = e => { const p = plan(e.plan), x = evText(e), where = `${LEVEL_NAME[p.scope]}${p.scope !== 'species' ? ` · ${placeName(p.scope, p.ref)}` : ''}`;
    return histItem(e, x, { verNow: owner(p).id === p.id ? p.ver : null, on: `<p class="hist__on"><a href="${planHref(p)}">${esc(dname(p))}</a> · ${esc(where)}</p>` }); };
  /* the same frame as the Diets tab (owner, 2 Dec 2026: "here also you have to follow"): the filters on the white band under the tabs,
     then the list; an empty result is one white page, not a card */
  return `<div class="sppage__chips shhist__f">
      <div class="chiprow">${tabs.map(([k, l]) => { const n = k === 'all' ? evAll.length : evAll.filter(e => plan(e.plan).scope === k).length; return `<button class="az-chip" aria-selected="${S.shScope === k}" onclick="S.shScope='${k}';render()">${l}<small>${n}</small></button>`; }).join('')}</div>
      <div class="filterline"><div class="az-segment seg-sm">${hl()}${[['all', 'All Kinds'], ['yr', 'Year-Round'], ['sea', 'Seasonal'], ['tb', 'Time-Bound']].map(([k, l]) => `<button aria-selected="${S.shKind === k}" onclick="S.shKind='${k}';render()">${l}</button>`).join('')}</div>
      <div class="az-segment seg-sm">${hl()}${[['all', 'All'], ['active', 'Active'], ['inactive', 'Inactive']].map(([k, l]) => `<button aria-selected="${S.shStatus === k}" onclick="S.shStatus='${k}';render()">${l}</button>`).join('')}</div></div></div>
      <div class="sppage__list shtl">${list.length ? `<div class="hist hist--tl hist--card">${list.map(item1).join('')}</div>` : empty1('No changes match', '', 'seal')}</div>`;
}

/* ---------- species sheets ---------- */
function photosSheet(spId) {
  const s = sp(spId);
  openSheet(() => ({ title: 'Photos', sub: `${esc(s.name)} · <i>${esc(s.sci)}</i>`, wide: true,
    body: `<div class="photos">${hasPhoto(spId) ? `<figure><img src="${spPhoto(spId)}" alt="${esc(s.name)}"><figcaption>Cover photo</figcaption></figure>` : ''}<button class="photos__add" onclick="toast('Add photo is outside this prototype')">${I('add_a_photo')}<span>Add Photo</span></button></div>` }), 'pop');
}
let OP = null;
/* owner, 2 Dec 2026: "old diet PDF — left side the list of PDFs, right side show the preview": one sheet, the list on the left (a picked
   row has the design system's picked outline), the chosen PDF's facts and its page on the right. Owner, 5 Dec 2026 (screenshot "why like
   this text"): the facts as rows, label and value, not a run of small text */
function oldPdfs(spId) {
  const list = D.oldPdfs.filter(x => x.sp === spId).sort((a, b) => b.at.localeCompare(a.at)); OP = list[0].id;
  openSheet(() => { const f = D.oldPdfs.find(x => x.id === OP), s = sp(spId);
    const ln = [92, 78, 85, 64, 88, 70, 80, 58].map(w => `<i style="width:${w}%"></i>`), lines = ln.join('');
    return { title: `Old Diet PDFs · ${esc(s.name)}`, fixed: true,
      body: `<div class="pdfsplit"><div class="pdfsplit__l" role="listbox" aria-label="Old diet PDFs">${list.map(x => `<button class="pdfrow${x.id === OP ? ' is-picked' : ''}" role="option" aria-selected="${x.id === OP}" onclick="OP=${x.id};drawSheet()"><span class="pdfrow__ic">${I('picture_as_pdf')}</span><span class="pdfrow__t"><b>${esc(x.name)}</b><span>Uploaded ${fmtDate(x.at, false)}</span></span></button>`).join('')}</div>
        <div class="pdfsplit__r"><div class="pdfmeta"><b>${esc(f.name)}</b><div class="whn pdffacts">${[['Uploaded By', user(f.by).name], ['Uploaded On', fmtDate(f.at)], ['Dietitian', user(f.diet).name], ...(f.note ? [['Note', f.note]] : [])].map(([k, v]) => `<div class="whn__r"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div></div>
          <div class="pdfpage" aria-label="Preview of ${esc(f.name)}"><div class="pdfpage__h">${I('picture_as_pdf', 20)}<b>${esc(f.name.replace(/\.pdf$/i, ''))}</b></div><small>${esc(s.name)} · <i>${esc(s.sci)}</i></small><div class="pdfpage__l">${lines}</div><div class="pdfpage__tb">${[...Array(12)].map(() => '<i></i>').join('')}</div><div class="pdfpage__l">${ln.slice(0, 4).join('')}</div></div></div></div>`,
      foot: `<button class="az-btn az-btn--outline" onclick="toast('Opened in a new tab')">${I('open_in_new', 20)}Open in New Tab</button><button class="az-btn" onclick="toast('Downloaded ${esc(f.name)}')">${I('download', 20)}Download</button>` }; });
}
function sitesSheet(spId) {
  const s = sp(spId);
  openSheet(() => { const rows = placesOf(spId, 'site').map(id => [id, animalsAt(spId, 'site', id).length]).sort((a, b) => b[1] - a[1]);
    return { title: 'Sites', sub: `${esc(s.name)} · <i>${esc(s.sci)}</i>`, body: rows.length ? `<div class="kvlist">${rows.map(([id, n]) => `<div class="kvrow">${I('location_on', 20)}<div class="row__t"><b>${esc(site(id).name)}</b><span>Site ID: ${id}</span></div><b>${plural(n, 'animal')}</b></div>`).join('')}<div class="kvrow kvrow--total"><span>Total</span><b>${plural(speciesAnimals(spId).length, 'animal')}</b></div></div>` : empty1('This species is not held at any site.', '', 'seal') }; }, 'pop');
}
S.apQ = ''; S.apSex = 'all';
function pickAnimal(spId, forNew = false, pasteId = null) {
  openSheet(() => { const q = S.apQ.toLowerCase(), cust = new Set(D.plans.filter(p => p.sp === spId && p.scope === 'animal').map(p => p.ref));
    const list = speciesAnimals(spId).filter(a => (S.apSex === 'all' || a.sex === S.apSex) && (!q || `${a.name} ${a.id} ${enc(a.enc).name}`.toLowerCase().includes(q)))
      .sort((a, b) => cust.has(b.id) - cust.has(a.id) || (!!b.name - !!a.name) || (a.name || '').localeCompare(b.name || ''));
    return { title: 'Pick an Animal', sub: esc(sp(spId).name),
      top: `<div class="sh__tools">${searchBox('apq', S.apQ, 'Search by Name or #ID…', 'S.apQ=this.value;drawSheet()')}<div class="chiprow">${[['all', 'All'], ['m', 'Male'], ['f', 'Female'], ['u', 'Undetermined']].map(([k, l]) => `<button class="az-chip" aria-selected="${S.apSex === k}" onclick="S.apSex='${k}';drawSheet()">${l}</button>`).join('')}</div></div>`,
      body: list.length ? `<div class="az-ac-list acgrid">${list.map(a => animalCard(a, { js: forNew ? `closeSheet();setTimeout(()=>startNew(${spId},'animal',${a.id}${pasteId ? `,{from:plan(${pasteId}),paste:true}` : ''}),240)` : `closeSheet();go('#/species/${spId}/animal/${a.id}')`, status: cust.has(a.id) ? 'Customised' : '' })).join('')}</div>` : empty1('No animals match', '', 'seal'), fixed: true }; });
}
function siteSheet() {
  openSheet(() => ({ title: 'Choose a Site', body: `<div class="optlist">${[['all', 'All Sites', `${D.sites.length} sites`], ...D.sites.map(x => [x.id, x.name, plural(D.animals.filter(a => section(enc(a.enc).section).site === x.id).length, 'animal')])].map(([id, n, sub]) =>
    `<button class="az-site${S.site === id ? '' : ''}" aria-checked="${S.site === id}" onclick="S.site=${id === 'all' ? "'all'" : id};S.spSite=null;closeSheet();render()"><span class="az-site__thumb thumbic">${I(id === 'all' ? 'apps' : 'location_on')}</span><span><span class="az-site__name">${esc(n)}</span><span class="az-site__sub">${esc(sub)}</span></span>${I(S.site === id ? 'radio_button_checked' : 'radio_button_unchecked', 24, S.site === id)}</button>`).join('')}</div>` }), 'pop');
}
function certFilter() {
  openSheet(() => ({ title: 'Diets', count: '4', body: `<div class="az-fby__l">${[['all', 'All'], ['cert', 'Certified'], ['uncert', 'Uncertified'], ['none', 'No Diet']].map(([k, l]) => `<button class="az-fby__o" role="radio" aria-checked="${S.spCert === k}" onclick="S.spCert='${k}';closeSheet();render()"><span class="az-fby__radio"></span>${l}</button>`).join('')}</div>` }), 'filter');
}
