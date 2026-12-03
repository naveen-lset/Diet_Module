// js/requests.js — Diet Requests, as the live Diet module (rev 46). Owner, 3 Dec 2026: "A, build it in v2" (the mockup's version A: live's
// form in one column, then Review Request, then Send; live's request cards, with the open one outlined green; live's request page).
// Spec of 30 Nov 2026: a temporary override of a diet for set dates; the diet itself is never edited. Food Quantity Change (Increase ·
// Decrease · Stop Food) and Diet Change (Replace An Item · Suggest New Diet, owner 1 Dec 2026).
// Requester → Dietitian (first) → Head Nutritionist (final) → Kitchen: Acknowledge → Confirm Start Date → Updated; after the end date the
// usual diet is back on its own (Completed).

const RTYPES = [['inc', 'Increase Food', 'More of a food for the dates', 'add_circle', 'qty'], ['dec', 'Decrease Food', 'Less of a food for the dates', 'do_not_disturb_on', 'qty'],
  ['stop', 'Stop Food', 'The whole diet, some foods or a feeding time', 'block', 'qty'], ['replace', 'Replace An Item', 'One food instead of another', 'swap_horiz', 'dchg'],
  ['sugdiet', 'Suggest New Diet', 'A different diet plan for the dates', 'restaurant_menu', 'dchg']];
const RT = Object.fromEntries(RTYPES.map(r => [r[0], { name: r[1], sub: r[2], icon: r[3], cat: r[4] }]));
const RCAT = { qty: 'Food Quantity Change', dchg: 'Diet Change' };
const KREASON_IC = { 'Item Not In Stock': 'inventory_2', 'Supplier Delay': 'local_shipping', 'Kitchen Staff Unavailable': 'group_off', 'Equipment Not Ready': 'build', 'Preparation Time Needed': 'timer' };
const SAMPLE_FILES = [{ name: 'Vet note.pdf', kind: 'pdf', size: '320 KB' }, { name: 'Photo of the enclosure.jpg', kind: 'image', size: '1.4 MB' }, { name: 'Weight chart.xlsx', kind: 'doc', size: '42 KB' }];
const FILE_IC = { pdf: 'picture_as_pdf', image: 'image', doc: 'description' };
const PRIO = { normal: ['Normal', '!', 'The usual turnaround'], high: ['High', '!!!', 'Needs a look today'], emergency: ['Emergency', '', 'An animal is at risk: right away'] };

function rState(r) {
  switch (r.state) {
    case 'pending': return { label: 'Pending Dietitian Approval', tone: 'awaiting', icon: 'pace' };
    case 'pending_hn': return { label: 'Pending Head Nutritionist Approval', tone: 'awaiting', icon: 'pace' };
    case 'approved': return { label: 'Approved', tone: 'positive', icon: 'check_circle' };
    case 'acked': return { label: 'Acknowledged', tone: 'positive', icon: 'thumb_up' };
    case 'scheduled': return { label: `Scheduled · Starts ${fmtDay(r.start)}`, tone: 'positive', icon: 'event_available' };
    case 'updated': return { label: 'Updated', tone: 'positive', icon: 'task_alt' };
    case 'completed': return { label: 'Completed', tone: 'neutral', icon: 'restart_alt' };
    case 'rejected': return { label: 'Rejected', tone: 'negative', icon: 'cancel' };
    default: return { label: 'Canceled', tone: 'neutral', icon: 'do_not_disturb_on' };
  }
}
const rOpen = r => ['pending', 'pending_hn', 'approved', 'acked', 'scheduled'].includes(r.state);
const rTab = r => ['pending', 'pending_hn'].includes(r.state) ? 'pending' : ['rejected', 'cancelled', 'completed'].includes(r.state) ? 'closed' : 'approved';
/* whose turn it is, and what */
function rTurn(r) {
  if (r.state === 'pending') return { who: APPROVER1, what: 'approve' };
  if (r.state === 'pending_hn') return { who: APPROVER2, what: 'approve' };
  if (r.state === 'approved') return { who: 'kitchen', what: 'ack' };
  if (r.state === 'acked') return { who: 'kitchen', what: 'schedule' };
  if (r.state === 'scheduled') return { who: 'kitchen', what: 'update' };
  return null;
}
const isKitchenOnly = () => can('kitchen') && !can('super');
const myTurn = r => { const t = rTurn(r); return !!t && (t.who === S.user || (t.who === 'kitchen' && isKitchenOnly())); };
/* waiting for you and something you can do now (a scheduled request can't be marked Updated before its start date) */
const canActNow = r => myTurn(r) && !(rTurn(r).what === 'update' && r.start > TODAY);
function reqTodo() { return (D.requests || []).filter(canActNow); }
/* after the end date the original diet is back: Updated → Completed, by the system */
function sweepRequests() { (D.requests || []).forEach(r => { if (r.state === 'updated' && r.end < TODAY) { r.state = 'completed'; r.events.push({ kind: 'resumed', by: 'system', at: `${addDays(r.end, 1)}T00:00` }); } }); }

/* ---------- words and dates ---------- */
const youName = id => id === S.user ? 'You' : id === 'system' ? 'System' : user(id).name;
const WDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const wday = iso => WDAY[new Date(iso.slice(0, 10) + 'T12:00').getDay()];
const dBetween = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const dayRun = (a, b) => { const o = []; for (let d = a; d <= b; d = addDays(d, 1)) o.push(d); return o; };
const gapDays = ds => ds.length > 1 && dBetween(ds[0], ds[ds.length - 1]) + 1 !== ds.length;
/* the days a request covers: the days picked one by one, or every day from the asked start to the end */
const runDays = r => r.dates && r.dates.length ? [...r.dates] : dayRun(r.reqStart || r.start, r.end);
/* "4, 6 and 9 Dec" (across months: "30 Dec, 2 Jan") */
function datesText(ds) {
  if (!ds.length) return '';
  const sameMonth = ds.every(d => d.slice(0, 7) === ds[0].slice(0, 7)), parts = ds.map(d => sameMonth ? String(+d.slice(8)) : fmtDate(d, false));
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
  return sameMonth ? `${list} ${MONTHS[+ds[0].slice(5, 7) - 1]}` : list;
}
/* the card's Dates: "4 Dec – 2 Jan 2027"; one day "Thu 3 Dec 2026"; days with gaps "4, 6 and 9 Dec" */
function rWhen(r) { const ds = runDays(r), a = r.start, b = r.end; return gapDays(ds) ? datesText(ds.filter(d => d >= a)) : a === b ? `${wday(a)} ${fmtDate(a)}` : `${fmtDate(a, false)} – ${fmtDate(b)}`; }
const fullDay = iso => { const n = dBetween(TODAY, iso), rel = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : ''; return `${wday(iso)} ${fmtDate(iso)}${rel ? `<small>${rel}</small>` : ''}`; };
function agoText(at) { const m = Math.round((new Date(nowStamp()) - new Date(at)) / 6e4); return m < 60 ? `${Math.max(m, 1)} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`; }
/* the priority flag (the Figma's Priority Flags: 52 × 34, notched; the emergency one with its flame) */
const flag = p => p === 'emergency' ? '<img class="az-flag az-flag--img" src="assets/prio/flag-emergency.svg" alt="Emergency priority" width="52" height="34">'
  : `<span class="az-flag${p === 'high' ? ' az-flag--high' : ''}" role="img" aria-label="${PRIO[p][0]} priority">${PRIO[p][1]}</span>`;
const personRow = (id, extra = '') => { const u = user(id); return `<div class="rperson">${avatar(id === 'system' ? 'System' : u.name)}<span class="grow"><b>${esc(youName(id))}</b><span>${esc(id === 'system' ? 'Antz' : u.title)}${extra}</span></span></div>`; };
/* who or where it is for, as the design system's animal card: the species photo, the place (or Whole Species, or the animal's AID) */
function forCard(o) {
  const s = sp(o.sp), a = o.scope === 'animal' ? animal(o.ref) : null;
  const tag = a ? `AID: ${a.id}` : o.scope === 'species' ? 'Whole Species' : `${LEVEL_ONE[o.scope]}: ${placeName(o.scope, o.ref)}`;
  return `<div class="forcard">${hasPhoto(o.sp) ? `<img src="${spPhoto(o.sp)}" alt="">` : `<span class="forcard__ph"><img src="${ANTZ_LOGO}" alt=""></span>`}<span class="forcard__d"><span class="forcard__tag">${esc(tag)}</span><span class="forcard__n">${esc(a && a.name ? `${a.name} · ${s.name}` : s.name)}</span><span class="forcard__sci">${esc(s.sci)}</span></span></div>`;
}
const siteText = r => r.scope === 'species' ? 'Every site' : placePath(r.scope, r.ref).replace(/ › /g, ' · ');
/* the diet as a card: its name, its kind and how many animals eat it there */
function dietCard(p, js = '') {
  const n = animalsAt(p.sp, p.scope, p.ref).length;
  const inner = `<span class="davatar davatar--s">${I('restaurant', 20)}</span><span class="grow"><b>${esc(dname(p))}</b><small>${kindTag(p)}<span>${plural(n, 'animal')}</span></small></span>`;
  return js ? `<button class="fe-diet fe-diet--btn" onclick="${js}">${inner}<span class="lnk">Change${I('chevron_right', 18)}</span></button>` : `<div class="fe-diet">${inner}</div>`;
}
/* the diet plan asked for (Suggest New Diet), instead of the one they eat */
const sugCard = (nd, base) => `<div class="fe-diet"><span class="davatar davatar--s">${I('restaurant_menu', 20)}</span><span class="grow"><b>${esc(dname(nd))}</b><small>${kindTag(nd)}${base ? `<span>Instead of ${esc(dname(base))}</span>` : ''}</small></span></div>`;
const fileTiles = fs => `<div class="ftiles">${fs.map(f => `<span class="ftile"><span class="ftile__p">${I(FILE_IC[f.kind] || 'description', 24)}</span><b>${esc(f.name)}</b><small>${esc(f.size || '')}</small></span>`).join('')}</div>`;

/* what a request changes, food by food: [{ band, name, sub, was, now, stop }] */
function rChangeRows(r) {
  const p = plan(r.plan), o = owner(p), rows = [], line = c => { const f = o.feeds.find(x => x.band === c.band); return f && c.item ? f.items.find(x => x.item === c.item) : null; };
  if (r.type === 'stop' && r.stopBy !== 'items') return rows;
  r.changes.forEach(c => { const l = line(c), was = l ? qtyText(l.qty, l.unit) : '—';
    if (c.op === 'remove') rows.push({ band: c.band, name: item(c.item).name, was, now: 'Stopped', stop: true });
    else if (c.op === 'add') rows.push({ band: c.band, name: item(c.to).name, sub: 'New food', was: '—', now: qtyText(c.qty, c.unit) });
    else if (c.to) rows.push({ band: c.band, name: item(c.to).name, sub: `Instead of ${item(c.item).name}`, was: `${item(c.item).name} ${was}`, now: `${item(c.to).name} ${qtyText(c.qty, c.unit)}` });
    else rows.push({ band: c.band, name: item(c.item).name, was, now: qtyText(c.qty, c.unit) }); });
  return rows;
}
const bandName = b => b ? `${band(b).start} – ${band(b).end}` : 'Any Time';
const diffTable = rows => `<table class="dtbl"><thead><tr><th>Feeding Time</th><th>Food</th><th>Was</th><th>Now</th></tr></thead><tbody>${rows.map(x => `<tr><td>${bandName(x.band)}</td><td><b>${esc(x.name)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</td><td><s>${esc(x.was)}</s></td><td>${x.stop ? '<span class="tag tag--err">Stopped</span>' : `<b>${esc(x.now)}</b>`}</td></tr>`).join('')}</tbody></table>`;
/* Stop Food for the whole diet or a feeding time, in words */
const stopWhat = r => r.stopBy === 'diet' ? '<b>All food</b><span class="sub">Every feed, on every day of the dates</span>'
  : `<b>The ${esc(r.changes.map(c => bandName(c.band)).join(', '))} feed</b><span class="sub">The other feeds stay as they are</span>`;
/* the dates as rows: the start asked for, the start the kitchen confirmed (and why, when later), the end, how many days */
function datesView(r, review = false) {
  const asked = r.reqStart || r.start, s = [...r.events || []].reverse().find(e => e.kind === 'scheduled'), later = s && s.date !== asked;
  const rows = [[review ? 'Start' : 'Requested Start', fullDay(asked)]];
  if (s) rows.push(['Confirmed Start', `${fullDay(s.date)}${later && s.reason ? `<small>${esc(s.reason)}${s.note ? ` · ${esc(s.note)}` : ''}</small>` : ''}`]);
  const all = runDays(r), rd = all.filter(x => x >= r.start);
  rows.push([review ? 'End' : 'End Date', fullDay(r.end)], ['Days', `${plural(rd.length, 'day')}${gapDays(all) ? `<small>${esc(cap(datesText(rd)))}</small>` : ''}`]);
  return `<div class="whn">${rows.map(([k, v]) => `<div class="whn__r"><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
}
/* one fact of a request, as the Figma's Req Details: the icon, the label (and a link on the right), the answer */
const rrow = (icon, label, v, link = '') => `<section class="rq2-row">${I(icon, 20)}<div class="rq2-row__b"><div class="rq2-row__h"><b>${label}</b>${link}</div><div class="rq2-row__v">${v}</div></div></section>`;
const rlink = (t, js) => `<button class="lnk" onclick="${js}">${t}${I('chevron_right', 18)}</button>`;

/* ---------- the list: live's request cards (one chip row: whose ▾ · status chips) ---------- */
/* S.rTurn: only what waits for you now (the Diet Dashboard's "Diet requests · Waiting for you" opens this, so its count is the list's) */
S.rWho = null; S.rTab = null; S.rQ = ''; S.rTurn = false;
function reqCard(r, cur) {
  const st = rState(r), t = RT[r.type], last = r.events[r.events.length - 1].at;
  return `<a class="hdcard" data-open href="#/requests/${r.id}"${cur ? ' aria-current="true"' : ''}>
    <span class="hdcard__top"><span class="hdcard__ic">${I(t.icon, 24)}</span><b class="hdcard__id">${r.id}</b>${flag(r.prio)}</span>
    <span class="hdcard__body"><span class="hdcard__by"><b>${esc(t.name)} • ${esc(youName(r.by))}</b> • ${agoText(r.events[0].at)}</span>
      <span class="hdcard__d">${esc(r.text || r.title)}</span>
      <span class="hdcard__facts"><span class="hdcard__fact"><small>Dates</small><b>${esc(rWhen(r))}</b></span>${(r.files || []).length ? `<span class="hdcard__files">${I('attach_file', 16)}${r.files.length}</span>` : ''}</span></span>
    <span class="az-strip az-strip--${st.tone}">${I(st.icon, 20)}<span>${esc(st.label)}</span><span class="az-strip__time">${rOpen(r) ? `Since ${agoText(last)}` : fmtDay(last)}</span></span></a>`;
}
function vRequests(parts) {
  sweepRequests();
  const kitchen = isKitchenOnly(), requester = can('request');
  if (S.rWho == null) S.rWho = requester ? 'mine' : (can('approve1') || can('approve2')) ? 'me' : 'all';
  if (S.rTab == null) S.rTab = kitchen ? 'new' : 'pending';
  const whoOpts = requester ? [['mine', 'My Requests'], ['all', 'All Requests']] : kitchen ? [['all', 'Kitchen Requests']] : (can('approve1') || can('approve2')) ? [['me', 'My Approvals'], ['all', 'All Requests']] : [['all', 'All Requests']];
  if (!whoOpts.some(o => o[0] === S.rWho)) S.rWho = whoOpts[0][0];
  const q = S.rQ.trim().toLowerCase();
  const seen = r => !kitchen || !['pending', 'pending_hn', 'rejected', 'cancelled'].includes(r.state);   /* what this role may see at all */
  const base = D.requests.filter(r => (S.site === 'all' || inSite(r.sp, S.site)) && seen(r)
    && (S.rTurn ? canActNow(r) : (S.rWho !== 'mine' || r.by === S.user) && (S.rWho !== 'me' || myTurn(r) || r.events.some(e => e.by === S.user && ['approved', 'approved2', 'rejected'].includes(e.kind))))
    && (!q || `${r.id} ${r.title} ${r.text} ${sp(r.sp).name}`.toLowerCase().includes(q)));
  /* the kitchen's tabs, as live's Kitchen Requests: New (to acknowledge or to schedule) · Scheduled · Done */
  const tabs = kitchen ? [['new', 'New', r => ['approved', 'acked'].includes(r.state)], ['sched', 'Scheduled', r => r.state === 'scheduled'], ['done', 'Done', r => ['updated', 'completed'].includes(r.state)]]
    : [['pending', 'Pending', r => rTab(r) === 'pending'], ['approved', 'Approved', r => rTab(r) === 'approved'], ['closed', 'Closed', r => rTab(r) === 'closed'], ['all', 'All', () => true]];
  if (!tabs.some(t => t[0] === S.rTab)) S.rTab = tabs[0][0];
  const f = tabs.find(t => t[0] === S.rTab)[2];
  const list = base.filter(f).sort((a, b) => canActNow(b) - canActNow(a) || (b.prio === 'emergency') - (a.prio === 'emergency') || b.events[0].at.localeCompare(a.events[0].at));
  /* the open request: the one in the link if this role may see it, else the first in the list */
  const r = (parts[1] && D.requests.find(x => x.id === parts[1] && seen(x))) || list[0] || null, shown = r ? r.id : null;
  const who = whoOpts.find(o => o[0] === S.rWho);
  const chips = `<div class="chiprow">${!S.rTurn ? `<button class="az-chip az-chip--drop"${whoOpts.length > 1 ? ' onclick="whoPop(event)"' : ' tabindex="-1"'}>${esc(who[1])}${whoOpts.length > 1 ? I('expand_more', 18) : ''}</button><span class="chipdiv"></span>` : ''}${tabs.map(([k, l, fn]) => `<button class="az-chip" aria-selected="${S.rTab === k}" onclick="S.rTab='${k}';go('#/requests')">${l}<small>${base.filter(fn).length}</small></button>`).join('')}</div>`;
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="rql">${pageHead(requester ? iconBtn('add', 'New Request', 'startRequest()') : '')}
    <div class="lc">${chips}<div class="az-searchrow">${searchBox('rq', S.rQ, 'Search', 'S.rQ=this.value;render()')}${locBtn()}</div></div>
    ${S.site !== 'all' || S.rTurn ? `<div class="az-fchips">${S.rTurn ? `<button class="az-fchip" onclick="S.rTurn=false;render()">Waiting for You${I('close', 16)}</button>` : ''}${siteChip()}</div>` : ''}
    <div class="col__body rqlist"><div class="lcount">Requests (${list.length})</div>${list.length ? list.map(x => reqCard(x, x.id === shown)).join('') : empty1(S.rTurn ? 'Nothing waits for you' : S.rTab === 'pending' ? 'Nothing waiting' : 'No requests here', '', S.rQ ? 'seal' : 'meerkat', requester ? btn('New Request', 'startRequest()', '', 'add') : '')}</div></section>`;
  return left + (r ? reqCol(r) : `<section class="col col--main" data-k="rq-none"><div class="col__body col__body--center">${empty1('Pick a request', '', 'sloth')}</div></section>`);
}
function whoPop(ev) {
  const opts = can('request') ? [['mine', 'My Requests'], ['all', 'All Requests']] : [['me', 'My Approvals'], ['all', 'All Requests']];
  openMenu(ev, opts.map(([k, l]) => ({ icon: S.rWho === k ? 'check' : 'person', label: l, js: `S.rWho='${k}';go('#/requests')` })), 'left');
}

/* ---------- one request: live's request page ----------
   the section's class must stay exactly "col col--main": render() finds the record by it (portrait B shows the record, the list slides over it);
   the cards carry data-open so a tap on one brings the record forward in portrait */
const R_EV = { raised: 'Raised the request', approved: 'Approved · first approval', approved2: 'Approved · final approval', rejected: 'Rejected the request', cancelled: 'Canceled the request',
  acked: 'Acknowledged', scheduled: 'Confirmed the start date', updated: 'Marked it Updated in the kitchen', resumed: 'The usual diet is back' };
function activity(r) {
  return [...r.events].reverse().map(e => { const extra = e.kind === 'scheduled' ? ` · ${fmtDay(e.date)}${e.req && e.req !== e.date ? `, asked ${fmtDay(e.req)}${e.reason ? ` (${e.reason})` : ''}` : ''}` : '';
    return `<div class="act">${avatar(e.by === 'system' ? 'System' : user(e.by).name)}<div class="act__t"><p><b>${esc(youName(e.by))}</b> ${esc(R_EV[e.kind] + extra)}</p>${e.note ? `<p class="act__n">${esc(e.note)}</p>` : ''}<small>${fmtWhen(e.at)}</small></div></div>`; }).join('');
}
/* each approval: who, which level, and where it stands */
function approvalsView(r) {
  const e1 = r.events.find(e => e.kind === 'approved'), e2 = r.events.find(e => e.kind === 'approved2'), rj = r.events.find(e => e.kind === 'rejected'), off = ['rejected', 'cancelled'].includes(r.state);
  const st = (id, ok, turn) => ok ? ` · Approved ${fmtWhen(ok.at)}` : rj && rj.by === id ? ` · Rejected ${fmtWhen(rj.at)}` : off ? '' : turn ? (id === S.user ? ' · Your turn' : ' · Waiting') : ' · Next';
  return `<div class="apv">${personRow(APPROVER1, ` · First${st(APPROVER1, e1, r.state === 'pending')}`)}${personRow(APPROVER2, ` · Final${st(APPROVER2, e2, r.state === 'pending_hn')}`)}</div>`;
}
/* who acts next, so nobody has to ask */
function nextLine(r) {
  const k = isKitchenOnly(), asked = r.reqStart || r.start, last = kind => [...r.events].reverse().find(e => e.kind === kind);
  switch (r.state) {
    case 'pending': case 'pending_hn': { const id = r.state === 'pending' ? APPROVER1 : APPROVER2; return id === S.user ? '' : `Waiting for ${user(id).name} · ${user(id).title}`; }
    case 'approved': return k ? 'Acknowledge it, then confirm the start date' : 'Approved by both · waiting for the kitchen to acknowledge';
    case 'acked': return k ? `Confirm the start date · requested ${fmtDay(asked)}` : `Acknowledged by ${youName(last('acked').by)} · start date next`;
    case 'scheduled': { const s = last('scheduled'); return k ? (r.start > TODAY ? `Mark it Updated from ${fmtDay(r.start)}, once the food is changed` : 'Mark it Updated once the food is changed') : `Starts ${fmtDay(r.start)}${s && s.date !== asked ? ` · requested ${fmtDay(asked)}${s.reason ? `, ${s.reason}` : ''}` : ''}`; }
    case 'updated': return r.start > TODAY ? `Starts ${fmtDay(r.start)} · ends ${fmtDay(r.end)}` : `Running till ${fmtDay(r.end)}`;
    case 'completed': return `The usual diet is back since ${fmtDay(addDays(r.end, 1))}`;
    case 'rejected': { const e = last('rejected'); return `${youName(e.by)}: ${e.note || 'Rejected'}`; }
    default: { const e = last('cancelled'); return e && e.note ? `${youName(e.by)}: ${e.note}` : ''; }
  }
}
function statusBar(r) {
  const st = rState(r), a = rTurn(r), mine = myTurn(r), last = r.events[r.events.length - 1], line = nextLine(r);
  const big = r.state === 'rejected' ? 'Request Rejected' : r.state === 'cancelled' ? (last.by === S.user ? 'You Canceled' : 'Request Canceled') : '';
  const faces = ['pending', 'pending_hn'].includes(r.state) ? [r.state === 'pending' ? APPROVER1 : APPROVER2] : ['approved', 'acked', 'scheduled'].includes(r.state) ? D.users.filter(u => u.perms.includes('kitchen')).map(u => u.id) : [];
  let btns = '';
  if (a && mine) {
    if (a.what === 'approve') btns = `<button class="az-btn az-btn--reject" onclick="reqReject('${r.id}')">Reject</button><button class="az-btn az-btn--approve" onclick="reqApprove('${r.id}')">${I('check')}Approve</button>`;
    if (a.what === 'ack') btns = `<button class="az-btn az-btn--approve" onclick="reqAck('${r.id}')">${I('thumb_up')}Acknowledge</button>`;
    if (a.what === 'schedule') btns = `<button class="az-btn az-btn--approve" onclick="reqSchedule('${r.id}')">${I('event_available')}Confirm Start Date</button>`;
    if (a.what === 'update') btns = `<button class="az-btn az-btn--approve" onclick="reqUpdated('${r.id}')"${r.start > TODAY ? ' disabled' : ''}>${I('task_alt')}Updated</button>`;
  }
  const tone = r.state === 'rejected' ? ' sbar--bad' : r.state === 'cancelled' ? ' sbar--cancel' : '';
  return `<div class="sbar${tone}"><div class="sbar__t"><span>Current Status • ${agoText(last.at)} ago</span>${big ? `<b class="sbar__big">${big}</b>` : `<b>${esc(st.label)}</b>`}${line ? `<span class="sb-who">${faces.length ? `<span class="sb-avs">${faces.slice(0, 3).map(id => avatar(user(id).name)).join('')}</span>` : ''}<span>${esc(line)}</span></span>` : ''}</div>${btns ? `<div class="sbar__acts">${btns}</div>` : ''}</div>`;
}
function reqCol(r) {
  const t = RT[r.type], p = plan(r.plan), req = user(r.by), nd = r.type === 'sugdiet' && r.diet ? plan(r.diet) : null;
  const head = `<div class="rq2-hd"><div class="rq2-dept"><span class="rq2-ic">${I(t.icon, 24)}</span><b>${esc(t.name)}</b>${flag(r.prio)}</div>
    <p class="rq2-time">${fmtTime(r.events[0].at)} • ${wday(r.events[0].at)} ${fmtDate(r.events[0].at)}</p>
    <div class="rq2-user">${avatar(req.name)}<span>${esc(youName(r.by))}</span>${r.by === S.user ? '' : `<button class="rq2-act" onclick="toast('Calling ${esc(req.name)}')" aria-label="Call ${esc(req.name)}">${I('call', 18)}</button><button class="rq2-act" onclick="toast('Chat with ${esc(req.name)}')" aria-label="Chat with ${esc(req.name)}">${I('chat', 18)}</button>`}</div></div>`;
  const open = `<a class="lnk" href="${planHref(p)}">Open Diet${I('chevron_right', 18)}</a>`;
  /* requests raised with the text box say it all in the Description; older requests still show their food table */
  const hasChange = (r.type === 'sugdiet' && r.diet) || (r.type === 'stop' && r.stopBy && r.stopBy !== 'items') || r.changes.length;
  const change = !hasChange ? rrow('restaurant', 'Diet', dietCard(p), open) : r.type === 'sugdiet' ? rrow('restaurant_menu', 'New Diet Plan', nd ? sugCard(nd, p) : '', nd ? `<a class="lnk" href="${planHref(nd)}">View Diet${I('chevron_right', 18)}</a>` : '')
    : r.type === 'stop' && r.stopBy !== 'items' ? rrow('block', 'What Stops', `${stopWhat(r)}<span class="sub">${esc(dname(p))}</span>`, open)
    : rrow(r.type === 'stop' ? 'block' : t.icon, r.type === 'stop' ? 'What Stops' : 'What Changes', `<span class="sub sub--top">${esc(dname(p))}</span>${diffTable(rChangeRows(r))}`, open);
  const left = rrow('location_on', 'Requested Site', `<p>${esc(siteText(r))}</p>`)
    + (r.text ? rrow('subject', 'Description', `<p>${esc(r.text)}</p>`) : '')
    + rrow('pets', 'For', forCard(r), rlink('See Animals', `reqAnimals('${r.id}')`)) + change;
  const right = rrow('calendar_month', 'Dates', datesView(r)) + (r.reason ? rrow('label', 'Reason', `<b>${esc(r.reason)}</b>`) : '')
    + rrow('person', 'Requested By', personRow(r.by)) + rrow(r.state === 'rejected' ? 'block' : r.events.some(e => e.kind === 'approved2') ? 'verified' : 'how_to_reg', 'Approvals', approvalsView(r))
    + ((r.files || []).length ? rrow('attach_file', 'Attachments', fileTiles(r.files)) : '');
  /* landscape: the rows in two columns; portrait: one column, as the phone page */
  const rows = isLand() ? `<div class="rq2-cols"><div>${left}</div><div>${right}</div></div>` : `<div class="rq2-one">${left}${right}</div>`;
  const menu = r.by === S.user && ['pending', 'pending_hn'].includes(r.state) ? iconBtn('more_vert', 'More', `reqMenu(event,'${r.id}')`) : '<span class="rq2-sp"></span>';
  return `<section class="col col--main" data-k="rq-${r.id}">
    <header class="rq2-top">${foldBtn() || '<span class="rq2-sp"></span>'}<h2>${r.id}</h2>${menu}</header>
    <div class="col__body">${head}${rows}<section class="rq2-actsec"><div class="rq2-acth">${I('chat', 24)}<b>Activity</b></div><div class="acts">${activity(r)}</div></section></div>
    ${statusBar(r)}</section>`;
}
function reqMenu(ev, id) { openMenu(ev, [{ icon: 'do_not_disturb_on', label: 'Cancel Request', danger: true, js: `reqCancel('${id}')` }]); }
function reqAnimals(id) {
  const r = D.requests.find(x => x.id === id), as = animalsAt(r.sp, r.scope, r.ref);
  openSheet(() => ({ title: `Animals · ${plural(as.length, 'animal')}`, body: `<div class="cardlist">${as.map(a => `<div class="lrow">${spThumb(a.sp)}<div class="row__t"><b>${esc(animalName(a))}</b><span>AID ${a.id} · ${esc(enc(a.enc).name)}</span></div></div>`).join('')}</div>` }));
}

/* ---------- the actions ---------- */
let RA = null;
const rEv = (r, kind, x = {}) => { r.events.push({ kind, by: S.user, at: nowStamp(), ...x }); };
/* an action only runs on the step it was opened for, by the person whose turn it is (a second tap or a stale button can't skip a step) */
const rAt = (id, state) => { const r = D.requests.find(x => x.id === id); return r && r.state === state && myTurn(r) ? r : null; };
/* Approve goes at once, as the app; Reject asks why */
function reqApprove(id) {
  const r = D.requests.find(x => x.id === id), first = r && r.state === 'pending', ok = r && rAt(id, r.state);
  if (!ok || !['pending', 'pending_hn'].includes(r.state)) return;
  rEv(r, first ? 'approved' : 'approved2'); r.state = first ? 'pending_hn' : 'approved';
  toast(first ? `Approved · sent to ${user(APPROVER2).name}` : 'Approved · sent to the kitchen'); render();
}
function reqReject(id) {
  const r = D.requests.find(x => x.id === id); RA = { id, note: '', state: r.state };
  openSheet(() => ({ title: 'Reject This Request?', body: `${fieldRow('Why <span class="az-req">*</span>', area('rrn', RA.note, 'RA.note=this.value;drawSheet()', 'Tell the requester what to do instead'))}`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button><button class="az-btn az-btn--reject"${RA.note.trim() ? '' : ' disabled'} onclick="reqRejectGo()">Reject</button>` }), 'pop');
}
function reqRejectGo() { const r = RA && rAt(RA.id, RA.state); if (!r) { closeSheet(); return; } const note = RA.note.trim(); RA = null; rEv(r, 'rejected', { note }); r.state = 'rejected'; closeSheet(); toast(`Rejected · ${r.id}`); render(); }
function reqCancel(id) { confirmBox({ icon: 'do_not_disturb_on', tone: 'err', title: 'Cancel This Request?', body: 'The approvers stop seeing it as waiting.', ok: 'Cancel Request', danger: true, js: `(()=>{const r=D.requests.find(x=>x.id==='${id}');if(!r||!['pending','pending_hn'].includes(r.state))return;rEv(r,'cancelled');r.state='cancelled';toast('Request canceled');render();})()` }); }
function reqAck(id) { const r = rAt(id, 'approved'); if (!r) return; rEv(r, 'acked'); r.state = 'acked'; toast(`Acknowledged · ${id}`); render(); }
/* Confirm Start Date (live's sheet): as requested — or from today, when it was approved after the day asked — or a later day with why */
let KS = null;
function reqSchedule(id) { const r = D.requests.find(x => x.id === id), asked = r.reqStart || r.start, first = asked < TODAY ? TODAY : asked; KS = { id, when: 'asked', date: addDays(first, 1), reason: '', note: '' }; openSheet(kSchedView); }
function kSchedView() {
  const r = D.requests.find(x => x.id === KS.id), asked = r.reqStart || r.start, end = r.end, first = asked < TODAY ? TODAY : asked, gone = first > asked, later = KS.when === 'later', canLater = first < end;
  if (end < TODAY) return { title: 'Confirm Start Date', body: empty1('The dates have passed', `Asked for ${fmtDay(asked)} – ${fmtDay(end)}. The usual diet stays.`, 'sloth'), foot: '<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button>' };
  const opt = (v, t, sub) => `<button class="az-option" role="radio" aria-checked="${KS.when === v}" onclick="KS.when='${v}';drawSheet()"><span class="az-pickrow__t"><b>${t}</b><span>${sub}</span></span>${I(KS.when === v ? 'radio_button_checked' : 'radio_button_unchecked', 24, KS.when === v)}</button>`;
  const pick = fieldRow('Start Date <span class="az-req">*</span>', `<div class="optlist">${gone ? opt('asked', 'From Today', `${wday(first)} ${fmtDate(first)} · asked for ${fmtDay(asked)}, approved after it`) : opt('asked', 'As Requested', `${wday(asked)} ${fmtDate(asked)}`)}${canLater ? opt('later', 'A Later Date', 'Say which day and why') : ''}</div>`);
  const more = later ? fieldRow('Starts On', dfield('ksd', KS.date, 'KS.date=this.value;drawSheet()', { min: addDays(first, 1), max: end }).replace('__T__', 'Starts On'))
    + fieldRow('Why Later <span class="az-req">*</span>', `<div class="optlist">${KREASONS.map(t => `<button class="az-option" role="radio" aria-checked="${KS.reason === t}" onclick="KS.reason='${t}';drawSheet()"><span class="pk-ic">${I(KREASON_IC[t] || 'schedule', 20)}</span><span class="az-pickrow__t"><b>${t}</b></span>${I(KS.reason === t ? 'radio_button_checked' : 'radio_button_unchecked', 24, KS.reason === t)}</button>`).join('')}</div>`)
    + fieldRow('Note (Optional)', area('ksn', KS.note, 'KS.note=this.value', 'For example, guava comes from the Fruit Store on Monday')) : '';
  const ok = !later || (KS.reason && KS.date > first && KS.date <= end);
  const hint = later ? `<div class="az-hintline">${I('info', 18)}<span>The usual diet runs till then. The end date stays ${fmtDate(end, false)}. Everyone on the request is told; no new approval.</span></div>` : '';
  return { title: 'Confirm Start Date', body: pick + more + hint, foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button><button class="az-btn"${ok ? '' : ' disabled'} onclick="reqScheduleGo()">Confirm</button>` };
}
function reqScheduleGo() {
  const r = rAt(KS.id, 'acked'); if (!r) { closeSheet(); return; }
  const asked = r.reqStart || r.start, first = asked < TODAY ? TODAY : asked, date = KS.when === 'later' ? KS.date : first;
  rEv(r, 'scheduled', { date, req: asked, reason: KS.when === 'later' ? KS.reason : '', note: KS.note.trim() }); r.start = date; r.state = 'scheduled';
  closeSheet(); toast(KS.when === 'later' ? `Start moved to ${fmtDate(date, false)} · everyone told` : `Start date confirmed · ${fmtDate(date, false)}`); render();
}
function reqUpdated(id) { const r = rAt(id, 'scheduled'); if (!r || r.start > TODAY) return; rEv(r, 'updated'); r.state = 'updated'; toast(`Updated · the usual diet is back after ${fmtDate(r.end, false)}`); render(); }

/* ---------- New Diet Request (owner, 3 Dec 2026: "no Requesting To, I'm already in the Diet; no Requester; no What Changes — what kind of
   request, and a text box is enough; no Reason, they write everything in the text") ----------
   Request Details (Request Type · Describe Your Request) · Diet Applies To · Dates · Attachments If Any · Approval (shown). Priority at the top
   right. Review Request, then Send. The requester is the person raising it. Raise Request on a diet fills in where and which diet. */
let RQ = null;
function startRequest(planId = null) {
  const p = planId ? plan(planId) : null, d = addDays(TODAY, 1);
  RQ = { plan: planId, sp: p ? p.sp : null, scope: p ? p.scope : null, ref: p ? p.ref : null, type: null,
    dates: dayRun(d, addDays(d, 6)), dmode: 'week', text: '', prio: 'normal', files: [], tried: false };
  openFlow({ k: 'rq' + Date.now(), view: reqFormView, dirty: () => !!(RQ && (RQ.type || RQ.text.trim())) });
}
const rqPlan = () => RQ && RQ.plan ? plan(RQ.plan) : null;
/* what the text box asks for, by type */
const RQ_HINT = { inc: 'Which food, how much more, for which feed, and why', dec: 'Which food, how much less, for which feed, and why',
  stop: 'What stops (the whole diet, a food or a feed), and why', replace: 'Which food, what instead, how much, and why', sugdiet: 'Which diet plan instead, and why' };
function rqErrors() {
  const e = [];
  if (!RQ.type) e.push('Choose the request type.');
  if (!RQ.text.trim()) e.push('Describe the request.');
  if (!RQ.plan) e.push('Choose who it is for.');
  if (!RQ.dates.length) e.push('Choose the dates.');
  else if (RQ.dates[0] < TODAY) e.push('The dates start in the past.');
  return e;
}
const rsec = (icon, title, body, req = true) => `<section class="rqs"><h3 class="rqs__t">${I(icon, 20)}<span>${title}</span>${req ? '<span class="az-req">*</span>' : ''}</h3>${body}</section>`;
const rfield = (label, body, req = false) => `<div class="az-field"><span class="az-label">${label}${req ? ' <span class="az-req">*</span>' : ''}</span>${body}</div>`;
const personCard = id => `<div class="rqwho">${avatar(user(id).name)}<span class="grow"><b>${esc(youName(id))}</b><small>${esc(user(id).title)}</small></span></div>`;
function reqFormView() {
  const k = RQ.type, t = k && RT[k], p = rqPlan(), errs = rqErrors();
  const warn = RQ.tried && errs.length ? `<div class="az-warnline">${I('error', 18)}<span>${errs.map(esc).join('<br>')}</span></div>` : '';
  const type = `<button class="dtsel${t ? '' : ' dtsel--ph'}" onclick="rqTypeSheet()" aria-haspopup="dialog">${t ? `<span class="dtsel__ic">${I(t.icon)}</span><span class="grow"><b>${t.name}</b><small>${RCAT[t.cat]}</small></span>` : '<span class="grow">What do you need?</span>'}${I('expand_more')}</button>`;
  const out = [rsec('category', 'Request Details', rfield('Request Type', type, true)
    + (k ? rfield('Describe Your Request', area('rqt', RQ.text, 'RQ.text=this.value', RQ_HINT[k]), true) : ''))];
  if (k) {
    out.push(rsec('pets', 'Diet Applies To', p ? `<div class="forpick"><button class="forpick__b" onclick="rqPlaceSheet()" aria-label="Change who it is for">${forCard(RQ)}</button><button class="az-iconbtn forpick__x" onclick="rqClearPlace()" aria-label="Remove">${I('cancel', 24, true)}</button></div>${dietCard(p)}`
      : `<button class="az-input az-input--select ddf ddf--ph" onclick="rqPlaceSheet()"><span>Choose species, site, section, enclosure or animal</span>${I('search')}</button>`));
    out.push(rqDatesSec());
    out.push(rsec('attach_file', 'Attachments If Any', `${RQ.files.length ? `<div class="ftiles">${RQ.files.map((f, i) => `<span class="ftile"><span class="ftile__p">${I(FILE_IC[f.kind], 24)}</span><b>${esc(f.name)}</b><small>${esc(f.size)}</small><button class="ftile__x" onclick="RQ.files.splice(${i},1);drawFlow()" aria-label="Remove ${esc(f.name)}">${I('cancel', 20, true)}</button></span>`).join('')}</div>` : ''}${RQ.files.length < SAMPLE_FILES.length ? `<button class="rqadd" onclick="rqAddFile()">${I('add_photo_alternate', 20)}Add Photo or File</button>` : ''}`, false));
    out.push(rsec('how_to_reg', 'Approval', rfield('First Approval', personCard(APPROVER1)) + rfield('Final Approval', personCard(APPROVER2))));
  }
  const prio = `<button class="rqprio" onclick="rqPrioSheet()" aria-label="Priority: ${PRIO[RQ.prio][0]}. Change">${flag(RQ.prio)}<span>${PRIO[RQ.prio][0]}</span>${I('expand_more', 20)}</button>`;
  return { title: 'New Diet Request', sub: p ? `${esc(sp(p.sp).name)} · ${esc(dname(p))}` : 'Raise a request on a diet', actions: prio,
    body: `<div class="rqf" data-k="rqf"><div class="rqf__col">${warn}${out.join('')}</div></div>`,
    foot: `<button class="az-btn rqf__go"${errs.length ? ' aria-disabled="true"' : ''} onclick="rqReview()">Review Request</button>` };
}
function rqDatesSec() {
  const ds = RQ.dates, gaps = gapDays(ds);
  const label = !ds.length ? 'Choose the dates' : ds.length === 1 ? `${wday(ds[0])} ${fmtDate(ds[0])}` : gaps ? plural(ds.length, 'day') : `${wday(ds[0])} ${fmtDate(ds[0], false)} – ${wday(ds[ds.length - 1])} ${fmtDate(ds[ds.length - 1], false)} · ${plural(ds.length, 'day')}`;
  /* days picked one by one show as chips under the field, each with × */
  const chips = gaps ? `<div class="rqchips">${ds.map(d => `<span class="az-fchip">${wday(d)} ${fmtDate(d, false)}<button onclick="RQ.dates=RQ.dates.filter(x=>x!=='${d}');drawFlow()" aria-label="Remove ${fmtDate(d, false)}">${I('close', 16)}</button></span>`).join('')}</div>` : '';
  return rsec('date_range', 'Dates', `<button class="az-input az-input--select ddf ddf--date${ds.length ? '' : ' ddf--ph'}" onclick="rqDates()"><span>${label}</span>${I('calendar_month')}</button>${chips}`);
}
function rqAddFile() { const f = SAMPLE_FILES.find(x => !RQ.files.some(y => y.name === x.name)); if (f) RQ.files.push(f); drawFlow(); }
function rqClearPlace() { Object.assign(RQ, { plan: null, sp: null, scope: null, ref: null }); drawFlow(); }

/* Select Request Type: the two categories as headings; with no one chosen yet, the sheet goes on to Diet Applies To */
function rqTypeSheet() {
  openSheet(() => ({ title: 'Select Request Type', body: ['qty', 'dchg'].map(c => `<div class="az-label rqgrp">${RCAT[c]}</div><div class="optlist">${RTYPES.filter(x => x[4] === c).map(([k, n, s, ic]) =>
    `<button class="az-option" role="radio" aria-checked="${RQ.type === k}" onclick="rqType('${k}')"><span class="dtsel__ic">${I(ic)}</span><span class="az-pickrow__t"><b>${n}</b><span>${s}</span></span>${I(RQ.type === k ? 'radio_button_checked' : 'radio_button_unchecked', 24, RQ.type === k)}</button>`).join('')}</div>`).join('') }));
}
function rqType(k) { RQ.type = k; drawFlow(); if (!RQ.plan) { S.rqQ = ''; sheetStep(rqPlaceView); } else closeSheet(); }
/* Diet Applies To: every place a diet is set for, by species (search) */
S.rqQ = '';
function rqPlaceSheet() { S.rqQ = ''; openSheet(rqPlaceView); }
function rqPlaceView() {
  const q = S.rqQ.toLowerCase(), list = D.plans.filter(p => isLive(p) && inForce(p) && (!q || `${dname(p)} ${sp(p.sp).name} ${placeName(p.scope, p.ref)}`.toLowerCase().includes(q)))
    .sort((a, b) => sp(a.sp).name.localeCompare(sp(b.sp).name) || LEVELS.indexOf(a.scope) - LEVELS.indexOf(b.scope));
  let last = 0;
  return { title: 'Diet Applies To', top: `<div class="sh__tools">${searchBox('rqq', S.rqQ, 'Search Species, Place or Diet…', 'S.rqQ=this.value;drawSheet()')}</div>`,
    body: list.length ? `<div class="optlist">${list.map(p => { const h = p.sp !== last ? `<div class="sh__grp">${esc(sp(p.sp).name)}</div>` : ''; last = p.sp;
      return h + `<button class="az-option" role="radio" aria-checked="${RQ.plan === p.id}" onclick="rqSetPlan(${p.id})">${spThumb(p.sp)}<span class="az-pickrow__t"><b>${p.scope === 'species' ? 'Whole Species' : `${LEVEL_ONE[p.scope]}: ${esc(placeName(p.scope, p.ref))}`}</b><span>${esc(dname(p))}</span></span>${I(RQ.plan === p.id ? 'radio_button_checked' : 'radio_button_unchecked', 24, RQ.plan === p.id)}</button>`; }).join('')}</div>`
      : empty1('No diet by that name', '', 'seal') };
}
function rqSetPlan(id) { const p = plan(id); if (RQ.plan !== id) Object.assign(RQ, { plan: id, sp: p.sp, scope: p.scope, ref: p.ref }); closeSheet(); drawFlow(); }
/* Priority: the centred popup for a short one-of choice (owner, 3 Dec 2026: "priority can be a centre popup"), as v2's Filter by popups */
function rqPrioSheet() {
  openSheet(() => ({ title: 'Priority', count: '3', body: `<div class="az-fby__l">${Object.entries(PRIO).map(([k, [l, , s]]) => `<button class="az-fby__o fbyprio" role="radio" aria-checked="${RQ.prio === k}" onclick="RQ.prio='${k}';closeSheet();drawFlow()"><span class="az-fby__radio"></span>${flag(k)}<span class="fbyprio__t"><b>${l}</b><small>${s}</small></span></button>`).join('')}</div>` }), 'filter');
}


/* Select Dates (live's, owner 30 Nov 2026): One Day · Several Days (tap each day) · A Week (seven days from the day tapped) · Date Range
   (the first day, then the last; the days between fill in). Each mode starts empty. Clear and Done at the foot */
let RD = null;
const RD_MODES = [['one', 'One Day'], ['some', 'Several Days'], ['week', 'A Week'], ['range', 'Date Range']];
function rqDates() { RD = { mode: RQ.dmode || 'week', sel: [...RQ.dates], m: (RQ.dates[0] || addDays(TODAY, 1)).slice(0, 7), anchor: null }; openSheet(rqDatesView); }
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* the live module's Select Dates (owner, 3 Dec 2026: "fix this, proper component"): the switch across the sheet; a white panel with the month
   (‹ December 2026 ›), the weekdays and the days; a week or a range is one band with its first and last day filled; several days are filled
   one by one; today is ringed; the summary under the days. Clear and Done at the foot */
function rqDatesView() {
  const [y, m] = RD.m.split('-').map(Number), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, n = new Date(y, m, 0).getDate(), max = addDays(TODAY, 365);
  const prev = `${m === 1 ? y - 1 : y}-${pad(m === 1 ? 12 : m - 1)}`, next = `${m === 12 ? y + 1 : y}-${pad(m === 12 ? 1 : m + 1)}`;
  const band = RD.sel.length > 1 && !gapDays([...RD.sel].sort()) && RD.mode !== 'some';
  const cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<i>${x}</i>`).join('') + '<span></span>'.repeat(lead) + [...Array(n)].map((_, i) => {
    const d = `${RD.m}-${pad(i + 1)}`, off = d < TODAY || d > max, on = RD.sel.includes(d);
    const inBand = band && on, st = inBand && !RD.sel.includes(addDays(d, -1)), en = inBand && !RD.sel.includes(addDays(d, 1)), wk = (lead + i) % 7;
    const cls = ['calp__d', d === TODAY ? 'today' : '', on && (!band || st || en) ? 'on' : '', inBand ? 'in' : '', st || (inBand && wk === 0) ? 's' : '', en || (inBand && wk === 6) ? 'e' : ''].filter(Boolean).join(' ');
    return `<button class="${cls}"${off ? ' disabled' : ''} aria-pressed="${on}" aria-label="${wday(d)} ${fmtDate(d)}" onclick="rdTap('${d}')"><span>${i + 1}</span></button>`; }).join('');
  const s = [...RD.sel].sort(), say = !s.length ? (RD.mode === 'range' ? 'Tap the first day, then the last' : RD.mode === 'some' ? 'Tap each day' : RD.mode === 'week' ? 'Tap the first day' : 'Tap a day')
    : s.length === 1 ? `${wday(s[0])} ${fmtDate(s[0])}${RD.mode === 'range' ? ' · now tap the last day' : ''}` : gapDays(s) ? `${plural(s.length, 'day')} · ${datesText(s)}` : `${wday(s[0])} ${fmtDate(s[0], false)} – ${wday(s[s.length - 1])} ${fmtDate(s[s.length - 1])} · ${plural(s.length, 'day')}`;
  return { title: 'Select Dates', body: `<div class="az-segment seg-sm calp__seg" role="tablist" aria-label="How many days">${hl()}${RD_MODES.map(([k, l]) => `<button role="tab" aria-selected="${RD.mode === k}" onclick="rdMode('${k}')">${l}</button>`).join('')}</div>
    <div class="calp__panel"><div class="calp__h">${iconBtn('chevron_left', 'Earlier Month', `RD.m='${prev}';drawSheet()`)}<b>${MONTHS_LONG[m - 1]} ${y}</b>${iconBtn('chevron_right', 'Later Month', `RD.m='${next}';drawSheet()`)}</div>
    <div class="calp">${cells}</div><p class="calp__sum">${I('event', 18)}<span>${esc(say)}</span></p></div>`,
    foot: `<button class="az-btn az-btn--outline" onclick="RD.sel=[];RD.anchor=null;drawSheet()">Clear</button><button class="az-btn"${RD.sel.length && !(RD.mode === 'range' && RD.anchor) ? '' : ' disabled'} onclick="rdDone()">Done</button>` };
}
function rdMode(k) { if (RD.mode === k) return; RD.mode = k; RD.sel = []; RD.anchor = null; drawSheet(); }
function rdTap(d) {
  if (RD.mode === 'one') RD.sel = [d];
  else if (RD.mode === 'some') RD.sel = RD.sel.includes(d) ? RD.sel.filter(x => x !== d) : [...RD.sel, d].sort();
  else if (RD.mode === 'week') RD.sel = dayRun(d, addDays(d, 6)).filter(x => x <= addDays(TODAY, 365));
  else if (!RD.anchor) { RD.sel = [d]; RD.anchor = d; }
  else { const a = d < RD.anchor ? d : RD.anchor, b = d < RD.anchor ? RD.anchor : d; RD.sel = dayRun(a, b); RD.anchor = null; }
  drawSheet();
}
function rdDone() { RQ.dates = [...RD.sel].sort(); RQ.dmode = RD.mode; RD = null; closeSheet(); drawFlow(); }

/* the request the draft makes (Review Request shows it, Send Request saves it) */
function rqBuild() {
  const p = rqPlan(), k = RQ.type, ds = RQ.dates, place = p.scope === 'species' ? sp(p.sp).name : placeName(p.scope, p.ref);
  return { type: k, stopBy: '', sp: p.sp, plan: p.id, scope: p.scope, ref: p.ref, by: S.user, prio: RQ.prio, reason: '', title: `${RT[k].name} · ${place}`,
    text: RQ.text.trim(), changes: [], diet: null, start: ds[0], end: ds[ds.length - 1], reqStart: ds[0], dates: gapDays(ds) ? [...ds] : null, files: [...RQ.files], events: [] };
}
/* Review Request (live's): the request as the approvers will see it, in three cards — the request · what is asked · who approves */
function rqReview() {
  if (rqErrors().length) { RQ.tried = true; drawFlow(); toast(`${plural(rqErrors().length, 'thing')} to finish`); return; }
  openSheet(() => {
    if (!RQ) return null;
    const r = rqBuild(), t = RT[r.type], p = plan(r.plan);
    const card = rows => `<div class="rvw">${rows.join('')}</div>`;
    return { title: 'Review Request',
      body: card([rrow('category', 'Request Type', `<div class="dtsel dtsel--flat"><span class="dtsel__ic">${I(t.icon)}</span><span class="grow"><b>${t.name}</b><small>${RCAT[t.cat]}</small></span></div>`, flag(r.prio)),
          rrow('person', 'Requested By', personRow(r.by)), rrow('pets', 'For', forCard(r))])
        + card([rrow('subject', 'Request', `<p>${esc(r.text)}</p>`), rrow('restaurant', 'Diet', dietCard(p)), rrow('date_range', 'Dates', datesView(r, true)),
          ...(r.files.length ? [rrow('attach_file', 'Attachments', fileTiles(r.files))] : [])])
        + card([rrow('how_to_reg', 'Approval', `<div class="apv">${personRow(APPROVER1, ' · First Approval')}${personRow(APPROVER2, ' · Final Approval')}</div>`)]),
      foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button><button class="az-btn" onclick="rqSend()">${I('send', 20)}Send Request</button>` };
  });
}
function rqSend() {
  if (!RQ || rqErrors().length) return;
  const id = `REQ38-${String(++D.rseq).padStart(5, '0')}`, r = { id, ...rqBuild(), state: 'pending' };
  r.events = [{ kind: 'raised', by: S.user, at: nowStamp() }];
  D.requests.push(r); RQ = null; closeSheet(); FLOW = null; drawFlow(); S.rWho = can('request') ? 'mine' : S.rWho; S.rTab = 'pending'; S.rTurn = false;
  toast(`Request sent · ${id}`); go(`#/requests/${id}`);
}
