// js/v-changes.js — Diet Changes: "Every diet plan that was created, edited, activated, or deactivated."
// Left: the week's day tiles, type chips, search, the changes grouped by day. Right: one change — what, where, Was → Now.

const CTYPE = e => { const x = evText(e); return x.cat; };
const CTYPE_NAME = { created: 'Created', shared: 'Shared', edited: 'Edited', lifecycle: 'Lifecycle' };
/* the change's own word for the title (owner's screenshot, 3 Dec 2026: a certification was titled "Edited", the filter group's name) */
const CHANGE_WORD = { create: 'Created', edit: 'Edited', restore: 'Restored', cert: 'Certified', kcert: 'Confirmed by the Kitchen', verify: 'Verified',
  deactivate: 'Deactivated', reactivate: 'Reactivated', shared: 'Shared', unshared: 'Unshared', replace: 'Replaced', fork: 'Became Its Own Diet', copy: 'Copied' };
/* one person sharing one diet with many species at once is one row ("with N species") */
function changeRows() {
  const rows = [];
  [...D.events].sort((a, b) => b.at.localeCompare(a.at)).forEach(e => {
    if (e.type === 'create' && e.adopt) return;   /* shown once, as the "Shared with" row on the owner */
    const last = rows[rows.length - 1];
    if (last && e.type === 'shared' && last.e.type === 'shared' && last.e.plan === e.plan && last.e.by === e.by && last.e.at.slice(0, 15) === e.at.slice(0, 15)) { last.more.push(e); return; }
    rows.push({ e, more: [] });
  });
  return rows;
}
function weekDays() { const end = addDays(TODAY, -7 * S.cWeek); return [...Array(7)].map((_, i) => addDays(end, i - 6)); }
function vChanges(parts) {
  const days = weekDays(), q = S.cQ.trim().toLowerCase(), all = changeRows();
  const inWeek = all.filter(r => days.includes(r.e.at.slice(0, 10)));
  const dayRows = inWeek.filter(r => !S.cDay || r.e.at.slice(0, 10) === S.cDay);
  const match = r => { const p = plan(r.e.plan); return !q || `${p.name} ${did(p)} ${sp(p.sp).name}`.toLowerCase().includes(q); };
  const list = dayRows.filter(r => (S.cType === 'all' || CTYPE(r.e) === S.cType) && match(r));
  let cur = parts[1] || null; if (!cur && list[0]) cur = list[0].e.id;
  const count = t => dayRows.filter(r => (t === 'all' || CTYPE(r.e) === t) && match(r)).length;
  const tiles = days.map(d => { const n = inWeek.filter(r => r.e.at.slice(0, 10) === d).length, dt = new Date(d + 'T12:00');
    return `<button class="daytile" aria-selected="${S.cDay === d}" onclick="S.cDay=S.cDay==='${d}'?null:'${d}';go('#/changes')"><small>${dt.toLocaleDateString('en-GB', { weekday: 'short' })}${d === TODAY ? ' · Today' : ''}</small><b>${dt.getDate()}</b><span>${n || '—'}</span></button>`; }).join('');
  let lastDay = '';
  const rows = list.map(r => { const e = r.e, p = plan(e.plan), x = evText(e), d = e.at.slice(0, 10);
    const head = d !== lastDay ? `<div class="grouphead">${new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit' }).replace(',', '')} · ${plural(list.filter(y => y.e.at.slice(0, 10) === d).length, 'change')}</div>` : ''; lastDay = d;
    const t = r.more.length ? `Shared with ${r.more.length + 1} species` : x.t;
    return head + `<a class="row chrow" href="#/changes/${e.id}"${e.id === cur ? ' aria-current="true"' : ''}><span class="chrow__time">${fmtTime(e.at)}</span><span class="hist__dot hist__dot--${x.tone}">${I(x.icon, 18)}</span>
      <div class="row__t"><b>${esc(p.name || dname(p))}</b><span>${esc(t)}</span><span class="chrow__sp">${esc(sp(p.sp).name)} · ${LEVEL_NAME[p.scope]}</span></div><span class="who" title="${esc(user(e.by).name)}">${avatar(user(e.by).name, '24')}</span></a>`; }).join('');
  const left = `<section class="col col--list${S.listOff ? ' off' : ''}" data-k="chl">
    ${pageHead(iconBtn('calendar_month', 'Older — Calendar View', 'calSheet()'))}
    <div class="lc"><div class="weekbar">${iconBtn('chevron_left', 'Earlier Week', 'S.cWeek++;S.cDay=null;go(\'#/changes\')')}<span>${fmtDate(days[0], false)} – ${fmtDate(days[6], false)}</span>${iconBtn('chevron_right', 'Later Week', 'if(S.cWeek>0){S.cWeek--;S.cDay=null;go(\'#/changes\')}', S.cWeek ? '' : ' disabled')}</div>
      <div class="daytiles">${tiles}</div>
      <div class="chiprow">${['all', 'created', 'shared', 'edited', 'lifecycle'].map(k => `<button class="az-chip" aria-selected="${S.cType === k}" onclick="S.cType='${k}';go('#/changes')">${k === 'all' ? 'All' : CTYPE_NAME[k]}<small>${count(k)}</small></button>`).join('')}</div>
      ${searchBox('cq', S.cQ, 'Search', 'S.cQ=this.value;render()')}</div>
    <div class="col__body">${rows || empty1('No changes match', '', 'seal')}</div></section>`;
  const r = cur && all.find(y => y.e.id === cur);
  return left + (r ? changeCol(r) : `<section class="col col--main" data-k="ch-none"><div class="col__body col__body--center">${empty1('Pick a change', '', 'sloth')}</div></section>`);
}
function changeCol(r) {
  const e = r.e, p = plan(e.plan), x = evText(e), s = sp(p.sp);
  const when = `${new Date(e.at.slice(0, 10) + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · ${fmtTime(e.at)} · ${esc(user(e.by).name)}`;
  let detail = '';
  const spLine = (pl, t) => `<div class="asrow">${spThumb(pl.sp)}<div class="row__t"><b>${esc(sp(pl.sp).name)}</b><span>${LEVEL_NAME[pl.scope]}${pl.scope !== 'species' ? ' · ' + esc(placeName(pl.scope, pl.ref)) : ''} · ${fmtTime(e.at)}</span><span>${esc(t)}</span></div></div>`;
  if (r.more.length || e.type === 'shared') detail = `<section class="insp__sec"><h3>${I('pets', 20)}Species</h3>${[e, ...r.more].map(y => spLine(plan(y.slot) || p, evText(y).t)).join('')}</section>`;
  else detail = `<section class="insp__sec"><h3>${I('info', 20)}Details</h3>${spLine(p, x.d || x.t)}</section>`;
  if (x.diff && x.diff.length) detail += `<section class="insp__sec"><h3>${I('compare_arrows', 20)}What Changed</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Time</th><th>Item</th><th>Was</th><th>Now</th></tr></thead><tbody>${x.diff.map(c => `<tr class="diff--${c.op}"><td>${c.band ? `${band(c.band).start} – ${band(c.band).end}` : 'Any Time'}</td><td><b>${esc(item(c.item).name)}</b>${c.op === 'add' ? ' <span class="tag tag--yr">Added</span>' : c.op === 'remove' ? ' <span class="tag tag--err">Removed</span>' : ''}</td>
      <td>${c.was != null ? (c.was !== c.now || c.op !== 'change' ? `<s>${qtyText(c.was, c.unit || 'g')}</s>` : qtyText(c.was, c.unit || 'g')) : '—'}${c.wasPrep !== undefined && c.wasPrep !== c.prep ? `<small><s>${esc(c.wasPrep || 'No preparation')}</s></small>` : ''}${c.wasDays && c.wasDays !== c.days ? `<small><s>${esc(c.wasDays)}</s></small>` : ''}</td><td>${c.now != null ? `<b>${qtyText(c.now, c.unit || 'g')}</b>` : '—'}${c.wasPrep !== undefined && c.wasPrep !== c.prep ? `<small>${esc(c.prep || 'No preparation')}</small>` : ''}${c.wasDays && c.wasDays !== c.days ? `<small>${esc(c.days)}</small>` : ''}</td></tr>`).join('')}</tbody></table></div>${e.reason ? `<div class="az-hintline">${I('help', 18)}<span>Reason: <b>${esc(e.reason)}</b></span></div>` : ''}</section>`;
  if (e.type === 'cert') detail += `<section class="insp__sec"><h3>${I('verified', 20)}Certification</h3><div class="nowafter"><div><small>Before</small><b>${e.from ? esc(user(e.from).name) : 'Not certified'}</b></div>${I('arrow_forward')}<div><small>After</small><b>${e.to ? esc(user(e.to).name) : 'Not certified'}</b></div></div></section>`;
  if (e.type === 'deactivate' && (e.reason || e.remarks)) detail += `<section class="insp__sec"><h3>${I('block', 20)}Why</h3><p class="sh__p"><b>${esc(e.reason || '')}</b>${e.remarks ? ` — ${esc(e.remarks)}` : ''}</p></section>`;
  return `<section class="col col--main" data-k="ch-${e.id}">
    <header class="rec__head">${foldBtn()}<span class="hist__dot hist__dot--${x.tone} hist__dot--40">${I(x.icon)}</span><div class="rec__t"><small class="eyebrow">${when}</small><h2>${esc(p.name || dname(p))} · ${e.type === 'transfer' ? (e.mode === 'move' ? 'Moved' : 'Copied') : CHANGE_WORD[e.type] || CTYPE_NAME[x.cat]}</h2><div class="tags">${kindTag(p)}<span class="tag">${esc(s.name)}</span></div></div></header>
    <div class="col__body"><div class="rec__pad">${detail}</div></div>
    <div class="col__foot col__foot--links"><button class="az-btn az-btn--outline" onclick="go('${planHref(p)}')">${I('pets', 20)}Open in Diet by Species</button><button class="az-btn" onclick="go('#/diets/${owner(p).id}')">Open in Diet Directory${I('arrow_forward', 20)}</button></div></section>`;
}
/* the month view: a badge = the changes that day; a day opens the list on that day */
S.calM = null;
function calSheet() {
  S.calM = S.calM || TODAY.slice(0, 7);
  openSheet(() => { const [y, m] = S.calM.split('-').map(Number), first = new Date(y, m - 1, 1), lead = (first.getDay() + 6) % 7, n = new Date(y, m, 0).getDate();
    const counts = {}; changeRows().forEach(r => { const d = r.e.at.slice(0, 10); counts[d] = (counts[d] || 0) + 1; });
    const cells = [...Array(lead)].map(() => '<span></span>').join('') + [...Array(n)].map((_, i) => { const d = `${S.calM}-${pad(i + 1)}`, c = counts[d], fut = d > TODAY;
      return `<button class="calday${d === TODAY ? ' calday--today' : ''}"${fut ? ' disabled' : ''} onclick="calPick('${d}')"><span>${i + 1}</span>${c ? `<b>${c}</b>` : ''}</button>`; }).join('');
    const prev = `${m === 1 ? y - 1 : y}-${pad(m === 1 ? 12 : m - 1)}`, next = `${m === 12 ? y + 1 : y}-${pad(m === 12 ? 1 : m + 1)}`;
    return { title: 'Diet Changes · Calendar', sub: 'Badge = changes that day',
      body: `<div class="calbar">${iconBtn('chevron_left', 'Earlier Month', `S.calM='${prev}';drawSheet()`)}<b>${MONTHS[m - 1]} ${y}</b>${iconBtn('chevron_right', 'Later Month', `S.calM='${next}';drawSheet()`, next > TODAY.slice(0, 7) ? ' disabled' : '')}</div>
        <div class="calgrid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<small>${d.toUpperCase()}</small>`).join('')}${cells}</div>` }; }, 'pop');
}
function calPick(d) { const diff = Math.round((new Date(TODAY + 'T12:00') - new Date(d + 'T12:00')) / 864e5); S.cWeek = Math.floor(diff / 7); S.cDay = d; closeSheet(); go('#/changes'); }
