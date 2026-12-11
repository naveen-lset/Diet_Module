// js/v-diets.js — Diet Directory (left: every diet identity, shared slots folded onto their owner; right: the diet) and
// the Diet Dashboard (#/overview: figures on top, then Diet Directory · Diet Requests · Recent Changes, set by the role; Quick Options).

/* ---------- Diet Directory ---------- */
S.dTab = 'all'; S.dUpd = 'all';
const hadEdit = p => D.events.some(e => e.plan === p.id && ['edit', 'restore'].includes(e.type));
function dirList() {
  const q = S.dQ.trim().toLowerCase();
  return D.plans.filter(p => !p.shareOf && (S.site === 'all' || sharers(p).some(x => inSite(x.sp, S.site)))
    && (S.dCls === 'all' || clsKey(sp(p.sp).cls) === S.dCls)
    && (!q || `${did(p)} ${p.name} ${sharers(p).map(x => sp(x.sp).name).join(' ')}`.toLowerCase().includes(q))
    && (S.dUpd === 'all' || (S.dUpd === 'needs' ? updatePending(p) : S.dUpd === 'approved' ? hadEdit(p) && !updatePending(p) : hadEdit(p))));
}
function vDirectory(parts) {
  const all = dirList(), live = all.filter(isLive);
  const nC = live.filter(isCertified).length;
  const list = (S.dTab === 'all' ? all : live.filter(p => (S.dTab === 'cert') === isCertified(p))).sort((a, b) => isLive(b) - isLive(a) || sp(a.sp).name.localeCompare(sp(b.sp).name) || KIND_ORDER[kindOf(a)] - KIND_ORDER[kindOf(b)]);
  let cur = +parts[1] || null; if (!cur && list[0]) cur = list[0].id;
  const tabs = [['all', 'All', all.length], ['cert', 'Certified', nC], ['uncert', 'Uncertified', live.length - nC]];
  /* a diet's card: its name and its ID in a small chip, then its tags (owner, 5 Dec 2026: "remove the species name here, show there the Diet ID") */
  const row = p => {
    return `<a class="row dircard" href="#/diets/${p.id}"${p.id === cur ? ' aria-current="true"' : ''}><span class="davatar davatar--s${isLive(p) ? '' : ' davatar--off'}">${I('restaurant', 20)}</span>
      <div class="row__t"><span class="dircard__n"><b>${esc(p.name)}</b><span class="tag dirid">${did(p)}</span></span><span class="tags">${kindTag(p)}${!isLive(p) ? `<span class="tag">${esc(stateOf(p).label)}</span>` : !isCertified(p) ? '<span class="tag tag--warn">Uncertified</span>' : ''}${updatePending(p) ? '<span class="tag tag--warn">Update Pending</span>' : ''}</span></div></a>`; };
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="dirlist">
    ${pageHead()}
    <div class="az-counttabs" role="tablist">${tabs.map(([k, l, n]) => `<button class="az-counttab" role="tab" aria-selected="${S.dTab === k}" onclick="S.dTab='${k}';go('#/diets')"><span class="az-counttab__in"><b>${n}</b><span>${l}</span></span></button>`).join('')}</div>
    <div class="lc"><div class="az-searchrow">${searchBox('dq', S.dQ, 'Search', "S.dQ=this.value;render()")}${locBtn()}${filterBtn(S.dUpd !== 'all' ? 1 : 0, 'updFilter()')}</div>
      <div class="chiprow">${[['all', 'All'], ['mammalia', 'Mammalia'], ['aves', 'Aves'], ['reptilia', 'Reptilia'], ['other', 'Other']].map(([k, l]) => `<button class="az-chip" aria-selected="${S.dCls === k}" onclick="S.dCls='${k}';render()">${l}</button>`).join('')}</div></div>
    ${S.dUpd !== 'all' || S.site !== 'all' ? `<div class="az-fchips">${siteChip()}${S.dUpd === 'all' ? '' : `<button class="az-fchip" onclick="S.dUpd='all';render()">${{ needs: 'Needs Verification', approved: 'Update Approved', any: 'Any Updated Diet' }[S.dUpd]}${I('close', 16)}</button>`}</div>` : ''}
    <div class="col__body dirlist"><div class="lcount">Diets (${list.length})</div>${list.length ? list.map(row).join('') : empty1('No diets match.', '', 'seal')}</div></section>`;
  const p = cur && plan(cur);
  return left + (p ? recordCol(p, { key: 'dirrec' }) : `<section class="col col--main" data-k="dir-none"><div class="col__body col__body--center">${empty1('No diets match.', '', 'seal')}</div></section>`);
}
function updFilter() {
  openSheet(() => ({ title: 'Updates', count: '4', body: `<div class="az-fby__l">${[['all', 'All'], ['needs', 'Needs Verification'], ['approved', 'Update Approved'], ['any', 'Any Updated Diet']].map(([k, l]) => `<button class="az-fby__o" aria-checked="${S.dUpd === k}" onclick="S.dUpd='${k}';closeSheet();go('#/diets')"><span class="az-fby__radio"></span>${l}</button>`).join('')}</div>` }), 'filter');
}

/* ---------- coverage: the species list's figures and the Dashboard's "Species with a Diet" ---------- */
/* a species' state for coverage: certified (every live diet signed) · uncertified (any unsigned) · none */
const spState = id => !hasDiet(id) ? 'none' : spCertified(id) ? 'cert' : 'uncert';
function coverage(cls) {
  const list = D.species.filter(s => inSite(s.id, S.site) && (cls === 'all' || clsKey(s.cls) === cls));
  const c = { total: list.length, cert: 0, uncert: 0, none: 0, list }; list.forEach(s => c[spState(s.id)]++); c.with = c.cert + c.uncert; return c;
}
/* certified · uncertified · none as one bar (the Kitchen's dashboard) */
function shareBar(c) {
  const t = c.total || 1, seg = (n, k) => n ? `<i class="bar__s bar__s--${k}" style="flex:${n}"></i>` : '';
  return `<span class="bar" role="img" aria-label="${c.cert} certified, ${c.uncert} uncertified, ${c.none} no diet">${seg(c.cert, 'ok')}${seg(c.uncert, 'warn')}${seg(c.none, 'none')}${!c.total ? '<i class="bar__s bar__s--none" style="flex:1"></i>' : ''}</span>`;
}
/* the species list with a filter, for this visit only (S.spSite is the list's own site; the module's site filter stays as it was) */
function ovGo(o = {}) { S.spQ = ''; S.spCert = o.cert || 'all'; S.spCls = o.cls || 'all'; S.spHas = o.has || 'all'; S.spSite = o.site || null; go('#/species'); }
function ovDir(tab, upd) { S.dTab = tab; S.dUpd = upd; S.dQ = ''; S.dCls = 'all'; go('#/diets'); }

/* ---------- Diet Dashboard (#/overview): the module's first page, the same for every role and set by the role (owner, 5 Dec 2026, the
   dashboard-by-role mockup, picked after four rounds): "three tabs, Diet Directory, Diet Requests, Recent Changes; on the top a status like
   Species Has Diet" (no Certified / Uncertified / No Diet / Species Held); the top as white figure tiles, no arrows; v2's underline tabs on the
   page colour; every diet its own card (the name and its ID in a small chip, then the line Diet Details gives it), all of them by infinite
   scroll; the Requests page's own chips and request cards, two a row; Quick Options = Raise Request · Import Diet · Remove Diet Duplicates,
   each for the roles that may (none: no button). The request chain starts on Diet Requests, the diet roles on the Diet Directory. ---------- */
S.ovTab = null; S.ovN = 20; S.ovQ = '';
const OV_STEP = 20;
/* every role opens on the Diet Directory (owner, 5 Dec 2026: "when I click the Diet it has to enter the Diet Directory, not Requests") */
const ovStart = () => 'dir';
const ovSiteOk = p => S.site === 'all' || sharers(p).some(x => inSite(x.sp, S.site));
/* every diet at the site picked, one per diet (shared slots fold onto their owner), as the Directory orders them: live first, species A–Z.
   Its own search (not the Directory's, whose class and update filters would hide diets here) */
function ovDiets() {
  const q = S.ovQ.trim().toLowerCase();
  return D.plans.filter(p => !p.shareOf && ovSiteOk(p) && (!q || `${did(p)} ${p.name} ${sharers(p).map(x => sp(x.sp).name).join(' ')}`.toLowerCase().includes(q)))
    .sort((a, b) => isLive(b) - isLive(a) || sp(a.sp).name.localeCompare(sp(b.sp).name) || KIND_ORDER[kindOf(a)] - KIND_ORDER[kindOf(b)]);
}
/* a diet's card (v2's diet card): the name and the ID chip; Year-Round · where · when; the Directory's own tags when it has any (owner, 5 Dec 2026:
   no species name, no › on the right, as the Directory list) */
function ovDietCard(p) {
  const tags = `${!isLive(p) ? `<span class="tag">${esc(stateOf(p).label)}</span>` : !isCertified(p) ? '<span class="tag tag--warn">Uncertified</span>' : ''}${updatePending(p) ? '<span class="tag tag--warn">Update Pending</span>' : ''}`;
  return `<a class="dcard ovdcard${isLive(p) ? '' : ' dcard--off'}" href="#/diets/${p.id}" data-main><span class="davatar${isLive(p) ? '' : ' davatar--off'}">${I('restaurant')}</span>
    <div class="dcard__t"><span class="ovdcard__n"><b>${esc(p.name)}</b><span class="tag ovid">${did(p)}</span></span><span class="ovdcard__l">${esc(dietLine(p))}</span>${tags ? `<span class="tags">${tags}</span>` : ''}</div></a>`;
}
/* the third figure: the count of the role's first chip in its own view (Pending; the kitchen: New), as the Requests page counts it */
function ovReqFig() {
  const t = rqTabs()[0], who = rqWhoOpts()[0][0];
  return [`${t[1]} Requests`, rqBase(who).filter(t[2]).length, `S.ovTab='req';S.rWho='${who}';S.rTab='${t[0]}';S.rTurn=false;render()`];
}
const ovRecent = () => D.events.filter(e => e.at.slice(0, 10) >= addDays(TODAY, -6) && (S.site === 'all' || inSite(plan(e.plan).sp, S.site))).sort((a, b) => b.at.localeCompare(a.at));
/* infinite scroll: 20 diets at a time; near the foot of the page the next 20 come in (and again while the page is too short to scroll) */
function ovMore() { const b = $('.ov__body'); if (!b || S.ovTab !== 'dir' || !$('.ovload')) return; if (b.scrollHeight - b.scrollTop - b.clientHeight < 240) { S.ovN += OV_STEP; render(); } }
document.addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('ov__body')) { ovMore(); ovSplitFit(); } }, true);
addEventListener('resize', () => ovSplitFit());
function vOverview() {
  if (!S.ovTab) S.ovTab = ovStart();
  /* back from a diet opened on a Diet Changes request: the Overview where it was scrolled */
  if (S.ovY != null) { const y = S.ovY; S.ovY = null; setTimeout(() => { const b = $('.ov__body'); if (b) b.scrollTop = y; }, 0); }
  const ch = (n = 20) => I('chevron_right', n), port = S.frame === 'tab-p';
  const figs = [['Species with a Diet', coverage('all').with, `ovGo({has:'with'})`], ['Live Diets', D.plans.filter(p => !p.shareOf && isLive(p) && ovSiteOk(p)).length, `ovDir('all','all')`], ovReqFig()];
  const tiles = `<div class="ovtiles">${figs.map(([l, n, js]) => `<button class="ovtile" onclick="${js}"><b>${n}</b><span>${l}</span></button>`).join('')}</div>`;
  /* the tabs as on the species page (owner, 5 Dec 2026: "this kind of tabs has to be there in the Dashboard"): the white bar across the page
     with its shadow, then a white band with the tab's own controls (the grey search, the request chips, Last 7 days); both stay on top */
  const tabs = `<div class="az-tabs rec__tabs ovtabs" role="tablist">${hl(true)}${[['dir', 'Diet Directory'], ['req', 'Diet Changes'], ['chg', 'Recent Changes']].map(([k, l]) => `<button class="az-tab" role="tab" aria-selected="${S.ovTab === k}" onclick="S.ovTab='${k}';S.ovN=${OV_STEP};render()">${l}</button>`).join('')}</div>`;
  let band, panel;
  if (S.ovTab === 'dir') {
    /* the Diet Directory tab is the species list (owner, 5 Dec 2026: "it has to be the species diet list, with the class filters and filters"):
       the Diet by Species list's search, filter and class chips (its own S.spQ / S.spCert / S.spCls), a card per species */
    const keep = S.spCls; S.spCls = 'all'; const allSp = speciesFiltered({ ignoreHas: true }); S.spCls = keep;
    const list = speciesFiltered({ ignoreHas: true }), shown = list.slice(0, S.ovN), more = list.length > shown.length;
    const cls = [['all', 'All'], ['mammalia', 'Mammalia'], ['aves', 'Aves'], ['reptilia', 'Reptilia'], ['other', 'Other']];
    band = `<div class="az-searchrow">${searchBox('ovq', S.spQ, 'Search', `S.spQ=this.value;S.ovN=${OV_STEP};render()`)}${filterBtn(S.spCert !== 'all' ? 1 : 0, 'certFilter()')}</div>
      <div class="chiprow">${cls.map(([k, l]) => `<button class="az-chip" aria-selected="${S.spCls === k}" onclick="S.spCls='${k}';S.ovN=${OV_STEP};render()">${l}<small>${allSp.filter(x => k === 'all' || clsKey(x.cls) === k).length}</small></button>`).join('')}</div>`;
    panel = `<div class="ovdir"><div class="ovcount">Species (${list.length})</div>
      ${shown.length ? `<div class="ovgrid ovsp${port ? ' ovgrid--1' : ''}">${shown.map(x => speciesRow(x, false).replace('class="row spcard"', 'class="row spcard" data-main')).join('')}</div>` : `<div class="ovempty">${empty1(S.spQ ? `No species match “${esc(S.spQ)}”` : 'No species match the filters', '', 'seal')}</div>`}
      ${more ? `<div class="ovload" aria-live="polite"><span class="ovload__dot"></span>Loading more species · ${shown.length} of ${list.length}</div>` : ''}</div>`;
    if (more) setTimeout(ovMore, 60);
  } else if (S.ovTab === 'req') {
    /* Diet Changes: the requests, the list on the left and the request picked on the right, without leaving the Overview (owner, 5 Dec 2026:
       "left side listing, right side details page, don't go one more step") */
    rqInit();
    const base = rqBase(S.rWho), list = base.filter(rqTabs().find(t => t[0] === S.rTab)[2]).sort(rqSort);
    const cur = list.find(r => r.id === S.ovRq) || list[0] || null;
    band = `<div class="ovreq__h">${rqChips(base, 'dash')}<a class="ovlink" onclick="S.rTurn=false;S.rQ='';go('#/requests')">View All${ch(18)}</a></div>`;
    panel = list.length ? `<div class="ovsplit"><div class="ovsplit__l">${list.map(r => reqCard(r, cur && r.id === cur.id, false, `S.ovRq='${r.id}';render()`)).join('')}</div>
        <div class="ovsplit__r">${reqCol(cur, true)}</div></div>`
      : `<div class="ovempty">${empty1(S.rTab === 'pending' ? 'Nothing waiting' : 'No requests here', '', 'meerkat', can('request') ? btn('New Request', 'startRequest()', '', 'add') : '')}</div>`;
    if (cur) setTimeout(ovSplitFit, 0);
  } else {
    const evs = ovRecent();
    band = `<div class="ovband__h"><span>Last 7 days</span><a class="ovlink" onclick="go('#/changes')">View All Changes${ch(18)}</a></div>`;
    panel = evs.length ? `<section class="ovp dbp"><div class="dbfeed">${evs.slice(0, 10).map(e => { const p = plan(e.plan);
        return `<button class="dbfeed__r" data-main onclick="go('#/diets/${owner(p).id}')">${spThumb(p.sp)}<span class="dbfeed__t"><b>${esc(evText(e).t)}</b><span>${esc(p.name)} · ${esc(sp(p.sp).name)} · ${esc(user(e.by).name)}</span></span><span class="dbfeed__m"><time>${esc(fmtWhen(e.at))}</time></span>${ch()}</button>`; }).join('')}</div></section>`
      : `<div class="ovempty">${empty1('No diet changes in the last 7 days.', '', 'meerkat')}</div>`;
  }
  const bar = `<div class="ovbar">${tabs}<div class="ovband">${band}</div></div>`;
  /* the site filter as chips across the top (owner, 3 Dec 2026: "Site Filters give me in Top Like Chips"): the module's location filter */
  const chips = `<div class="chiprow ovchips" role="tablist" aria-label="Site">${[['all', 'All Sites'], ...D.sites.map(x => [x.id, x.name])].map(([id, n]) => `<button class="az-chip" role="tab" aria-selected="${S.site === id}" onclick="S.site=${id === 'all' ? "'all'" : id};S.spSite=null;S.ovN=${OV_STEP};render()">${esc(n)}</button>`).join('')}</div>`;
  /* New Request straight to the form (owner, 5 Dec 2026: "instead of the Quick actions show directly New Request"), for those who raise requests;
     the other actions (Import Diet, Remove Diet Duplicates, Diet Masters) in the header's ⋮ menu, for the roles that may */
  const fab = can('request') ? `<button class="az-fab az-fab--pill az-fab--no-nav spfab ovfab" onclick="startRequest()">${I('add_circle', 20)}New Request</button>` : '';
  const menu = OV_MENU().length ? iconBtn('more_vert', 'Menu', 'ovMenu(event)') : '';
  return `<section class="col col--solo" data-k="overview">${pageHead(menu)}<div class="col__body ov__body"><div class="ov ov--a">${chips}${tiles}${bar}${panel}</div></div>${fab}</section>`;
}
/* ---------- the Overview's ⋮ menu (owner, 5 Dec 2026: Quick Options gave way to New Request; the other actions sit in the menu) ---------- */
const OV_MENU = () => [['import', 'Import Diet', 'upload_file', can('import'), "go('#/import')"], ['dupes', 'Remove Diet Duplicates', 'difference', can('write') || can('super'), "go('#/dupes')"],
  ['masters', 'Diet Masters', 'inventory_2', can('masters'), "go('#/masters')"]].filter(x => x[3]);
function ovMenu(ev) { openMenu(ev, OV_MENU().map(([, l, ic, , js]) => ({ icon: ic, label: l, js }))); }
/* the request beside the list stays in view while the list scrolls, just under the tabs, and is never taller than the space left on the screen
   from where it is now, so its status bar with the actions (Approve, Reject, Acknowledge, Confirm Start Date, Updated) is always in view
   (owner, 5 Dec 2026: "if the Dietitian has to approve a request from the Overview, there are no actions": the bar sat below the screen) */
function ovSplitFit() {
  const b = $('.ov__body'), bar = $('.ovbar'), r = $('.ovsplit__r'); if (!b || !bar || !r) return;
  const k = (b.getBoundingClientRect().height / (b.clientHeight || 1)) || 1, stick = bar.offsetHeight + 12;
  r.style.top = stick + 'px';
  const top = Math.max(stick, (r.getBoundingClientRect().top - b.getBoundingClientRect().top) / k);
  r.style.maxHeight = Math.max(280, Math.floor(b.clientHeight - top - 16)) + 'px';
}
