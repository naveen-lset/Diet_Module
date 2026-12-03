// js/v-diets.js — Diet Directory (left: every diet identity, shared slots folded onto their owner; right: the diet) and
// the Diet Dashboard (left: the numbers — coverage by class, certified, by site; right: what a number means, or Diet Activity).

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
  const row = p => { const sh = sharers(p), lead = sp(p.sp).name + (sh.length > 1 ? ` +${sh.length - 1}` : '');
    return `<a class="row" href="#/diets/${p.id}"${p.id === cur ? ' aria-current="true"' : ''}><span class="davatar davatar--s${isLive(p) ? '' : ' davatar--off'}">${I('restaurant', 20)}</span>
      <div class="row__t"><b>${esc(p.name)}</b><span class="tags">${kindTag(p)}${!isLive(p) ? `<span class="tag">${esc(stateOf(p).label)}</span>` : !isCertified(p) ? '<span class="tag tag--warn">Uncertified</span>' : ''}${updatePending(p) ? '<span class="tag tag--warn">Update Pending</span>' : ''}</span><span>${esc(lead)}</span></div></a>`; };
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="dirlist">
    ${pageHead()}
    <div class="az-counttabs" role="tablist">${tabs.map(([k, l, n]) => `<button class="az-counttab" role="tab" aria-selected="${S.dTab === k}" onclick="S.dTab='${k}';go('#/diets')"><span class="az-counttab__in"><b>${n}</b><span>${l}</span></span></button>`).join('')}</div>
    <div class="lc"><div class="az-searchrow">${searchBox('dq', S.dQ, 'Search', "S.dQ=this.value;render()")}${locBtn()}${filterBtn(S.dUpd !== 'all' ? 1 : 0, 'updFilter()')}</div>
      <div class="chiprow">${[['all', 'All'], ['mammalia', 'Mammalia'], ['aves', 'Aves'], ['reptilia', 'Reptilia'], ['other', 'Other']].map(([k, l]) => `<button class="az-chip" aria-selected="${S.dCls === k}" onclick="S.dCls='${k}';render()">${l}</button>`).join('')}</div></div>
    ${S.dUpd !== 'all' || S.site !== 'all' ? `<div class="az-fchips">${siteChip()}${S.dUpd === 'all' ? '' : `<button class="az-fchip" onclick="S.dUpd='all';render()">${{ needs: 'Needs Verification', approved: 'Update Approved', any: 'Any Updated Diet' }[S.dUpd]}${I('close', 16)}</button>`}</div>` : ''}
    <div class="col__body"><div class="lcount">Diets (${list.length})</div>${list.length ? list.map(row).join('') : empty1('No diets match.', '', 'seal')}</div></section>`;
  const p = cur && plan(cur);
  return left + (p ? recordCol(p, { key: 'dirrec' }) : `<section class="col col--main" data-k="dir-none"><div class="col__body col__body--center">${empty1('No diets match.', '', 'seal')}</div></section>`);
}
function updFilter() {
  openSheet(() => ({ title: 'Updates', count: '4', body: `<div class="az-fby__l">${[['all', 'All'], ['needs', 'Needs Verification'], ['approved', 'Update Approved'], ['any', 'Any Updated Diet']].map(([k, l]) => `<button class="az-fby__o" aria-checked="${S.dUpd === k}" onclick="S.dUpd='${k}';closeSheet();go('#/diets')"><span class="az-fby__radio"></span>${l}</button>`).join('')}</div>` }), 'filter');
}

/* ---------- coverage, shared by the Diet Dashboard (the old separate Diet Dashboard page was removed on 3 Dec 2026) ---------- */
const CLASSES = [['mammalia', 'Mammalia', 'pets'], ['aves', 'Aves', 'raven'], ['reptilia', 'Reptilia', 'pest_control_rodent'], ['other', 'Other', 'set_meal']];
/* a species' state for coverage: certified (every live diet signed) · uncertified (any unsigned) · none */
const spState = id => !hasDiet(id) ? 'none' : spCertified(id) ? 'cert' : 'uncert';
function coverage(cls) {
  const list = D.species.filter(s => inSite(s.id, S.site) && (cls === 'all' || clsKey(s.cls) === cls));
  const c = { total: list.length, cert: 0, uncert: 0, none: 0, list }; list.forEach(s => c[spState(s.id)]++); c.with = c.cert + c.uncert; return c;
}
function shareBar(c) {
  const t = c.total || 1, seg = (n, k) => n ? `<i class="bar__s bar__s--${k}" style="flex:${n}"></i>` : '';
  return `<span class="bar" role="img" aria-label="${c.cert} certified, ${c.uncert} uncertified, ${c.none} no diet">${seg(c.cert, 'ok')}${seg(c.uncert, 'warn')}${seg(c.none, 'none')}${!c.total ? '<i class="bar__s bar__s--none" style="flex:1"></i>' : ''}</span>`;
}
/* ---------- Diet Dashboard (#/overview): the module's first page (owner, 2 Dec 2026: "make something like a dashboard, show stats, when I click it
   goes to that species listing"; B restyled after the owner's reference, then "Diet Coverage first, Needs Attention as one container,
   left and right in one row; after that Recent Changes, then site-wise"). Every number opens the species list with its filter on. ---------- */
/* a By Site tile opens the species of that site for this visit only (S.spSite): the module's own location filter, the Overview and the
   other pages stay as they were (before, the tile changed the site everywhere and kept it after a reload) */
function ovGo(o = {}) { S.spQ = ''; S.spCert = o.cert || 'all'; S.spCls = o.cls || 'all'; S.spHas = 'all'; S.spSite = o.site || null; go('#/species'); }
/* owner, 3 Dec 2026: "I don't know where I click, it goes to the Species listing page" — picked A: a › beside every figure that opens
   the list (the tiles and site tiles; the class and Needs Attention rows and the Recent Changes rows end in one too) */
const ovObj = o => '{' + Object.entries(o).map(([k, v]) => `${k}:${typeof v === 'number' ? v : `'${v}'`}`).join(',') + '}';
const ovTap = o => `ovGo(${ovObj(o)})`;
/* ---------- Quick Options (owner, 3 Dec 2026: "quick action has some animation with a proper popup"; "Diet by Species has to go to the
   species list"): the button on the Dashboard opens the other Diet pages over a dim, folding back into the button when closed. Picked on
   3 Dec 2026: A · Popup — a card grows out of the button, the pages as tiles two by two (the speed dial, B, was removed). The button turns
   into Close. A page opens as it starts, with the filters a Dashboard figure set cleared ---------- */
const QO_GO = { species: () => ovGo(), requests: () => { S.rTurn = false; S.rTab = 'all'; S.rQ = ''; go('#/requests'); }, diets: () => ovDir('all', 'all'),
  changes: () => go('#/changes'), import: () => go('#/import'), dupes: () => go('#/dupes') };
function qoOpen(btn) {
  if (!btn) return;
  const dev = $('.device'), d = dev.getBoundingClientRect(), k = d.width / dev.offsetWidth, b = btn.getBoundingClientRect();
  const right = Math.round((d.right - b.right) / k), bottom = Math.round((d.bottom - b.bottom) / k), above = bottom + Math.round(b.height / k) + 12;
  const items = PAGES.filter(p => p[0] !== 'overview' && p[3]());
  const badge = key => { const c = todo(key); return c ? `<b class="qo__n" aria-label="${c} ${key === 'diets' ? 'to certify' : 'waiting for you'}">${c}</b>` : ''; };
  const body = `<div class="qo qo--card" role="menu" aria-label="Quick Options" style="right:${right}px;bottom:${above}px"><div class="qo__t">Quick Options</div><div class="qo__grid">${items.map(([key, l, ic], i) => `<button class="qo__tile" role="menuitem" style="--i:${i}" onclick="qoGo('${key}')"><span class="qo__ic">${I(ic, 22)}</span><b>${esc(l)}</b>${badge(key)}</button>`).join('')}</div></div>`;
  closeMenu(); btn.classList.add('qo-src');
  $('#pop').innerHTML = `<div class="qo-scrim" onclick="qoClose()"></div>${body}<button class="az-fab az-fab--pill spfab qo__btn" style="right:${right}px;bottom:${bottom}px" onclick="qoClose()" aria-expanded="true">${I('close', 20)}Close</button>`;
}
/* fold it back into the button, then do what was picked */
function qoClose(then) {
  const p = $('#pop'); if (!p.querySelector('.qo')) { closeMenu(); if (then) then(); return; }
  if (calm()) { closeMenu(); if (then) then(); return; }
  p.classList.add('qo-out'); setTimeout(() => { closeMenu(); if (then) then(); }, 170);
}
function qoGo(key) { qoClose(QO_GO[key]); }
/* the Directory, opened from a Needs Attention row with only that row's filter on */
function ovDir(tab, upd) { S.dTab = tab; S.dUpd = upd; S.dQ = ''; S.dCls = 'all'; go('#/diets'); }
/* the Diet Dashboard (owner, 3 Dec 2026): "still this is not good looking visually" → picked A, the design system's dashboard parts
   (four Stat tiles, By Class | Needs Attention, Recent Changes, By Site as a Bar list) on white panels with nothing grey boxed inside;
   then "these sections need improvement" → picked By Class & Needs Attention B · Plain rows (no icon boxes, a hairline between rows,
   title and sub-line left, one 24 figure right; By Class's bar full width under its row) and Recent Changes B · List (what changed
   leads, the diet · species under it, status over the time at the right). Every figure and row opens the list behind it (a ›) */
function vOverview() {
  const all = coverage('all'), ch = (n = 20) => I('chevron_right', n);
  const pct = (a, b) => b ? `${Math.round(a / b * 100)}%` : '0%';
  /* diets as the Directory counts them: one per diet, the species sharing it folded in (before, every species added to a shared diet
     counted again: "24 of 29" here against 23 + 5 there) */
  const live = D.plans.filter(p => !p.shareOf && isLive(p) && (S.site === 'all' || sharers(p).some(x => inSite(x.sp, S.site)))), nC = live.filter(isCertified).length;
  const myReq = reqTodo().filter(r => S.site === 'all' || inSite(r.sp, S.site)).length;
  const panel = (title, sub, body, extra = '') => `<section class="ovp dbp"><div class="ovp__h"><b>${title}</b>${sub ? `<span>(${sub})</span>` : ''}${extra}</div><div class="dbp__b">${body}</div></section>`;
  /* Stat tiles: white, the tone's icon box; each opens the species list with its filter */
  const stat = (label, icon, n, tone, o) => `<button class="az-stat az-stat--${tone} dbstat" onclick="${ovTap(o)}"><span class="az-stat__txt"><span class="az-stat__value">${n}</span><span class="az-stat__label">${label}${I('chevron_right', 16)}</span></span><span class="az-stat__icon">${I(icon)}</span></button>`;
  const stats = `<div class="dbstats">${stat('Species Held', 'pets', all.total, 'turquoise', {})}${stat('Certified', 'verified', all.cert, 'green', { cert: 'cert' })}${stat('Uncertified', 'pending_actions', all.uncert, 'amber', { cert: 'uncert' })}${stat('No Diet', 'no_meals', all.none, 'coral', { cert: 'none' })}</div>`;
  /* By Class | Needs Attention: plain rows; each panel opens with a top line of the same height (the legend | the progress) */
  const row = r => `<button class="dbr dbr--plain" onclick="${r.js}"${r.aria ? ` aria-label="${r.aria}"` : ''}><span class="dbr__t"><b>${r.t}</b><span>${r.sub}</span></span><strong>${r.n}</strong>${ch()}${r.bar ? `<span class="dbr__bar">${r.bar}</span>` : ''}</button>`;
  const lg = (k, l) => `<span class="ovlg"><i class="lg lg--${k}"></i>${l}</span>`;
  const byClass = panel('By Class', '', `<div class="dbtop dblg">${lg('ok', 'Certified')}${lg('warn', 'Uncertified')}${lg('none', 'No diet')}</div><div class="dbrs">${CLASSES.map(([k, l]) => { const c = coverage(k);
    return row({ js: ovTap({ cls: k }), t: l, sub: `${c.cert} of ${c.total} certified`, n: pct(c.cert, c.total), bar: shareBar(c), aria: `${l}: ${c.cert} of ${c.total} certified` }); }).join('')}</div>`);
  const needs = [['Diets to certify', 'Waiting for a dietitian', live.length - nC, `ovDir('uncert','all')`],
    ['Updates to verify', 'Edited after certification', live.filter(updatePending).length, `ovDir('all','needs')`],
    ['Diet requests', 'Waiting for you', myReq, `S.rTurn=true;S.rTab='all';S.rQ='';go('#/requests')`],
    ['Species with no diet', 'Held, but no diet set', all.none, ovTap({ cert: 'none' })]];
  const progress = `<div class="dbtop dbprog"><div class="dbprog__l"><span><b>${nC}</b> of ${plural(live.length, 'diet')} certified</span><b>${pct(nC, live.length)}</b></div><div class="dbprog__tr"><i style="width:${live.length ? nC / live.length * 100 : 0}%"></i></div></div>`;
  const attention = panel('Needs Attention', '', `${progress}<div class="dbrs">${needs.map(([t, sub, n, js]) => row({ js, t, sub, n })).join('')}</div>`);
  /* Recent Changes (the last 7 days): a list, what changed first */
  const evs = D.events.filter(e => e.at.slice(0, 10) >= addDays(TODAY, -6) && (S.site === 'all' || inSite(plan(e.plan).sp, S.site))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const st = p => { const ok = isCertified(p); return pill(ok ? 'positive' : 'pending', ok ? 'Certified' : 'Uncertified'); };
  const recent = `<section class="ovp dbp"><div class="ovp__h"><b>Recent Changes</b><span>(Last 7 days)</span><a class="ovlink" onclick="go('#/changes')">View All${ch(18)}</a></div>
    ${evs.length ? `<div class="dbfeed">${evs.map(e => { const p = plan(e.plan);
      return `<button class="dbfeed__r" data-main onclick="go('#/diets/${owner(p).id}')">${spThumb(p.sp)}<span class="dbfeed__t"><b>${esc(evText(e).t)}</b><span>${esc(p.name)} · ${esc(sp(p.sp).name)}</span></span><span class="dbfeed__m">${st(p)}<time>${esc(fmtWhen(e.at))}</time></span>${ch()}</button>`; }).join('')}</div>`
      : empty1('No diet changes in the last 7 days.', '', 'meerkat')}</section>`;
  /* By Site: a Bar list of species per site (site blue), two columns when there are more than six; a row opens that site's species */
  const sites = D.sites.map(x => ({ x, list: D.species.filter(s => inSite(s.id, x.id)) })).filter(r => r.list.length && (S.site === 'all' || r.x.id === S.site)).sort((a, b) => b.list.length - a.list.length || a.x.name.localeCompare(b.x.name));
  const maxN = Math.max(1, ...sites.map(r => r.list.length));
  const bySite = sites.length ? panel('By Site', plural(sites.length, 'site'), `<div class="dbbars${sites.length > 6 ? ' dbbars--2' : ''}">${sites.map(r => `<button class="dbbars__r" onclick="${ovTap({ site: r.x.id })}"><span class="dbbars__l"><span>${esc(r.x.name)}</span><b>${r.list.length}</b>${ch(18)}</span><span class="dbbars__tr"><i style="width:${Math.max(4, r.list.length / maxN * 100)}%"></i></span></button>`).join('')}</div>`) : '';
  /* the site filter as chips across the top (owner, 3 Dec 2026: "Site Filters give me in Top Like Chips"): the module's location filter */
  const chips = `<div class="chiprow ovchips" role="tablist" aria-label="Site">${[['all', 'All Sites'], ...D.sites.map(x => [x.id, x.name])].map(([id, n]) => `<button class="az-chip" role="tab" aria-selected="${S.site === id}" onclick="S.site=${id === 'all' ? "'all'" : id};S.spSite=null;render()">${esc(n)}</button>`).join('')}</div>`;
  const waiting = PAGES.some(p => p[3]() && todo(p[0]));
  const fab = `<button class="az-fab az-fab--pill az-fab--no-nav spfab ovfab" onclick="qoOpen(this)" aria-haspopup="menu" aria-expanded="false">${I('bolt', 20)}Quick Options${waiting ? '<i class="ovfab__dot" aria-label="Something waits for you"></i>' : ''}</button>`;
  return `<section class="col col--solo" data-k="overview">${pageHead()}<div class="col__body ov__body"><div class="ov ov--a">${chips}${stats}<div class="ov__row dbrow">${byClass}${attention}</div>${recent}${bySite}</div></div>${fab}</section>`;
}
