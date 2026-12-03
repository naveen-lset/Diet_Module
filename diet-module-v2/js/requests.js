// js/requests.js — Diet Requests (spec of 30 Nov 2026, as diet-module rev 41): a temporary override of a diet for set dates.
// Food Quantity Change (Increase · Decrease · Stop Food) and Diet Change (Replace An Item · Suggest A New Item).
// Biologist raises → Dietitian approves → Head Nutritionist approves → Kitchen acknowledges, confirms the start date, marks Updated;
// after the end date the original diet is back on its own (Completed). The diet itself is never edited.
// Left: the requests (one chip row: whose ▾ · status chips). Right: one request and the action that is yours.

const RTYPES = [['inc', 'Increase Food', 'More of a food for the dates', 'add_circle', 'qty'], ['dec', 'Decrease Food', 'Less of a food for the dates', 'do_not_disturb_on', 'qty'],
  ['stop', 'Stop Food', 'The whole diet, some foods or a feeding time', 'block', 'qty'], ['replace', 'Replace An Item', 'One food instead of another', 'swap_horiz', 'dchg'],
  ['addnew', 'Suggest A New Item', 'A food the diet does not have', 'add_box', 'dchg']];
const RT = Object.fromEntries(RTYPES.map(r => [r[0], { name: r[1], sub: r[2], icon: r[3], cat: r[4] }]));
const RCAT = { qty: 'Food Quantity Change', dchg: 'Diet Change' };
function rState(r) {
  switch (r.state) {
    case 'pending': return { label: 'Pending Dietitian Approval', tone: 'pending', icon: 'pace' };
    case 'pending_hn': return { label: 'Pending Head Nutritionist Approval', tone: 'pending', icon: 'pace' };
    case 'approved': return { label: 'Approved', tone: 'positive', icon: 'check_circle' };
    case 'acked': return { label: 'Acknowledged', tone: 'positive', icon: 'thumb_up' };
    case 'scheduled': return { label: `Scheduled · Starts ${fmtDay(r.start)}`, tone: 'positive', icon: 'event_available' };
    case 'updated': return { label: 'Updated', tone: 'positive', icon: 'task_alt' };
    case 'completed': return { label: 'Completed', tone: 'neutral', icon: 'restart_alt' };
    case 'rejected': return { label: 'Rejected', tone: 'negative', icon: 'cancel' };
    default: return { label: 'Canceled', tone: 'neutral', icon: 'do_not_disturb_on' };
  }
}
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
const myTurn = r => { const t = rTurn(r); return !!t && (t.who === S.user || (t.who === 'kitchen' && can('kitchen') && !can('super'))); };
/* waiting for you and something you can do now (a scheduled request can't be marked Updated before its start date) */
const canActNow = r => myTurn(r) && !(rTurn(r).what === 'update' && r.start > TODAY);
function reqTodo() { return (D.requests || []).filter(canActNow); }
/* after the end date the original diet is back: Updated → Completed, by the system */
function sweepRequests() { (D.requests || []).forEach(r => { if (r.state === 'updated' && r.end < TODAY) { r.state = 'completed'; r.events.push({ kind: 'resumed', by: 'system', at: `${addDays(r.end, 1)}T00:00` }); } }); }
const rPlace = r => r.scope === 'species' ? sp(r.sp).name : placeName(r.scope, r.ref);
const rWhen = r => r.start === r.end ? fmtDay(r.start) : `${fmtDate(r.start, false)} – ${fmtDate(r.end)}`;
const PRIO = { normal: ['Normal', 'neutral'], high: ['High', 'cancelled'], emergency: ['Emergency', 'negative'] };

/* ---------- the list ---------- */
/* S.rTurn: only what waits for you now (the Diet Dashboard's "Diet requests · Waiting for you" opens this, so its count is the list's) */
S.rWho = null; S.rTab = null; S.rQ = ''; S.rTurn = false;
function vRequests(parts) {
  sweepRequests();
  const kitchen = can('kitchen') && !can('super'), requester = can('request');
  if (S.rWho == null) S.rWho = requester ? 'mine' : (can('approve1') || can('approve2')) ? 'me' : 'all';
  if (S.rTab == null) S.rTab = kitchen ? 'todo' : 'pending';
  const whoOpts = requester ? [['mine', 'My Requests'], ['all', 'All Requests']] : kitchen ? [['all', 'Approved Requests']] : (can('approve1') || can('approve2')) ? [['me', 'My Approvals'], ['all', 'All Requests']] : [['all', 'All Requests']];
  if (!whoOpts.some(o => o[0] === S.rWho)) S.rWho = whoOpts[0][0];
  const q = S.rQ.trim().toLowerCase();
  const seen = r => !kitchen || !['pending', 'pending_hn', 'rejected', 'cancelled'].includes(r.state);   /* what this role may see at all */
  const base = D.requests.filter(r => (S.site === 'all' || inSite(r.sp, S.site)) && seen(r)
    && (S.rTurn ? canActNow(r) : (S.rWho !== 'mine' || r.by === S.user) && (S.rWho !== 'me' || myTurn(r) || r.events.some(e => e.by === S.user && ['approved', 'approved2', 'rejected'].includes(e.kind))))
    && (!q || `${r.id} ${r.title} ${sp(r.sp).name}`.toLowerCase().includes(q)));
  const tabs = kitchen ? [['todo', 'To Update', r => ['approved', 'acked', 'scheduled'].includes(r.state)], ['done', 'Done', r => ['updated', 'completed'].includes(r.state)], ['all', 'All', () => true]]
    : [['pending', 'Pending', r => rTab(r) === 'pending'], ['approved', 'Approved', r => rTab(r) === 'approved'], ['closed', 'Closed', r => rTab(r) === 'closed'], ['all', 'All', () => true]];
  if (!tabs.some(t => t[0] === S.rTab)) S.rTab = tabs[0][0];
  const f = tabs.find(t => t[0] === S.rTab)[2];
  const list = base.filter(f).sort((a, b) => canActNow(b) - canActNow(a) || (b.prio === 'emergency') - (a.prio === 'emergency') || b.events[0].at.localeCompare(a.events[0].at));
  /* the open request: the one in the link if this role may see it (before, the kitchen could open a pending request its own list
     hides), else the first in the list */
  const r = (parts[1] && D.requests.find(x => x.id === parts[1] && seen(x))) || list[0] || null, shown = r ? r.id : null;
  const who = whoOpts.find(o => o[0] === S.rWho);
  const chips = `<div class="chiprow">${whoOpts.length > 1 && !S.rTurn ? `<button class="az-chip az-chip--drop" onclick="whoPop(event)">${esc(who[1])}${I('expand_more', 18)}</button><span class="chipdiv"></span>` : ''}${tabs.map(([k, l, fn]) => `<button class="az-chip" aria-selected="${S.rTab === k}" onclick="S.rTab='${k}';go('#/requests')">${l}<small>${base.filter(fn).length}</small></button>`).join('')}</div>`;
  const row = r => { const st = rState(r), t = RT[r.type], mine = canActNow(r);
    return `<a class="row reqrow" href="#/requests/${r.id}"${r.id === shown ? ' aria-current="true"' : ''}><span class="az-dept">${I(t.icon, 20)}</span>
      <div class="row__t"><b>${esc(r.title)}</b><span>${esc(t.name)} · ${esc(rWhen(r))}</span><span class="tags">${pill(st.tone, st.label)}${mine && S.rWho === 'all' ? '<span class="tag tag--warn">Your Turn</span>' : ''}</span></div>
      <div class="row__end">${r.prio !== 'normal' ? `<span class="prio prio--${r.prio}" title="${PRIO[r.prio][0]} priority">${I('flag', 16, true)}</span>` : ''}<span class="row__n">${fmtDay(r.events[0].at)}</span></div></a>`; };
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="rql">${pageHead(requester ? iconBtn('add', 'New Request', 'startRequest()') : '')}
    <div class="lc">${chips}<div class="az-searchrow">${searchBox('rq', S.rQ, 'Search', 'S.rQ=this.value;render()')}${locBtn()}</div></div>
    ${S.site !== 'all' || S.rTurn ? `<div class="az-fchips">${S.rTurn ? `<button class="az-fchip" onclick="S.rTurn=false;render()">Waiting for You${I('close', 16)}</button>` : ''}${siteChip()}</div>` : ''}
    <div class="col__body"><div class="lcount">Requests (${list.length})</div>${list.length ? list.map(row).join('') : empty1(S.rTurn ? 'Nothing waits for you' : S.rTab === 'pending' ? 'Nothing waiting' : 'No requests here', '', S.rQ ? 'seal' : 'meerkat', requester ? btn('New Request', 'startRequest()', '', 'add') : '')}</div></section>`;
  return left + (r ? reqCol(r) : `<section class="col col--main" data-k="rq-none"><div class="col__body col__body--center">${empty1('Pick a request', '', 'sloth')}</div></section>`);
}
function whoPop(ev) {
  const kitchen = can('kitchen') && !can('super'), opts = can('request') ? [['mine', 'My Requests'], ['all', 'All Requests']] : kitchen ? [] : [['me', 'My Approvals'], ['all', 'All Requests']];
  openMenu(ev, opts.map(([k, l]) => ({ icon: S.rWho === k ? 'check' : 'person', label: l, js: `S.rWho='${k}';go('#/requests')` })), 'left');
}

/* ---------- one request ---------- */
function rChangeRows(r) {
  const p = plan(r.plan), o = owner(p), rows = [];
  if (r.type === 'stop' && r.stopBy === 'diet') o.feeds.forEach(f => f.items.forEach(l => rows.push({ band: f.band, name: item(l.item).name, was: qtyText(l.qty, l.unit), now: 'Stopped', stop: true })));
  else if (r.type === 'stop' && r.stopBy === 'feed') r.changes.forEach(c => { const f = o.feeds.find(x => x.band === c.band); (f ? f.items : []).forEach(l => rows.push({ band: c.band, name: item(l.item).name, was: qtyText(l.qty, l.unit), now: 'Stopped', stop: true })); });
  else r.changes.forEach(c => { const f = o.feeds.find(x => x.band === c.band), l = f && c.item ? f.items.find(x => x.item === c.item) : null;
    if (c.op === 'remove') rows.push({ band: c.band, name: item(c.item).name, was: l ? qtyText(l.qty, l.unit) : '—', now: 'Stopped', stop: true });
    else if (c.op === 'add') rows.push({ band: c.band, name: item(c.to).name, was: '—', now: qtyText(c.qty, c.unit), add: true });
    else rows.push({ band: c.band, name: c.to ? `${item(c.item).name} → ${item(c.to).name}` : item(c.item).name, was: l ? qtyText(l.qty, l.unit) : '—', now: qtyText(c.qty, c.unit) }); });
  return rows;
}
const R_EV = { raised: ['Raised', 'send', 'new'], approved: ['Approved by the Dietitian', 'check', 'ok'], approved2: ['Approved by the Head Nutritionist', 'verified', 'ok'], rejected: ['Rejected', 'cancel', 'off'], cancelled: ['Canceled', 'do_not_disturb_on', 'off'],
  acked: ['Acknowledged by the kitchen', 'thumb_up', 'ok'], scheduled: ['Start date confirmed', 'event_available', 'ok'], updated: ['Updated in the kitchen', 'task_alt', 'ok'], resumed: ['Original diet back', 'restart_alt', 'ok'] };
function reqTrack(r) {
  const done = r.events.map(e => { const [t, ic, tone] = R_EV[e.kind];
    const d = e.kind === 'scheduled' ? `Starts ${fmtDate(e.date, false)}${e.req && e.req !== e.date ? ` · asked ${fmtDate(e.req, false)}${e.reason ? ` · ${e.reason}` : ''}` : ''}${e.note ? ` — ${e.note}` : ''}` : e.note || '';
    return { t, ic, tone, d, who: e.by === 'system' ? 'System' : user(e.by).name, at: e.at, done: true }; });
  /* the steps still to come, as empty rings */
  const left = [];
  const has = k => r.events.some(e => e.kind === k);
  if (!['rejected', 'cancelled'].includes(r.state)) {
    if (!has('approved')) left.push(['Dietitian approval', user(APPROVER1).name]);
    if (!has('approved2')) left.push(['Head Nutritionist approval', user(APPROVER2).name]);
    if (!has('acked')) left.push(['Kitchen acknowledges', 'Kitchen']);
    if (!has('scheduled')) left.push(['Kitchen confirms the start date', 'Kitchen']);
    if (!has('updated')) left.push(['Updated in the kitchen', 'Kitchen']);
    if (!has('resumed')) left.push([`Original diet back after ${fmtDate(r.end, false)}`, 'System']);
  }
  return `<div class="hist">${done.map(x => `<div class="hist__it"><span class="hist__dot hist__dot--${x.tone}">${I(x.ic, 20)}</span><div class="hist__t"><b>${esc(x.t)}</b>${x.d ? `<p>${esc(x.d)}</p>` : ''}<span>${esc(x.who)} · ${fmtWhen(x.at)}</span></div></div>`).join('')}
    ${left.map(([t, w], i) => `<div class="hist__it hist__it--todo"><span class="hist__dot hist__dot--todo${i === 0 ? ' hist__dot--next' : ''}"></span><div class="hist__t"><b>${esc(t)}</b><span>${esc(w)}</span></div></div>`).join('')}</div>`;
}
function reqCol(r) {
  const st = rState(r), t = RT[r.type], p = plan(r.plan), s = sp(r.sp), rows = rChangeRows(r), a = rTurn(r);
  const bandName = b => b ? `${band(b).start} – ${band(b).end}` : 'Any Time';
  const stopLine = r.type === 'stop' ? (r.stopBy === 'diet' ? 'The whole diet stops' : r.stopBy === 'feed' ? `Feeding time stops: ${r.changes.map(c => bandName(c.band)).join(', ')}` : 'Some foods stop') : '';
  const sched = r.events.find(e => e.kind === 'scheduled');
  const body = `<div class="rec__pad">
    <section class="rqgrid">
      <div class="rqfact"><small>For</small><div class="rqfor">${spThumb(r.sp)}<div class="row__t"><b>${esc(s.name)}</b><span>${LEVEL_NAME[r.scope]}${r.scope !== 'species' ? ' · ' + esc(rPlace(r)) : ''}</span></div></div></div>
      <div class="rqfact"><small>Diet</small><a class="rqdiet" href="${planHref(p)}"><span class="davatar davatar--s">${I('restaurant', 20)}</span><div class="row__t"><b>${esc(dname(p))}</b><span>${KIND_LABEL[kindOf(p)]}</span></div>${I('chevron_right', 20)}</a></div>
      <div class="rqfact"><small>When</small><b>${esc(rWhen(r))}</b>${sched && sched.req !== sched.date ? `<span class="fhint">Asked from ${fmtDate(sched.req, false)} · kitchen starts ${fmtDate(sched.date, false)}</span>` : `<span class="fhint">${r.start === r.end ? 'One day' : plural(Math.round((new Date(r.end) - new Date(r.start)) / 864e5) + 1, 'day')}</span>`}</div>
      <div class="rqfact"><small>Why</small><b>${esc(r.reason)}</b><span class="fhint">${t.cat === 'qty' ? RCAT.qty : RCAT.dchg}</span></div>
    </section>
    <section class="insp__sec"><h3>${I('compare_arrows', 20)}What Changes${stopLine ? ` <small class="fhint">· ${esc(stopLine)}</small>` : ''}</h3>
      ${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Time</th><th>Food</th><th>Diet Now</th><th>For These Dates</th></tr></thead><tbody>${rows.map(x => `<tr><td>${bandName(x.band)}</td><td><b>${esc(x.name)}</b>${x.add ? ' <span class="tag tag--yr">New</span>' : ''}</td><td>${x.was !== '—' && (x.stop || x.was !== x.now) ? `<s>${esc(x.was)}</s>` : esc(x.was)}</td><td>${x.stop ? '<span class="tag tag--err">Stopped</span>' : `<b>${esc(x.now)}</b>`}</td></tr>`).join('')}</tbody></table></div>` : `<div class="mt-empty">The whole diet stops for these dates.</div>`}</section>
    <section class="insp__sec"><h3>${I('notes', 20)}Details</h3><p class="sh__p">${esc(r.text)}</p>${r.note ? `<div class="note"><span class="az-i az-i--20">sticky_note_2</span><div><b>Note for the Kitchen</b><p>${esc(r.note)}</p></div></div>` : ''}</section>
    <section class="insp__sec"><h3>${I('route', 20)}Track</h3>${reqTrack(r)}</section></div>`;
  /* the action that is yours (one main button; Reject beside Approve) */
  let foot = '';
  if (a && myTurn(r)) {
    if (a.what === 'approve') foot = `<button class="az-btn az-btn--outline az-btn--approve rej" onclick="reqReject('${r.id}')">${I('close', 20)}Reject</button><button class="az-btn az-btn--approve" onclick="reqApprove('${r.id}')">${I('check', 20)}${r.state === 'pending' ? 'Approve · Send to Head Nutritionist' : 'Approve · Send to Kitchen'}</button>`;
    if (a.what === 'ack') foot = `<span class="foot__sp"></span><button class="az-btn" onclick="reqAck('${r.id}')">${I('thumb_up', 20)}Acknowledge</button>`;
    if (a.what === 'schedule') foot = `<span class="foot__sp"></span><button class="az-btn" onclick="reqSchedule('${r.id}')">${I('event_available', 20)}Confirm Start Date</button>`;
    if (a.what === 'update') foot = r.start <= TODAY ? `<span class="foot__sp"></span><button class="az-btn" onclick="reqUpdated('${r.id}')">${I('task_alt', 20)}Mark Updated</button>` : `<span class="foot__sp"></span><button class="az-btn" disabled>${I('event', 20)}Starts ${fmtDate(r.start, false)}</button>`;
  } else if (r.by === S.user && ['pending', 'pending_hn'].includes(r.state)) foot = `<span class="foot__sp"></span><button class="az-btn az-btn--outline" style="flex:none;width:auto;padding:0 20px" onclick="reqCancel('${r.id}')">Cancel Request</button>`;
  return `<section class="col col--main" data-k="rq-${r.id}">
    <header class="rec__head">${foldBtn()}<span class="az-dept az-dept--40">${I(t.icon)}</span><div class="rec__t"><small class="eyebrow">${r.id} · ${esc(t.name)} · by ${esc(user(r.by).name)}</small><h2>${esc(r.title)}</h2><div class="tags">${pill(st.tone, st.label)}${r.prio !== 'normal' ? pill(PRIO[r.prio][1], PRIO[r.prio][0]) : ''}</div></div></header>
    <div class="col__body">${body}</div>${foot ? `<div class="col__foot${a && a.what === 'approve' && myTurn(r) ? ' col__foot--pair' : ''}">${foot}</div>` : ''}</section>`;
}

/* ---------- the actions ---------- */
let RA = null;
const rEv = (r, kind, x = {}) => { r.events.push({ kind, by: S.user, at: nowStamp(), ...x }); };
/* an action only runs on the step it was opened for, by the person whose turn it is: a second tap on a closing sheet (or a stale
   button) used to approve again and skip the Head Nutritionist */
const rAt = (id, state) => { const r = D.requests.find(x => x.id === id); return r && r.state === state && myTurn(r) ? r : null; };
function reqApprove(id) {
  const r = D.requests.find(x => x.id === id); RA = { id, note: '', state: r.state };
  openSheet(() => ({ title: r.state === 'pending' ? 'Approve and Send On?' : 'Approve for the Kitchen?', sub: esc(r.title),
    body: `${fieldRow('Note (Optional)', area('ran', RA.note, 'RA.note=this.value', 'For the requester and the next approver'))}`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button><button class="az-btn" onclick="reqApproveGo()">${I('check', 20)}Approve</button>` }), 'pop');
}
function reqApproveGo() { const r = RA && rAt(RA.id, RA.state); if (!r) { closeSheet(); return; } const note = RA.note.trim(); RA = null; const first = r.state === 'pending'; rEv(r, first ? 'approved' : 'approved2', { note }); r.state = first ? 'pending_hn' : 'approved'; closeSheet(); toast(first ? `Approved · sent to ${user(APPROVER2).name}` : 'Approved · sent to the kitchen'); render(); }
function reqReject(id) {
  const r = D.requests.find(x => x.id === id); RA = { id, note: '', state: r.state };
  openSheet(() => ({ title: 'Reject This Request?', sub: esc(r.title), body: `${fieldRow('Why <span class="az-req">*</span>', area('rrn', RA.note, 'RA.note=this.value;drawSheet()', 'Tell the requester what to do instead'))}`,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button><button class="az-btn az-btn--reject"${RA.note.trim() ? '' : ' disabled'} onclick="reqRejectGo()">Reject</button>` }), 'pop');
}
function reqRejectGo() { const r = RA && rAt(RA.id, RA.state); if (!r) { closeSheet(); return; } const note = RA.note.trim(); RA = null; rEv(r, 'rejected', { note }); r.state = 'rejected'; closeSheet(); toast(`Rejected · ${r.id}`); render(); }
function reqCancel(id) { confirmBox({ icon: 'do_not_disturb_on', tone: 'err', title: 'Cancel This Request?', body: 'The approvers stop seeing it as waiting.', ok: 'Cancel Request', danger: true, js: `(()=>{const r=D.requests.find(x=>x.id==='${id}');rEv(r,'cancelled');r.state='cancelled';toast('Canceled · '+r.id);render()})()` }); }
function reqAck(id) { const r = rAt(id, 'approved'); if (!r) return; rEv(r, 'acked'); r.state = 'acked'; toast(`Acknowledged · ${id}`); render(); }
let RS = null;
function reqSchedule(id) {
  const r = D.requests.find(x => x.id === id); RS = { id, mode: 'asked', date: addDays(r.reqStart || r.start, 2), reason: '', note: '' };
  openSheet(() => { const oneDay = (r.reqStart || r.start) >= r.end, later = RS.mode === 'later', bad = later && (RS.date <= (r.reqStart || r.start) || RS.date > r.end);
    return { title: 'Confirm the Start Date', sub: esc(r.title),
      body: `<div class="ktiles">${[['asked', `Start ${fmtDay(r.reqStart || r.start)}, as asked`, 'The kitchen is ready for the requested day'], ['later', 'Start Later', oneDay ? 'A one-day request has no later day; the end date stays. Ask for a new request.' : 'The original diet runs till then; the end date stays']].map(([k, tt, s]) => `<button class="az-tile${k === 'later' && oneDay ? ' az-tile--locked' : ''}" aria-checked="${RS.mode === k}"${k === 'later' && oneDay ? ' disabled' : ''} onclick="RS.mode='${k}';drawSheet()"><span class="az-tile__t"><b>${tt}</b><span>${s}</span></span>${I(RS.mode === k ? 'radio_button_checked' : 'radio_button_unchecked', 24, RS.mode === k)}</button>`).join('')}</div>
        ${later ? `${fieldRow('Start On', txt('rsd', RS.date, 'RS.date=this.value;drawSheet()', '', 'date', `min="${addDays(r.reqStart || r.start, 1)}" max="${r.end}"`))}${fieldRow('Why <span class="az-req">*</span>', sel('rsr', KREASONS.map(x => [x, x]), RS.reason, 'RS.reason=this.value;drawSheet()', 'Pick a Reason'))}${fieldRow('Note (Optional)', area('rsn', RS.note, 'RS.note=this.value', 'For the requester'))}
          ${bad ? `<div class="az-warnline">${I('error', 18)}Pick a day after ${fmtDate(r.reqStart || r.start, false)} and on or before ${fmtDate(r.end, false)}.</div>` : `<div class="az-hintline">${I('info', 18)}<span>Everyone on the request is told. No new approval is needed.</span></div>`}` : ''}`,
      foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Cancel</button><button class="az-btn"${later && (bad || !RS.reason) ? ' disabled' : ''} onclick="reqScheduleGo()">Confirm</button>` }; }, 'pop');
}
function reqScheduleGo() {
  const r = rAt(RS.id, 'acked'); if (!r) { closeSheet(); return; }
  const asked = r.reqStart || r.start, date = RS.mode === 'later' ? RS.date : asked;
  rEv(r, 'scheduled', { date, req: asked, reason: RS.mode === 'later' ? RS.reason : '', note: RS.note.trim() }); r.start = date; r.state = 'scheduled';
  closeSheet(); toast(RS.mode === 'later' ? `Start moved to ${fmtDate(date, false)} · everyone told` : `Start date confirmed · ${fmtDate(date, false)}`); render();
}
function reqUpdated(id) { const r = rAt(id, 'scheduled'); if (!r || r.start > TODAY) return; rEv(r, 'updated'); r.state = 'updated'; toast(`Updated · the diet is back on its own after ${fmtDate(r.end, false)}`); render(); }

/* ---------- New Request: settings (left) | the diet, marked (right) ---------- */
let RQ = null;
function startRequest(planId = null) {
  const p = planId ? plan(planId) : null;
  RQ = { plan: planId, sp: p ? p.sp : null, scope: p ? p.scope : 'species', ref: p ? p.ref : null, type: null, stopBy: 'diet', changes: [], feedsOff: [], start: addDays(TODAY, 1), end: addDays(TODAY, 7), span: 'week', reason: '', text: '', note: '', prio: 'normal', spQ: '' };
  openFlow({ k: 'rq' + Date.now(), view: reqFormView, dirty: () => !!(RQ && (RQ.type || RQ.text)) });
}
function rqErrors() {
  const e = [];
  if (!RQ.plan) e.push('Pick the diet.');
  if (!RQ.type) e.push('Pick what you need.');
  if (RQ.type && RQ.type !== 'stop' && !RQ.changes.length) e.push(RQ.type === 'addnew' ? 'Add a food.' : 'Mark at least one food.');
  /* each change must say what its type says (before, an empty "Add a Food" row counted as a food, and Increase took a smaller amount) */
  const was = c => { const f = RQ.plan && owner(plan(RQ.plan)).feeds.find(x => x.band === c.band), l = f && f.items.find(x => x.item === c.item); return l ? l.qty : null; };
  const ch = RQ.changes;
  if (RQ.type === 'addnew' && ch.length) {
    if (ch.some(c => !c.to)) e.push('Pick a food for each new row, or remove the row.');
    else if (ch.some(c => !(c.qty > 0))) e.push('Give each new food an amount above 0.');
  }
  if (RQ.type === 'inc' && ch.some(c => !(c.qty > was(c)))) e.push('An increase must be more than the diet’s amount.');
  if (RQ.type === 'dec' && ch.some(c => !(c.qty < was(c)))) e.push('A decrease must be less than the diet’s amount.');
  if (RQ.type === 'dec' && ch.some(c => !(c.qty > 0))) e.push('To feed none of a food, use Stop Food.');
  if (RQ.type === 'replace' && ch.some(c => !(c.qty > 0))) e.push('Give the food instead an amount above 0.');
  if (RQ.type === 'stop' && RQ.stopBy === 'items' && !RQ.changes.length) e.push('Tick the foods to stop.');
  if (RQ.type === 'stop' && RQ.stopBy === 'feed' && !RQ.feedsOff.length) e.push('Tick the feeding times to stop.');
  if (RQ.start < TODAY) e.push('The start date is in the past.');
  if (RQ.end < RQ.start) e.push('The end date is before the start date.');
  if (!RQ.reason) e.push('Pick a reason.');
  if (!RQ.text.trim()) e.push('Say what you need, in a line.');
  return e;
}
function reqFormView() {
  const errs = rqErrors(), p = RQ.plan ? plan(RQ.plan) : null;
  const sec = (tt, inner) => `<section class="insp__sec"><h3>${tt}</h3>${inner}</section>`;
  const types = ['qty', 'dchg'].map(c => `<div class="az-label">${RCAT[c]}</div>${RTYPES.filter(x => x[4] === c).map(([k, n, s, ic]) => `<button class="az-tile" aria-checked="${RQ.type === k}" onclick="rqType('${k}')"><span class="rqic">${I(ic, 20)}</span><span class="az-tile__t"><b>${n}</b></span>${I(RQ.type === k ? 'radio_button_checked' : 'radio_button_unchecked', 24, RQ.type === k)}</button>`).join('')}`).join('');
  const span = [['day', 'One Day'], ['several', 'Several Days'], ['week', 'A Week']];
  const warn = RQ.tried && errs.length ? `<div class="az-warnline">${I('error', 18)}<span>${errs.map(esc).join('<br>')}</span></div>` : '';
  const diet = pickerField('Diet <span class="az-req">*</span>', p ? { thumb: spThumb(p.sp), name: esc(dname(p)), detail: `${esc(sp(p.sp).name)} · ${LEVEL_NAME[p.scope]}${p.scope !== 'species' ? ' · ' + esc(placeName(p.scope, p.ref)) : ''}` } : null, 'rqPickDiet()', 'RQ.plan=null;RQ.changes=[];RQ.feedsOff=[];drawFlow()', 'Select the Diet');
  const need = sec('What Do You Need?', `<div class="ktiles">${types}</div>`, 'category');
  const rest = sec('When', `<div class="az-segment seg-sm">${hl()}${span.map(([k, l]) => `<button aria-selected="${RQ.span === k}" onclick="rqSpan('${k}')">${l}</button>`).join('')}</div>
      <div class="az-two">${fieldRow('Start', txt('rqs', RQ.start, "RQ.start=this.value;rqStartMoved();drawFlow()", '', 'date', `min="${TODAY}"`))}${RQ.span === 'day' ? '' : fieldRow('End', txt('rqe', RQ.end, "RQ.end=this.value;if(RQ.span==='week'&&RQ.end!==addDays(RQ.start,6))RQ.span='several';drawFlow()", '', 'date', `min="${RQ.start}"`))}</div>`, 'event')
    + sec('Why', `${fieldRow('Reason <span class="az-req">*</span>', sel('rqr', CHANGE_REASONS.map(x => [x, x]), RQ.reason, 'RQ.reason=this.value;drawFlow()', 'Pick a Reason'))}${fieldRow('What You Need <span class="az-req">*</span>', area('rqt', RQ.text, 'RQ.text=this.value;drawFlow()', 'In a line, for the approvers'))}${fieldRow('Note for the Kitchen', area('rqn', RQ.note, 'RQ.note=this.value', 'Optional'))}`, 'help')
    + sec('Priority', `<div class="az-segment seg-sm">${hl()}${Object.entries(PRIO).map(([k, [l]]) => `<button aria-selected="${RQ.prio === k}" onclick="RQ.prio='${k}';drawFlow()">${l}</button>`).join('')}</div>`, 'flag');
  const right = p ? rqCanvas(p) : oneCol() ? '' : `<section class="canvas canvas--center">${empty1('Pick the diet', '', 'sloth', btn('Pick the Diet', 'rqPickDiet()', '', 'search'))}</section>`;
  /* portrait B and C: one scroll — the diet and what you need, the diet's foods to mark, then when and why */
  const body = oneCol() ? `<div class="fstack" data-k="fstack"><section class="fcard fcard--rq1" data-k="fc1">${warn}${diet}${need}</section>${right}${p ? `<section class="fcard fcard--rq2" data-k="fc2">${rest}</section>` : ''}</div>`
    : `<aside class="insp"><div class="insp__body">${warn}${diet}${need}${rest}</div></aside>${right}`;
  return { title: 'New Diet Request', sub: p ? `${esc(sp(p.sp).name)} · ${esc(dname(p))}` : 'Raise a request on a diet',
    actions: `<button class="az-btn" onclick="rqSend()">${I('send', 20)}Send Request</button>`, body };
}
function rqType(k) { RQ.type = k; RQ.changes = []; RQ.feedsOff = []; drawFlow(); }
function rqSpan(k) { RQ.span = k; RQ.end = k === 'day' ? RQ.start : k === 'week' ? addDays(RQ.start, 6) : addDays(RQ.start, 2); drawFlow(); }
/* One Day and A Week keep their length when Start moves; Several Days keeps its end unless Start passes it */
function rqStartMoved() { if (RQ.span === 'day') RQ.end = RQ.start; else if (RQ.span === 'week') RQ.end = addDays(RQ.start, 6); else if (RQ.end <= RQ.start) RQ.end = addDays(RQ.start, 2); }
/* the diet, with what the request does to each food */
function rqCanvas(p) {
  const o = owner(p), k = RQ.type;
  const chg = (b, it) => RQ.changes.find(c => c.band === b && c.item === it);
  let tools = '';
  if (k === 'stop') tools = `<div class="az-segment seg-sm">${hl()}${[['diet', 'Whole Diet'], ['items', 'Some Foods'], ['feed', 'A Feeding Time']].map(([x, l]) => `<button aria-selected="${RQ.stopBy === x}" onclick="RQ.stopBy='${x}';RQ.changes=[];RQ.feedsOff=[];drawFlow()">${l}</button>`).join('')}</div>`;
  const hint = !k ? 'Pick what you need on the left; then mark the foods here.' : { inc: 'Type the new, larger amount next to a food.', dec: 'Type the new, smaller amount next to a food.', stop: RQ.stopBy === 'diet' ? 'Every food stops for the dates.' : RQ.stopBy === 'feed' ? 'Tick the feeding times to stop.' : 'Tick the foods to stop.', replace: 'Pick the food to feed instead, and its amount.', addnew: 'Add a food the diet does not have, under a feeding time.' }[k];
  const rows = o.feeds.map(f => {
    const off = k === 'stop' && (RQ.stopBy === 'diet' || RQ.feedsOff.includes(f.band));
    const head = `<tr class="mt__band"><td colspan="${k ? 3 : 2}"><span>${I('schedule', 18)}${bandText(f)}${k === 'stop' && RQ.stopBy === 'feed' ? `<button class="bandck" role="checkbox" aria-checked="${off}" onclick="rqFeed(${f.band})">${I(off ? 'check_box' : 'check_box_outline_blank', 22, off)}Stop This Feed</button>` : ''}${k === 'addnew' ? `<button class="bandck" onclick="rqAdd(${f.band})">${I('add', 20)}Add a Food</button>` : ''}</span></td></tr>`;
    const lines = f.items.filter(l => !l.alt || f.items.find(x => x.alt === l.alt) === l).map(l => {
      const c = chg(f.band, l.item), stopped = off || (k === 'stop' && RQ.stopBy === 'items' && !!c);
      let ctrl = '';
      if (k === 'inc' || k === 'dec') ctrl = `<label class="qin qin--now"><input type="number" min="0" id="rqq${f.band}-${l.item}" value="${c ? c.qty : ''}" placeholder="${fmtNum(l.qty)}" oninput="rqQty(${f.band},${l.item},this.value,'${l.unit}',${l.qty})"><span>${esc(l.unit)}</span></label>`;
      else if (k === 'stop' && RQ.stopBy === 'items') ctrl = `<button class="bandck" role="checkbox" aria-checked="${!!c}" onclick="rqStopItem(${f.band},${l.item})">${I(c ? 'check_box' : 'check_box_outline_blank', 22, !!c)}Stop</button>`;
      else if (k === 'replace') ctrl = c ? `<div class="rqrep">${sel(`rqto${f.band}-${l.item}`, D.items.filter(x => !x.mix && x.id !== l.item).map(x => [x.id, x.name]), c.to, `rqRep(${f.band},${l.item},{to:+this.value})`).replace('__T__', `Instead of ${esc(item(l.item).name)}`)}<label class="qin"><input type="number" min="0" id="rqrq${f.band}-${l.item}" value="${c.qty}" oninput="rqRep(${f.band},${l.item},{qty:+this.value})"><span>${esc(c.unit)}</span></label>${iconBtn('close', 'Undo', `rqUndo(${f.band},${l.item})`)}</div>` : `<button class="linkbtn" onclick="rqRep(${f.band},${l.item},{})">${I('swap_horiz', 18)}Replace</button>`;
      const now = stopped ? '<span class="tag tag--err">Stopped</span>' : c && c.qty != null && k !== 'replace' ? `<b>${qtyText(c.qty, l.unit)}</b>` : '';
      return `<tr class="${stopped ? 'rq--off' : c ? 'rq--chg' : ''}"><td class="mt__i"><b>${esc(item(l.item).name)}</b><span class="mt__sub">${esc([l.prep, l.cut].filter(Boolean).join(' · '))} · ${esc(daysText(l))}</span></td><td class="mt__q">${c || stopped ? `<s>${qtyText(l.qty, l.unit)}</s>` : qtyText(l.qty, l.unit)}${now ? `<span class="rqnow">${now}</span>` : ''}</td>${k ? `<td class="rqctl">${ctrl}</td>` : ''}</tr>`;
    }).join('');
    const adds = RQ.changes.filter(c => c.op === 'add' && c.band === f.band).map(c => `<tr class="rq--add"><td class="mt__i">${sel(`rqadd${f.band}-${c.i}`, D.items.filter(x => !f.items.some(l => l.item === x.id)).map(x => [x.id, x.name]), c.to, `rqAddSet(${c.i},{to:+this.value})`, 'Pick a Food').replace('__T__', 'New Food')}</td><td class="mt__q"><span class="tag tag--yr">New</span></td><td class="rqctl"><div class="rqrep"><label class="qin"><input type="number" min="0" id="rqaq${c.i}" value="${c.qty || ''}" placeholder="0" oninput="rqAddSet(${c.i},{qty:+this.value})"><span>${esc(c.unit)}</span></label>${iconBtn('close', 'Remove', `RQ.changes=RQ.changes.filter(x=>x.i!==${c.i});drawFlow()`)}</div></td></tr>`).join('');
    return head + lines + adds;
  }).join('');
  return `<section class="canvas"><div class="canvas__head"><span class="davatar">${I('restaurant')}</span><div class="row__t"><b>${esc(dname(p))}</b><span class="tags">${kindTag(p)}<span class="tag">${LEVEL_NAME[p.scope]}${p.scope !== 'species' ? ' · ' + esc(placeName(p.scope, p.ref)) : ''}</span></span></div><span class="canvas__sp"></span>${tools}</div>
    <div class="canvas__body"><div class="mt-wrap"><table class="mt rqt"><thead><tr><th>Food</th><th>Daily Amt</th>${k ? '<th>Your Request</th>' : ''}</tr></thead><tbody>${rows}</tbody></table></div></div></section>`;
}
function rqQty(b, it, v, unit, was) { RQ.changes = RQ.changes.filter(c => !(c.band === b && c.item === it)); if (v !== '' && +v !== was) RQ.changes.push({ op: 'change', band: b, item: it, qty: +v, unit }); drawFlow(); }
function rqStopItem(b, it) { const c = RQ.changes.find(x => x.band === b && x.item === it); RQ.changes = c ? RQ.changes.filter(x => x !== c) : [...RQ.changes, { op: 'remove', band: b, item: it }]; drawFlow(); }
function rqFeed(b) { RQ.feedsOff = RQ.feedsOff.includes(b) ? RQ.feedsOff.filter(x => x !== b) : [...RQ.feedsOff, b]; drawFlow(); }
function rqRep(b, it, o) { let c = RQ.changes.find(x => x.band === b && x.item === it); if (!c) { const l = owner(plan(RQ.plan)).feeds.find(f => f.band === b).items.find(x => x.item === it); c = { op: 'change', band: b, item: it, to: D.items.find(x => !x.mix && x.id !== it).id, qty: l.qty, unit: l.unit }; RQ.changes.push(c); } Object.assign(c, o); drawFlow(); }
function rqUndo(b, it) { RQ.changes = RQ.changes.filter(x => !(x.band === b && x.item === it)); drawFlow(); }
function rqAdd(b) { RQ.changes.push({ op: 'add', band: b, to: null, qty: 0, unit: 'g', i: Date.now() % 1e7 }); drawFlow(); }
function rqAddSet(i, o) { const c = RQ.changes.find(x => x.i === i); Object.assign(c, o); if (o.to) { const x = item(o.to); c.unit = x.unit === 'pcs' ? 'pcs' : x.unit === 'ltr' ? 'ml' : 'g'; } drawFlow(); }
S.rqQ = '';
function rqPickDiet() {
  openSheet(() => { const q = S.rqQ.toLowerCase(), list = D.plans.filter(p => isLive(p) && inForce(p) && (!q || `${dname(p)} ${sp(p.sp).name} ${placeName(p.scope, p.ref)}`.toLowerCase().includes(q))).sort((a, b) => sp(a.sp).name.localeCompare(sp(b.sp).name) || LEVEL_RANK[b.scope] - LEVEL_RANK[a.scope]);
    let last = 0;
    return { title: 'Diet', top: `<div class="sh__tools">${searchBox('rqq', S.rqQ, 'Search Species, Place or Diet…', 'S.rqQ=this.value;drawSheet()')}</div>`,
      body: `<div class="optgrid">${list.map(p => { const h = p.sp !== last ? `<div class="sh__grp">${esc(sp(p.sp).name)}</div>` : ''; last = p.sp;
        return h + `<button class="az-option" role="radio" aria-checked="${RQ.plan === p.id}" onclick="RQ.plan=${p.id};RQ.sp=${p.sp};RQ.scope='${p.scope}';RQ.ref=${p.ref};RQ.changes=[];RQ.feedsOff=[];closeSheet();drawFlow()"><span class="az-pickrow__t"><b>${esc(dname(p))}</b><span>${LEVEL_NAME[p.scope]}${p.scope !== 'species' ? ' · ' + esc(placeName(p.scope, p.ref)) : ''}${p.shareOf ? ` · Shared from ${esc(sp(owner(p).sp).name)}` : ''}</span></span>${I(RQ.plan === p.id ? 'radio_button_checked' : 'radio_button_unchecked', 24, RQ.plan === p.id)}</button>`; }).join('')}</div>` }; });
}
function rqSend() {
  if (rqErrors().length) { RQ.tried = true; drawFlow(); toast(`${plural(rqErrors().length, 'thing')} to finish`); return; }
  const p = plan(RQ.plan), id = `REQ38-${String(++D.rseq).padStart(5, '0')}`, t = RT[RQ.type];
  const changes = RQ.type === 'stop' ? (RQ.stopBy === 'feed' ? RQ.feedsOff.map(b => ({ op: 'stopband', band: b })) : RQ.stopBy === 'items' ? RQ.changes : []) : RQ.changes.filter(c => c.op !== 'add' || c.to).map(({ i, ...c }) => c);
  const lead = RQ.type === 'stop' ? (RQ.stopBy === 'diet' ? 'Stop all food' : RQ.stopBy === 'feed' ? 'Stop a feeding time' : `Stop ${changes.map(c => item(c.item).name.toLowerCase()).join(', ')}`)
    : RQ.type === 'addnew' ? `Add ${changes.map(c => item(c.to).name.toLowerCase()).join(', ')}` : RQ.type === 'replace' ? `${item(changes[0].to).name} instead of ${item(changes[0].item).name.toLowerCase()}` : `${RQ.type === 'inc' ? 'More' : 'Less'} ${changes.map(c => item(c.item).name.toLowerCase()).join(', ')}`;
  const r = { id, type: RQ.type, stopBy: RQ.type === 'stop' ? RQ.stopBy : '', sp: p.sp, plan: p.id, scope: p.scope, ref: p.ref, by: S.user, prio: RQ.prio, reason: RQ.reason, title: `${lead} · ${p.scope === 'species' ? sp(p.sp).name : placeName(p.scope, p.ref)}`, text: RQ.text.trim(), note: RQ.note.trim(), changes, start: RQ.start, end: RQ.end, reqStart: RQ.start, state: 'pending', events: [{ kind: 'raised', by: S.user, at: nowStamp() }] };
  D.requests.push(r); RQ = null; FLOW = null; drawFlow(); S.rWho = 'mine'; S.rTab = 'pending'; toast(`Request sent · ${id}`); go(`#/requests/${id}`);
}
