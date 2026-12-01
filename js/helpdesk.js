// js/helpdesk.js — Help Desk, opened from Home › Modules › Help Desk. Every kind of request; Diet is one department.
// List as the Help Desk app (status count tabs, department chips, "Request (n)" with sort and filter, request cards, the add button).
// A request is the Antz record layout: white header (number · category and priority · requester with call and chat),
// details on a Field fill, What changes for a diet request, Activity with the comment box on top, and one current-status bar.

/* ---------- the list ---------- */
/* sub: the chips under Approved (approved · in_progress · completed) and Closed (rejected · cancelled · deleted); 'all' for the tab counts */
/* mine: only what waits on (or was decided by) this person, the Figma's "My Approvals" (Request Module, 25 Sep 2025) */
/* (owner, 26 Nov 2026) Help Desk lives inside the Diet module now: only diet requests, and whose they are — My Requests (raised by me),
   My Approvals (waiting on, or decided by, me) or All that I may see */
const approvesAny = () => D.requests.some(r => isDiet(r) && myApproval(r) && visibleTo(r, me()));
/* one of this person's approvals: the Dietitian's (first) or the Head Nutritionist's (final, once the Dietitian approved) */
const myApproval = r => r.approver === S.user || (r.approver2 === S.user && reachedHN(r));
const raisesAny = () => canRaise(me()) || D.requests.some(r => isDiet(r) && r.by === S.user);
const WHO_OPTS = () => [...(kitchenAny() ? [['kitchen', 'Kitchen Requests']] : []), ...(raisesAny() && !kitchenAny() ? [['mine', 'My Requests']] : []), ...(approvesAny() ? [['appr', 'My Approvals']] : []), ['all', 'All']];
const kitchenAny = () => onTeam({ dept: 'diet' }, me());
/* not chosen yet: My Requests when you have raised any, else My Approvals when some wait on you, else the first there is */
const rWho = () => { const W = WHO_OPTS().map(o => o[0]); if (W.includes(S.rWho)) return S.rWho;
  /* the kitchen starts on To Update, under Approved */
  if (W.includes('kitchen')) { S.rTab = 'approved'; S.rSub = 'all'; return 'kitchen'; }
  const has = k => D.requests.some(r => isDiet(r) && visibleTo(r, me()) && (k === 'mine' ? r.by === S.user : myApproval(r)));
  return W.find(k => k !== 'all' && has(k)) || W[0]; };
function hdList(tab, deptId = 'diet', sub = 'all', who = rWho()) {
  const u = me(), q = S.rQ.trim().toLowerCase();
  return D.requests.filter(r => visibleTo(r, u) && isDiet(r) && (who === 'all' || (who === 'kitchen' ? wasApproved(r) : who === 'mine' ? r.by === u.id : myApproval(r))) && (tab === 'all' || tabOf(r) === tab) && (!HDSUBS[tab] || sub === 'all' || r.state === sub) && rfOk(r)
    && (!q || [r.id, r.title, r.text, dept(r.dept).name, isDiet(r) ? species(r.sp).name : ''].some(x => (x || '').toLowerCase().includes(q))))
    .sort((a, b) => (S.rSort === 'priority' ? PRIO_RANK[a.prio] - PRIO_RANK[b.prio] : 0) || (lastAt(a) < lastAt(b) ? 1 : -1));
}
const ago = s => { const m = Math.round((Date.now() - new Date(s)) / 6e4); return m < 60 ? `${Math.max(m, 1)} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`; };
/* the priority flag, as the Figma's Priority Flags (UI Elements, Request Module): 52 × 34, notched on the left; the emergency one is the Figma's own
   flag with its flame (assets/prio/flag-emergency.svg) */
const flag = p => p === 'emergency' ? `<img class="az-flag az-flag--img" src="assets/prio/flag-emergency.svg" alt="Emergency priority" title="Emergency priority" width="52" height="34">`
  : `<span class="az-flag${p === 'high' ? ' az-flag--high' : ''}" title="${PRIO[p][1]} priority" aria-label="${PRIO[p][1]} priority">${PRIO[p][0]}</span>`;
/* what a diet request asks for, in plain words; other requests show their description */
function whatOf(r) {
  if (!isDiet(r) || JOB_KINDS.includes(r.kind)) return r.text;
  const base = diet(r.base);
  if (r.kind === 'skip') return `No diet ${onDays(r)} · ${r.feeds === 'all' ? 'all feeds' : r.feeds.map(f => bandText(feed(f))).join(', ') + ' only'}`;
  if (r.kind === 'end') return `${(r.ends || []).map(id => diet(by('assigns', id).diet).name).join(', ')} · last day ${fmtDay(r.stop)}`;
  if (r.kind === 'new') return `${r.name || 'New diet'} · ${howText(r)}`;
  if (r.kind === 'items' && r.base === 'many') return (r.rules || []).map(ruleText).join(', ');
  return r.kind === 'items' ? r.changes.map(c => changeText(c, base)).join(', ') : `${base ? base.name : 'No diet'} → ${diet(r.diet).name}`;
}
/* the card's second line: what changes, or, when the title already says that (a diet request names itself), who it is for and why */
const cardLine = r => { const w = whatOf(r); return w !== r.title || !isDiet(r) ? w : [targetsOf(r).length > 1 ? placesText(targetsOf(r)) : `${species(r.sp).name} · ${placeText(r)}`, r.reason].filter(Boolean).join(' · '); };
/* a diet request says which of the two it is, and its type, in Title Case (Antz Labeling Guidelines): "Diet Request · Skip A Feed", "Diet Change · Another Diet" */
const catOf = r => isDiet(r) ? `${dgOf(dgroupOf(r))[1]} · ${tcase(dtOfR(r)[2])}` : dept(r.dept).name;
/* a request's dates, as one line: "2 Dec – 15 Dec 2026" (one day: "Tue 2 Dec 2026") */
const datesLine = r => { const a = r.start || reqStartAsked(r), b = reqEnd(r), rd = runDays(r); return !a ? '' : gapDays(rd) ? cap(datesText(rd)) : a === b ? `${wday(a)} ${fmtDayY(a)}` : `${fmtDay(a)} – ${fmtDayY(b)}`; };
const siteOf = r => r.site ? by('sites', r.site).name : '';
/* the site, and the section when the request is for one place inside it: "Cow Land · Coypu Land" */
function siteLine(r) {
  const ts = isDiet(r) ? targetsOf(r) : [], p = ts.length === 1 && ts[0].level !== 'species' && ts[0].level !== 'site' ? pathOf(ts[0]) : null;
  return [siteOf(r), p && p.section && ts[0].level !== 'section' ? by('sections', p.section).name : ''].filter(Boolean).join(' · ');
}
const lastComment = r => [...r.events].reverse().find(e => e.kind === 'comment');
const stripTime = r => isOpen(r) || r.state === 'in_progress' ? `Since ${ago(lastAt(r))}` : fmtDay(lastAt(r).slice(0, 10));
/* the card's one fact, as the Figma card's Estimate / Tentative Date: when it is for (a diet request), or the estimate (other departments) */
const JOB_WHEN = ['From', 'Which day', 'Needed from', 'When'], JOB_LONG = ['For'];
function cardFact(r) {
  if (!isDiet(r)) return r.f && r.f.cost ? ['Estimate', `₹ ${(+r.f.cost).toLocaleString('en-IN')}`] : null;
  if (isNewT(r.dtype)) return ['Dates', datesLine(r)];
  if (r.kind === 'skip') return [reqDates(r).length > 1 ? 'Which Days' : 'Which Day', `${cap(datesText(reqDates(r)))} · ${r.feeds === 'all' ? 'All Feeds' : r.feeds.map(f => bandText(feed(f))).join(', ')}`];
  if (r.kind === 'end') return ['Last Day', fmtDayY(r.stop)];
  if (JOB_KINDS.includes(r.kind)) { const rows = (r.f && r.f.rows) || [], w = rows.find(([k]) => JOB_WHEN.includes(k)), l = rows.find(([k]) => JOB_LONG.includes(k));
    return w ? [w[0] === 'Which day' ? 'Which Day' : 'When', [w[1].split(' · ')[0], l ? tcase(l[1]) : ''].filter(Boolean).join(' · ')] : null; }
  return ['When', r.how === 'always' && r.start ? `From ${fmtDayY(r.start)}` : howText(r)];
}
/* the request card, as the Figma's Request Card (Card UI 13/08/25 and 20/08/25): the type's icon and the request ID with the priority flag;
   "Type • Requester • 2 d"; the description, three lines and "more"; the attachments and one fact (owner, 27 Nov 2026: keep When); the status */
function hdCard(r, cur = false) {
  const s = stateOf(r), fact = cardFact(r), nf = (r.files || []).length;
  const dt = isDiet(r) ? dtOfR(r) : null, ic = dt ? dt[4] : 'category', type = dt ? tcase(dt[2]) : dept(r.dept).name, d = r.text || cardLine(r);
  const files = nf ? `<span class="hdcard__files">${I('attach_file', 16)}<span>${nf}</span></span>` : '';
  const fx = fact ? `<span class="hdcard__fact"><small>${fact[0]}</small><b${fact[0] === 'Estimate' ? ' class="amt-green"' : ''}>${esc(fact[1])}</b></span>` : '';
  return `<a class="hdcard pick" href="#/requests/${r.id}"${cur ? ' aria-current="true"' : ''}>
    <span class="hdcard__top"><span class="hdcard__ic">${I(ic, 24)}</span><b class="hdcard__id">${r.id}</b>${flag(r.prio)}</span>
    <span class="hdcard__body"><span class="hdcard__by"><b>${esc(type)} • ${youName(r.by)}</b> • ${ago(r.events[0].at)}</span>
      <span class="hdcard__d">${esc(d)}</span>${d.length > 120 ? '<span class="hdcard__more">more</span>' : ''}
      ${fx || files ? `<span class="hdcard__facts">${files ? files + fx : fx}</span>` : ''}</span>
    <span class="az-strip az-strip--${s.tone}">${I(s.icon, 20)}${esc(s.label)}<span class="az-strip__time">${stripTime(r)}</span></span></a>`;
}
/* Requests, the third tab of the Diet landing page (owner, 26 Nov 2026: "when I change there itself show the listing filters"): the same page
   as Species Wise and Diet Wise — stats card and tabs stay, the list changes in place — with its own search, one chip row, and Requests (n)
   with sort and filter.
   (owner, 30 Nov 2026, "5 levels… how can we reduce this?", picked option B) one chip row instead of three: whose requests as a dropdown chip,
   a divider, then the status chips with counts. The Dietitian / Head Nutritionist chips are gone: each card's status bar already says it */
function reqHomeParts(cur = null) {
  const W = WHO_OPTS(), who = rWho(), wl = (W.find(o => o[0] === who) || W[0])[1];
  const nF = RF_GROUPS().reduce((n, g) => n + (g.multi ? rF()[g.k].length : rF()[g.k] !== g.dflt ? 1 : 0), 0);
  const fbtn = `<button class="az-filterbtn fs-btn${nF ? ' on' : ''}" onclick="hdFilterSheet()" aria-label="Filter${nF ? `, ${nF} on` : ''}">${I('tune', 20)}${nF ? `<b>${nF}</b>` : ''}</button>`;
  const search = `<div class="az-searchrow"><label class="az-search">${I('search', 20)}<input id="hd-q" placeholder="Search request, species or ID" value="${esc(S.rQ)}" oninput="S.rQ=this.value;render()" aria-label="Search requests"></label>${fbtn}</div>`;
  const drop = W.length > 1 ? `<button class="az-chip az-chip--drop" aria-haspopup="menu" aria-label="Whose requests: ${esc(wl)}" onclick="hdWhoPop(this)">${esc(wl)}${I('keyboard_arrow_down', 20)}</button><span class="az-chips__div" aria-hidden="true"></span>` : '';
  const chips = `<div class="az-chips hdrow">${drop}<span class="hdrow__tabs" role="tablist" aria-label="Status">${HDTABS.map(([k, l]) => `<button class="az-chip" role="tab" aria-selected="${S.rTab === k}" onclick="hdSet({rTab:'${k}',rSub:'all'})">${l} - ${hdList(k, 'diet', 'all', who).length}</button>`).join('')}</span></div>`;
  const list = hdList(S.rTab, 'diet', S.rSub);
  const tools = `<span class="hdtools">${iconBtn('swap_vert', `Sort: ${S.rSort === 'priority' ? 'priority' : 'newest'}`, "S.rSort=S.rSort==='priority'?'newest':'priority';render();toast('Sorted by '+(S.rSort==='priority'?'priority':'newest'))")}</span>`;
  const body = `<div class="body"><p class="az-countline lcount">${countText(list.length, 'request')}${tools}</p>${rfChips()}${list.length ? `<div class="list list--16 hdlist">${list.map(r => hdCard(r, cur === r.id)).join('')}</div>` : empty1(who === 'mine' ? 'You have no requests here' : 'No requests here', '', S.rQ.trim() || nF ? 'seal' : 'meerkat')}</div>`;
  return { search, chips, body };
}
/* whose requests: a menu under the dropdown chip, as Version History's diet filter (no sheet, no dimming) */
function hdWhoPop(btn) {
  const dev = $('.device'), d = dev.getBoundingClientRect(), k = d.width / dev.offsetWidth || 1, b = btn.getBoundingClientRect(), who = rWho();
  closeMenu();
  $('#ovl').insertAdjacentHTML('beforeend', `<div class="menu-scrim" onclick="if(event.target===this)closeMenu()"><div class="az-menu vf-menu az-menu--left" role="menu" aria-label="Whose requests" style="left:${(b.left - d.left) / k}px;top:${(b.bottom - d.top) / k + 4}px">${WHO_OPTS().map(([id, l]) => `<button role="menuitemradio" aria-checked="${who === id}" class="${who === id ? 'on' : ''}" onclick="closeMenu();hdSet({rWho:'${id}'})"><span class="grow">${esc(l)}</span><small>${hdList('all', 'diet', 'all', id).length}</small>${who === id ? I('check', 20) : ''}</button>`).join('')}</div></div>`);
}
/* a tab, a department, a sub-status or My Approvals | All: the cards come in from the side the highlight moved to */
const HD_ORDER = { rTab: () => HDTABS.map(x => x[0]), rWho: () => WHO_OPTS().map(x => x[0]), rSub: () => (HDSUBS[S.rTab] || []).map(x => x[0]) };
function hdSet(o) {
  if (o.rWho === 'kitchen' && !o.rTab) Object.assign(o, { rTab: 'approved', rSub: 'all' });
  let dir = 'hd-rise';
  for (const [k, v] of Object.entries(o)) if (HD_ORDER[k] && S[k] !== v) { const ord = HD_ORDER[k](), a = ord.indexOf(k === 'rWho' ? rWho() : S[k]), b = ord.indexOf(v); if (a > -1 && b > -1) dir = b > a ? 'hd-fwd' : 'hd-back'; break; }
  const same = Object.entries(o).every(([k, v]) => (k === 'rWho' ? rWho() : S[k]) === v); Object.assign(S, o);
  go('#/requests'); if (!same) setTimeout(() => playFx($('.hdlist'), dir), 0);
}
/* the Requests filter (owner, 27 Nov 2026: the Figma's Filter screen): Request Type · Creation Date · Created By · Priority */
const RF0 = () => ({ type: [], date: 'all', by: [], prio: [] });
const RF_DATES = [['all', 'All Time (default)'], ['1', 'Last 24 Hours'], ['7', 'Last 7 Days'], ['30', 'Last 1 Month'], ['90', 'Last 3 Months']];
const rF = () => S.rF || (S.rF = RF0());
function rfOk(r, f = rF()) {
  const dt = isDiet(r) ? dtOfR(r) : null, at = r.events[0].at;
  return (!f.type.length || (dt && f.type.includes(dt[0]))) && (!f.prio.length || f.prio.includes(r.prio)) && (!f.by.length || f.by.includes(r.by))
    && (f.date === 'all' || at >= plusMin(nowStamp(), -1440 * +f.date));
}
const RF_GROUPS = () => [
  { k: 'type', label: 'Request Type', multi: true, opts: () => DTYPES.filter(x => DT_ON.includes(x[0])).map(x => [x[0], x[2]]) },
  { k: 'date', label: 'Creation Date', dflt: 'all', opts: () => RF_DATES },
  { k: 'by', label: 'Created By', multi: true, search: true, opts: () => [...new Set(D.requests.filter(isDiet).map(r => r.by))].map(id => [id, user(id).name]).sort((a, b) => a[1].localeCompare(b[1])) },
  { k: 'prio', label: 'Priority', multi: true, opts: () => Object.entries(PRIO).map(([k, [, l]]) => [k, l]) }];
function hdFilterSheet() { filterScreen({ groups: RF_GROUPS(), value: rF(), apply: 'rfApply', count: d => { const keep = S.rF; S.rF = d; const n = hdList(S.rTab, 'diet', S.rSub).length; S.rF = keep; return n; } }); }
function rfApply(d) { S.rF = d; render(); }
/* the filters on, as chips under the search (the Figma's Animal List): a tap takes one off */
function rfChips() {
  const f = rF(), G = RF_GROUPS(), out = [];
  G.forEach(g => { if (g.multi) (f[g.k] || []).forEach(v => out.push([g.k, v, (g.opts().find(o => o[0] === v) || [, v])[1]])); else if (f[g.k] !== g.dflt) out.push([g.k, null, g.opts().find(o => o[0] === f[g.k])[1]]); });
  return out.length ? `<div class="fs-on">${out.map(([k, v, l]) => `<button class="fchip" onclick="rfOff('${k}',${v === null ? 'null' : `'${v}'`})" aria-label="Remove filter ${esc(l)}">${esc(l)}${I('close', 16)}</button>`).join('')}</div>` : '';
}
function rfOff(k, v) { const f = rF(); if (v === null) f[k] = RF0()[k]; else f[k] = f[k].filter(x => x !== v); render(); }

/* ---------- one request (record layout) ---------- */
const lastEv = (r, k) => [...r.events].reverse().find(e => e.kind === k);
const EVT = { raised: ['Request raised', 'send', ''], edited: ['Request edited', 'edit', ''], delayed: ['Delayed', 'timer', 'wait'], approved: ['Approved', 'check', 'ok'], rejected: ['Rejected', 'close', 'bad'], cancelled: ['Canceled', 'do_not_disturb_on', 'bad'],
  started: ['Moved to In progress', 'progress_activity', 'ok'], assigned: ['Job In Charge', 'badge', ''], completed: ['Completed', 'task_alt', 'ok'], reopened: ['Moved back to In progress', 'undo', 'wait'], nostock: ['Item not in stock', 'inventory_2', 'wait'], kdelay: ['Delayed by the kitchen', 'schedule', 'wait'], subok: ['Substitute approved', 'check', 'ok'], subno: ['Substitute rejected', 'close', 'bad'],
  approved2: ['Approved', 'check', 'ok'], acked: ['Acknowledged', 'thumb_up', 'ok'], scheduled: ['Start date confirmed', 'event_available', 'ok'], updated: ['Updated', 'task_alt', 'ok'], resumed: ['Original diet back', 'restart_alt', 'ok'] };
/* what the team wrote when completing: the notes, the team, the files */
const teamText = e => [plural(e.team || 1, 'person', 'people'), e.people].filter(Boolean).join(' · ');
/* a request's facts in the Figma's order (Request Module, Req Details 25 Sep 2025): { k, icon, label, v, link } */
const REQ_JI = { Feed: 'schedule', From: 'event', 'Which day': 'event', 'Needed from': 'event', 'Start from': 'restaurant', Food: 'restaurant', When: 'event', With: 'schedule', Medicine: 'medication', Dose: 'science', 'Mix into': 'schedule', For: 'date_range', 'Which feed': 'schedule', 'What was wrong': 'report' };
const JOB_WHENISH = ['From', 'Which day', 'Needed from', 'When', 'Feed', 'Which feed', 'For'];
const goLnk = (t, js) => `<button class="lnk" onclick="${js}">${t}${I('chevron_right', 18)}</button>`;
const callChat = u => u.id === S.user ? '' : `<span class="rperson__acts">${iconBtn('call', `Call ${u.name}`, `toast('Calling ${esc(u.name)}')`)}${iconBtn('chat', `Chat with ${u.name}`, `toast('Chat with ${esc(u.name)}')`)}</span>`;
const personRow = (uid, extra = '') => { const u = user(uid); return `<div class="rperson">${avatar(u.name)}<span class="grow"><b>${youName(uid)}</b><span>${esc(u.title)}${extra}</span></span>${callChat(u)}</div>`; };
/* who or where a diet request is for, as the design system's entity card: an animal by its AID with the sex badge; a place or the species with its photo */
function forCard(r) {
  const ts = targetsOf(r);
  if (ts.length > 1) return `<b>${esc(placesText(ts))}</b>`;
  const t = ts[0], sp = species(t.sp), a = t.level === 'animal' ? by('animals', t.ref) : null, sx = a ? SEXT[a.sex] || 'UD' : '';
  const tag = a ? `AID: ${a.id}` : t.level === 'species' ? 'Whole Species' : `${LEVEL[t.level]}: ${targetName(t)}`;
  const last = a ? `Encl: ${by('enclosures', a.enc).name}` : t.group ? `${GROUP_WORD(t.group)} Only` : '';
  return `<div class="az-animal forcard"><span class="az-photo"><img src="${spPhoto(t.sp)}" alt="" loading="lazy">${a ? `<span class="az-photo__sex az-photo__sex--${sx}">${sx}</span>` : ''}</span><span class="az-animal__d"><span class="az-animal__tag">${esc(tag)}</span><span>${esc(a && a.name ? `${a.name} · ${sp.name}` : sp.name)}</span><span class="az-animal__sci">${esc(sp.sci)}</span>${last ? `<span>${esc(last)}</span>` : ''}</span></div>`;
}
function reqFacts(r) {
  const acts = actionsFor(r, me()), F = [], add = (k, icon, label, v, link = '') => F.push({ k, icon, label, v, link });
  add('site', 'location_on', 'Requested Site', `<span class="v">${esc(siteLine(r))}</span>`);
  add('req', 'subject', 'Request', `<b>${esc(r.title)}</b>${r.text ? `<p>${esc(r.text)}</p>` : ''}`);
  /* the department's own answers */
  const form = DEPT_FORMS[r.dept];
  if (form && r.f) form.fields.forEach(x => { const v = r.f[x.k];
    const t = x.type === 'switch' ? (v ? 'Yes' : 'No') : x.type === 'date' ? (v ? fmtDayY(v) : '') : x.type === 'money' ? (v ? `₹ ${(+v).toLocaleString('en-IN')}` : '') : x.type === 'items' ? (v || []).map(i => `${esc(i.name)} × ${i.qty}`).join('<br>') : esc(v || '');
    if (t) add('form', x.icon, tcase(x.label), `<b${x.type === 'money' ? ' class="amt-green"' : ''}>${t}</b>`); });
  if (isDiet(r)) {
    const s = r.kind === 'items' ? slotFor(r) : null, base = r.base && r.base !== 'many' ? diet(r.base) : null;
    add('for', 'pets', 'For', forCard(r), goLnk('See Animals', `animalsSheet('${r.id}')`));
    /* (owner, 1 Dec 2026) Open Diet stays in Requests: the diet opens in the request's place, with Back to it and no Raise Request; once the
       kitchen updated the request it is the diet the request made, marked Diet Changed */
    const da = reqDietAsg(r), open = da && !ended(da) && base ? `<a class="lnk" href="#/requests/${r.id}/diet">Open Diet${I('chevron_right', 18)}</a>` : '';
    /* what changes, as the review showed it before sending: Food | Was | Now, the old value struck through */
    if (isNewT(r.dtype) && r.kind === 'skip') add('chg', 'block', 'What Stops', `<b>${r.feeds === 'all' ? 'All food' : `The ${r.feeds.map(f => bandText(feed(f))).join(', ')} feed`}</b>${base ? `<span class="sub">${esc(base.name)}</span>` : ''}`, open);
    if (r.kind === 'items' && base && (r.changes || []).length) add('chg', isNewT(r.dtype) ? dtOfR(r)[4] : 'tune', r.dtype === 'stop' ? 'What Stops' : 'What Changes', `<span class="sub">${esc(base.name)}${s ? ` · Set for ${esc(whereSet(s))}` : ''}</span>${diffTable(r.changes, r.before ? { ...base, meals: r.before } : base)}`, open);
    if (r.kind === 'items' && r.base === 'many') add('chg', 'tune', 'What Changes', `<b>All their diets, changed by item</b>${(r.rules || []).map(u => `<p>${esc(ruleText(u))}</p>`).join('')}`);
    if (r.kind === 'new') add('diet', 'add_circle', 'New Diet', `<b>${esc(r.name || (planOf(r).ops.find(o => o.type === 'new') || {}).name || 'New diet')}</b><span class="sub">${r.base && diet(r.base) ? `From ${esc(diet(r.base).name)}` : 'Made from empty'}</span>`);
    /* Suggest New Diet (owner, 1 Dec 2026): the diet plan asked for, instead of what they eat now; View Diet shows its foods; once the kitchen
       updated it, Open Diet opens it at their place, marked Diet Changed */
    if (r.dtype === 'sugdiet' && diet(r.diet)) { const nd = diet(r.diet), made = da && da.req === r.id && !ended(da);
      add('chg', 'restaurant_menu', 'New Diet Plan', sugCard(nd, base),
        made ? `<a class="lnk" href="#/requests/${r.id}/diet">Open Diet${I('chevron_right', 18)}</a>` : `<button class="lnk" onclick="dietSheet('${nd.id}')">View Diet${I('chevron_right', 18)}</button>`); }
    else if (r.kind === 'diet' && base) add('diet', 'restaurant', 'Instead Of', `<b>${esc(base.name)}</b>`);
    if (r.kind === 'end') add('diet', 'restaurant', 'Diet To End', (r.ends || []).map(id => { const a = by('assigns', id); return `<b>${esc(diet(a.diet).name)}</b><span class="sub">Set for ${esc(whereSet(a))}</span>`; }).join(''));
    if (isNewT(r.dtype)) add('when', 'calendar_month', 'Dates', datesView(r));
    else if (JOB_KINDS.includes(r.kind)) {
      /* a request in words: when, which feed and how long in one row (From · Feed · For), the rest as their own rows */
      const rows = (r.f && r.f.rows) || [], when = rows.filter(([k]) => JOB_WHENISH.includes(k)), rest = rows.filter(x => !when.includes(x));
      const wv = whenView(r);
      if (wv) add('when', 'calendar_month', 'When', wv);
      else if (when.length) add('when', 'calendar_month', 'When', `<div class="az-kvgrid rkv3">${when.map(([k, v]) => `<div><span>${esc(tcase(k))}</span><b>${esc(v)}</b></div>`).join('')}</div>`);
      rest.forEach(([k, v]) => add('job', REQ_JI[k] || 'info', tcase(k), `<b>${esc(v)}</b>`));
    } else if (r.kind === 'skip') add('when', 'calendar_month', 'When', whenView(r));
    else add('when', 'calendar_month', r.kind === 'end' ? 'Last Day' : 'When', `<b>${r.kind === 'skip' ? `${reqDates(r).length > 1 ? `${cap(datesText(reqDates(r)))} · ${plural(reqDates(r).length, 'day')}` : `${wday(r.date)} ${fmtDayY(r.date)}`} · ${r.feeds === 'all' ? 'all feeds' : r.feeds.map(f => bandText(feed(f))).join(', ')}` : r.kind === 'end' ? `${wday(r.stop)} ${fmtDayY(r.stop)}` : howText(r)}</b>${r.how && r.kind !== 'skip' ? ktag(HOW_KIND[r.how]) : ''}`);
  }
  /* the work after approval: who is in charge (the team can change it while in progress), and what the team wrote when completing */
  if (['in_progress', 'completed'].includes(r.state)) {
    const can = acts.includes('assign'), who = r.assignee ? user(r.assignee) : null, done = r.state === 'completed' ? lastEv(r, 'completed') : null;
    if (who || can) add('assign', 'badge', 'Job In Charge', who ? personRow(r.assignee) : '<span class="v">Not set yet</span>', can ? `<button class="lnk" onclick="assignSheet('${r.id}')">${who ? 'Change' : `${I('add', 18)}Add`}</button>` : '');
    if (done) {
      if (done.note) add('done', 'task_alt', 'Completion Notes', `<p>${esc(done.note)}</p>`);
      if (!isDiet(r)) add('done', 'groups', 'Team', `<b>${esc(teamText(done))}</b>`);
      if ((done.files || []).length) add('done', 'attach_file', 'Completion Files', fileTiles(done.files));
    }
  }
  /* why, with the note to the kitchen under it */
  if (isDiet(r) && (r.reason || r.note)) add('why', 'label', r.reason ? 'Reason' : 'Note To Kitchen', `${r.reason ? `<b>${esc(r.reason)}</b>` : ''}${r.note ? `<p class="${r.reason ? 'sub' : ''}">${r.reason ? 'Note To Kitchen: ' : ''}${esc(r.note)}</p>` : ''}`);
  add('by', 'person', 'Requested By', personRow(r.by, r.raisedBy ? ` · raised by ${youName(r.raisedBy)}` : ''));
  /* (spec of 30 Nov 2026) two approvals, in order, each with where it stands */
  if (isDiet(r) && r.approver2) add('appr', r.state === 'rejected' ? 'block' : wasApproved(r) ? 'verified' : 'how_to_reg', 'Approvals', approvalsView(r), goLnk('View', `approversSheet('${r.id}')`));
  /* the approval (Figma note: no names here before approval; the approvers are in the sheet behind View) */
  else { const rej = r.state === 'rejected', ok = wasApproved(r), e = lastEv(r, rej ? 'rejected' : 'approved');
    add('appr', rej ? 'block' : ok ? 'verified' : 'how_to_reg', rej ? 'Rejected By' : ok ? 'Approved By' : 'Approval',
      ok || rej ? personRow(r.approver, e ? ` · ${fmtAt(e.at)}` : '') : r.state === 'cancelled' ? '<span class="v">Canceled before approval</span>'
        : `<span class="v">${r.approver === S.user ? 'Awaiting Your Approval' : 'Awaiting Approval'}</span>${r.state === 'delayed' ? `<span class="sub">Delayed until ${fmtDay(r.delay.until)} · ${esc(r.delay.reason)}</span>` : ''}`,
      goLnk('View', `approversSheet('${r.id}')`)); }
  if ((r.files || []).length) add('files', 'attach_file', 'Attachments', fileTiles(r.files));
  return F;
}
/* each approval's line: who, which level, and approved / rejected (with when), waiting, or not yet */
function approvalsView(r) {
  const e1 = r.events.find(e => e.kind === 'approved'), e2 = lastEv(r, 'approved2'), rj = lastEv(r, 'rejected'), cx = r.state === 'cancelled';
  const st = (uid, ok, turn) => ok ? ` · Approved ${fmtAt(ok.at)}` : rj && rj.by === uid ? ` · Rejected ${fmtAt(rj.at)}` : cx || r.state === 'rejected' ? '' : turn ? (uid === S.user ? ' · Your turn' : ' · Waiting') : ' · Next';
  return `<div class="apv">${personRow(r.approver, ` · First${st(r.approver, e1, r.state === 'pending')}`)}${personRow(r.approver2, ` · Final${st(r.approver2, e2, r.state === 'pending_hn')}`)}</div>`;
}
/* the dates of a request of the new types: the start asked for, the start the kitchen confirmed (and why, when later), the end */
function datesView(r) {
  const full = iso => `${wday(iso)} ${fmtDayY(iso)}${['Today', 'Tomorrow', 'Yesterday'].includes(relDay(iso)) ? `<small>${relDay(iso)}</small>` : ''}`;
  const asked = reqStartAsked(r), end = reqEnd(r), s = lastEv(r, 'scheduled'), later = r.cstart && r.cstart !== asked;
  const rows = [['Requested Start', full(asked)]];
  if (r.cstart) rows.push(['Confirmed Start', `${full(r.cstart)}${later && s && s.reason ? `<small>${esc(s.reason)}${s.note ? ` · ${esc(s.note)}` : ''}</small>` : ''}`]);
  const rd = runDays(r).filter(x => x >= (r.cstart || asked)), gaps = gapDays(runDays(r));
  rows.push(['End Date', full(end)], ['Days', `${plural(rd.length, 'day')}<small>${gaps ? `${esc(cap(datesText(rd)))} · then the usual diet` : 'Then the usual diet again'}</small>`]);
  return `<div class="whn">${rows.map(([k, v]) => `<div class="whn__r"><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
}
/* the diet-only parts after the rows: the new diet or the feeds (a skipped day), Save it as, what approving does, the diet now */
function reqExtra(r) {
  if (!isDiet(r)) return '';
  /* (owner, 27 Nov 2026) the rows above say it all: no Feeds list, no When Approved; only the approver's Save It As stays */
  return saveAsSec(r);
}
/* the Request page (owner, 20 Nov 2026: "check the Request Details from the Design Hub (Incident Reports, IR-26-0107), mix and give the best
   details page; the animation has to be perfect"). As the Hub's Incident record, on the Figma's Req Details: a dark head (the category and its
   flag, the request's title big, the site, when), the requester on a darker strip with call and chat, then one white box per subject on the
   page colour (no outlines): Request · For · What Changes · When · Why · Site, Requested By and Approval together · Attachments · the kitchen's
   part · Activity. The status bar stays at the foot. On arrival the boxes rise in one after another and the status bar slides up.
   iPad landscape: the same boxes in two columns */
function paneRequest(id, { cls = '' } = {}) {
  const r = by('requests', id), back = isPhone() ? '#/requests' : '';
  if (!r || !visibleTo(r, me())) return pane(cls, topbar({ back, title: 'Request' }), empty1('Not one of your requests', '', 'sloth'));
  const more = iconBtn('more_vert', 'More', `moreMenu('${r.id}',this)`);
  const req = user(r.by), edited = r.events.some(e => e.kind === 'edited'), dt = isDiet(r) ? dtOfR(r) : null;
  /* (owner, 27 Nov 2026: "Request Details page as the Figma") the Figma's Req Details (Comment Input UI, 1 Sep 2025): the ID in the middle of the
     top bar; under it the type's icon, its name and the priority flag; the time; the requester with call and chat. Then one row per fact on the
     page colour, a line between them (icon 20, the label 14/500, the answer 16), then Activity on white. The status bar stays at the foot */
  const head = `<div class="rq2-hd"><div class="rq2-dept"><span class="rq2-ic">${I(dt ? dt[4] : dept(r.dept).icon, 24)}</span><b class="grow">${esc(dt ? tcase(dt[2]) : dept(r.dept).name)}</b>${flag(r.prio)}</div>
    <p class="rq2-time">${fmtTime(r.events[0].at)} • ${fmtDayY(r.events[0].at.slice(0, 10))}${edited ? ' • Edited' : ''}</p>
    <div class="rq2-user">${avatar(req.name, '30')}<span>${youName(r.by)}</span>${req.id === S.user ? '' : `<button class="rq2-act" onclick="toast('Calling ${esc(req.name)}')" aria-label="Call ${esc(req.name)}">${I('call', 20)}</button><button class="rq2-act" onclick="toast('Chat with ${esc(req.name)}')" aria-label="Chat with ${esc(req.name)}">${I('chat', 20)}</button>`}</div></div>`;
  const F = reqFacts(r), extra = reqExtra(r), act = activityView(r, { bare: true });
  const row = f => `<section class="rq2-row rq2-row--${f.k}">${I(f.icon, 20)}<div class="rq2-row__b"><div class="rq2-row__h"><b>${f.label}</b>${f.link || ''}</div><div class="rq2-row__v">${f.v}</div></div></section>`;
  const get = k => F.filter(f => f.k === k);
  /* the Figma's order: Requested Site · Description · (the diet's own facts) · Requested by · Approval · Attachments */
  const desc = r.text ? [{ k: 'desc', icon: 'subject', label: 'Description', v: `<p>${esc(r.text)}</p>` }] : [];
  const mid = F.filter(f => !['req', 'site', 'by', 'appr', 'files'].includes(f.k));
  const rows = [...get('site'), ...desc, ...mid, ...get('by'), ...get('appr'), ...get('files')];
  const body = head + `<div class="rq2">${rows.map(row).join('')}${extra ? `<div class="rq2-extra">${extra}</div>` : ''}
    <section class="rq2-actsec"><div class="rq2-acth">${I('chat', 24)}<b class="grow">Activity</b>${act.filter}</div>${act.html}</section></div>`;
  return pane(`${cls} req-a req-b rq2-pane${isLand() ? ' req-wide' : ''}`, topbar({ back, lead: sideBtn(), title: r.id, actions: more }), body, statusBar(r), `req-${r.id}`);
}
/* When, with proper dates (owner, 26 Nov 2026): rows, the label on the left and the full date on the right (weekday, day, month, year, and
   Today / Tomorrow under it), the days as chips when there are several, then the feed. Offsets in a request's answers count from the day it was raised */
function whenView(r) {
  const f = r.f || {}, raised = r.events[0].at.slice(0, 10), off = n => addDays(raised, n);
  const full = iso => { const w = relDay(iso); return `${wday(iso)} ${fmtDayY(iso)}${['Today', 'Tomorrow', 'Yesterday'].includes(w) ? `<small>${w}</small>` : ''}`; };
  const feedsT = l => l === 'all' || !(l || []).length ? 'Whole day<small>All four feeds</small>' : l.map(x => esc(bandText(feed(x)))).join('<br>');
  const rows = []; let ds = null;
  if (r.kind === 'skip') { ds = reqDates(r); rows.push(['Feed', feedsT(r.feeds)]); }
  else if (r.kind === 'extra') { ds = f.dates ? [...f.dates].sort() : (() => { const n = typeof f.when === 'number' ? f.when : 1, a = off(n); return f.week || f.when === 'week' ? Array.from({ length: 7 }, (_, i) => addDays(a, i)) : [a]; })(); rows.push(['Feed', feedsT(f.feed)]); }
  else if (r.kind === 'medicine') { const a = off(f.from ?? 0), n = f.days ?? 5, b = addDays(a, n - 1); rows.push(['Starts', full(a)], ['Ends', `${wday(b)} ${fmtDayY(b)}<small>After ${plural(n, 'day')}</small>`], ['Feed', feedsT(f.feed)]); }
  else if (r.kind === 'quality') { rows.push(['Day', full(off(f.day ?? 0))], ['Feed', feedsT(f.feed)]); }
  else return '';
  if (ds) { if (ds.length === 1) rows.unshift(['Day', full(ds[0])]); else rows.unshift(['Days', `${plural(ds.length, 'day')}<small>${esc(fmtDay(ds[0]))} – ${esc(fmtDayY(ds[ds.length - 1]))}</small>`]); }
  const chips = ds && ds.length > 1 ? `<div class="whn__chips">${ds.map(x => `<span>${wday(x)} ${fmtDay(x)}</span>`).join('')}</div>` : '';
  return `<div class="whn">${rows.map(([k, v], i) => `<div class="whn__r"><span>${k}</span><b>${v}</b></div>${i === 0 ? chips : ''}`).join('')}</div>`;
}
/* Activity, as the Figma (Comment Input, 1 Sep 2025): Show All with its filter, an attach button and "Add Your Comment", then each entry;
   a status change shows old → new in its colour */
const ST_TO = { raised: 'Awaiting Approval', edited: 'Awaiting Approval', delayed: 'Delayed', approved: 'Approved', rejected: 'Rejected', cancelled: 'Canceled', started: 'In Progress', completed: 'Completed', reopened: 'In Progress' };
const ST_TONE = { 'Pending Dietitian Approval': 'wait', 'Pending Head Nutritionist Approval': 'wait', Acknowledged: 'ok', Scheduled: 'ok', Updated: 'done', 'Awaiting Approval': 'wait', Delayed: 'wait', 'Substitute To Approve': 'wait', 'Waiting For Stock': 'wait', 'With Kitchen': 'ok', Approved: 'ok', 'In Progress': 'prog', Completed: 'done', 'Diet Updated': 'done', Rejected: 'bad', Canceled: 'cancel' };
const stPill = t => `<span class="stp stp--${ST_TONE[t] || 'wait'}">${esc(t)}</span>`;
const ACT_F = [['all', 'Show All'], ['c', 'Comments'], ['s', 'Status Updates']];
function actFilterSheet() { optionSheet('Show', ACT_F, S.actF || 'all', 'pickActF'); }
function pickActF(v) { S.actF = v; closeAll(); render(); }
function activityView(r, { bare = false } = {}) {
  const f = S.actF || 'all'; let prev = null;
  const nt = isDiet(r) && !!r.approver2, NT = { raised: 'Pending Dietitian Approval', edited: 'Pending Dietitian Approval', approved: 'Pending Head Nutritionist Approval', approved2: 'Approved', acked: 'Acknowledged', scheduled: 'Scheduled', updated: 'Updated', resumed: 'Completed' };
  const items = r.events.map(e => { if (e.kind === 'comment' || e.kind === 'assigned') return { e }; const to = nt && NT[e.kind] ? NT[e.kind] : e.kind === 'completed' && isDiet(r) ? 'Diet Updated' : e.kind === 'approved' && isDiet(r) ? 'With Kitchen' : e.kind === 'kdelay' ? `Delayed Till ${fmtDay(e.until)}` : e.kind === 'nostock' ? (e.mode === 'sub' ? 'Substitute To Approve' : 'Waiting For Stock') : e.kind === 'subok' || e.kind === 'subno' ? 'With Kitchen' : ST_TO[e.kind], x = { e, from: e.kind === 'raised' ? null : prev, to }; prev = to; return x; })
    .filter(x => f === 'all' || (f === 'c' ? x.e.kind === 'comment' : x.e.kind !== 'comment')).reverse();
  /* each entry in a tinted box, as the Hub's Help Desk: a comment is a yellow note, a status change a light box in its colour, raised or edited grey */
  const card = x => { const e = x.e, sys = e.by === 'system', who = `<span class="act__who">${sys ? `<span class="act__sys">${I('restart_alt', 16)}</span>` : avatar(user(e.by).name, '24')}<b>${sys ? 'System' : youName(e.by)}</b><span>${sys ? fmtDayY(e.at.slice(0, 10)) : `${fmtTime(e.at)} • ${fmtDayY(e.at.slice(0, 10))}`}</span></span>`;
    if (e.kind === 'comment') return `<div class="act">${who}<div class="act__box act__box--note"><p>${esc(e.note)}</p></div></div>`;
    if (e.kind === 'assigned') return `<div class="act">${who}<div class="act__box"><small>Update</small><p>Job In Charge: <b>${youName(e.to)}</b></p></div></div>`;
    const t = e.kind === 'raised' ? 'Request Raised' : e.kind === 'edited' ? 'Request Edited' : e.kind === 'delayed' ? `Delayed Until ${fmtDay(e.until)}` : '';
    /* (spec of 30 Nov 2026) the kitchen's confirmed start, and the original diet coming back */
    const extra = e.kind === 'scheduled' ? `<p>Starts <b>${wday(e.date)} ${fmtDayY(e.date)}</b>${e.req && e.req !== e.date ? ` · requested ${fmtDay(e.req)}` : ''}</p>` : e.kind === 'resumed' ? '<p>The end date passed. The usual diet is back.</p>' : e.kind === 'updated' && nt ? `<p>From ${fmtDay(r.start)} till ${fmtDayY(reqEnd(r))}</p>` : '';
    const box = e.kind === 'raised' || e.kind === 'edited' ? '' : ` act__box--${ST_TONE[x.to] || 'wait'}`;
    return `<div class="act act--st">${who}<div class="act__box${box}"><small>${t ? 'Update' : 'Status Update'}</small><p class="act__st">${t ? `<span class="act__t">${t}</span>` : ''}${x.from && x.from !== x.to ? `${stPill(x.from)}${I('arrow_forward', 16)}` : ''}${stPill(x.to)}</p>${extra}${e.kind === 'nostock' ? `<p><b>${esc(item(e.item).name)}</b> not in stock · ${e.mode === 'sub' ? `use <b>${esc(item(e.to).name)}</b> instead` : `wait till ${fmtDayY(e.until)}; the old diet runs till then`}</p>` : ''}${e.kind === 'subok' || e.kind === 'subno' ? `<p>${esc(item(e.item).name)} → ${esc(item(e.to).name)}</p>` : ''}${e.reason || e.note ? `<p>${esc([e.reason, e.note].filter(Boolean).join('. '))}</p>` : ''}${e.kind === 'completed' && !isDiet(r) ? `<p class="plain">${esc(teamText(e))}</p>` : ''}${(e.files || []).length ? fileTiles(e.files) : ''}</div></div>`; };
  const filter = `<button class="lnk act-fbtn" onclick="actFilterSheet()" aria-label="Show: ${ACT_F.find(x => x[0] === f)[1]}">${ACT_F.find(x => x[0] === f)[1]}${I('filter_list', 20)}</button>`;
  const html = `<div class="act-comp"><button class="act-attach" onclick="toast('Attach a photo or a file')" aria-label="Attach a photo or a file">${I('attach_file')}</button><div class="az-composer">${avatar(me().name, '24')}<input id="cmt" placeholder="Add Your Comment" onkeydown="if(event.key==='Enter')addComment('${r.id}')" aria-label="Add your comment"><button class="send" onclick="addComment('${r.id}')" aria-label="Send">${I('send', 20)}</button></div></div>
    <div class="acts">${items.map(card).join('') || '<p class="act__none">Nothing here yet</p>'}</div>`;
  return bare ? { filter, html } : `<section class="actsec"><div class="act-head"><b>${I('forum')}Activity</b>${filter}</div>${html}</section>`;
}
/* the Approvers List, as the app's: who approved (or rejected) on top, then the others who could have, faded */
function approversSheet(id) {
  if (by('requests', id).approver2) return approvers2Sheet(id);
  const r = by('requests', id), rej = r.state === 'rejected', ok = wasApproved(r), others = (isDiet(r) ? DIET_APPROVERS : [r.approver]).filter(u => u !== r.approver);
  const card = (uid, faded) => { const x = user(uid); return `<div class="apr${faded ? ' apr--faded' : ''}${rej && !faded ? ' apr--bad' : ''}">${avatar(x.name)}<span class="grow"><b>${youName(uid)}</b><span>${esc(x.title)}</span></span>${uid === S.user || faded ? '' : iconBtn('call', `Call ${x.name}`, `toast('Calling ${esc(x.name)}')`)}</div>`; };
  openSheet(() => ({ title: 'Approvers List', bottom: true, body: `<p class="apr__h">${rej ? 'Rejected By' : ok ? 'Approved By' : 'To Be Approved By'}</p>${card(r.approver)}${others.length ? `<p class="apr__h">Could Also Approve</p>${others.map(u => card(u, true)).join('')}` : ''}` }));
}
/* (spec of 30 Nov 2026) the two approvers in order */
function approvers2Sheet(id) {
  const r = by('requests', id), rj = lastEv(r, 'rejected');
  const card = (uid, lvl, ok) => { const x = user(uid), bad = rj && rj.by === uid; return `<p class="apr__h">${lvl}</p><div class="apr${bad ? ' apr--bad' : ''}${!ok && !bad && approverNow(r) !== uid ? ' apr--faded' : ''}">${avatar(x.name)}<span class="grow"><b>${youName(uid)}</b><span>${esc(x.title)}${ok ? ` · Approved ${fmtAt(ok.at)}` : bad ? ` · Rejected ${fmtAt(rj.at)}` : ''}</span></span>${uid === S.user ? '' : iconBtn('call', `Call ${x.name}`, `toast('Calling ${esc(x.name)}')`)}</div>`; };
  openSheet(() => ({ title: 'Approvers List', bottom: true, body: card(r.approver, 'First Approval', r.events.find(e => e.kind === 'approved')) + card(r.approver2, 'Final Approval', lastEv(r, 'approved2')) }));
}
/* no diet for a day: each feed time of the diet in force, given or not */
function skipView(r) {
  const w = currentDiet(r), all = r.feeds === 'all';
  return w ? `<div class="rsec">${w.diet.meals.map(m => `<div class="rsec__r">${I('schedule')}<span class="t"><span>${bandText(feed(m.feed))}</span><b>${all || r.feeds.includes(m.feed) ? 'Not given' : 'Given'}</b><p>${esc(m.items.map(i => item(i.item).name).join(', '))}</p></span></div>`).join('')}</div>` : '<div class="nodiet">No diet added here</div>';
}
function addComment(id) { const el = $('#cmt'), t = el && el.value.trim(); if (!t) return; by('requests', id).events.push({ kind: 'comment', by: S.user, at: nowStamp(), note: t }); storeSave(); render(); }
/* the one place the status shows: current status · time, the next step, and this person's buttons */
function nextLine(r) {
  /* (spec of 30 Nov 2026) who acts next, so nobody has to ask */
  if (isDiet(r) && r.approver2) {
    const k = onTeam(r, me()), ap = user(approverNow(r));
    switch (r.state) {
      case 'pending': case 'pending_hn': return approverNow(r) === S.user ? 'Waiting for your approval' : `Waiting for ${esc(ap.name)} · ${esc(ap.title)}`;
      case 'approved': return k ? 'Acknowledge it, then confirm the start date' : 'Approved by both · waiting for the kitchen to acknowledge';
      case 'acked': return k ? `Confirm the start date · requested ${fmtDay(reqStartAsked(r))}` : `Acknowledged by ${youName(lastEv(r, 'acked').by)} · start date next`;
      case 'scheduled': { const s = lastEv(r, 'scheduled'), later = r.cstart !== reqStartAsked(r); return k ? `Mark Updated once the food is changed · starts ${fmtDay(r.start)}` : `Starts ${fmtDay(r.start)}${later ? ` · requested ${fmtDay(reqStartAsked(r))}${s && s.reason ? `, ${esc(s.reason)}` : ''}` : ''}`; }
      case 'updated': return r.start > TODAY ? `Starts ${fmtDay(r.start)} · ends ${fmtDay(reqEnd(r))}` : `Running till ${fmtDay(reqEnd(r))} · then the usual diet again`;
      case 'completed': return `The usual diet is back since ${fmtDay(addDays(reqEnd(r), 1))}`;
    }
  }
  const mineToDecide = r.approver === S.user, name = user(r.approver).name;
  if (r.state === 'pending') return mineToDecide ? 'Waiting for your approval' : `Waiting for ${name}`;
  if (r.state === 'delayed') return `${r.delay.reason}${r.delay.note ? '. ' + r.delay.note : ''}`;
  if (r.state === 'in_progress') { const back = [...r.events].reverse().find(e => ['started', 'reopened'].includes(e.kind));
    return back && back.kind === 'reopened' ? `${youName(back.by)}: ${esc(back.reason)}` : r.assignee ? `Job In Charge: ${youName(r.assignee)}` : back ? `By ${youName(back.by)}` : ''; }
  if (r.state === 'completed') return `By ${youName(lastEv(r, 'completed').by)}`;
  const e = lastEv(r, r.state === 'cancelled' ? 'cancelled' : r.state);
  if (r.state === 'subcheck') return `${youName(lastEv(r, 'nostock').by)}: ${esc(item(r.sub.item).name)} not in stock · use ${esc(item(r.sub.to).name)}?`;
  if (r.state === 'waitstock') { const k = lastEv(r, 'kdelay'); if (!k) return `${esc(item(r.wait.item).name)} not in stock · the old diet runs till ${fmtDay(r.wait.until)}`;
    return `${onTeam(r, me()) ? '' : `By ${youName(k.by)} · `}${esc(r.wait.reason)}${r.wait.note ? '. ' + esc(r.wait.note) : ''}${onTeam(r, me()) ? ' · the old diet runs till then' : ''}`; }
  if (r.state === 'approved' && isDiet(r)) return onTeam(r, me()) ? 'Diet changed · update the items in the kitchen' : 'Waiting for the kitchen to update the items';
  if (r.state === 'approved') return isDiet(r) ? (r.kind === 'ask' ? 'The dietician builds the diet' : changesDiet(r) || r.kind === 'skip' ? 'In the diet · the kitchen has it' : 'With the kitchen') : `By ${youName(e.by)}`;
  return `${youName(e.by)}: ${e.reason}`;
}
/* the status bar, as the app's ButtonLogsComponent: Current Status · time, the status, a big line once it is decided ("You Approved",
   "Request Rejected"…), and this person's buttons. Approve goes at once, as the app; Reject asks a reason. The requester's Edit and
   Cancel are in the ⋮ menu, as the app */
function statusBar(r) {
  const a = actionsFor(r, me()), at = r.events.filter(e => !['comment', 'assigned'].includes(e.kind)).pop().at, s = stateOf(r), mine = e => e && e.by === S.user;
  const big = isDiet(r) && r.approver2 ? (r.state === 'rejected' ? 'Request Rejected' : r.state === 'cancelled' ? (mine(lastEv(r, 'cancelled')) ? 'You Canceled' : 'Request Canceled') : '') : r.state === 'approved' && isDiet(r) ? '' : r.state === 'approved' ? (mine(lastEv(r, 'approved')) ? 'You Approved' : 'Approved') : r.state === 'rejected' ? 'Request Rejected' : r.state === 'cancelled' ? (mine(lastEv(r, 'cancelled')) ? 'You Canceled' : 'Request Canceled') : r.state === 'completed' ? (changesDiet(r) ? 'Diet Updated' : 'Request Completed') : '';
  const tone = r.state === 'rejected' ? ' az-statusbar--bad' : r.state === 'cancelled' ? ' az-statusbar--cancel' : r.state === 'approved' && mine(lastEv(r, 'approved')) ? ' az-statusbar--ok' : '';
  let btns = '';
  /* (spec of 30 Nov 2026) the kitchen's three steps, one at a time */
  if (a.includes('ack')) btns = `<button class="az-btn az-btn--approve" onclick="doAct('${r.id}','ack')">${I('thumb_up')}Acknowledge</button>`;
  else if (a.includes('schedule')) btns = `<button class="az-btn az-btn--approve" onclick="kSchedSheet('${r.id}')">${I('event_available')}Confirm Start Date</button>`;
  else if (a.includes('update')) btns = `<button class="az-btn az-btn--approve" onclick="doAct('${r.id}','update')">${I('task_alt')}Updated</button>`;
  else if (a.includes('approve')) btns = `<button class="az-btn az-btn--reject" onclick="reasonSheet('${r.id}','reject')">Reject</button><button class="az-btn az-btn--approve" onclick="doAct('${r.id}','approve')">${I('check')}Approve</button>`;
  /* the team's one next step, as the Help Desk app (the design system: one main green button; going back is outline) */
  else if (a.includes('start')) btns = `<button class="az-btn az-btn--approve" onclick="doAct('${r.id}','start')">${I('progress_activity')}Move To In Progress</button>`;
  /* the kitchen (owner, 28 Nov 2026): Delay and Updated only. Updated goes at once, as Approve does */
  else if (a.includes('complete') && isDiet(r)) btns = `${a.includes('kdelay') ? `<button class="az-btn az-btn--outline" onclick="kDelaySheet('${r.id}')">${I('schedule')}Delay</button>` : ''}<button class="az-btn az-btn--approve" onclick="doAct('${r.id}','complete')">${I('task_alt')}Updated</button>`;
  else if (a.includes('subok')) btns = `<button class="az-btn az-btn--reject" onclick="reasonSheet('${r.id}','subno')">Reject</button><button class="az-btn az-btn--approve" onclick="doAct('${r.id}','subok')">${I('check')}Approve</button>`;
  else if (a.includes('complete')) btns = `<button class="az-btn az-btn--approve" onclick="completeSheet('${r.id}')">${I('task_alt')}Move To Completed</button>`;
  else if (a.includes('reopen')) btns = `<button class="az-btn az-btn--outline az-btn--approve" onclick="reasonSheet('${r.id}','reopen')">${I('undo')}Move Back To In Progress</button>`;
  return `<div class="az-statusbar${tone}"><span>Current Status • ${ago(at)} ago</span>${big ? `<b class="az-statusbar__big">${big}</b>` : `<b class="tone-${s.tone}">${esc(s.label)}</b>`}${sbLine(r)}${btns ? `<div class="az-statusbar__actions">${btns}</div>` : ''}</div>`;
}
/* who the request waits on, with their faces (Hub Help Desk and Incident Reporting: "Waiting on you · Site approver") */
function sbLine(r) {
  const ap = user(r.approver), x = dept(r.dept), team = r.assignee ? [user(r.assignee)] : (x.team || [x.head]).map(user);
  if (isDiet(r) && r.approver2) { const turn = ['pending', 'pending_hn'].includes(r.state) ? [user(approverNow(r))] : ['approved', 'acked', 'scheduled'].includes(r.state) ? team : null;
    if (turn && (approverNow(r) === S.user && ['pending', 'pending_hn'].includes(r.state))) return '';
    return `<span class="sb-who">${turn ? `<span class="sb-avs">${turn.slice(0, 3).map(u => avatar(u.name, '24')).join('')}</span>` : ''}<span>${nextLine(r)}</span></span>`; }
  const who = r.state === 'pending' || r.state === 'delayed' || r.state === 'subcheck' ? [ap] : ['approved', 'in_progress', 'waitstock'].includes(r.state) ? team : null;
  if ((r.state === 'pending' || r.state === 'delayed') && r.approver === S.user) return '';   /* owner, 27 Nov 2026: no "Your turn to approve" line */
  const t = r.state === 'subcheck' && r.approver === S.user ? nextLine(r) : r.state === 'pending' ? (r.approver === S.user ? '' : `Waiting for ${esc(ap.name)} · ${esc(ap.title)}`) : nextLine(r);
  return `<span class="sb-who">${who ? `<span class="sb-avs">${who.slice(0, 3).map(u => avatar(u.name, '24')).join('')}</span>` : ''}<span>${t}</span></span>`;
}
const MENU_ACTS = ['assign', 'delay', 'edit', 'cancel'];
/* the more menu: what is not the main decision. The design system's Menu, not a sheet: record actions go in a menu (3 Nov) */
function moreMenu(id, btn) {
  const r = by('requests', id), a = actionsFor(r, me()), item = (icon, l, js, danger) => `<button role="menuitem"${danger ? ' class="az-danger"' : ''} onclick="closeMenu();${js}">${I(icon, 20)}${l}</button>`;
  const clone = isDiet(r) ? canRaise(me()) : true;
  openMenu(btn, [clone ? item('content_copy', 'Clone Request', `S.draft=null;go('#/new?clone=${id}')`) : '',
    a.includes('assign') ? item('badge', 'Job In Charge', `assignSheet('${id}')`) : '', a.includes('delay') ? item('timer', r.state === 'delayed' ? 'Change The Delay' : 'Delay', `delaySheet('${id}')`) : '',
    a.includes('edit') ? item('edit', 'Edit Request', `go('#/new?edit=${id}')`) : '', a.includes('cancel') ? item('do_not_disturb_on', 'Cancel Request', `reasonSheet('${id}','cancel')`, true) : ''].join('') || `<p class="az-menu__none">Nothing to do here</p>`);
}

/* ---------- sheets: approve · delay · reject or cancel · the animals ---------- */
let AP = {};
function approveSheet(id) { AP = { id, note: '' }; openSheet(() => {
  const r = by('requests', AP.id);
  return { title: `Approve ${r.id}?`, sub: esc(r.title), form: true, body: `${isDiet(r) ? (p => p.block ? `<div class="az-warnline az-warnline--bad">${I('error', 18)}<span>${esc(p.block)}</span></div>` : p.lines.length ? `<div class="az-hintline">${I('info', 18)}<span>${esc(p.lines.slice(0, 2).map(l => l.b).join('. '))}.</span></div>` : '')(planOf(r)) : ''}
    <label class="az-field"><span class="az-label">Note For ${esc(first(user(r.by).name))} (Optional)</span><span class="az-input az-input--text az-textarea"><textarea id="ap-note" rows="3" oninput="AP.note=this.value">${esc(AP.note)}</textarea></span></label>`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button><button class="az-btn" onclick="doAct(AP.id,'approve',{note:AP.note})">${I('check')}Approve</button>` };
}); }
let DL = {};
function delaySheet(id) { const r = by('requests', id); DL = { id, until: r.delay && r.delay.until > TODAY ? r.delay.until : addDays(TODAY, 2), reason: r.delay ? r.delay.reason : shortOf(r).length ? DELAY_REASONS[0] : null, note: r.delay ? r.delay.note : '' }; openSheet(delayHtml); }
function delayHtml() {
  const r = by('requests', DL.id), quick = [[1, 'Tomorrow'], [2, 'In 2 Days'], [7, 'In A Week']];
  return { title: `Delay ${r.id}`, sub: esc(r.title), form: true, body: `<div class="az-field"><span class="az-label">Ready From</span><div class="daychips">${quick.map(([n, l]) => `<button aria-pressed="${DL.until === addDays(TODAY, n)}" onclick="DL.until='${addDays(TODAY, n)}';redrawSheet()">${l}</button>`).join('')}</div>
    <label class="az-input az-input--text">${I('calendar_month')}<input type="date" id="dl-until" min="${addDays(TODAY, 1)}" value="${DL.until}" onchange="DL.until=this.value;redrawSheet()" aria-label="Ready From"></label></div>
    <div class="az-field"><span class="az-label">Reason</span>${DELAY_REASONS.map(t => `<button class="az-option" role="radio" aria-checked="${DL.reason === t}" onclick="DL.reason='${t}';redrawSheet()"><span>${t}</span>${I(DL.reason === t ? 'radio_button_checked' : 'radio_button_unchecked', 24, DL.reason === t)}</button>`).join('')}</div>
    <label class="az-field"><span class="az-label">Note (Optional)</span><span class="az-input az-input--text az-textarea"><textarea id="dl-note" rows="3" oninput="DL.note=this.value">${esc(DL.note)}</textarea></span></label>`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button><button class="az-btn"${DL.reason && DL.until > TODAY ? '' : ' disabled'} onclick="doAct(DL.id,'delay',{until:DL.until,reason:DL.reason,note:DL.note})">${I('timer')}Delay Till ${fmtDay(DL.until)}</button>` };
}
let RS = {};
function reasonSheet(id, kind) { RS = { id, kind, reason: '' }; openSheet(() => {
  const r = by('requests', RS.id), sub = RS.kind === 'subno', rej = RS.kind === 'reject' || sub, back = RS.kind === 'reopen';
  return { title: sub ? 'Reject The Substitute?' : back ? 'Move Back To In Progress?' : `${rej ? 'Reject' : 'Cancel'} ${r.id}?`, sub: sub ? 'The kitchen sees your reason and chooses again' : rej || back ? `${esc(user(r.by).name)} sees your reason` : `${esc(user(r.approver).name)} sees your reason`,
    form: true, body: `<label class="az-field"><span class="az-label">Reason <span class="az-req">*</span></span><span class="az-input az-input--text az-textarea"><textarea id="rs-reason" rows="4" oninput="RS.reason=this.value;document.getElementById('rs-go').disabled=this.value.trim().length<3">${esc(RS.reason)}</textarea></span></label>`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button><button id="rs-go" class="az-btn ${back ? '' : 'az-btn--reject'}"${RS.reason.trim().length < 3 ? ' disabled' : ''} onclick="doAct(RS.id,'${RS.kind}',{reason:RS.reason})">${back ? `${I('undo')}Move Back` : rej ? 'Reject Request' : 'Cancel Request'}</button>` };
}); setTimeout(() => { const t = $('#rs-reason'); if (t) t.focus(); }, 30); }
/* Job In Charge: one of the department's team, as the Help Desk app's Job Incharge */
let ASG = null;
function assignSheet(id) { ASG = id; const r = by('requests', id), x = dept(r.dept); optionSheet('Job In Charge', (x.team || [x.head]).map(u => [u, user(u).name, user(u).title]), r.assignee, 'pickAssignee'); }
function pickAssignee(v) { doAct(ASG, 'assign', { to: v }); }
/* Complete Request, as the Help Desk app: completion notes, team size, people involved, attachments */
let CP = {};
function completeSheet(id) { if (isDiet(by('requests', id))) return dietDoneSheet(id); const r = by('requests', id); CP = { id, note: '', team: 1, people: '', files: [] }; openSheet(() => ({
  title: `Complete ${r.id}?`, sub: esc(r.title), form: true,
  body: `<label class="az-field"><span class="az-label">Completion Notes</span><span class="az-input az-input--text az-textarea"><textarea id="cp-note" rows="3" oninput="CP.note=this.value">${esc(CP.note)}</textarea></span></label>
    <div class="az-field"><span class="az-label">Team Size</span><div class="qtyf"><button class="qtyf__b" aria-label="Fewer" onclick="CP.team=Math.max(1,CP.team-1);redrawSheet()">${I('remove')}</button><input id="cp-team" type="number" inputmode="numeric" min="1" value="${CP.team}" oninput="CP.team=Math.max(1,+this.value||1)" aria-label="Team Size"><span class="qtyf__u">${CP.team === 1 ? 'person' : 'people'}</span><button class="qtyf__b" aria-label="More" onclick="CP.team++;redrawSheet()">${I('add')}</button></div></div>
    <label class="az-field"><span class="az-label">People Involved</span><span class="az-input az-input--text"><input id="cp-people" placeholder="Names" value="${esc(CP.people)}" oninput="CP.people=this.value"></span></label>
    <div class="az-field"><span class="az-label">Attachments</span>${CP.files.length ? `<div class="files">${CP.files.map((f, i) => `<span class="file">${fileIc(f.kind, 20)}${esc(f.name)}<button class="az-iconbtn" style="width:28px;height:28px" onclick="CP.files.splice(${i},1);redrawSheet()" aria-label="Remove ${esc(f.name)}">${I('close', 18)}</button></span>`).join('')}</div>` : ''}
    <button class="az-upload" onclick="addCpFile()"><i class="az-i" aria-hidden="true">add_photo_alternate</i><b>Add Photos Or Files</b><span>PDF, images or documents</span></button></div>`,
  foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button><button class="az-btn" onclick="doAct(CP.id,'complete',CP)">${I('task_alt')}Complete Request</button>` })); }
const CP_FILES = [{ name: 'First feed served.jpg', kind: 'image', size: '1.8 MB' }, { name: 'Feed sheet.pdf', kind: 'pdf', size: '180 KB' }];
function addCpFile() { const f = CP_FILES.find(x => !CP.files.some(y => y.name === x.name)); if (f) CP.files.push(f); redrawSheet(); }
const DONE = { ack: 'Acknowledged', schedule: 'Start date confirmed', update: 'Updated', approve: 'Approved · sent to the kitchen', delay: 'Delayed', reject: 'Rejected', cancel: 'Canceled', start: 'In Progress', assign: 'Job In Charge Set', complete: 'Updated', kdelay: 'Delayed', reopen: 'Back To In Progress', nostock: 'Sent', subok: 'Substitute approved · sent to the kitchen', subno: 'Substitute rejected' };
function doAct(id, kind, x = {}) {
  const r = by('requests', id);
  try { act(r, kind, S.user, x); } catch (e) { toast(e.message); return; }
  storeSave(); closeAll(); toast(`${kind === 'approve' && r.state === 'pending_hn' ? `Approved · sent to ${user(r.approver2).name}` : DONE[kind]} · ${id}`); render(); playFx($('.az-statusbar'), 'sb-swap');
}
function animalsSheet(id) { animalsSheetFor(by('requests', id)); }
function animalsSheetFor(t) {
  const list = animalsIn(t);
  /* no count (owner, 19 Nov 2026: no animal counts in request screens); the title says where, as the Figma's sheet titles */
  const ts = targetsOf(t), one = ts.length === 1 ? ts[0] : null;
  openSheet(() => ({ title: one ? `Animals In ${one.level === 'species' ? species(one.sp).name : targetName(one)}` : 'Animals', sub: esc(one ? (one.level === 'species' ? species(one.sp).sci : species(one.sp).name) : placesText(ts)), body: list.length ? list.map(a => animalCard(a)).join('') : '<div class="nodiet">No animal here</div>' }), SH.length > 0);
}

/* ---------- Help Desk per device ---------- */
/* the diet a request's Open Diet shows: once the kitchen updated it, the time-bound diet it made (Diet Changed); before that, or for a Stop
   Food, the diet set at that place */
const reqDietAsg = r => !r ? null : D.assigns.find(a => a.req === r.id && !ended(a)) || (r.kind === 'items' ? slotFor(r)
  : r.base ? D.assigns.filter(a => a.diet === r.base && !ended(a) && targetsOf(r).some(t => within(a, t))).sort((x, y) => LEVELS.indexOf(y.level) - LEVELS.indexOf(x.level))[0] || null : null);
function vHelpDesk(parts) {
  const id = parts[1] || null; S.land = 'requests';
  const rq = id && by('requests', id), da = rq && parts[2] === 'diet' && visibleTo(rq, me()) ? reqDietAsg(rq) : null;
  const dietP = cls => paneDiet(da.id, { cls, wide: isLand(), back: `#/requests/${id}`, fromReq: id });
  if (isPhone()) return id ? (da ? dietP('pane--fill') : paneRequest(id, { cls: 'pane--fill' })) : paneDietHome({ cls: 'pane--fill' });
  /* whose list first (it may set the tab), then its first request; the kitchen's own list for the kitchen */
  const who = rWho(), cur = id || ((isKitchen() ? kitchenList() : hdList(S.rTab, 'diet', S.rSub, who))[0] || {}).id;
  /* the side toggle (owner, 1 Dec 2026): the list stays in the page and slides shut (render puts .side-off on #main) */
  return paneDietHome({ cls: `pane--side ${isLand() ? 'pane--w400' : 'pane--w340'}`, cur })
    + (da ? dietP('pane--fill pane--dcol') : cur ? paneRequest(cur, { cls: 'pane--fill' }) : pane('pane--fill', topbar({ lead: sideBtn(), title: 'Request' }), empty1('No requests here')));
}
