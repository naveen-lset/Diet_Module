// js/requests.js — Diet Requests, as the live Diet module (rev 46). Owner, 3 Dec 2026: "A, build it in v2" (the mockup's version A: live's
// form in one column, then Review Request, then Send; live's request cards, with the open one outlined green; live's request page).
// Food Quantity Change (Increase · Decrease · Stop Food) and Diet Change (owner, 5 Dec 2026: Replace An Item and Suggest New Diet made one
// option, Diet Change). No dates on a request (owner, 5 Dec 2026): the kitchen confirms the start day, and the change stays until another
// request changes it (no end date, nothing comes back on its own).
// Requester (Biologist or Site Manager) → Dietitian (first) → Head Nutritionist (final) → Kitchen: Acknowledge → Confirm Start Date → Updated.

const RTYPES = [['inc', 'Increase Food', 'More of a food', 'add_circle', 'qty'], ['dec', 'Decrease Food', 'Less of a food', 'do_not_disturb_on', 'qty'],
  ['stop', 'Stop Food', 'The whole diet, some foods or a feeding time', 'block', 'qty'], ['change', 'Diet Change', 'Replace a food or suggest a different diet', 'restaurant_menu', 'dchg']];
const RT = Object.fromEntries(RTYPES.map(r => [r[0], { name: r[1], sub: r[2], icon: r[3], cat: r[4] }]));
const SAMPLE_FILES = [{ name: 'Vet note.pdf', kind: 'pdf', size: '320 KB' }, { name: 'Photo of the enclosure.jpg', kind: 'image', size: '1.4 MB' }, { name: 'Weight chart.xlsx', kind: 'doc', size: '42 KB' }];
const FILE_IC = { pdf: 'picture_as_pdf', image: 'image', doc: 'description' };
const PRIO = { normal: ['Normal', '!'], high: ['High', '!!!'], emergency: ['Emergency', ''] };
/* the Priority picker's circle (Antz library, m-priority-picker: Low Secondary "!", High Tertiary "!!!", Critical Error + the filled fire
   icon — the module's own names Normal / High / Emergency, as the library asks): 36 in the top bar, 32 in the Set Priority rows */
const prioDot = (k, big = false) => `<span class="pdot pdot--${k}${big ? ' pdot--36' : ''}" aria-hidden="true">${k === 'emergency' ? I('local_fire_department', big ? 24 : 18, true) : PRIO[k][1]}</span>`;

function rState(r) {
  switch (r.state) {
    case 'pending': return { label: 'Pending Dietitian Approval', tone: 'awaiting', icon: 'pace' };
    case 'pending_hn': return { label: 'Pending Head Nutritionist Approval', tone: 'awaiting', icon: 'pace' };
    case 'approved': return { label: 'Approved', tone: 'positive', icon: 'check_circle' };
    case 'acked': return { label: 'Acknowledged', tone: 'positive', icon: 'thumb_up' };
    case 'scheduled': return { label: `Scheduled · Starts ${fmtDay(r.start)}`, tone: 'positive', icon: 'event_available' };
    case 'updated': return { label: 'Updated', tone: 'positive', icon: 'task_alt' };
    case 'rejected': return { label: 'Rejected', tone: 'negative', icon: 'cancel' };
    default: return { label: 'Canceled', tone: 'neutral', icon: 'do_not_disturb_on' };
  }
}
const rOpen = r => ['pending', 'pending_hn', 'approved', 'acked', 'scheduled'].includes(r.state);
/* Updated is the end of a request now (no end date): it sits in Closed */
const rTab = r => ['pending', 'pending_hn'].includes(r.state) ? 'pending' : ['rejected', 'cancelled', 'updated'].includes(r.state) ? 'closed' : 'approved';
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

/* ---------- words ---------- */
const youName = id => id === S.user ? 'You' : id === 'system' ? 'System' : user(id).name;
const WDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const wday = iso => WDAY[new Date(iso.slice(0, 10) + 'T12:00').getDay()];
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
/* the species and the place, in one line: "Fischer's Lovebird · Green Valley Zoo" (the card's Applies To) */
const rFor = r => `${sp(r.sp).name} · ${r.scope === 'species' ? 'Whole Species' : placeName(r.scope, r.ref)}`;
const siteText = r => r.scope === 'species' ? 'Every site' : placePath(r.scope, r.ref).replace(/ › /g, ' · ');
/* the diet as a card: its name and its kind (no animal count: owner, 5 Dec 2026 "no need to show animals") */
function dietCard(p, js = '') {
  const inner = `<span class="davatar davatar--s">${I('restaurant', 20)}</span><span class="grow"><b>${esc(dname(p))}</b><small>${kindTag(p)}</small></span>`;
  return js ? `<button class="fe-diet fe-diet--btn" onclick="${js}">${inner}<span class="lnk">Change${I('chevron_right', 18)}</span></button>` : `<div class="fe-diet">${inner}</div>`;
}
/* the diet plan asked for (a Diet Change naming another diet), instead of the one they eat */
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
/* one fact of a request, as the Figma's Req Details: the icon, the label (and a link on the right), the answer */
const rrow = (icon, label, v, link = '') => `<section class="rq2-row">${I(icon, 20)}<div class="rq2-row__b"><div class="rq2-row__h"><b>${label}</b>${link}</div><div class="rq2-row__v">${v}</div></div></section>`;
const rlink = (t, js) => `<button class="lnk" onclick="${js}">${t}${I('chevron_right', 18)}</button>`;

/* ---------- the list: live's request cards (one chip row: whose ▾ · status chips) ---------- */
/* S.rTurn: only what waits for you now (the Diet Dashboard's "Diet requests · Waiting for you" opens this, so its count is the list's) */
S.rWho = null; S.rTab = null; S.rQ = ''; S.rTurn = false;
/* main: a card that opens the request page itself, in front (the Dashboard's cards: owner, 5 Dec 2026, "it has to open directly the details page") */
/* pick: what a tap does instead of opening the request page (the Overview's Diet Changes list shows the request beside it) */
function reqCard(r, cur, main = false, pick = '') {
  const st = rState(r), t = RT[r.type], last = r.events[r.events.length - 1].at;
  return `<a class="hdcard"${pick ? ` role="button" tabindex="0" onclick="${pick}"` : ` data-open${main ? ' data-main' : ''} href="#/requests/${r.id}"`}${cur ? ' aria-current="true"' : ''}>
    <span class="hdcard__top"><span class="hdcard__ic">${I(t.icon, 24)}</span><b class="hdcard__id">${r.id}</b>${flag(r.prio)}</span>
    <span class="hdcard__body"><span class="hdcard__by"><b>${esc(t.name)} • ${esc(youName(r.by))}</b> • ${agoText(r.events[0].at)}</span>
      <span class="hdcard__d">${esc(r.text || r.title)}</span>
      <span class="hdcard__facts"><span class="hdcard__fact"><small>Applies To</small><b>${esc(rFor(r))}</b></span>${(r.files || []).length ? `<span class="hdcard__files">${I('attach_file', 16)}${r.files.length}</span>` : ''}</span></span>
    <span class="az-strip az-strip--${st.tone}">${I(st.icon, 20)}<span>${esc(st.label)}</span><span class="az-strip__time">${rOpen(r) ? `Since ${agoText(last)}` : fmtDay(last)}</span></span></a>`;
}
/* whose requests and the status chips: one set for the Requests page and the Diet Dashboard's Diet Requests tab (owner, 5 Dec 2026: "the
   same chips have to come in the Dashboard"). Both use S.rWho / S.rTab, so a chip picked on the Dashboard is the one Requests opens on. */
const rqWhoOpts = () => can('request') ? [['mine', 'My Requests'], ['all', 'All Requests']] : isKitchenOnly() ? [['all', 'Kitchen Requests']]
  : (can('approve1') || can('approve2')) ? [['me', 'My Approvals'], ['all', 'All Requests']] : [['all', 'All Requests']];
/* the kitchen's chips, as live's Kitchen Requests: New (to acknowledge or to schedule) · Scheduled · Done */
const rqTabs = () => isKitchenOnly() ? [['new', 'New', r => ['approved', 'acked'].includes(r.state)], ['sched', 'Scheduled', r => r.state === 'scheduled'], ['done', 'Done', r => r.state === 'updated']]
  : [['pending', 'Pending', r => rTab(r) === 'pending'], ['approved', 'Approved', r => rTab(r) === 'approved'], ['closed', 'Closed', r => rTab(r) === 'closed'], ['all', 'All', () => true]];
const rqSeen = r => !isKitchenOnly() || !['pending', 'pending_hn', 'rejected', 'cancelled'].includes(r.state);   /* what this role may see at all */
/* the requests in a view: whose (mine · me · all), or only what waits for you now */
const rqBase = (who, turn = false) => D.requests.filter(r => (S.site === 'all' || inSite(r.sp, S.site)) && rqSeen(r)
  && (turn ? canActNow(r) : (who !== 'mine' || r.by === S.user) && (who !== 'me' || myTurn(r) || r.events.some(e => e.by === S.user && ['approved', 'approved2', 'rejected'].includes(e.kind)))));
const rqSort = (a, b) => canActNow(b) - canActNow(a) || (b.prio === 'emergency') - (a.prio === 'emergency') || b.events[0].at.localeCompare(a.events[0].at);
/* the person's own view first: My Requests, My Approvals, or everything */
function rqInit() {
  const w = rqWhoOpts(), t = rqTabs();
  if (S.rWho == null || !w.some(o => o[0] === S.rWho)) S.rWho = w[0][0];
  if (S.rTab == null || !t.some(x => x[0] === S.rTab)) S.rTab = t[0][0];
}
/* the chip row: whose ▾ (when there is a choice), a divider, the status chips with their counts; where = the page it sits on (what a tap
   does after setting the chip: the Requests page goes to its list, the Dashboard draws itself again) */
const RQ_THEN = { page: "go('#/requests')", dash: 'render()' };
function rqChips(base, where, turn = false) {
  const w = rqWhoOpts(), who = w.find(o => o[0] === S.rWho), then = RQ_THEN[where];
  return `<div class="chiprow">${!turn ? `<button class="az-chip az-chip--drop"${w.length > 1 ? ` onclick="whoPop(event,'${where}')"` : ' tabindex="-1"'}>${esc(who[1])}${w.length > 1 ? I('expand_more', 18) : ''}</button><span class="chipdiv"></span>` : ''}${rqTabs().map(([k, l, fn]) => `<button class="az-chip" aria-selected="${S.rTab === k}" onclick="S.rTab='${k}';${then}">${l}<small>${base.filter(fn).length}</small></button>`).join('')}</div>`;
}
function whoPop(ev, where = 'page') {
  openMenu(ev, rqWhoOpts().map(([k, l]) => ({ icon: S.rWho === k ? 'check' : 'person', label: l, js: `S.rWho='${k}';${RQ_THEN[where]}` })), 'left');
}
function vRequests(parts) {
  S.ret = null;   /* back on Requests: the way back from a diet is used up */
  const requester = can('request'); rqInit();
  const q = S.rQ.trim().toLowerCase();
  const base = rqBase(S.rWho, S.rTurn).filter(r => !q || `${r.id} ${r.title} ${r.text} ${sp(r.sp).name}`.toLowerCase().includes(q));
  const f = rqTabs().find(t => t[0] === S.rTab)[2];
  const list = base.filter(f).sort(rqSort);
  /* the open request: the one in the link if this role may see it, else the first in the list */
  const r = (parts[1] && D.requests.find(x => x.id === parts[1] && rqSeen(x))) || list[0] || null, shown = r ? r.id : null;
  const chips = rqChips(base, 'page', S.rTurn);
  /* New Request: the design system's Add button at the foot of the list (owner, 5 Dec 2026: "New Request has to be a FAB on the side sheet,
     down in the request list"), for those who raise requests */
  const fab = requester ? `<button class="az-fab az-fab--pill az-fab--no-nav spfab rqfab" onclick="startRequest()">${I('add_circle', 20)}New Request</button>` : '';
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}${fab ? ' col--fab' : ''}" data-k="rql">${pageHead()}
    <div class="lc">${chips}<div class="az-searchrow">${searchBox('rq', S.rQ, 'Search', 'S.rQ=this.value;render()')}${locBtn()}</div></div>
    ${S.site !== 'all' || S.rTurn ? `<div class="az-fchips">${S.rTurn ? `<button class="az-fchip" onclick="S.rTurn=false;render()">Waiting for You${I('close', 16)}</button>` : ''}${siteChip()}</div>` : ''}
    <div class="col__body rqlist"><div class="lcount">Requests (${list.length})</div>${list.length ? list.map(x => reqCard(x, x.id === shown)).join('') : empty1(S.rTurn ? 'Nothing waits for you' : S.rTab === 'pending' ? 'Nothing waiting' : 'No requests here', '', S.rQ ? 'seal' : 'meerkat', requester ? btn('New Request', 'startRequest()', '', 'add') : '')}</div>${fab}</section>`;
  return left + (r ? reqCol(r) : `<section class="col col--main" data-k="rq-none"><div class="col__body col__body--center">${empty1('Pick a request', '', 'sloth')}</div></section>`);
}

/* ---------- one request: live's request page ----------
   the section's class must stay exactly "col col--main": render() finds the record by it (portrait B shows the record, the list slides over it);
   the cards carry data-open so a tap on one brings the record forward in portrait */
const R_EV = { raised: 'Raised the request', approved: 'Approved · first approval', approved2: 'Approved · final approval', rejected: 'Rejected the request', cancelled: 'Canceled the request',
  acked: 'Acknowledged', scheduled: 'Confirmed the start date', updated: 'Marked it Updated in the kitchen' };
function activity(r) {
  return [...r.events].reverse().map(e => { const extra = e.kind === 'scheduled' ? ` · ${fmtDay(e.date)}` : '';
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
  const k = isKitchenOnly(), last = kind => [...r.events].reverse().find(e => e.kind === kind);
  switch (r.state) {
    case 'pending': case 'pending_hn': { const id = r.state === 'pending' ? APPROVER1 : APPROVER2; return id === S.user ? '' : `Waiting for ${user(id).name} · ${user(id).title}`; }
    case 'approved': return k ? 'Acknowledge it, then confirm the start date' : 'Approved by both · waiting for the kitchen to acknowledge';
    case 'acked': return k ? 'Confirm the start date' : `Acknowledged by ${youName(last('acked').by)} · start date next`;
    case 'scheduled': return k ? (r.start > TODAY ? `Mark it Updated from ${fmtDay(r.start)}, once the food is changed` : 'Mark it Updated once the food is changed') : `Starts ${fmtDay(r.start)}`;
    case 'updated': return `In place since ${fmtDay(r.start)} · stays until another request changes it`;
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
function reqCol(r, embed = false) {
  const t = RT[r.type], p = plan(r.plan), req = user(r.by), nd = r.diet ? plan(r.diet) : null;
  const head = `<div class="rq2-hd"><div class="rq2-dept"><span class="rq2-ic">${I(t.icon, 24)}</span><b>${esc(t.name)}</b>${flag(r.prio)}</div>
    <p class="rq2-time">${fmtTime(r.events[0].at)} • ${wday(r.events[0].at)} ${fmtDate(r.events[0].at)}</p>
    <div class="rq2-user">${avatar(req.name)}<span>${esc(youName(r.by))}</span>${r.by === S.user ? '' : `<button class="rq2-act" onclick="toast('Calling ${esc(req.name)}')" aria-label="Call ${esc(req.name)}">${I('call', 18)}</button><button class="rq2-act" onclick="toast('Chat with ${esc(req.name)}')" aria-label="Chat with ${esc(req.name)}">${I('chat', 18)}</button>`}</div></div>`;
  /* Open Diet remembers the request, so Diet Details offers the way back to it (owner, 5 Dec 2026: "after that I want to come back to the
     Request Details, where is the way"). data-main: the diet opens full page in portrait, not under the species list (owner, 8 Dec 2026:
     "Sidesheet also opening, it has to open full details page"; the Overview is one container, so without it the tap counted as nowhere).
     From the Overview it also keeps this request picked and the Overview's scroll, so Back lands on the same request */
  const ret = d => ` data-main onclick="S.ret={h:'${embed ? '#/overview' : `#/requests/${r.id}`}',plan:${d.id},t:'${r.id}'${embed ? `,y:($('.ov__body')||{}).scrollTop||0};S.ovTab='req';S.ovRq='${r.id}'` : '}'}"`;
  const open = `<a class="lnk" href="${planHref(p)}"${ret(p)}>Open Diet${I('chevron_right', 18)}</a>`;
  /* requests raised with the text box say it all in the Description; older requests still show their food table */
  const hasChange = nd || (r.type === 'stop' && r.stopBy && r.stopBy !== 'items') || r.changes.length;
  const change = !hasChange ? rrow('restaurant', 'Diet', dietCard(p), open) : nd ? rrow('restaurant_menu', 'New Diet Plan', nd ? sugCard(nd, p) : '', nd ? `<a class="lnk" href="${planHref(nd)}"${ret(nd)}>View Diet${I('chevron_right', 18)}</a>` : '')
    : r.type === 'stop' && r.stopBy !== 'items' ? rrow('block', 'What Stops', `${stopWhat(r)}<span class="sub">${esc(dname(p))}</span>`, open)
    : rrow(r.type === 'stop' ? 'block' : t.icon, r.type === 'stop' ? 'What Stops' : 'What Changes', `<span class="sub sub--top">${esc(dname(p))}</span>${diffTable(rChangeRows(r))}`, open);
  const left = rrow('location_on', 'Requested Site', `<p>${esc(siteText(r))}</p>`)
    + (r.text ? rrow('subject', 'Description', `<p>${esc(r.text)}</p>`) : '')
    + rrow('pets', 'For', forCard(r)) + change;
  const right = (r.reason ? rrow('label', 'Reason', `<b>${esc(r.reason)}</b>`) : '')
    + rrow('person', 'Requested By', personRow(r.by)) + rrow(r.state === 'rejected' ? 'block' : r.events.some(e => e.kind === 'approved2') ? 'verified' : 'how_to_reg', 'Approvals', approvalsView(r))
    + ((r.files || []).length ? rrow('attach_file', 'Attachments', fileTiles(r.files)) : '');
  /* landscape: the rows in two columns; portrait: one column, as the phone page */
  const rows = isLand() && !embed ? `<div class="rq2-cols"><div>${left}</div><div>${right}</div></div>` : `<div class="rq2-one">${left}${right}</div>`;
  const menu = r.by === S.user && ['pending', 'pending_hn'].includes(r.state) ? iconBtn('more_vert', 'More', `reqMenu(event,'${r.id}')`) : '<span class="rq2-sp"></span>';
  if (embed) return `<section class="ovrqd" data-k="ovrq-${r.id}"><header class="rq2-top"><span class="rq2-sp"></span><h2>${r.id}</h2>${menu}</header>
    <div class="ovrqd__b">${head}${rows}<section class="rq2-actsec"><div class="rq2-acth">${I('chat', 24)}<b>Activity</b></div><div class="acts">${activity(r)}</div></section></div>${statusBar(r)}</section>`;
  return `<section class="col col--main" data-k="rq-${r.id}">
    <header class="rq2-top">${foldBtn() || '<span class="rq2-sp"></span>'}<h2>${r.id}</h2>${menu}</header>
    <div class="col__body">${head}${rows}<section class="rq2-actsec"><div class="rq2-acth">${I('chat', 24)}<b>Activity</b></div><div class="acts">${activity(r)}</div></section></div>
    ${statusBar(r)}</section>`;
}
function reqMenu(ev, id) { openMenu(ev, [{ icon: 'do_not_disturb_on', label: 'Cancel Request', danger: true, js: `reqCancel('${id}')` }]); }

/* ---------- the actions ---------- */
let RA = null;
const rEv = (r, kind, x = {}) => { r.events.push({ kind, by: S.user, at: nowStamp(), ...x }); };
/* an action only runs on the step it was opened for, by the person whose turn it is (a second tap or a stale button can't skip a step) */
const rAt = (id, state) => { const r = D.requests.find(x => x.id === id); return r && r.state === state && myTurn(r) ? r : null; };
/* Approve goes at once, as the app; Reject asks why (owner, 5 Dec 2026: in a centred popup, as the other confirmations) */
function reqApprove(id) {
  const r = D.requests.find(x => x.id === id), first = r && r.state === 'pending', ok = r && rAt(id, r.state);
  if (!ok || !['pending', 'pending_hn'].includes(r.state)) return;
  rEv(r, first ? 'approved' : 'approved2'); r.state = first ? 'pending_hn' : 'approved';
  toast(first ? `Approved · sent to ${user(APPROVER2).name}` : 'Approved · sent to the kitchen'); render();
}
function reqReject(id) {
  const r = D.requests.find(x => x.id === id); RA = { id, note: '', state: r.state };
  confirmBox({ icon: 'cancel', tone: 'err', title: 'Reject This Request?', body: 'The requester sees your reason.', ok: 'Reject', danger: true, need: true, js: 'reqRejectGo()',
    field: fieldRow('Why <span class="az-req">*</span>', area('rrn', '', "RA.note=this.value;document.getElementById('cfm-ok').disabled=!this.value.trim()", 'Tell the requester what to do instead')) });
}
function reqRejectGo() { const r = RA && rAt(RA.id, RA.state); if (!r) { closeSheet(); return; } const note = RA.note.trim(); RA = null; rEv(r, 'rejected', { note }); r.state = 'rejected'; closeSheet(); toast(`Rejected · ${r.id}`); render(); }
function reqCancel(id) { confirmBox({ icon: 'do_not_disturb_on', tone: 'err', title: 'Cancel This Request?', body: 'The approvers stop seeing it as waiting.', ok: 'Cancel Request', danger: true, js: `(()=>{const r=D.requests.find(x=>x.id==='${id}');if(!r||!['pending','pending_hn'].includes(r.state))return;rEv(r,'cancelled');r.state='cancelled';toast('Request canceled');render();})()` }); }
function reqAck(id) { const r = rAt(id, 'approved'); if (!r) return; rEv(r, 'acked'); r.state = 'acked'; toast(`Acknowledged · ${id}`); render(); }
/* Confirm Start Date: no date is asked any more (owner, 5 Dec 2026), so the kitchen picks the day: Today · Tomorrow · Another Day, and an
   optional note. Everyone on the request is told; the change then stays until another request changes it */
let KS = null;
function reqSchedule(id) { KS = { id, when: 'today', date: addDays(TODAY, 2), note: '' }; openSheet(kSchedView); }
const ksDay = () => KS.when === 'today' ? TODAY : KS.when === 'tomorrow' ? addDays(TODAY, 1) : KS.date;
function kSchedView() {
  const opt = (v, t, sub) => `<button class="az-option" role="radio" aria-checked="${KS.when === v}" onclick="KS.when='${v}';drawSheet()"><span class="az-pickrow__t"><b>${t}</b><span>${sub}</span></span>${I(KS.when === v ? 'radio_button_checked' : 'radio_button_unchecked', 24, KS.when === v)}</button>`;
  const tm = addDays(TODAY, 1), later = KS.when === 'later';
  const pick = fieldRow('Start Date <span class="az-req">*</span>', `<div class="optlist">${opt('today', 'Today', `${wday(TODAY)} ${fmtDate(TODAY)}`)}${opt('tomorrow', 'Tomorrow', `${wday(tm)} ${fmtDate(tm)}`)}${opt('later', 'Another Day', later ? `${wday(KS.date)} ${fmtDate(KS.date)}` : 'Pick the day')}</div>`);
  const more = (later ? fieldRow('Starts On', dfield('ksd', KS.date, 'KS.date=this.value;drawSheet()', { min: addDays(TODAY, 2) }).replace('__T__', 'Starts On')) : '')
    + fieldRow('Note (Optional)', area('ksn', KS.note, 'KS.note=this.value', 'For example, guava comes from the Fruit Store on Monday'));
  const hint = `<div class="az-hintline">${I('info', 18)}<span>Everyone on the request is told. The change stays until another request changes it.</span></div>`;
  return { title: 'Confirm Start Date', body: pick + more + hint, foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button><button class="az-btn"${later && !(KS.date > tm) ? ' disabled' : ''} onclick="reqScheduleGo()">Confirm</button>` };
}
function reqScheduleGo() {
  const r = rAt(KS.id, 'acked'); if (!r) { closeSheet(); return; }
  const date = ksDay(); if (date < TODAY) return;
  rEv(r, 'scheduled', { date, note: KS.note.trim() }); r.start = date; r.state = 'scheduled';
  closeSheet(); toast(`Start date confirmed · ${fmtDate(date, false)}`); render();
}
function reqUpdated(id) { const r = rAt(id, 'scheduled'); if (!r || r.start > TODAY) return; rEv(r, 'updated'); r.state = 'updated'; toast(`Updated · ${id}`); render(); }

/* ---------- New Diet Request (owner, 3 Dec 2026: "no Requesting To, I'm already in the Diet; no Requester; no What Changes — what kind of
   request, and a text box is enough; no Reason, they write everything in the text") ----------
   Request Details (Request Type · Describe Your Request) · Diet Applies To · Attachments If Any · Approval (shown). No dates (owner, 5 Dec
   2026: the kitchen confirms the day). Priority at the top right. Review Request, then Send. The requester is the person raising it. Raise
   Request on a diet fills in where and which diet. */
let RQ = null;
function startRequest(planId = null) {
  const p = planId ? plan(planId) : null;
  RQ = { plan: planId, sp: p ? p.sp : null, scope: p ? p.scope : null, ref: p ? p.ref : null, type: null, text: '', prio: 'normal', files: [], tried: false };
  openFlow({ k: 'rq' + Date.now(), view: reqFormView, dirty: () => !!(RQ && (RQ.type || RQ.text.trim())) });
}
const rqPlan = () => RQ && RQ.plan ? plan(RQ.plan) : null;
/* what the text box asks for, by type */
const RQ_HINT = { inc: 'Which food, how much more, for which feed, and why', dec: 'Which food, how much less, for which feed, and why',
  stop: 'What stops (the whole diet, a food or a feed), and why', change: 'Which food to replace and with what, or which diet instead, and why' };
function rqErrors() {
  const e = [];
  if (!RQ.type) e.push('Choose the request type.');
  if (!RQ.text.trim()) e.push('Describe the request.');
  if (!RQ.plan) e.push('Choose the species.');
  return e;
}
const rsec = (icon, title, body, req = true) => `<section class="rqs"><h3 class="rqs__t">${I(icon, 20)}<span>${title}</span>${req ? '<span class="az-req">*</span>' : ''}</h3>${body}</section>`;
const rfield = (label, body, req = false) => `<div class="az-field"><span class="az-label">${label}${req ? ' <span class="az-req">*</span>' : ''}</span>${body}</div>`;
const personCard = id => `<div class="rqwho">${avatar(user(id).name)}<span class="grow"><b>${esc(youName(id))}</b><small>${esc(user(id).title)}</small></span></div>`;
function reqFormView() {
  const k = RQ.type, t = k && RT[k], p = rqPlan(), errs = rqErrors();
  const warn = RQ.tried && errs.length ? `<div class="az-warnline">${I('error', 18)}<span>${errs.map(esc).join('<br>')}</span></div>` : '';
  /* the four types as chips on the form (owner, 5 Dec 2026: "Request type: show in chips, no need to show a bottom sheet") */
  const type = `<div class="chiprow rqtypes" role="radiogroup" aria-label="Request Type">${RTYPES.map(([key, n]) => `<button class="az-chip" role="radio" aria-checked="${k === key}" aria-selected="${k === key}" onclick="rqType('${key}')">${n}</button>`).join('')}</div>`;
  const out = [rsec('category', 'Request Details', rfield('Request Type', type, true)
    + (k ? rfield('Describe Your Request', area('rqt', RQ.text, 'RQ.text=this.value', RQ_HINT[k]), true) : ''))];
  if (k) {
    out.push(rsec('pets', 'Diet Applies To', p ? `<div class="forpick"><button class="forpick__b" onclick="rqPlaceSheet()" aria-label="Change who it is for">${forCard(RQ)}</button><button class="az-iconbtn forpick__x" onclick="rqClearPlace()" aria-label="Remove">${I('cancel', 24, true)}</button></div>${dietCard(p)}`
      : `<button class="az-input az-input--select ddf ddf--ph" onclick="rqPlaceSheet()" aria-haspopup="dialog"><span>Choose the species</span>${I('expand_more')}</button>`));
    out.push(rsec('attach_file', 'Attachments If Any', `${RQ.files.length ? `<div class="ftiles">${RQ.files.map((f, i) => `<span class="ftile"><span class="ftile__p">${I(FILE_IC[f.kind], 24)}</span><b>${esc(f.name)}</b><small>${esc(f.size)}</small><button class="ftile__x" onclick="RQ.files.splice(${i},1);drawFlow()" aria-label="Remove ${esc(f.name)}">${I('cancel', 20, true)}</button></span>`).join('')}</div>` : ''}${RQ.files.length < SAMPLE_FILES.length ? `<button class="rqadd" onclick="rqAddFile()">${I('add_photo_alternate', 20)}Add Photo or File</button>` : ''}`, false));
    out.push(rsec('how_to_reg', 'Approval', rfield('First Approval', personCard(APPROVER1)) + rfield('Final Approval', personCard(APPROVER2))));
  }
  const prio = `<button class="rqprio" onclick="rqPrioSheet()" aria-label="Priority: ${PRIO[RQ.prio][0]}">${prioDot(RQ.prio, true)}</button>`;   /* the library's Priority picker: a circle in the top bar */
  /* the form's title (owner, 5 Dec 2026: "change the header label name (Diet Change)"; no "Raise a request on a diet" line) */
  return { title: 'Diet Change', sub: p ? `${esc(sp(p.sp).name)} · ${esc(dname(p))}` : '', actions: prio,
    body: `<div class="rqf" data-k="rqf"><div class="rqf__col">${warn}${out.join('')}</div></div>`,
    foot: `<button class="az-btn rqf__go"${errs.length ? ' aria-disabled="true"' : ''} onclick="rqReview()">Review Request</button>` };
}
function rqAddFile() { const f = SAMPLE_FILES.find(x => !RQ.files.some(y => y.name === x.name)); if (f) RQ.files.push(f); drawFlow(); }
function rqClearPlace() { Object.assign(RQ, { plan: null, sp: null, scope: null, ref: null }); drawFlow(); }

function rqType(k) { RQ.type = k; drawFlow(); }
/* Diet Applies To: a dropdown whose sheet is a search and the species list, nothing else (owner, 5 Dec 2026: "in the dropdown only give me
   search, show only the species list"); the request is for the species' diet in force today (its year-round one first) */
S.rqQ = '';
function rqSpPlan(spId) { const l = D.plans.filter(p => p.sp === spId && p.scope === 'species' && isLive(p) && inForce(p)); return l.find(p => kindOf(p) === 'base') || l[0] || null; }
function rqPlaceSheet() { S.rqQ = ''; openSheet(rqPlaceView); }
function rqPlaceView() {
  const q = S.rqQ.trim().toLowerCase(), list = D.species.filter(x => rqSpPlan(x.id) && (!q || `${x.name} ${x.sci}`.toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name));
  const on = x => RQ.sp === x.id && RQ.scope === 'species';
  return { title: 'Select Species', fixed: true, top: `<div class="sh__tools">${searchBox('rqq', S.rqQ, 'Search', 'S.rqQ=this.value;drawSheet()')}</div>`,
    body: list.length ? `<div class="optlist">${list.map(x => `<button class="az-option" role="radio" aria-checked="${on(x)}" onclick="rqSetSp(${x.id})">${spThumb(x.id)}<span class="az-pickrow__t"><b>${esc(x.name)}</b><span><i>${esc(x.sci)}</i></span></span>${I(on(x) ? 'radio_button_checked' : 'radio_button_unchecked', 24, on(x))}</button>`).join('')}</div>`
      : empty1(`No species match “${esc(S.rqQ)}”`, '', 'seal') };
}
function rqSetSp(id) { const p = rqSpPlan(id); if (!p) return; Object.assign(RQ, { plan: p.id, sp: id, scope: 'species', ref: null }); closeSheet(); drawFlow(); }
/* Set Priority (owner, 7 Dec 2026: "This Priority Component u can get from the Antz library"; library m-priority-picker, Tablet): a 326
   modal centred over the scrim — the title, one grey row per level (56 tall, 32 circle, the level's name), a tick on the chosen one. One
   tap sets the level and closes; a tap on the scrim closes without a change; no Save or Cancel. */
function rqPrioSheet() {
  const el = $('#pop');
  el.innerHTML = `<div class="scrim scrim--top" onclick="if(event.target===this)closeMenu()"><div class="prioset" role="dialog" aria-labelledby="prioset-t"><span class="prioset__t" id="prioset-t">Set Priority</span>
    <div class="prioset__l" role="radiogroup" aria-labelledby="prioset-t">${Object.keys(PRIO).map(k => `<button class="prioset__o" role="radio" aria-checked="${RQ.prio === k}" onclick="closeMenu();RQ.prio='${k}';drawFlow()"><span class="prioset__n">${prioDot(k)}<span>${PRIO[k][0]}</span></span>${RQ.prio === k ? I('check', 16) : ''}</button>`).join('')}</div></div></div>`;
  enter(el.querySelector('.prioset'), 'in');
}


/* the request the draft makes (Review Request shows it, Send Request saves it) */
function rqBuild() {
  const p = rqPlan(), k = RQ.type, place = p.scope === 'species' ? sp(p.sp).name : placeName(p.scope, p.ref);
  return { type: k, stopBy: '', sp: p.sp, plan: p.id, scope: p.scope, ref: p.ref, by: S.user, prio: RQ.prio, reason: '', title: `${RT[k].name} · ${place}`,
    text: RQ.text.trim(), changes: [], diet: null, start: null, files: [...RQ.files], events: [] };
}
/* Review Request (live's): the request as the approvers will see it, in three cards — the request · what is asked · who approves */
function rqReview() {
  if (rqErrors().length) { RQ.tried = true; drawFlow(); toast(`${plural(rqErrors().length, 'thing')} to finish`); return; }
  openSheet(() => {
    if (!RQ) return null;
    const r = rqBuild(), t = RT[r.type], p = plan(r.plan);
    const card = rows => `<div class="rvw">${rows.join('')}</div>`;
    return { title: 'Review Request',
      body: card([rrow('category', 'Request Type', `<div class="dtsel dtsel--flat"><span class="dtsel__ic">${I(t.icon)}</span><span class="grow"><b>${t.name}</b></span></div>`, flag(r.prio)),
          rrow('person', 'Requested By', personRow(r.by)), rrow('pets', 'For', forCard(r))])
        + card([rrow('subject', 'Request', `<p>${esc(r.text)}</p>`), rrow('restaurant', 'Diet', dietCard(p)),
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
