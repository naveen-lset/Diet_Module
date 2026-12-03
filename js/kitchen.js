// js/kitchen.js — the kitchen's side of an approved diet request (owner, 27 Nov 2026): "once it is approved the diet plan changes for that
// place; the kitchen is notified, sees it somewhere and changes the items. If an item is not there, give me an idea." The kitchen hears it
// from the bell and works from To Update (Requests); on the request it taps Updated, or Delay till a day for a reason from a list (owner,
// 28 Nov 2026: "no substitute; Updated, Delay, that's all"; reasons and Overdue from Sourav's Diet Tab). The old diet runs till then.

/* ---------- Delay (owner, 28 Nov 2026: "no substitute; Updated, Delay, that's all") ---------- */
/* till a day and why, from Sourav's list; the old diet runs till then. Everyone else just sees it */
let KD = null;
const KD_DAYS = [[1, 'Tomorrow'], [2, '2 Days'], [3, '3 Days'], [7, '1 Week']];
function kDelaySheet(id) { KD = { id, days: 2, reason: null, note: '' }; openSheet(kDelayHtml); }
function kDelayHtml() {
  const r = by('requests', KD.id), until = addDays(TODAY, KD.days);
  const till = `<div class="az-field"><span class="az-label">Delay Till <span class="az-req">*</span></span><div class="az-chips ns-days">${KD_DAYS.map(([n, l]) => `<button class="az-chip" aria-selected="${KD.days === n}" onclick="KD.days=${n};redrawSheet()">${l}</button>`).join('')}</div><small class="ns-sub">${wday(until)} ${fmtDayY(until)} · the old diet runs till then</small></div>`;
  const why = `<div class="az-field"><span class="az-label">Why <span class="az-req">*</span></span><div class="sg-list">${KDELAY_REASONS.map(([t, ic]) => pkRow(`KD.reason='${t}';redrawSheet()`, pkIc(ic), t, '', undefined, KD.reason === t)).join('')}</div></div>`;
  const note = `<label class="az-field"><span class="az-label">Note (optional)</span><span class="az-input az-input--text az-textarea"><textarea id="kd-note" rows="2" placeholder="For example, the supplier comes on Monday" oninput="KD.note=this.value">${esc(KD.note)}</textarea></span></label>`;
  return { title: 'Delay', sub: `${esc(r.id)} · ${esc(diet(r.base)?.name || r.title)}`, bottom: true, form: true, tall: true,
    body: till + why + note,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button><button class="az-btn"${KD.reason ? '' : ' disabled'} onclick="doAct(KD.id,'kdelay',{until:addDays(TODAY,KD.days),reason:KD.reason,note:KD.note})">Delay</button>` };
}

/* ---------- Confirm Start Date (spec of 30 Nov 2026; owner, 30 Nov: "Kitchen has to confirm those dates") ----------
   The requested day is filled in. A later day needs a reason (Sourav's list) and is told to the requester and both approvers; the original
   diet runs till then and the end date does not move. No new approval is needed.
   (owner, 30 Nov 2026) no subtitle (request ID, title, species) and no "Ends … · n days" line under Starts On: "Not Required" */
let KS = null;
function kSchedSheet(id) { const r = by('requests', id); KS = { id, when: 'asked', date: addDays(kFirstDay(r), 1), reason: null, note: '' }; openSheet(kSchedHtml); }
function kSchedHtml() {
  const r = by('requests', KS.id), asked = reqStartAsked(r), end = reqEnd(r), first = kFirstDay(r), gone = first > asked, later = KS.when === 'later', canLater = first < end;
  /* (30 Nov 2026, proposed) every asked day has gone before the kitchen got it: nothing to confirm */
  if (end < TODAY) return { title: 'Confirm Start Date', bottom: true,
    body: empty1('The dates have passed', `Asked for ${fmtDay(asked)} – ${fmtDayY(end)}. The usual diet stays.`),
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button>` };
  const opt = (v, t, sub) => `<button class="az-option" role="radio" aria-checked="${KS.when === v}" onclick="KS.when='${v}';redrawSheet()"><span>${t}<small>${sub}</small></span>${I(KS.when === v ? 'radio_button_checked' : 'radio_button_unchecked', 24, KS.when === v)}</button>`;
  /* approved after the asked day: the first choice is today, and it says why by itself */
  const pick = `<div class="az-field"><span class="az-label">Start Date <span class="az-req">*</span></span>${gone ? opt('asked', 'From Today', `${wday(first)} ${fmtDayY(first)} · asked for ${fmtDay(asked)}, approved after it`) : opt('asked', 'As Requested', `${wday(asked)} ${fmtDayY(asked)}`)}${canLater ? opt('later', 'A Later Date', 'Say which day and why') : ''}</div>`;
  const day = later ? `<div class="az-field"><span class="az-label">Starts On</span><label class="az-input az-input--select az-date"><span class="grow">${wday(KS.date)} ${fmtDayY(KS.date)}</span>${I('calendar_month', 24)}<input type="date" value="${KS.date}" min="${addDays(first, 1)}" max="${end}" onclick="try{this.showPicker()}catch(e){}" onchange="if(this.value){KS.date=this.value;redrawSheet()}" aria-label="Starts on"></label></div>` : '';
  const why = later ? `<div class="az-field"><span class="az-label">Why Later <span class="az-req">*</span></span><div class="sg-list">${KDELAY_REASONS.map(([t, ic]) => pkRow(`KS.reason='${t}';redrawSheet()`, pkIc(ic), t, '', undefined, KS.reason === t)).join('')}</div></div>
    <label class="az-field"><span class="az-label">Note (optional)</span><span class="az-input az-input--text az-textarea"><textarea id="ks-note" rows="2" placeholder="For example, apples come from the Fruit Store on the 3rd" oninput="KS.note=this.value">${esc(KS.note)}</textarea></span></label>` : '';
  const ok = !later || (KS.reason && KS.date > first && KS.date <= end), date = later ? KS.date : first;
  return { title: 'Confirm Start Date', bottom: true, form: true, tall: later,
    body: pick + day + why,
    foot: `<button class="az-btn az-btn--outline" onclick="closeSheet()">Back</button><button class="az-btn"${ok ? '' : ' disabled'} onclick="doAct(KS.id,'schedule',{date:'${date}',reason:KS.reason,note:KS.note})">${I('event_available')}Confirm ${fmtDay(date)}</button>` };
}

/* ---------- the bell: what is new for this person ---------- */
/* the kitchen: diets changed (approved), substitutes OK'd or not; the Dietitian: requests and substitutes waiting for her; the requester:
   what happened to their requests. New since the bell was last opened shows as a count */
function notesFor(uid) {
  const u = user(uid), out = [], add = (r, at, icon, t, sub) => out.push({ id: r.id, at, icon, t, sub });
  D.requests.filter(r => isDiet(r) && visibleTo(r, u)).forEach(r => r.events.forEach(e => {
    const by_ = youName(e.by), nm = esc(r.title);
    /* (spec of 30 Nov 2026) the kitchen hears of a request once both approved; the Head Nutritionist once the Dietitian approved; the
       requester and the approvers of each step after theirs */
    if (r.approver2) {
      if (onTeam(r, u) && e.kind === 'approved2') add(r, e.at, 'restaurant', `Approved: ${nm}`, `By ${by_} · acknowledge it`);
      if (r.approver2 === uid && e.kind === 'approved') add(r, e.at, 'how_to_reg', `To approve: ${nm}`, `Approved by ${by_} (Dietitian)`);
      if (r.approver === uid && e.by !== uid && e.kind === 'raised') add(r, e.at, 'add_circle', `New request: ${nm}`, `From ${by_}`);
      if ((r.approver === uid || r.approver2 === uid || ownsReq(r, uid)) && e.by !== uid && ['approved2', 'rejected', 'acked', 'scheduled', 'updated', 'resumed'].includes(e.kind) && !(r.approver2 === uid && e.kind === 'approved2'))
        add(r, e.at, EVT[e.kind][1], e.kind === 'scheduled' ? `Starts ${fmtDay(e.date)}${e.req && e.req !== e.date ? ` (asked ${fmtDay(e.req)})` : ''}: ${nm}` : e.kind === 'resumed' ? `Usual diet back: ${nm}` : `${EVT[e.kind][0]}: ${nm}`, e.kind === 'resumed' ? 'The end date passed' : e.kind === 'scheduled' && e.reason ? `${esc(e.reason)} · ${by_}` : `By ${by_}`);
      if (ownsReq(r, uid) && e.by !== uid && e.kind === 'approved') add(r, e.at, 'check', `Approved by the Dietitian: ${nm}`, `By ${by_} · now with ${esc(user(r.approver2).name)}`);
      return;
    }
    if (onTeam(r, u)) {
      if (e.kind === 'approved') add(r, e.at, 'restaurant', `Diet changed: ${nm}`, `Approved by ${by_} · update the items`);
      if (e.kind === 'subok') add(r, e.at, 'swap_horiz', `Substitute approved: ${esc(item(e.to).name)}`, `${nm} · update the items`);
      if (e.kind === 'subno') add(r, e.at, 'close', `Substitute rejected: ${esc(item(e.to).name)}`, `${nm} · ${esc(e.reason)}`);
    }
    if (r.approver === uid && e.by !== uid) {
      if (e.kind === 'raised') add(r, e.at, 'add_circle', `New request: ${nm}`, `From ${by_}`);
      if (e.kind === 'nostock') add(r, e.at, 'inventory_2', e.mode === 'sub' ? `Substitute to approve: ${esc(item(e.to).name)}` : `Waiting for stock: ${esc(item(e.item).name)}`, `${nm} · ${by_}`);
      if (e.kind === 'completed') add(r, e.at, 'task_alt', `Updated in the kitchen: ${nm}`, `By ${by_}`);
      if (e.kind === 'kdelay') add(r, e.at, 'schedule', `Delayed till ${fmtDay(e.until)}: ${nm}`, `${esc(e.reason)} · ${by_}`);
    }
    if (ownsReq(r, uid) && e.by !== uid && ['approved', 'rejected', 'completed', 'nostock', 'kdelay'].includes(e.kind))
      add(r, e.at, EVT[e.kind][1], `${e.kind === 'completed' ? 'Updated in the kitchen' : e.kind === 'kdelay' ? `Delayed till ${fmtDay(e.until)}` : e.kind === 'nostock' ? 'Item not in stock' : EVT[e.kind][0]}: ${nm}`, e.kind === 'kdelay' ? `${esc(e.reason)} · ${by_}` : `By ${by_}`);
  }));
  /* (owner, 1 Dec 2026: "one line explanation, when I click it has to open that Diet Details page") the Dietitian: each diet to certify */
  if (u.role === 'dietician' && uid === dept('diet').head) D.diets.filter(d => !d.cert).forEach(d => { const a = D.assigns.find(x => x.diet === d.id && !ended(x)); if (!a) return;
    const h = webChange(d); out.push({ href: `#/diets/${a.sp}/${a.id}`, at: h ? h.at : `${d.made.at}T09:00`, icon: 'gpp_maybe', t: `To certify: ${esc(d.name)}`, sub: h ? `${changeSummary(h)} · ${user(h.by).name}` : 'New diet from the web' }); });
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
const seenKey = () => `seen-${S.user}`;
const bellNew = () => { const seen = (S.seen || {})[S.user] || ''; return notesFor(S.user).filter(n => n.at > seen).length; };
const bellBtn = () => { const n = bellNew(); return `<button class="az-iconbtn bellbtn" onclick="bellSheet()" aria-label="Notifications${n ? `, ${n} new` : ''}">${I('notifications')}${n ? `<b class="bell__n">${n > 99 ? '99+' : n}</b>` : ''}</button>`; };
function bellSheet() {
  const seen = (S.seen || {})[S.user] || '', list = notesFor(S.user).slice(0, 40);
  S.seen = { ...(S.seen || {}), [S.user]: nowStamp() }; storeSave(); render();
  openSheet(() => ({ title: 'Notifications', bottom: true, tall: true,
    body: list.length ? `<div class="sg-list">${list.map(n => pkRow(`closeAll();go('${n.href || `#/requests/${n.id}`}')`, pkIc(n.icon), `${n.at > seen ? '<span class="bell__dot" aria-label="New"></span>' : ''}${n.t}`, `${esc(n.sub)} · ${fmtTime(n.at)} • ${fmtDay(n.at.slice(0, 10))}`, I('chevron_right', 20))).join('')}</div>` : empty1('Nothing new') }));
}

/* the kitchen's requests in a tab (New · Scheduled · Done), most urgent first; the iPad opens the first on the right */
const K_ST = { todo: ['approved', 'acked', 'subcheck'], late: ['scheduled', 'waitstock'], done: ['updated', 'completed'] };
const kitchenList = (k = S.kTab || 'todo') => D.requests.filter(r => isDiet(r) && visibleTo(r, me()) && K_ST[k].includes(r.state)).sort((a, b) => (PRIO_RANK[a.prio] - PRIO_RANK[b.prio]) || (lastAt(a) < lastAt(b) ? 1 : -1));
/* ---------- the kitchen's Kitchen Requests tab ---------- */
/* (spec of 30 Nov 2026) New: approved, to acknowledge and give a start date; Scheduled: the start date is set, to mark Updated; Done: updated
   (and completed once the end date passed) */
function kitchenParts(cur = null) {
  const u = me(), q = S.rQ.trim().toLowerCase(), k = S.kTab || 'todo';
  const mine = r => isDiet(r) && visibleTo(r, u) && (!q || [r.id, r.title, r.text, species(r.sp)?.name].some(x => (x || '').toLowerCase().includes(q)));
  const todo = D.requests.filter(r => mine(r) && ['approved', 'acked', 'subcheck'].includes(r.state)), late = D.requests.filter(r => mine(r) && ['scheduled', 'waitstock'].includes(r.state)), done = D.requests.filter(r => mine(r) && ['updated', 'completed'].includes(r.state));
  const list = (k === 'todo' ? todo : k === 'late' ? late : done).sort((a, b) => (PRIO_RANK[a.prio] - PRIO_RANK[b.prio]) || (lastAt(a) < lastAt(b) ? 1 : -1));
  const search = `<div class="az-searchrow"><label class="az-search">${I('search', 20)}<input id="hd-q" placeholder="Search request, diet or ID" value="${esc(S.rQ)}" oninput="S.rQ=this.value;render()" aria-label="Search requests"></label></div>`;
  const seg = `<div class="ltoggle"><div class="az-segment az-segment--sm" role="tablist" aria-label="Kitchen">${thumb()}${[['todo', `New - ${todo.length}`], ['late', `Scheduled - ${late.length}`], ['done', `Done - ${done.length}`]].map(([v, l]) => `<button role="tab" aria-selected="${k === v}" onclick="S.kTab='${v}';render();swapFx('.pane .list')">${l}</button>`).join('')}</div></div>`;
  const body = `<div class="body">${seg}<p class="az-countline lcount">${countText(list.length, 'request')}</p>${list.length ? `<div class="list list--16 hdlist">${list.map(r => hdCard(r, cur === r.id)).join('')}</div>` : empty1(k === 'todo' ? 'No new approved requests' : k === 'late' ? 'Nothing scheduled' : 'Nothing updated yet')}</div>`;
  return { search, body };
}
