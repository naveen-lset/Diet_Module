// js/record.js — one diet plan in the right column (live DietPlanCard): name, kind, where, status, the certification line,
// Items | Nutrition | Shared | History, the notes, the ⋮ actions and the one main action for the person viewing.

const spPhoto = id => `assets/species/${id}.jpg`;
const hasPhoto = id => [127302, 132735, 134467, 135332, 150254, 161818, 195022, 195064, 235859, 360599].includes(id);
const CLASS_ICON = { mammalia: 'pets', aves: 'raven', reptilia: 'pest_control_rodent', teleostei: 'set_meal' };
const CLASS_NAME = { mammalia: 'Mammalia', aves: 'Aves', reptilia: 'Reptilia', teleostei: 'Other' };
const clsKey = c => ['mammalia', 'aves', 'reptilia'].includes(c) ? c : 'other';
/* no photo: the Antz logo on the Secondary tint (owner, 2 Dec 2026: "if species images are not there show Antz logo"; the design
   system's Animal card does the same, .az-ac-ph__sil--logo) */
const ANTZ_LOGO = 'assets/antz-mark.svg';
const spThumb = (id, cls = '') => hasPhoto(id) ? `<span class="thumb48 ${cls}"><img src="${spPhoto(id)}" alt="" loading="lazy"></span>` : `<span class="thumb48 thumb--logo ${cls}"><img src="${ANTZ_LOGO}" alt=""></span>`;
const kindTag = p => `<span class="tag">${KIND_LABEL[kindOf(p)]}</span>`;
const statusTag = p => { const s = stateOf(p); return s.k === 'active' ? '' : pill(s.tone, s.label); };
const certTag = p => !isLive(p) ? '' : isCertified(p) ? '' : pill('pending', 'Uncertified');
/* the line under a plan's name: dates or who it is for, or since when */
function planLine(p) {
  const bits = [forText(p), whenText(p)].filter(Boolean);
  if (!bits.length) bits.push(p.scope === 'species' ? 'All year' : `All year · ${placeName(p.scope, p.ref)}`);
  else if (p.scope !== 'species') bits.push(placeName(p.scope, p.ref));
  return bits.join(' · ');
}

/* ---------- the record ---------- */
function recordCol(p, { key = 'rec', back = '' } = {}) {
  if (!p) return '';
  if (S.tabFor !== p.id) { S.tabFor = p.id; S.tab = 'items'; S.shSel = []; }
  const o = owner(p), shared = sharedCount(p), animals = eatersOf(p).length;
  /* Diet Details (owner's pick, 2 Dec 2026, from the header variations: "use this and make one version"): the teal header with the way
     back, "Diet Details", Edit (only when you can), the PDF and the menu; the diet's name over one line (type · where · when · who for);
     then a band of figures as on the species header (Feeding Times · Items · Animals Today · Species; the last two open the animals
     sheet and Applied To). Overview sits on the page colour: the certification card, the day switch, the table, the notes. */
  const tabs = [['items', 'Overview'], ['nutrition', 'Nutrition'], ['shared', shared ? `Applied To ${shared}` : 'Applied To'], ['history', 'History']];
  const editBtn = canEdit(p) ? `<span class="rec__acts"><button class="az-btn az-btn--compact dhead__edit" onclick="startEdit(${p.id})">${I('edit', 20)}Edit</button></span>` : '';
  const line = [KIND_LABEL[kindOf(p)] || 'Year-Round', `${LEVEL_NAME[p.scope]}${p.scope === 'species' ? '' : ` · ${placeName(p.scope, p.ref)}`}`, whenText(p), forText(p)].filter(Boolean).join(' · ');
  const nf = o.feeds.length, ni = o.feeds.reduce((a, f) => a + shownLines(f, 0).length, 0), ns = shared + 1;
  const fig = (n, l, js) => js ? `<button onclick="${js}"><b>${n}</b><small>${l}</small></button>` : `<span><b>${n}</b><small>${l}</small></span>`;
  const head = `<header class="dhead">
      <div class="dhead__bar">${foldBtn()}${back ? iconBtn(BACK(), 'Back', back) : ''}<span class="dhead__title">Diet Details</span><span class="dhead__sp"></span>${editBtn}${iconBtn('picture_as_pdf', 'Diet PDF', `openPdf(${p.id})`)}${iconBtn('more_vert', 'Plan Actions', `planMenu(event,${p.id})`)}</div>
      <div class="dhead__id"><span class="davatar dhead__av${isLive(p) ? '' : ' davatar--off'}">${I('restaurant')}</span>
        <div class="dhead__t"><h2>${esc(dname(p))}</h2><span>${esc(line)}</span>${statusTag(p) || p.shareOf ? `<span class="tags">${statusTag(p)}${p.shareOf ? `<span class="tag tag--share">${I('link', 16)}Follows ${esc(sp(o.sp).name)}</span>` : ''}</span>` : ''}</div></div>
      <div class="sphead__stats dhead__stats">${fig(nf, nf === 1 ? 'Feeding Time' : 'Feeding Times')}${fig(ni, ni === 1 ? 'Item' : 'Items')}${fig(animals, animals === 1 ? 'Animal Today' : 'Animals Today', `animalsSheet(${p.id})`)}${fig(ns, 'Species', `S.tab='shared';render()`)}</div>
    </header>
    <div class="az-tabs rec__tabs" role="tablist">${hl(true)}${tabs.map(([k, l]) => `<button class="az-tab" role="tab" aria-selected="${S.tab === k}" onclick="S.tab='${k}';render()">${l}</button>`).join('')}</div>`;
  let body = '';
  if (S.tab === 'items') body = `<div class="rec__pad">${certCard(p)}${daySwitch()}${mealTable(p, { day: S.day })}${notesView(p)}</div>`;
  else if (S.tab === 'nutrition') body = `<div class="rec__pad">${daySwitch()}${nutritionView(p, S.day)}</div>`;
  else if (S.tab === 'shared') body = sharedView(p);
  else body = historyView(p);
  return `<section class="col col--main" data-k="${key}-${p.id}">${head}<div class="col__body${S.tab === 'items' || S.tab === 'shared' ? ' dbody' : ''}" data-k="rb-${S.tab}">${body}</div>${pasteBar(p.sp, { scope: p.scope, ref: p.ref, from: p.id })}${mainAction(p)}</section>`;
}
/* who certified the diet, as a white card on Overview: the dietitian (else the kitchen) with a status label and the history;
   nobody yet shows "Not certified" with Uncertified */
function certCard(p) {
  const o = certOwner(p), who = o.dietitian || o.kitchenBy, at = o.dietitian ? o.dietAt : o.kitchenAt;
  const hist = iconBtn('manage_history', 'Certification History', `certHistory(${p.id})`);
  if (!who) return `<div class="dcert"><span class="az-avatar dcert__none">${I('pending', 20)}</span><div class="dcert__t"><b>Not certified</b><span>No dietitian yet</span></div>${pill('pending', 'Uncertified')}${hist}</div>`;
  const u = user(who);
  return `<div class="dcert"><span class="az-avatar">${initials(u.name)}</span><div class="dcert__t"><b>${esc(u.name)}</b><span>${o.dietitian ? 'Dietitian' : 'Kitchen confirmed'}${at ? ` · since ${fmtDate(at, false)}` : ''}</span></div>${pill('positive', 'Certified')}${hist}</div>`;
}
/* the notes under the table (Kitchen note · Site note · Remark · Change reason) */
function notesView(p) {
  const o = owner(p), rows = [['soup_kitchen', 'Kitchen Note', o.note], ['location_on', 'Site Note', o.siteNote], ['push_pin', 'Remark', o.remark],
    ['help', 'Change Reason', p.reason ? `${p.reason}${p.remarks ? ` — ${p.remarks}` : ''}` : ''], ['block', 'Deactivated', !p.active && p.offReason ? `${p.offReason}${p.offRemarks ? ` — ${p.offRemarks}` : ''}` : '']].filter(r => r[2]);
  if (!rows.length) return '';
  return `<section class="notes">${rows.map(([ic, t, v]) => `<div class="note${t === 'Remark' ? ' note--remark' : ''}">${I(ic, 20)}<div><b>${t}</b><p>${esc(v)}</p></div></div>`).join('')}</section>`;
}
/* the certification line (DietCertification + KitchenCertification) */
function certLine(p) {
  const o = certOwner(p), ok = isCertified(p);
  const diet = o.dietitian ? `Dietitian <b>${esc(user(o.dietitian).name)}</b> · since ${fmtDate(o.dietAt, false)}` : 'Dietitian <b>Not certified</b>';
  const kit = o.dietitian ? '' : o.kitchenBy ? ` <i>·</i> Kitchen <b>Confirmed</b> · ${fmtDate(o.kitchenAt, false)}` : ` <i>·</i> Kitchen <b>Not confirmed</b>`;
  const withdraw = o.dietitian === S.user && isLive(p) ? iconBtn('remove_moderator', 'Withdraw Your Certification', `withdrawCert(${p.id})`) : '';
  return `<div class="cert${ok ? ' cert--ok' : ''}">
    <span class="cert__seal">${I(ok ? 'verified' : 'gpp_maybe', 24, true)}</span>
    <div class="cert__t"><b>${ok ? 'Certified' : 'Uncertified'}</b>${updatePending(p) ? ' <span class="az-pill az-pill--pending">Update Pending</span>' : ''}<span>${diet}${kit}</span></div>
    ${withdraw}${iconBtn('manage_history', 'Certification History', `certHistory(${p.id})`)}
  </div>`;
}
/* the one main action for the person viewing, at the foot (design system: one main button per screen) */
function mainAction(p) {
  if (!isLive(p)) return can('write') && !p.active && !lockedFor(p) ? `<div class="col__foot"><button class="az-btn az-btn--outline" style="flex:none;width:auto;padding:0 24px" onclick="askReactivate(${p.id})">${I('restart_alt', 20)}Reactivate</button></div>` : '';
  const o = certOwner(p);
  if (can('request')) { const open = (D.requests || []).filter(r => r.plan === p.id && r.by === S.user && !['rejected', 'cancelled', 'completed'].includes(r.state)).length;
    return `<div class="col__foot">${open ? `<a class="linkbtn" href="#/requests">${I('assignment', 18)}${plural(open, 'Open Request')}</a>` : ''}<span class="foot__sp"></span>${btn('Raise Request', `startRequest(${p.id})`, '', 'add')}</div>`; }
  if (can('dietician') && !o.dietitian) return `<div class="col__foot">${btn(`Certify as ${me().name.split(' ')[0]}`, `startCertify(${p.id})`, '', 'verified')}</div>`;
  if (can('kitchen') && !can('super') && !o.dietitian && !o.kitchenBy) return `<div class="col__foot">${btn('Confirm by Kitchen', `askKitchen(${p.id})`, '', 'soup_kitchen')}</div>`;
  if (can('verify') && updatePending(p)) return `<div class="col__foot">${btn('Mark as Verified', `doVerify(${p.id})`, '', 'task_alt')}</div>`;
  return '';
}
const lastEdit = p => [...D.events].reverse().find(e => e.plan === p.id && ['edit', 'restore', 'replace', 'fork'].includes(e.type)) || { at: p.created, by: p.createdBy };

/* ---------- Shared tab (DietSpeciesAssignments) ---------- */
S.shSel = []; S.shView = 'card';
function sharedView(p) {
  const list = sharers(p), w = can('write') && isLive(p);
  const sel = S.shSel.filter(id => list.some(x => x.id === id));
  const bar = `<div class="shbar"><div class="az-segment seg-sm" role="tablist" aria-label="Card or list">${hl()}${[['card', 'Card View'], ['list', 'List View']].map(([k, l]) => `<button role="tab" aria-selected="${S.shView === k}" onclick="S.shView='${k}';render()">${l}</button>`).join('')}</div>
    ${w ? `<span class="shbar__sp"></span>${sel.length ? `<span class="shbar__n">${sel.length} selected</span>` : ''}<button class="az-btn az-btn--outline az-btn--compact" onclick="startAddSpecies(${owner(p).id})">${I('add', 20)}Add Species</button><button class="az-btn az-btn--outline az-btn--compact"${sel.length && !lockedFor(p) ? '' : ' disabled'} onclick="startMoveSpecies(${owner(p).id})">${I('swap_horiz', 20)}Move to Another Diet</button>` : ''}</div>`;
  if (list.length < 2 && !w) return `<div class="rec__pad">${empty1('Not shared', 'Only one species follows this diet.', 'meerkat')}</div>`;
  /* owner, 2 Dec 2026: "Applied species card also need proper work": the species card of the list (photo edge to edge on the left, name,
     scientific name, one line of animals and where), Owner / Follows, the check box as the card's control; a picked card has the design
     system's picked outline. The toolbar sits on a white band, the cards on the page colour (the Diet module's levels). */
  const card = x => { const s = sp(x.sp), n = speciesAnimals(x.sp).length, on = sel.includes(x.id), isO = x.id === owner(p).id, pick = w && !isO;
    const where = x.scope === 'species' ? 'Species-wide' : `${LEVEL_NAME[x.scope]} · ${placeName(x.scope, x.ref)}`;
    return `<div class="shc${on ? ' is-picked' : ''}" role="link" tabindex="0" onclick="go('#/species/${x.sp}/${x.scope}${x.ref ? '/' + x.ref : ''}/${x.id}')">${spThumb(x.sp, 'shc__ph')}
      <div class="shc__t"><b>${esc(s.name)}</b><i>${esc(s.sci)}</i><span>${plural(n, 'animal')} · ${esc(where)}</span></div>
      <span class="shc__end">${isO ? '<span class="tag">Owner</span>' : '<span class="tag tag--share">Follows</span>'}${pick ? `<button class="shc__ck" role="checkbox" aria-checked="${on}" aria-label="Select ${esc(s.name)}" onclick="event.stopPropagation();shToggle(${x.id})">${I(on ? 'check_box' : 'check_box_outline_blank', 24, on)}</button>` : ''}</span></div>`; };
  return `<div class="shband">${bar}</div><div class="rec__pad">${list.length < 2 ? empty1('Add species to share this diet', 'Species you add will follow this diet’s schedule.', 'meerkat', w ? btn('Add Species', `startAddSpecies(${owner(p).id})`, '', 'add') : '') : `<div class="shcs${S.shView === 'list' ? ' shcs--list' : ''}">${list.map(card).join('')}</div>`}</div>`;
}
function shToggle(id) { S.shSel = S.shSel.includes(id) ? S.shSel.filter(x => x !== id) : [...S.shSel, id]; render(); }

/* ---------- History tab (DietPlanHistoryDrawer), as the design system's History. Owner, 2 Dec 2026: "Version History show proper icon,
   show proper sentence", with a version timeline as the reference: each entry says in a sentence what happened (diet names, never their
   IDs), a saved version is marked with its number (the newest in Teal ink), other events keep their icon dot; the meta line is who • when ---------- */
const qtyOr = (v, u) => v != null ? qtyText(v, u || 'g') : '';
const andJoin = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const HEAD_WORD = { name: 'the name', note: 'the kitchen note', siteNote: 'the site note', remark: 'the remark', from: 'the dates', to: 'the dates', rec: 'the dates', qmode: 'the quantity mode' };
function diffSentence(df, head = []) {
  const nm = c => item(c.item) ? item(c.item).name : 'an item', out = [];
  const ch = (df || []).filter(c => c.op === 'change'), ad = (df || []).filter(c => c.op === 'add'), rm = (df || []).filter(c => c.op === 'remove');
  if (ch.length) out.push(ch.length > 2 ? `changed ${ch.length} items` : 'changed ' + andJoin(ch.map(c => c.was != null && c.now != null && c.was !== c.now ? `${nm(c)} from ${qtyOr(c.was, c.unit)} to ${qtyOr(c.now, c.unit)}` : `the details of ${nm(c)}`)));
  if (ad.length) out.push(ad.length > 2 ? `added ${ad.length} items` : 'added ' + andJoin(ad.map(c => `${nm(c)}${c.now != null ? ` (${qtyOr(c.now, c.unit)})` : ''}`)));
  if (rm.length) out.push(rm.length > 2 ? `removed ${rm.length} items` : 'removed ' + andJoin(rm.map(nm)));
  const hd = [...new Set(head.map(h => HEAD_WORD[h]).filter(Boolean))];
  if (hd.length) out.push(`changed ${andJoin(hd)}`);
  return out.length ? cap(andJoin(out)) : 'Saved with no changes';
}
function evText(e) {
  const p = plan(e.plan), src = e.src ? plan(e.src) : null, sn = src ? dname(src) : 'another diet';
  const nm = id => id ? user(id).name : '';
  switch (e.type) {
    case 'create': return e.adopt ? { icon: 'link', tone: 'new', t: `Started following ${sn}`, d: '', cat: 'shared', ver: 1 }
      : { icon: 'add_circle', tone: 'new', t: e.bands != null ? `Created with ${plural(e.bands, 'feeding time')} and ${plural(e.items, 'item')}` : `Created as a ${KIND_LABEL[kindOf(p)].toLowerCase()} diet`, d: '', cat: 'created', ver: 1 };
    case 'edit': return { icon: 'edit', tone: 'mid', t: diffSentence(e.diff, e.head), d: [e.from && e.from > e.at.slice(0, 10) ? `Takes effect ${fmtDate(e.from, false)}` : '', e.reason ? `Reason: ${e.reason}` : ''].filter(Boolean).join(' · '), cat: 'edited', diff: e.diff, ver: e.ver };
    case 'restore': return { icon: 'history', tone: 'mid', t: `Brought back version ${e.from}`, d: e.reason ? `Reason: ${e.reason}` : '', cat: 'edited', diff: e.diff, ver: e.ver };
    case 'cert': return { icon: 'verified', tone: e.to ? 'ok' : 'off', t: e.restore ? `Certification by ${nm(e.to)} restored` : e.to ? (e.from ? `Certification moved from ${nm(e.from)} to ${nm(e.to)}` : `Certified by ${nm(e.to)}`) : `Certification by ${nm(e.from) || 'the dietitian'} withdrawn`, d: e.to && e.by !== e.to ? `Set by ${nm(e.by)}` : '', cat: 'edited' };
    case 'kcert': return { icon: 'soup_kitchen', tone: e.withdrawn ? 'off' : 'ok', t: e.withdrawn ? 'Kitchen confirmation withdrawn' : 'Confirmed by the kitchen', d: '', cat: 'edited' };
    case 'verify': return { icon: 'task_alt', tone: e.on ? 'ok' : 'off', t: e.on ? 'Checked and marked as verified' : 'Marked as not verified', d: '', cat: 'edited' };
    case 'deactivate': return { icon: 'block', tone: 'off', t: 'Deactivated', d: [e.reason, e.remarks].filter(Boolean).join(' — '), cat: 'lifecycle' };
    case 'reactivate': return { icon: 'restart_alt', tone: 'ok', t: 'Reactivated', d: '', cat: 'lifecycle' };
    case 'shared': return { icon: 'share', tone: 'new', t: `${sp(e.sp).name} ${e.from && e.from > e.at.slice(0, 10) ? 'will follow' : 'started following'} this diet`, d: `${LEVEL_NAME[e.scope] || 'Species-wide'}${e.merge ? ' · merged from a duplicate' : ''}${e.from && e.from > e.at.slice(0, 10) ? ` · from ${fmtDate(e.from, false)}` : ''}`, cat: 'shared' };
    case 'unshared': return { icon: 'call_split', tone: 'mid', t: `${sp(e.sp).name} stopped following and took its own copy`, d: '', cat: 'shared' };
    case 'replace': { const later = e.from && e.from > e.at.slice(0, 10);
      return { icon: 'swap_horiz', tone: 'mid', t: later ? `Will follow ${sn} from ${fmtDate(e.from, false)}` : `Now follows ${sn}`, d: e.was ? `Followed ${dname(plan(e.was))} before` : '', cat: 'shared' }; }
    case 'fork': return { icon: 'call_split', tone: 'mid', t: `Became its own diet, copied from ${sn}`, d: '', cat: 'shared' };
    case 'copy': return { icon: 'content_copy', tone: 'new', t: `Copied from ${sn} as its own diet`, d: e.keepCert ? 'Certification kept' : 'Certification cleared', cat: 'created' };
    case 'transfer': return { icon: 'move_down', tone: 'new', t: `${e.mode === 'move' ? 'Moved' : 'Copied'} from ${LEVEL_NAME[e.fromScope].toLowerCase()} to ${LEVEL_NAME[e.toScope].toLowerCase()}`, d: e.toRef ? site(e.toRef).name : '', cat: 'created' };
    default: return { icon: 'info', tone: 'mid', t: e.type, d: '', cat: 'edited' };
  }
}
/* one History entry: the version number or the icon dot, the sentence, the reason, who • when, and what it lets you do */
function histItem(e, x, { verNow = null, acts = '', on = '' } = {}) {
  const mark = x.ver != null ? `<span class="hver${x.ver === verNow ? ' hver--now' : ''}">v${x.ver}</span>` : `<span class="hist__dot hist__dot--${x.tone}">${I(x.icon, 20)}</span>`;
  return `<div class="hist__it${x.ver != null ? ' hist__it--ver' : ''}">${mark}<div class="hist__t"><b>${esc(x.t)}</b>${on}${x.d ? `<p>${esc(x.d)}</p>` : ''}<span>${e.by === 'system' ? 'System' : esc(user(e.by).name)} • ${fmtWhen(e.at)}</span>${acts}</div></div>`;
}
function historyView(p) {
  const evs = eventsOf(owner(p).id === p.id ? p : p).concat(p.shareOf ? D.events.filter(e => e.plan === p.id) : []).filter((e, i, a) => a.findIndex(x => x.id === e.id) === i).sort((a, b) => b.at.localeCompare(a.at));
  if (!evs.length) return `<div class="rec__pad">${empty1('No recorded changes for this plan yet.', '', 'meerkat')}</div>`;
  const o = owner(p), w = canEdit(p);
  return `<div class="rec__pad"><div class="hist hist--tl">${evs.map(e => { const x = evText(e);
    const vers = e.type === 'edit' && o.versions.find(v => v.ver === e.ver - 1);
    const acts = vers ? `<div class="hist__acts"><button class="linkbtn" onclick="viewVersion(${o.id},${vers.ver})">${I('visibility', 18)}View Version ${vers.ver}</button>${w ? `<button class="linkbtn" onclick="askRestore(${p.id},${vers.ver})">${I('history', 18)}Restore Version ${vers.ver}</button>` : ''}</div>` : '';
    return histItem(e, x, { verNow: o.ver, acts }); }).join('')}</div></div>`;
}

/* ---------- the ⋮ menu (Plan actions) ---------- */
/* owner, 2 Dec 2026: "remove Edit — already outside one Edit was there": what the page already shows (Edit, the PDF button, the History
   tab) is not repeated here. Copy Diet puts the diet on the clipboard to paste into another species (owner's idea, same day). */
function planMenu(ev, id) {
  const p = plan(id), w = can('write'), live = isLive(p), lk = lockedFor(p), su = can('super'), o = certOwner(p);
  openMenu(ev, [
    w && { icon: 'content_copy', label: 'Copy Diet', js: `copyDiet(${id})` },
    w && { icon: 'file_copy', label: 'Make a Copy', js: `startCopy(${id})` },
    w && live && !lk && { icon: 'swap_horiz', label: 'Replace Diet', js: `startReplace(${id})` },
    su && live && ['species', 'site'].includes(p.scope) && { icon: 'move_down', label: 'Copy or Move Between Scopes', js: `startTransfer(${id})` },
    su && p.shareOf && live && { icon: 'link_off', label: 'Unlink and Adopt Another Diet', js: `startReplace(${id},true)` },
    su && p.shareOf && live && { icon: 'call_split', label: 'Unlink and Make an Independent Copy', js: `askUnlinkCopy(${id})` },
    su && live && !o.dietitian && D.events.some(e => e.plan === o.id && e.type === 'cert' && e.to) && { icon: 'settings_backup_restore', label: 'Restore Previous Certification', js: `restoreCert(${id})` },
    su && live && !o.dietitian && { icon: 'verified', label: 'Certify as Dietician…', js: `assignDietitian(${id})` },
    su && live && o.dietitian && { icon: 'remove_moderator', label: 'Remove Dietician Certification', js: `withdrawCert(${id})` },
    su && live && !o.kitchenBy && { icon: 'soup_kitchen', label: 'Confirm by Kitchen', js: `askKitchen(${id})` },
    su && o.kitchenBy && { icon: 'no_meals', label: 'Withdraw Kitchen Confirmation', js: `withdrawKitchen(${id})` },
    /* a diet that can't be deactivated (the base, or one others still follow) leaves Deactivate out (owner: "options not working") */
    w && !lk && p.active && !isExpired(p) && !deactivateBlock(p) && { icon: 'block', label: 'Deactivate', js: `askDeactivate(${id})`, danger: true },
    w && !lk && !p.active && { icon: 'restart_alt', label: 'Reactivate', js: `askReactivate(${id})` },
  ]);
}

/* ---------- sheets the record opens ---------- */
function animalsSheet(id) {
  const p = plan(id);
  openSheet(() => { const list = eatersOf(p);
    return { title: `Animals on ${esc(dname(p))}`, fixed: list.length > 4,
      body: list.length ? `<div class="az-ac-list acgrid">${list.map(a => animalCard(a)).join('')}</div>` : empty1('No animal eats this diet today', stateOf(p).k === 'active' ? 'A narrower diet covers every animal here.' : `This diet is ${stateOf(p).label.toLowerCase()}.`, 'seal') }; });
}
const SEX = { m: ['M', 'Male'], f: ['F', 'Female'], u: ['U', 'Undetermined'] };
/* the design system's Animal card (owner, 2 Dec 2026: "use proper Animal card"; library m-animal-card, assets/animal-card.css):
   the 104 photo with the gender tag and the expand corner, AID, the name (or the common name), the scientific name, the enclosure;
   expanded, the photo spans the card with AID, age and weight on it, and the full place below. No photo: the Antz logo. */
const AC_OPEN = new Set();
const acAge = m => { const y = Math.floor(m / 12), r = m % 12; return y ? `${y} y${r ? ` ${r} m` : ''}` : `${r} m`; };
function animalCard(a, { js = '', ctl = '', on = false, status = '' } = {}) {
  const e = enc(a.enc), sc = section(e.section), s = sp(a.sp), open = AC_OPEN.has(a.id), tg = { m: ['m', 'M'], f: ['f', 'F'], u: ['ud', 'UD'] }[a.sex];
  const img = hasPhoto(a.sp) ? `<img class="az-ac-ph__img" src="${spPhoto(a.sp)}" alt="${esc(s.name)}, AID ${a.id}">` : `<img class="az-ac-ph__sil az-ac-ph__sil--logo" src="${ANTZ_LOGO}" alt="">`;
  const tag = `<span class="az-ac-tag az-ac-tag--${tg[0]}">${tg[1]}</span>`;
  const exp = `<button type="button" class="az-ac-exp" aria-label="${open ? 'Collapse card' : 'Expand card'}" onclick="event.stopPropagation();acToggle(${a.id})"><img src="assets/expand.svg" width="16" height="16" alt=""></button>`;
  const control = ctl === 'radio' ? `<span class="az-ac-ctl"><span class="az-ac-radio${on ? ' is-on' : ''}" aria-hidden="true"></span></span>` : '';
  const act = js ? ` data-act role="${ctl === 'radio' ? 'radio' : 'button'}"${ctl === 'radio' ? ` aria-checked="${on}"` : ''} tabindex="0" onclick="${js}"` : '';
  const cls = `az-ac${on ? ' is-picked' : ''}${open ? ' az-ac--big' : ''}`;
  if (!open) return `<div class="${cls}"${act}><div class="az-ac-row"><span class="az-ac-ph">${img}${tag}${exp}</span>
    <span class="az-ac-b"><span class="az-ac-top"><span class="az-ac-l az-ac-l--aaid">AID: ${a.id}</span></span>${a.name ? `<span class="az-ac-l">${esc(a.name)}</span>` : ''}<span class="az-ac-l">${esc(s.name)}</span><span class="az-ac-l az-ac-l--sci">${esc(s.sci)}</span><span class="az-ac-l">Encl: ${esc(e.name)}</span>${status ? `<span class="az-ac-status">${esc(status)}</span>` : ''}</span>${control}</div></div>`;
  return `<div class="${cls}"${act}><div class="az-ac-top-ph"><span class="az-ac-ph az-ac-ph--big">${img}${tag}${exp}<span class="az-ac-strip"><span class="az-ac-strip__id">AID: ${a.id}</span><span class="az-ac-chips"><span class="az-ac-chip">${acAge(a.ageM)}</span>${a.wt ? `<span class="az-ac-chip az-ac-chip--w">${fmtNum(a.wt)} kg</span>` : ''}</span></span></span></div>
    <div class="az-ac-row az-ac-row--big"><span class="az-ac-b az-ac-b--big">${a.name ? `<span class="az-ac-d"><b>${esc(a.name)}</b> · ${esc(s.name)}</span>` : `<span class="az-ac-d"><b>${esc(s.name)}</b></span>`}<span class="az-ac-d"><i>${esc(s.sci)}</i> · ${SEX[a.sex][1]}</span><span class="az-ac-d">Encl: <b>${esc(e.name)}</b></span><span class="az-ac-d">Section: <b>${esc(sc.name)}</b> · Site: <b>${esc(site(sc.site).name)}</b></span></span>${control}</div></div>`;
}
function acToggle(id) { if (AC_OPEN.has(id)) AC_OPEN.delete(id); else AC_OPEN.add(id); if (SHEET) drawSheet(); else render(); }
/* the old row stays for places that list animals in a table-like list */
function animalRow(a, { js = '', on = null } = {}) { return animalCard(a, { js, ctl: on != null ? 'radio' : '', on: !!on }); }
function certHistory(id) {
  const p = certOwner(plan(id));
  openSheet(() => { const evs = D.events.filter(e => e.plan === p.id && ['cert', 'kcert'].includes(e.type)).sort((a, b) => b.at.localeCompare(a.at));
    return { title: 'Certification History', sub: esc(p.name), body: evs.length ? `<div class="hist hist--card">${evs.map(e => { const x = evText(e);
      return `<div class="hist__it"><span class="hist__dot hist__dot--${x.tone}">${I(x.icon, 20)}</span><div class="hist__t"><b>${esc(x.t)}</b>${x.d ? `<p>${esc(x.d)}</p>` : ''}<span>${esc(user(e.by).name)} · ${fmtWhen(e.at)}</span></div></div>`; }).join('')}</div>` : empty1('Never certified', 'No dietitian or kitchen has signed this diet yet.', 'meerkat') }; }, 'pop');
}

/* ---------- Copy Diet → Paste Diet (owner's idea, 2 Dec 2026: "copy this diet, then I open another details page — at the bottom it shows
   Paste Diet; it opens diet creation with the copied diet's items"). The ⋮ menu's Copy Diet keeps the diet on a clipboard; while it is
   there, a species page or another diet's page shows the design system's toast pill (navy, centred, above any action bar) with Paste Diet
   and a close. Paste opens New Diet for this species, here (this place or this diet's place), its feeding times and items filled in. ---------- */
let CLIP = null;
function copyDiet(id) { CLIP = id; toast('Diet copied. Open another species to paste it.'); render(); }
function pasteBar(spId, { scope = 'species', ref = null, from = null } = {}) {
  const c = CLIP && plan(CLIP);
  if (!c || !can('write') || from === CLIP) return '';
  return `<div class="pastebar" role="status">${I('content_paste', 20)}<span class="pastebar__t"><b>${esc(dname(c))}</b> copied</span><button class="pastebar__go" onclick="pasteDiet(${spId},'${scope}',${ref == null ? 'null' : ref})">Paste Diet</button><button class="pastebar__x" aria-label="Clear the copied diet" onclick="CLIP=null;render()">${I('close', 20)}</button></div>`;
}
function pasteDiet(spId, scope = 'species', ref = null) {
  const src = CLIP && plan(CLIP); if (!src) return;
  if (!livePlansOf(spId).some(isBase)) return startBase(spId, { from: src });
  if (scope !== 'species' && ref == null) return newPlanFab(spId, scope, src.id);   /* choose the place (or the animal) first */
  startNew(spId, scope, ref, { from: src, paste: true });
}
