// js/flows.js — the actions on a diet, each as live has it: certify (reach → alternatives check → confirm), withdraw, kitchen,
// verify, deactivate / reactivate, restore a version, make a copy, replace, add species, move species, transfer between scopes,
// unlink, the PDF. Short choices are popups; anything that needs a list and a preview is a full-screen cover in two columns.

/* ---------- certification ---------- */
let CF = null;
function startCertify(id) {
  const p = plan(id), o = certOwner(p), shared = sharers(p);
  const noAlt = o.feeds.flatMap(f => f.items.filter(l => !l.alt).map(l => item(l.item).name));
  CF = { id, step: p.scope === 'species' && isBase(p) && placesOf(p.sp, 'site').length > 1 ? 'reach' : noAlt.length ? 'alts' : 'confirm', reach: 'species', sites: [], ok: false, noAlt };
  openSheet(certStep, 'pop');
}
function certStep() {
  const p = plan(CF.id), o = certOwner(p), shared = sharers(p), others = shared.filter(x => x.sp !== p.sp);
  if (CF.step === 'reach') {
    const sites = placesOf(p.sp, 'site');
    if (!CF.sites.length) CF.sites = sites.filter(sid => !D.plans.some(x => x.sp === p.sp && x.scope === 'site' && x.ref === sid && isLive(x)));
    return { title: `Certify ${esc(o.name)}`, sub: 'How far does your certification reach?', wide: true,
      body: `
        ${seg([['species', 'Species-Wide'], ['site', 'Site-Wide']], CF.reach, "CF.reach='$K';drawSheet()")}
        ${CF.reach === 'site' ? `<div class="optlist">${sites.map(sid => { const on = CF.sites.includes(sid), has = D.plans.find(x => x.sp === p.sp && x.scope === 'site' && x.ref === sid && isLive(x));
          return `<button class="az-pickrow" aria-checked="${on}" onclick="CF.sites=${on ? `CF.sites.filter(x=>x!==${sid})` : `[...CF.sites,${sid}]`};drawSheet()">${I(on ? 'check_box' : 'check_box_outline_blank', 24, on)}<span class="az-pickrow__t"><b>${esc(site(sid).name)}</b><span>${plural(animalsAt(p.sp, 'site', sid).length, 'animal')}${has ? ` · has ${esc(dname(has))}` : ''}</span></span></button>`; }).join('')}</div>
          <button class="az-checkrow" aria-checked="${CF.ok}" onclick="CF.ok=!CF.ok;drawSheet()">${I(CF.ok ? 'check_box' : 'check_box_outline_blank', 24, CF.ok)}I confirm I am certifying for all these species.</button>` : ''}`,
      foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button>${CF.reach === 'site' ? `<button class="az-btn"${CF.sites.length && CF.ok ? '' : ' disabled'} onclick="certSites()">Certify for ${plural(CF.sites.length, 'Site')}</button>` : `<button class="az-btn" onclick="CF.step=CF.noAlt.length?'alts':'confirm';CF.ok=false;drawSheet()">Certify for ${plural(shared.length, 'Species', 'Species')}</button>`}` };
  }
  if (CF.step === 'alts') {
    return { title: `${plural(CF.noAlt.length, 'Item Has', 'Items Have')} No Alternative`.replace(/^1 Item Has/, '1 Item Has'), sub: 'If these run short, the kitchen has nothing to fall back on.',
      body: `<div class="taglist">${[...new Set(CF.noAlt)].map(n => `<span class="tag">${esc(n)}</span>`).join('')}</div>`,
      foot: `<button class="az-btn az-btn--outline" onclick="closeSheet();startEdit(${CF.id})"${canEdit(p) ? '' : ' disabled'}>Review Diet</button><button class="az-btn" onclick="CF.step='confirm';drawSheet()">Continue</button>` };
  }
  return { title: 'Certify This Diet', sub: esc(o.name),
    body: `<div class="nowafter"><div><small>Now</small><b>${o.dietitian ? `Certified by ${esc(user(o.dietitian).name)}` : o.kitchenBy ? 'Confirmed by Kitchen' : 'Uncertified'}</b></div>${I('arrow_forward')}<div><small>After</small><b>Certified by ${esc(me().name)}</b></div></div>
      <div class="az-label">Applies To</div><div class="optlist">${shared.map(x => `<div class="az-pickrow">${spThumb(x.sp)}<span class="az-pickrow__t"><b>${esc(sp(x.sp).name)}</b><span>${LEVEL_NAME[x.scope]}${x.scope !== 'species' ? ' · ' + esc(placeName(x.scope, x.ref)) : ''} · ${plural(eatersOf(x).length, 'animal')} today</span></span></div>`).join('')}</div>
      <button class="az-checkrow" aria-checked="${CF.ok}" onclick="CF.ok=!CF.ok;drawSheet()">${I(CF.ok ? 'check_box' : 'check_box_outline_blank', 24, CF.ok)}I confirm I am certifying every diet above</button>`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button><button class="az-btn"${CF.ok ? '' : ' disabled'} onclick="certDo()">${I('verified', 20)}Certify</button>` };
}
function certDo() { const p = plan(CF.id); certify(p); closeSheet(); toast(`Certified · ${certOwner(p).name}`); render(); }
function certSites() {
  const p = plan(CF.id), names = [];
  /* only the site diet this copy stands in for (same kind, sex, group and dates) is turned off; a seasonal or time-bound diet there stays */
  CF.sites.forEach(sid => { const key = identityKey({ ...p, scope: 'site', ref: sid }), ex = D.plans.find(x => x.sp === p.sp && x.scope === 'site' && x.ref === sid && isLive(x) && identityKey(x) === key);
    if (ex) { ex.active = false; log('deactivate', ex, { reason: 'Transition', remarks: 'Replaced by the certified species diet' }); }
    const n = transferScope(p, 'site', sid, 'copy', false); n.dietitian = S.user; n.dietAt = nowStamp(); log('cert', n, { from: null, to: S.user }); names.push(site(sid).name); });
  closeSheet(); toast(`${dname(p)} certified by ${me().name} for ${plural(names.length, 'site')}`); render();
}
function withdrawCert(id) {
  const p = plan(id), o = certOwner(p);
  confirmBox({ icon: 'remove_moderator', tone: 'err', title: 'Remove Dietician Certification', body: `${esc(o.name)} will no longer carry ${o.dietitian === S.user ? 'your' : esc(user(o.dietitian).name) + '’s'} certification. ${plural(sharers(p).reduce((s, x) => s + eatersOf(x).length, 0), 'animal is', 'animals are')} fed on it.`, ok: 'Remove Certification', danger: true, js: `uncertify(plan(${id}));toast('Dietician certification withdrawn');render()` });
}
function askKitchen(id) {
  confirmBox({ icon: 'soup_kitchen', tone: 'ok', title: 'Confirm by Kitchen', body: 'Confirm this diet and all species sharing it on behalf of the kitchen. It will count as certified and be available in Antz PDFs.', ok: 'Confirm', js: `kitchenConfirm(plan(${id}));toast('Confirmed by Kitchen');render()` });
}
function withdrawKitchen(id) { confirmBox({ icon: 'no_meals', tone: 'err', title: 'Withdraw Kitchen Confirmation', body: 'The diet will count as uncertified unless a dietitian has signed it.', ok: 'Withdraw', danger: true, js: `kitchenWithdraw(plan(${id}));toast('Kitchen confirmation withdrawn');render()` }); }
function doVerify(id) { verify(plan(id), true); toast('Diet verified'); render(); }
function restoreCert(id) {
  const o = certOwner(plan(id)), last = [...D.events].reverse().find(e => e.plan === o.id && e.type === 'cert' && e.to);
  confirmBox({ icon: 'settings_backup_restore', tone: 'ok', title: 'Restore Previous Certification?', body: `${esc(o.name)} will be certified by ${esc(user(last.to).name)} again.`, ok: 'Restore', js: `(()=>{const o=certOwner(plan(${id}));o.dietitian='${last.to}';o.dietAt=nowStamp();log('cert',o,{from:null,to:'${last.to}',restore:true});toast('Previous certification restored');render()})()` });
}
let AD = null;
function assignDietitian(id) {
  AD = { id, who: null, ok: false };
  openSheet(() => { const list = D.users.filter(u => u.perms.includes('dietician'));
    return { title: 'Certify as Dietician', sub: esc(certOwner(plan(id)).name),
      body: `<div class="optlist">${list.map(u => `<button class="az-pickrow" aria-checked="${AD.who === u.id}" onclick="AD.who='${u.id}';drawSheet()">${avatar(u.name)}<span class="az-pickrow__t"><b>${esc(u.name)}</b><span>${esc(u.title)}</span></span>${I(AD.who === u.id ? 'radio_button_checked' : 'radio_button_unchecked', 24, AD.who === u.id)}</button>`).join('')}</div>
        <button class="az-checkrow" aria-checked="${AD.ok}" onclick="AD.ok=!AD.ok;drawSheet()">${I(AD.ok ? 'check_box' : 'check_box_outline_blank', 24, AD.ok)}I confirm the dietician and every diet above</button>`,
      foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button><button class="az-btn"${AD.who && AD.ok ? '' : ' disabled'} onclick="certify(plan(AD.id),AD.who);closeSheet();toast('Dietician certification assigned');render()">Assign</button>` }; }, 'pop');
}

/* ---------- lifecycle ---------- */
let DA = null;
function askDeactivate(id, after = '') {
  const p = plan(id), b = deactivateBlock(p);
  if (b) return confirmBox({ icon: 'block', tone: 'warn', title: 'This Diet Can’t Be Deactivated', body: esc(b), ok: 'OK', js: '' });
  DA = { id, reason: '', remarks: '' };
  openSheet(() => ({ title: 'Deactivate This Diet?', sub: `${esc(dname(p))} · ${LEVEL_NAME[p.scope]}`,
    body: `
      ${fieldRow('Reason <span class="az-req">*</span>', sel('dar', CHANGE_REASONS.map(r => [r, r]), DA.reason, 'DA.reason=this.value;drawSheet()', '— Pick a Reason —'))}
      ${fieldRow('Remarks (Optional)', area('dam', DA.remarks, 'DA.remarks=this.value', 'Free-form context for the keeper / vet.'))}`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button><button class="az-btn az-btn--reject"${DA.reason ? '' : ' disabled'} onclick="deactivate(plan(DA.id),DA.reason,DA.remarks);closeSheet();toast('Diet deactivated');${after}render()">Deactivate</button>` }), 'pop');
}
function askReactivate(id) {
  const p = plan(id), b = reactivateBlock(p);
  if (b) return confirmBox({ icon: 'block', tone: 'warn', title: 'This Diet Can’t Be Reactivated', body: esc(b), ok: 'OK', js: '' });
  confirmBox({ icon: 'restart_alt', tone: 'ok', title: 'Reactivate This Diet?', body: 'This plan re-enters the precedence ladder for its scope. Animals it covers will eat it again.', ok: 'Reactivate', js: `reactivate(plan(${id}));toast('Diet reactivated');render()` });
}
let RV = null;
function askRestore(id, ver) {
  RV = { id, ver, reason: '' };
  openSheet(() => ({ title: `Restore Version ${ver}?`, sub: esc(dname(plan(id))),
    body: `${fieldRow('Reason <span class="az-req">*</span>', sel('rvr', CHANGE_REASONS.map(r => [r, r]), RV.reason, 'RV.reason=this.value;drawSheet()', 'Search Reasons'))}`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button><button class="az-btn"${RV.reason ? '' : ' disabled'} onclick="restoreGo()">Restore</button>` }), 'pop');
}
function restoreGo() {
  const err = restoreVersion(plan(RV.id), RV.ver, RV.reason);
  closeSheet();
  if (err) { setTimeout(() => confirmBox({ icon: 'block', tone: 'warn', title: 'This Version Can’t Be Restored', body: esc(err), ok: 'OK', js: '' }), 240); return; }
  toast(`Restored version ${RV.ver}`); render();
}
function viewVersion(oid, ver) {
  const o = plan(oid), v = o.versions.find(x => x.ver === ver);
  const fake = { ...o, feeds: v.feeds, qmode: v.qmode || o.qmode, bands: v.bands || o.bands, shareOf: null };
  openSheet(() => ({ title: `Version ${ver}`, sub: `${esc(o.name)} · until ${fmtWhen(o.versions.find(x => x.ver === ver + 1) ? o.versions.find(x => x.ver === ver + 1).at : (D.events.find(e => e.plan === oid && e.type === 'edit' && e.ver === ver + 1) || {}).at || v.at)}`, wide: true,
    body: mealTable(fake, { wide: true }) }), 'pop');
}

/* ---------- make a copy ---------- */
let MC = null;
function startCopy(id) {
  const p = plan(id); MC = { id, sp: p.sp, scope: p.scope === 'animal' ? 'species' : p.scope, ref: null };
  openSheet(() => { const places = MC.scope === 'species' ? [] : placesOf(MC.sp, MC.scope);
    if (MC.scope !== 'species' && !places.includes(MC.ref)) MC.ref = places[0] ?? null;
    const noBase = !livePlansOf(MC.sp).some(isBase) && MC.scope !== 'species';
    return { title: `Make a Copy of ${esc(dname(p))}`, sub: 'The copy is a new, separate diet with the same schedule. Review it in the editor before creating it.',
      body: `${fieldRow('Species', sel('mcs', D.species.slice().sort(spSort).map(s => [s.id, s.name]), MC.sp, 'MC.sp=+this.value;MC.ref=null;drawSheet()'))}
        ${fieldRow('Scope', `<div class="chiprow">${LEVELS.map(l => `<button class="az-chip" aria-selected="${MC.scope === l}" onclick="MC.scope='${l}';MC.ref=null;drawSheet()">${LEVEL_ONE[l]}</button>`).join('')}</div>`)}
        ${MC.scope !== 'species' ? (places.length ? fieldRow(LEVEL_ONE[MC.scope], sel('mcr', places.map(r => [r, placeName(MC.scope, r)]), MC.ref, 'MC.ref=+this.value;drawSheet()')) : `<div class="az-warnline">${I('error', 18)}This species has no animals at any ${MC.scope} — pick another scope.</div>`) : ''}
        ${noBase ? `<div class="az-warnline">${I('error', 18)}This species has no species-wide diet yet. Copy a year-round diet species-wide first.</div>` : ''}`,
      foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button><button class="az-btn"${(MC.scope !== 'species' && MC.ref == null) || noBase ? ' disabled' : ''} onclick="copyGo()">Continue</button>` }; }, 'pop');
}
function copyGo() {
  const src = plan(MC.id), k = kindOf(src);
  closeSheet();
  setTimeout(() => {
    /* live Make a copy: the bands, items, Daily amounts and notes; not the name, the age or weight group, the band amounts, the quantity
       mode or the reason (a copy starts on Standard). The kind follows the source: no dates → year-round, recurring → seasonal, else time-bound */
    const strip = d => d.feeds.forEach(f => f.items.forEach(l => { delete l.qf; delete l.qm; delete l.bq; }));
    if (MC.scope === 'species' && !livePlansOf(MC.sp).some(isBase)) { startBase(MC.sp); const o = owner(src); Object.assign(ED.draft, { feeds: clone(o.feeds), note: o.note, siteNote: o.siteNote, remark: o.remark, purpose: purposeOf(src) }); strip(ED.draft); ED.orig = ''; drawFlow(); return; }
    const want = !src.from && !src.to ? 'base' : src.rec ? 'seasonal' : 'timebound';
    startNew(MC.sp, MC.scope, MC.ref, { kind: want, from: src });
    if (want === 'seasonal' && ED.kind === 'seasonal') { ED.draft.from = src.from; ED.draft.to = src.to; }
    drawFlow();
  }, 240);
}

/* ---------- pick another diet: species (left) | their diets + preview (right) ---------- */
let PK = null;
function dietPicker(o) { PK = { q: '', cls: o.cls || 'all', sp: null, pl: null, ...o }; openFlow({ k: 'pk' + Date.now(), view: pickerView, dirty: () => false }); }
function pickerView() {
  /* the shared picker (dietSplit in editor.js): species left, the chosen diet right; the main button sits in the bar at the bottom */
  const body = dietSplit('PK', { k: { plan: 'pl' }, exclude: PK.exclude || [], near: PK.near ? sp(PK.near) : null, lockCls: !!PK.lockCls, mode: PK.mode || null, redraw: 'drawFlow()' });
  const x = PK.pl && plan(PK.pl);
  return { title: PK.title, body: `<div class="pkwrap">${PK.hint ? `<div class="pkhint">${I('info', 20)}<span>${esc(PK.hint)}</span></div>` : ''}${body}</div>`,
    foot: `<span class="ferr ferr--note">${x && PK.note ? esc(PK.note(x)) : ''}</span><button class="az-btn az-btn--outline" onclick="closeFlow()">Cancel</button><button class="az-btn"${x ? '' : ' disabled'} onclick="PK.done(plan(PK.pl))">${esc(x ? PK.button(x) : 'Pick a Diet')}</button>` };
}
function startReplace(id, unlink = false) {
  const p = plan(id), s = sp(p.sp);
  dietPicker({ title: unlink ? 'Unlink and Adopt Another Diet' : 'Replace With Another Diet', near: p.sp,
    cls: clsKey(s.cls), exclude: [p.sp], mode: owner(p).qmode, hint: `Replacing ${dname(p)} for ${s.name} · ${LEVEL_NAME[p.scope]}`,
    note: x => `${s.name} will follow ${dname(x)}. ${dname(p)} stays in History.`,
    button: x => `Follow ${sp(x.sp).name}’s Diet`,
    done: x => { const was = dname(p); const err = replaceWith(p, x); if (err) { toast(err); return; } closeFlow(); toast(unlink ? `Unlinked from ${was} — now follows ${dname(x)}` : `Diet replaced — now follows ${dname(x)}`); go(planHref(p)); } });
}
function startMoveSpecies(ownerId) {
  const o = plan(ownerId), slots = S.shSel.map(plan).filter(Boolean), clss = [...new Set(slots.map(x => clsKey(sp(x.sp).cls)))];
  /* the signer lock, as Replace Diet: a diet another dietitian signed can't be changed by moving its species away */
  if (lockedFor(o)) return confirmBox({ icon: 'block', tone: 'warn', title: 'This Diet Is Signed', body: `${esc(user(certOwner(o).dietitian).name)} signed ${esc(o.name)}. Only they or a Super Admin can move its species to another diet.`, ok: 'OK', js: '' });
  if (clss.length > 1) return confirmBox({ icon: 'block', tone: 'warn', title: 'Can’t Move These Species Together', body: 'Pick species of one class to move to another diet.', ok: 'OK', js: '' });
  dietPicker({ title: 'Adopt Another Species’ Diet', cls: clss[0], lockCls: true, exclude: [o.sp, ...slots.map(x => x.sp)], near: slots[0] && slots[0].sp,
    hint: `Adopting for ${andJoin(slots.map(x => sp(x.sp).name))}`,
    note: () => `${plural(slots.length, 'assignment')} will move. Current scopes and dates are retained.`,
    button: x => `Adopt ${sp(x.sp).name}’s Diet`,
    done: x => { slots.forEach(sl => replaceWith(sl, x)); S.shSel = []; closeFlow(); toast(`${plural(slots.length, 'species', 'species')} now follow ${dname(x)}`); render(); } });
}

/* ---------- add species to a diet: species (left) | scope, window, conflicts (right) ---------- */
let AS = null;
function startAddSpecies(ownerId) {
  AS = { id: ownerId, q: '', cls: 'all', pick: [], scope: 'species', win: 'yr', from: TODAY, to: addDays(TODAY, 30), sfrom: '06-01', sto: '08-31', keep: {}, site: {}, step: 1 };
  ACT_LAST = null;   /* the take-effect day starts on Today, not on the last day picked in an earlier editor */
  openFlow({ k: 'as' + Date.now(), view: addSpeciesView, dirty: () => AS && AS.pick.length > 0 });
}
/* Add a Species (live AddSpeciesToDietDialog), in live's two steps (owner's pick of three, 2 Dec 2026: "A · Two steps"):
   1 · pick the species (picked ones pinned on top) → Next · N Species; 2 · Scope and Window (a season as day and month), one amber
   notice for the species already on a diet (Overwrite All | Keep All), one line per species with a small Overwrite | Keep switch
   (Overwrite is off on a diet someone else signed), and live's count on the button: "Add 5 · Overwrite 2 · Skip 1". */
function asData() {
  const o = plan(AS.id), me1 = sp(o.sp), on = new Set(sharers(o).map(x => x.sp)), q = AS.q.toLowerCase();
  const pool = D.species.filter(s => !on.has(s.id) && (!q || `${s.name} ${s.sci}`.toLowerCase().includes(q)));
  const avail = pool.filter(s => AS.cls === 'all' || clsKey(s.cls) === AS.cls).sort(spSort);
  const genus = avail.filter(s => s.genus === me1.genus), family = avail.filter(s => s.family === me1.family && s.genus !== me1.genus);
  const res = AS.pick.map(sid => ({ sid, c: asConflict(sid) }));
  const add = res.filter(r => !r.c), over = res.filter(r => r.c && r.c.over), cant = res.filter(r => r.c && !r.c.over);
  const nOver = over.filter(r => !AS.keep[r.sid] && !lockedFor(r.c.p)).length, nSkip = over.length - nOver + cant.length;
  return { o, me1, pool, avail, genus, family, res, add, over, cant, nAdd: add.length, nOver, nSkip };
}
const asLabel = x => !AS.pick.length ? 'Pick a Species' : [x.nAdd && `Add ${x.nAdd}`, x.nOver && `Overwrite ${x.nOver}`, x.nSkip && `Skip ${x.nSkip}`].filter(Boolean).join(' · ') || 'Nothing to Add';
function asPickRow(s) {
  const c = AS.pick.includes(s.id), n = livePlansOf(s.id).length;
  return `<button class="aspick" aria-checked="${c}" onclick="asToggle(${s.id})">${I(c ? 'check_box' : 'check_box_outline_blank', 24, c)}${spThumb(s.id)}<span class="aspick__t"><b>${esc(s.name)}</b><i>${esc(s.sci)}</i></span><span class="aspick__n">${n ? plural(n, 'diet') : 'No diet'}</span></button>`;
}
function asPickList(x, { pinned = false } = {}) {
  const rest = x.avail.filter(s => !x.genus.includes(s) && !x.family.includes(s) && !(pinned && AS.pick.includes(s.id)));
  const g = l => l.filter(s => !(pinned && AS.pick.includes(s.id)));
  return `${pinned && AS.pick.length ? `<div class="grouphead">Selected (${AS.pick.length})</div>${AS.pick.map(id => asPickRow(sp(id))).join('')}` : ''}
    ${g(x.genus).length ? `<div class="grouphead grouphead--act"><span>More in the Same Genus</span><button class="linkbtn" onclick="AS.pick=[...new Set([...AS.pick,${x.genus.map(s => s.id).join(',')}])];drawFlow()">Add All ${x.genus.length}</button></div>${g(x.genus).map(asPickRow).join('')}` : ''}
    ${g(x.family).length ? `<div class="grouphead">Same Family</div>${g(x.family).map(asPickRow).join('')}` : ''}
    ${rest.length ? `<div class="grouphead">All Species</div>${rest.map(asPickRow).join('')}` : ''}${!x.avail.length ? empty1('No species match', '', 'seal') : ''}`;
}
const asTools = x => `${searchBox('asq', AS.q, 'Search Species', 'AS.q=this.value;drawFlow()')}<div class="chiprow">${[['all', 'All'], ['mammalia', 'Mammalia'], ['aves', 'Aves'], ['reptilia', 'Reptilia'], ['other', 'Other']].map(([k, l]) => `<button class="az-chip" aria-selected="${AS.cls === k}" onclick="AS.cls='${k}';drawFlow()">${l}<small>${x.pool.filter(s => k === 'all' || clsKey(s.cls) === k).length}</small></button>`).join('')}</div>`;
/* the season as day and month (the same picker as the diet editor), not typed MM-DD */
function asMd(key, label) { return `<button type="button" class="az-input az-input--select ddf ddf--date" onclick="MD={which:'${key}',v:AS['${key}'],step:false,set:v=>{AS['${key}']=v}};openSheet(()=>({...mdView(),title:'${label}'}))"><span>${fmtMD(AS[key])}</span>${I('calendar_month', 20)}</button>`; }
function asSettings() {
  const win = AS.win === 'tb' ? `<div class="cfpair">${dfield('asf', AS.from, 'AS.from=this.value;drawFlow()', { min: TODAY }).replace('__T__', 'From')}<i>–</i>${dfield('ast', AS.to, 'AS.to=this.value;drawFlow()', { min: AS.from || TODAY }).replace('__T__', 'To')}</div>`
    : AS.win === 'sea' ? `<div class="cfpair">${asMd('sfrom', 'From')}<i>–</i>${asMd('sto', 'To')}</div>` : '';
  return `<section class="cfcard"><div class="cfrows">${crow('Scope', seg([['species', 'Species-Wide'], ['site', 'Site-Wide']], AS.scope, "AS.scope='$K';drawFlow()"))}${crow('Window', seg([['yr', 'Year-Round'], ['sea', 'Seasonal'], ['tb', 'Time-Bound']], AS.win, "AS.win='$K';drawFlow()") + win)}</div></section>`;
}
/* live's amber notice: who already follows another diet here, and one choice for them all */
function asNotice(x) {
  if (!x.over.length) return '';
  const free = x.over.filter(r => !lockedFor(r.c.p)), allKeep = free.every(r => AS.keep[r.sid]), noneKeep = free.every(r => !AS.keep[r.sid]);
  const t = x.over.length === 1 ? `${esc(sp(x.over[0].sid).name)} already follows ${esc(dname(x.over[0].c.p))} at this scope and window` : `${x.over.length} species already follow another diet at this scope and window`;
  return `<div class="asnote">${I('warning', 20)}<span class="asnote__t">${t}</span>${x.over.length > 1 ? `<div class="az-segment seg-sm asnote__seg">${hl()}<button aria-selected="${noneKeep}"${free.length ? '' : ' disabled'} onclick="${free.map(r => `AS.keep[${r.sid}]=false`).join(';')};drawFlow()">Overwrite All</button><button aria-selected="${allKeep && free.length > 0}" onclick="${x.over.map(r => `AS.keep[${r.sid}]=true`).join(';')};drawFlow()">Keep All</button></div>` : ''}</div>`;
}
/* one picked species on one line: photo, names, its site (site-wide), Overwrite | Keep when it already has a diet, remove */
function asSelRow({ sid, c }) {
  const s = sp(sid), lock = c && c.over && lockedFor(c.p);
  const sub = !c ? 'Will follow this diet' : c.over ? `Has ${esc(dname(c.p))}${lock ? ` · signed by ${esc(user(certOwner(c.p).dietitian).name)}` : ''}` : esc(c.msg);
  const siteSel = AS.scope === 'site' ? sel('ass' + sid, placesOf(sid, 'site').map(x => [x, site(x).name]), AS.site[sid] ?? placesOf(sid, 'site')[0], `AS.site[${sid}]=+this.value;drawFlow()`).replace('__T__', `${esc(s.name)} · Site`).replace('class="az-input az-input--select ddf', 'class="az-input az-input--select ddf assite') : '';
  const sw = c && c.over ? `<div class="az-segment seg-sm asw">${hl()}<button aria-selected="${!AS.keep[sid] && !lock}"${lock ? ' disabled' : ''} onclick="AS.keep[${sid}]=false;drawFlow()">Overwrite</button><button aria-selected="${!!AS.keep[sid] || lock}" onclick="AS.keep[${sid}]=true;drawFlow()">Keep</button></div>` : c ? '<span class="tag">Can’t Add</span>' : '';
  return `<div class="assel${c && !c.over ? ' assel--off' : ''}">${spThumb(sid)}<span class="assel__t"><b>${esc(s.name)}</b><span>${sub}</span></span>${siteSel}${sw}${iconBtn('close', `Remove ${esc(s.name)}`, `asToggle(${sid})`)}</div>`;
}
function addSpeciesView() {
  const x = asData(), title = `Add a Species to ${x.o.name}`, sub = esc(x.me1.name);
  if (AS.step === 1) return { title, sub, body: `<div class="cfg asx asx--a" data-k="as-a1"><section class="cfcard asx__pick"><div class="asx__tools">${asTools(x)}</div><div class="asx__list">${asPickList(x, { pinned: true })}</div></section></div>`,
    foot: `<span class="ferr"></span><button class="az-btn"${AS.pick.length ? '' : ' disabled'} onclick="AS.step=2;drawFlow()">${AS.pick.length ? `Next · ${plural(AS.pick.length, 'Species', 'Species')}` : 'Pick a Species'}</button>` };
  const head = `<div class="asdiet"><span class="davatar">${I('restaurant')}</span><span class="asdiet__t"><b>${esc(x.o.name)}</b><span>${KIND_LABEL[kindOf(x.o)]} · ${LEVEL_NAME[x.o.scope]}</span></span>${certLine(x.o)}</div>`;
  return { title, sub, body: `<div class="cfg asx asx--a" data-k="as-a2">${head}${asSettings()}${asNotice(x)}<section class="cfcard"><header class="cfcard__h"><b>Species <small>${AS.pick.length}</small></b></header><div class="asgrp__b">${x.res.map(asSelRow).join('')}</div></section></div>`,
    foot: `<span class="ferr"></span><button class="az-btn az-btn--outline" onclick="AS.step=1;drawFlow()">Back</button><button class="az-btn"${x.nAdd + x.nOver ? '' : ' disabled'} onclick="asGo()">${esc(asLabel(x))}</button>` };
}
function asToggle(sid) { AS.pick = AS.pick.includes(sid) ? AS.pick.filter(x => x !== sid) : [...AS.pick, sid]; drawFlow(); }
function asWindow() { return AS.win === 'yr' ? {} : AS.win === 'tb' ? { from: AS.from, to: AS.to, rec: false } : { from: AS.sfrom, to: AS.sto, rec: true }; }
function asConflict(sid) {
  const w = asWindow(), hasBase = livePlansOf(sid).some(isBase);
  if (AS.scope === 'species' && AS.win === 'yr') { const b = livePlansOf(sid).find(isBase); return b ? { over: true, p: b } : null; }
  if (!hasBase) return { over: false, msg: 'Can’t add: it has no base diet yet' };
  const ref = AS.scope === 'site' ? (AS.site[sid] ?? placesOf(sid, 'site')[0]) : null;
  if (AS.scope === 'site' && ref == null) return { over: false, msg: 'Can’t add: not held at any site' };
  const tmp = { ...blankPlan(sid, AS.scope, ref), ...w, shareOf: AS.id };
  const dup = D.plans.find(x => x.active && x.sp === sid && identityKey(x) === identityKey(tmp));
  if (dup) return { over: true, p: dup };
  const err = checkNew(tmp); return err ? { over: false, msg: `Can’t add: ${err}` } : null;
}
function asGo() {
  activationDialog(() => {
    const o = plan(AS.id), names = [];
    AS.pick.forEach(sid => { const c = asConflict(sid), w = asWindow(), ref = AS.scope === 'site' ? (AS.site[sid] ?? placesOf(sid, 'site')[0]) : null;
      if (!c) { adopt(sid, o, AS.scope, ref, { ...w, activation: ACT.date }); names.push(sp(sid).name); }
      /* a diet someone else signed is never overwritten; an overwrite waits for the day picked, as the species added beside it do */
      else if (c.over && !AS.keep[sid] && !lockedFor(c.p)) { replaceOn(c.p, o, ACT.date); names.push(sp(sid).name); } });
    closeFlow(); toast(`Added to ${o.name}: ${names.join(', ')}`); S.tab = 'shared'; render();
  });
}

/* ---------- Super Admin: transfer scope, unlink copy ---------- */
let TS = null;
function startTransfer(id) {
  const p = plan(id); TS = { id, mode: 'copy', site: placesOf(p.sp, 'site')[0], who: 'only', sel: [], keepShare: true, keepCert: true, keepHist: true, replace: false, ok: false };
  openSheet(() => { const toSite = p.scope === 'species', others = sharers(p).filter(x => x.sp !== p.sp);
    const dest = D.plans.find(x => x.active && !isExpired(x) && x.sp === p.sp && x.id !== p.id && identityKey(x) === identityKey({ ...p, scope: toSite ? 'site' : 'species', ref: toSite ? TS.site : null }));
    const block = toSite && p.target ? 'Age and weight group diets can’t go to site scope.' : TS.mode === 'move' && isBase(p) && livePlansOf(p.sp).some(x => x.scope === 'species' && !isBase(x)) ? 'This base diet has other species-wide diets depending on it, so it can’t be moved.'
      : dest && !TS.replace ? `${toSite ? esc(site(TS.site).name) : 'Species-wide'} already has ${esc(dest.name)}. Tick “Deactivate the existing matching destination diet” to replace it.` : '';
    const ck = (k, t) => `<button class="az-checkrow" aria-checked="${TS[k]}" onclick="TS.${k}=!TS.${k};drawSheet()">${I(TS[k] ? 'check_box' : 'check_box_outline_blank', 24, TS[k])}${t}</button>`;
    return { title: `Copy or Move Diet Between Scopes`, sub: esc(dname(p)), wide: true,
      body: `${fieldRow('Action', seg([['copy', 'Copy'], ['move', 'Move']], TS.mode, "TS.mode='$K';drawSheet()"))}
        ${fieldRow('Destination', toSite ? sel('tss', placesOf(p.sp, 'site').map(x => [x, site(x).name]), TS.site, 'TS.site=+this.value;drawSheet()') : `<div class="az-picked">${I('pets')}<b>Species-Wide</b></div>`, toSite ? 'Site-wide: only animals at this site.' : '')}
        ${others.length ? fieldRow('Species to Transfer', `<div class="az-segment seg-sm">${hl()}${[['only', 'Only This Species'], ['sel', 'Selected Sharing Species'], ['all', 'All Eligible Sharing Species']].map(([k, l]) => `<button aria-selected="${TS.who === k}" onclick="TS.who='${k}';drawSheet()">${l}</button>`).join('')}</div>`) : ''}
        ${others.length && TS.who === 'sel' ? `<div class="optlist">${others.map(x => { const on = TS.sel.includes(x.id), ok = tsEligible(x);
          return `<button class="az-pickrow" aria-checked="${on}"${ok ? '' : ' disabled'} onclick="TS.sel=${on ? `TS.sel.filter(y=>y!==${x.id})` : `[...TS.sel,${x.id}]`};drawSheet()">${I(on ? 'check_box' : 'check_box_outline_blank', 24, on)}${spThumb(x.sp)}<span class="az-pickrow__t"><b>${esc(sp(x.sp).name)}</b><span>${ok ? `${LEVEL_NAME[x.scope]}${x.scope !== 'species' ? ' · ' + esc(placeName(x.scope, x.ref)) : ''}` : `Not held at ${esc(site(TS.site).name)}`}</span></span></button>`; }).join('')}</div>` : ''}
        <div class="optlist">${others.length && TS.who !== 'only' ? ck('keepShare', 'Keep selected species sharing one diet at the destination') : ''}${ck('keepCert', 'Retain dietician certification, kitchen confirmation and verification')}${ck('keepHist', 'Retain complete revision and audit history')}${ck('replace', 'Deactivate the existing matching destination diet and replace it')}</div>
        ${block ? `<div class="az-warnline">${I('error', 18)}${esc(block)}</div>` : ''}
        ${ck('ok', 'I have reviewed the destination and the effect on certification, history and feeding scope.')}`,
      foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button><button class="az-btn"${TS.ok && !block && !(others.length && TS.who === 'sel' && !TS.sel.length) ? '' : ' disabled'} onclick="tsGo()">${TS.mode === 'move' ? 'Move Diet' : 'Copy Diet'}</button>` }; }, 'pop');
}
/* a sharing species can go along when it lives at the destination site (species-wide: always) */
const tsEligible = x => plan(TS.id).scope !== 'species' || placesOf(x.sp, 'site').includes(TS.site);
function tsGo() {
  const p = plan(TS.id), toScope = p.scope === 'species' ? 'site' : 'species', ref = toScope === 'site' ? TS.site : null;
  const destOf = x => D.plans.filter(y => y.active && y.sp === x.sp && y.id !== x.id && identityKey(y) === identityKey({ ...x, scope: toScope, ref }));
  if (TS.replace) destOf(p).forEach(x => { x.active = false; log('deactivate', x, { reason: 'Transition', remarks: 'Replaced by a scope transfer' }); });
  /* the sharing species the person chose (Species to Transfer), each one only where it lives */
  const others = sharers(p).filter(x => x.sp !== p.sp);
  const go2 = (TS.who === 'all' ? others : TS.who === 'sel' ? others.filter(x => TS.sel.includes(x.id)) : []).filter(tsEligible);
  const n = transferScope(p, toScope, TS.site, TS.mode, TS.keepCert, TS.keepHist);
  let moved = 0, skipped = 0;
  go2.forEach(x => {
    if (destOf(x).length) { if (TS.replace) destOf(x).forEach(y => { y.active = false; log('deactivate', y, { reason: 'Transition', remarks: 'Replaced by a scope transfer' }); }); else { skipped++; return; } }
    /* Keep sharing: the species follows the new diet there; otherwise it gets its own copy of it */
    const w = { from: x.from, to: x.to, rec: x.rec, activation: TODAY };
    if (TS.keepShare) adopt(x.sp, n, toScope, ref, w);
    else transferScope({ ...clone(owner(p)), id: x.id, sp: x.sp, shareOf: null, ...w, name: owner(p).name.replace(sp(owner(p).sp).name, sp(x.sp).name) }, toScope, TS.site, 'copy', TS.keepCert, false);
    if (TS.mode === 'move') { x.active = false; log('deactivate', x, { reason: 'Transition', remarks: 'Moved by a scope transfer' }); }
    moved++;
  });
  closeSheet();
  toast(`${TS.mode === 'move' ? 'Moved' : 'Copied'} to ${toScope === 'site' ? site(TS.site).name : 'species-wide'} as ${dname(n)}${moved ? ` with ${plural(moved, 'sharing species', 'sharing species')}` : ''}${skipped ? ` · ${skipped} skipped: already ${skipped === 1 ? 'has' : 'have'} a diet there` : ''}`);
  go(planHref(n));
}
let UC = null;
function askUnlinkCopy(id) {
  const p = plan(id); UC = { id, keep: true };
  openSheet(() => ({ title: `Unlink and Copy ${esc(dname(p))}`,
    body: `
      <button class="az-checkrow" aria-checked="${UC.keep}" onclick="UC.keep=!UC.keep;drawSheet()">${I(UC.keep ? 'check_box' : 'check_box_outline_blank', 24, UC.keep)}Retain certification, kitchen confirmation and verification</button>`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button><button class="az-btn" onclick="const n=copyIndependent(plan(UC.id),UC.keep);closeSheet();toast('Independent diet '+dname(n)+' created');go(planHref(n))">Unlink and Create New Diet</button>` }), 'pop');
}

/* ---------- the diet PDF (live diet-pdf.ts), as a preview page ---------- */
function openPdf(id) {
  const p = plan(id), o = owner(p), s = sp(p.sp), n = nutrition(p);
  openFlow({ k: 'pdf' + id, dirty: () => false, view: () => ({ title: 'Diet PDF', sub: esc(o.name),
    actions: `<button class="az-btn" onclick="toast('PDF downloaded · ${esc(o.name)}.pdf')">${I('download', 20)}Download PDF</button>`,
    body: `<div class="pdfwrap"><article class="pdf">
      <header class="pdf__h"><img src="assets/antz-mark.svg" alt="" onerror="this.remove()"><div><b>${esc(o.name)}</b><span>${did(p)} · ${KIND_LABEL[kindOf(p)]} · ${LEVEL_NAME[p.scope]}${p.scope !== 'species' ? ' · ' + esc(placeName(p.scope, p.ref)) : ''}</span></div><span class="pdf__date">Printed ${fmtDate(TODAY)}</span></header>
      <div class="pdf__facts"><div><small>Species</small><b>${esc(s.name)}</b><i>${esc(s.sci)}</i></div><div><small>When</small><b>${esc(whenText(p) || 'All year')}</b></div><div><small>Animals Today</small><b>${eatersOf(p).length}</b></div><div><small>Certified</small><b>${o.dietitian ? esc(user(o.dietitian).name) : o.kitchenBy ? 'Kitchen' : 'Not certified'}</b></div></div>
      ${mealTable(p, { wide: true })}
      ${notesView(p)}
      <div class="pdf__nu"><span><b>${Math.round(n.tot[0])} kcal</b> per animal per day</span><span>Protein <b>${fmtNum(n.tot[1])} g</b></span><span>Fat <b>${fmtNum(n.tot[2])} g</b></span><span>Ca : P <b>${caP(n) ? fmtNum(caP(n)) + ' : 1' : '—'}</b></span></div>
      <footer class="pdf__f"><span>Antz · Kitchen & Diet</span><span>Version ${o.ver}</span></footer></article></div>` }) });
}
