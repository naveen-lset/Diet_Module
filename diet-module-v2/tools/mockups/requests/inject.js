/* Mockup, 10–11 Dec 2026. Runs inside the v2 frame only (port 8791, its own browser storage); v2's files are not changed.
   Run: python3 tools/mockups/requests/serve.py . 8791 (from diet-module-v2), then http://127.0.0.1:8791/mock/requests.html
   Check (jsdom, with the server running): JSDOM=<path to a node_modules/jsdom> node tools/mockups/requests/check.cjs
   Owner, 11 Dec 2026: keep it, don't build it into v2 yet.
   Round 1 (10 Dec, owner): "Diet Changes change to Diet Request. If the request has crossed the 7 days it has to blink. The Request Details
   page is too cluttered; I want Which Species, What Changes, Requested By, Attachments. Make it simple."
   Round 2 (11 Dec, owner, on B): "Why the left side also has the Request ID, one place is enough. Don't write Which Species, show the species;
   Changes, Raised. Where will I write the comment? You missed it. The requester can remind the Dietitian again (maybe by mail), so we need a
   Reminder option for the requester. In the request card don't highlight the Request ID, highlight what kind of request."
   - the Overview's "Diet Changes" tab is called "Diet Requests";
   - an open request raised more than 7 days ago blinks: 1 the status strip, 2 a days tag, 3 a red outline (MOCK.blink);
   - the card's headline is the kind of request; the request ID shows only on the request page;
   - Request Details: Now · A Four Rows · B Species On Top · C Details | Activity (MOCK.det): the species (no label), Changes, Raised By,
     Attachments, Comments (live's comment box: attach · your comment · send). The status bar keeps the actions; the requester gets
     Send Reminder (to whoever acts next, in the app and by mail, once a day). */
(() => {
  const M = window.MOCK;
  const css = `
@keyframes mkBlink{0%,100%{opacity:1}50%{opacity:.3}}
.mk-blink{animation:mkBlink 1.2s ease-in-out infinite}
.hdcard .az-strip--negative > .az-i{color:var(--Error)}
.hdcard .az-strip--negative .az-strip__time{color:var(--Error);font:var(--t-body-medium)}
.hdcard__top > .tag{flex:none}
@keyframes mkRing{0%,100%{box-shadow:0 2px 2px rgba(0,0,0,.1)}50%{box-shadow:0 0 0 2px var(--Error)}}
@keyframes mkRingSel{0%,100%{box-shadow:0 0 0 2px var(--Primary)}50%{box-shadow:0 0 0 2px var(--Primary),0 0 0 5px var(--Error)}}
.hdcard.mk-ring{animation:mkRing 1.2s ease-in-out infinite}
.hdcard.mk-ring[aria-current="true"]{animation-name:mkRingSel}
.sbar__t > .mk-sbtag{align-self:flex-start;color:var(--Error);font:var(--t-subtext-title)}
.sbar__t > .mk-remline{display:flex;align-items:center;gap:6px;font:500 14px/18px var(--font);color:var(--OnSurfaceVariant)}
.sbar__t > .mk-remline > .az-i{color:var(--moderateSecondary)}
@media (prefers-reduced-motion:reduce){.mk-blink,.hdcard.mk-ring{animation:none}.hdcard.mk-ring{box-shadow:0 0 0 2px var(--Error)}}

.mk-body{container:mkd/inline-size}
.rq2-top.mk-top{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)}
.mk-top > :first-child{justify-self:start}
.mk-top > :last-child{justify-self:end}
.mk-h2{display:flex;align-items:center;justify-content:center;gap:12px}
.mk-kind{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.mk-kind > .az-i{color:var(--OnSecondaryContainer)}
.mk-kind b{font:500 16px/22px var(--font);color:var(--neutralPrimary)}
.mk-text{margin:0;font:400 16px/22px var(--font);color:var(--OnSurfaceVariant)}
.mk-none{margin:0;font:400 16px/22px var(--font);color:var(--neutralSecondary)}
.mk-by{gap:12px}
.mk-by .az-avatar{width:40px;height:40px;font:600 14px/1 var(--font);background:var(--Secondary)}
.mk-by b{font:500 16px/22px var(--font);color:var(--neutralPrimary)}
.mk-by .grow > span{font:400 14px/20px var(--font);color:var(--neutralSecondary)}
.mk-by__acts{margin-left:auto;display:flex;gap:8px;flex:none}
.mk-by__acts .az-iconbtn{background:var(--Background);color:var(--OnSurfaceVariant)}
.mk-actsum{font:400 14px/20px var(--font);color:var(--neutralSecondary)}
.mk-actall{display:flex;flex-direction:column;gap:16px}
.mk-actall .acts{padding:0}
.mk-sub{font:500 14px/20px var(--font);color:var(--neutralSecondary)}

/* the comment box, as live's (the Figma's Comment Input): attach · avatar + Add Your Comment · send */
.mk-cmts{display:flex;flex-direction:column;gap:16px}
.mk-comp{display:flex;align-items:center;gap:10px}
.mk-comp__att{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--displaybgPrimary);color:var(--OnPrimaryContainer);cursor:pointer}
.mk-comp .az-composer{flex:1;min-width:0;display:flex;align-items:center;gap:8px;height:44px;margin:0;padding:0 4px 0 10px;border-radius:22px;background:var(--displaybgPrimary);box-shadow:none}
.mk-comp .az-composer .az-avatar{width:24px;height:24px;font:600 10px/1 var(--font);flex:none}
.mk-comp .az-composer input{flex:1;min-width:0;height:44px;padding:0;border:0;background:none;outline:none;font:var(--t-body-regular);color:var(--OnSurfaceVariant)}
.mk-comp .az-composer .mk-send{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--Primary);color:var(--white);cursor:pointer}
.mk-cmt{display:flex;gap:10px;align-items:flex-start}
.mk-cmt .az-avatar{width:28px;height:28px;font:600 11px/1 var(--font);flex:none}
.mk-cmt__b{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.mk-cmt__w{font:400 12px/16px var(--font);color:var(--neutralSecondary)}
.mk-cmt__w b{font:600 14px/20px var(--font);color:var(--OnSurfaceVariant);margin-right:6px}
.mk-cmt__n{margin:0;padding:10px 12px;border-radius:var(--r-8);background:var(--notes);font:400 14px/20px var(--font);color:var(--OnErrorContainer)}

.mk-b__hero{display:flex;align-items:center;gap:16px;padding:20px var(--pad);border-bottom:1px solid var(--neutral05)}
.mk-b__hero > img,.mk-b__ph{width:96px;height:96px;border-radius:var(--r-12);object-fit:cover;flex:none}
.mk-b__ph{display:grid;place-items:center;background:var(--displaybgSecondary)}
.mk-b__ph img{width:44px;height:44px}
.mk-b__d{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0}
.mk-b__n{font:600 20px/26px var(--font);color:var(--neutralPrimary)}
.mk-b__sci{font:italic 400 14px/18px var(--font);color:var(--neutralSecondary)}
.mk-b__d .tag{margin-top:4px}
.mk-b__sec{display:flex;flex-direction:column;gap:10px;padding:16px var(--pad);border-bottom:1px solid var(--neutral05);min-width:0}
.mk-b__sec:last-child{border-bottom:0;padding-bottom:24px}
.mk-b__h{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:20px}
.mk-b__h > b{font:500 14px/20px var(--font);letter-spacing:.1px;color:var(--neutralPrimary)}
.mk-b__two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);border-bottom:1px solid var(--neutral05)}
.mk-b__two > .mk-b__sec{border-bottom:0}
.mk-b__two > .mk-b__sec + .mk-b__sec{border-left:1px solid var(--neutral05)}
@container mkd (max-width:560px){.mk-b__two{grid-template-columns:minmax(0,1fr)}.mk-b__two > .mk-b__sec + .mk-b__sec{border-left:0;border-top:1px solid var(--neutral05)}}

.mk-c__seg{padding:12px var(--pad);border-bottom:1px solid var(--neutral05)}
.mk-c__seg .az-segment{display:flex}
.mk-c__seg .az-segment button{flex:1;text-align:center}
.mk-c__row{display:grid;grid-template-columns:160px minmax(0,1fr);gap:16px;padding:16px var(--pad);border-bottom:1px solid var(--neutral05)}
.mk-c__l{display:flex;flex-direction:column;align-items:flex-start;gap:8px;font:500 14px/22px var(--font);color:var(--neutralSecondary)}
.mk-c__v{display:flex;flex-direction:column;gap:8px;min-width:0;font:400 16px/22px var(--font);color:var(--OnSurfaceVariant)}
.mk-c__act{display:flex;flex-direction:column;gap:16px;padding:16px var(--pad) 24px}
.mk-c__act .acts{padding:0}
@container mkd (max-width:560px){.mk-c__row{grid-template-columns:minmax(0,1fr);gap:8px}.mk-c__l{flex-direction:row;justify-content:space-between;align-items:center;width:100%}}
`;
  const style = document.createElement('style'); style.id = 'mk-style'; style.textContent = css; document.head.appendChild(style);

  /* ---------- age: whole days since the request was raised; late = still open and more than 7 days old ---------- */
  window.mkDays = r => Math.round((new Date(TODAY + 'T12:00') - new Date(r.events[0].at.slice(0, 10) + 'T12:00')) / 864e5);
  window.mkLate = r => rOpen(r) && mkDays(r) > 7;
  /* the sample has no open request older than 4 days, so three open ones are moved back (this frame's storage only): one waiting for
     the Dietitian 9 days, one for the Head Nutritionist 8 days, one with the kitchen 12 days. Run again, it changes nothing */
  const open = D.requests.filter(r => rOpen(r) && r.prio !== 'emergency');
  const picks = [open.find(r => r.state === 'pending' && r.by === 'u-kiran') || open.find(r => r.state === 'pending'), open.find(r => r.state === 'pending_hn'),
    open.find(r => r.state === 'acked') || open.find(r => r.state === 'approved')];
  [9, 8, 12].forEach((n, i) => { const r = picks[i]; if (!r) return; const k = n - mkDays(r); if (k <= 0) return;
    r.events.forEach(e => { e.at = addDays(e.at.slice(0, 10), -k) + e.at.slice(10); }); });

  /* ---------- comments and reminders: kept beside the request's events (r.mkc), so v2's "Since …" and Current Status times don't move ---------- */
  const at = (n, hm) => `${addDays(TODAY, n)}T${hm}`;
  const seed = [
    [picks[0], [{ kind: 'comment', by: picks[0] && picks[0].by, at: at(-5, '16:40'), note: 'Any update on this? The keepers want to start it this week.' },
      { kind: 'reminded', by: picks[0] && picks[0].by, at: at(-1, '10:05'), to: APPROVER1 }]],
    [picks[1], [{ kind: 'comment', by: APPROVER1, at: at(-6, '12:20'), note: 'Fine from my side. Please check the amounts once.' }]],
    [picks[2], [{ kind: 'comment', by: 'u-suresh', at: at(-2, '09:30'), note: 'Waiting for the supplier. We start the day it comes.' }]],
  ];
  seed.forEach(([r, list]) => { if (r && !r.mkc) r.mkc = list; });
  storeSave();
  window.MK_INFO = () => `Sample: ${D.requests.filter(mkLate).map(r => `${r.id} (${mkDays(r)} days)`).join(', ')} moved past 7 days`;
  const notes = r => r.mkc || [];
  const turnName = r => { const t = rTurn(r); return !t ? '' : t.who === 'kitchen' ? 'the Kitchen' : user(t.who).name; };
  const turnTitle = r => { const t = rTurn(r); return !t ? '' : t.who === 'kitchen' ? 'Kitchen team' : user(t.who).title; };
  const remindedToday = r => notes(r).some(e => e.kind === 'reminded' && e.by === S.user && e.at.slice(0, 10) === TODAY);

  /* ---------- the tab's name ---------- */
  const _vOverview = vOverview;
  vOverview = function (parts) { return _vOverview(parts).replace(/(onclick="S\.ovTab='req';[^"]*">)Diet Changes</, '$1Diet Requests<'); };

  /* ---------- the request card: the kind of request is the headline, no ID; the blink ---------- */
  const _reqCard = reqCard;
  reqCard = function (r, cur, main = false, pick = '') {
    const t = RT[r.type];
    let h = _reqCard(r, cur, main, pick).replace('<a class="hdcard', `<a data-id="${r.id}" class="hdcard`)
      .replace(`<b class="hdcard__id">${r.id}</b>`, `<b class="hdcard__id">${esc(t.name)}</b>`)
      .replace(`<span class="hdcard__by"><b>${esc(t.name)} • `, '<span class="hdcard__by"><b>');
    if (M.blink === 'off' || !mkLate(r)) return h;
    const n = mkDays(r);
    if (M.blink === 'strip') h = h.replace(/az-strip az-strip--\w+/, 'az-strip az-strip--negative mk-blink').replace(/<span class="az-strip__time">[^<]*<\/span>/, `<span class="az-strip__time">${n} Days</span>`);
    if (M.blink === 'tag') h = h.replace(/(<b class="hdcard__id">[^<]*<\/b>)/, `$1<span class="tag tag--err mk-blink">${n} Days</span>`);
    if (M.blink === 'ring') h = h.replace('class="hdcard"', 'class="hdcard mk-ring"');
    return h;
  };

  /* ---------- the status bar: Open N Days when late; Send Reminder for the requester; the reminder for the one it was sent to ---------- */
  const _statusBar = statusBar;
  statusBar = function (r) {
    let h = _statusBar(r);
    if (M.blink !== 'off' && mkLate(r)) h = h.replace('<div class="sbar__t">', `<div class="sbar__t"><span class="tag tag--err mk-blink mk-sbtag">Open ${mkDays(r)} Days</span>`);
    const t = rTurn(r), last = [...notes(r)].reverse().find(e => e.kind === 'reminded');
    if (t && last && last.to === t.who && myTurn(r)) {
      const i = h.indexOf('</div>');
      h = h.slice(0, i) + `<span class="mk-remline">${I('notifications_active', 18, true)}Reminder from ${esc(user(last.by).name)} · ${esc(fmtWhen(last.at))}</span>` + h.slice(i);
    }
    if (t && r.by === S.user && !myTurn(r)) {
      const done = remindedToday(r);
      const b = `<button class="az-btn az-btn--outline" onclick="mkRemind('${r.id}')"${done ? ' disabled' : ''}>${I(done ? 'check' : 'notifications_active', 20)}${done ? 'Reminded Today' : 'Send Reminder'}</button>`;
      h = /<div class="sbar__acts">/.test(h) ? h.replace('<div class="sbar__acts">', `<div class="sbar__acts">${b}`) : h.slice(0, -6) + `<div class="sbar__acts">${b}</div></div>`;
    }
    return h;
  };
  window.mkRemind = id => {
    const r = D.requests.find(x => x.id === id); if (!r || !rTurn(r) || remindedToday(r)) return;
    confirmBox({ icon: 'notifications_active', title: 'Send a Reminder?', body: `${esc(turnName(r))} · ${esc(turnTitle(r))}<br>In the app and by mail`, ok: 'Send Reminder', js: `mkRemindGo('${id}')` });
  };
  window.mkRemindGo = id => {
    const r = D.requests.find(x => x.id === id), t = r && rTurn(r); if (!t || remindedToday(r)) return;
    r.mkc = [...notes(r), { kind: 'reminded', by: S.user, at: nowStamp(), to: t.who }];
    toast(`Reminder sent to ${turnName(r)}`); render();
  };

  /* ---------- comments ---------- */
  window.mkComment = id => {
    const el = document.getElementById('mkcmt'), v = el && el.value.trim(), r = D.requests.find(x => x.id === id); if (!v || !r) return;
    r.mkc = [...notes(r), { kind: 'comment', by: S.user, at: nowStamp(), note: v }]; el.value = '';
    toast('Comment added'); render();
  };
  const cmtHtml = e => `<div class="mk-cmt">${avatar(user(e.by).name)}<div class="mk-cmt__b"><span class="mk-cmt__w"><b>${esc(youName(e.by))}</b>${esc(fmtWhen(e.at))}</span><p class="mk-cmt__n">${esc(e.note)}</p></div></div>`;
  const composer = r => `<div class="mk-comp"><button class="mk-comp__att" onclick="toast('Attach a photo or a file')" aria-label="Attach a photo or a file">${I('attach_file')}</button>
    <div class="az-composer">${avatar(me().name)}<input id="mkcmt" placeholder="Add Your Comment" aria-label="Add your comment" onkeydown="if(event.key==='Enter')mkComment('${r.id}')"><button class="mk-send" onclick="mkComment('${r.id}')" aria-label="Send">${I('send', 20)}</button></div></div>`;
  const comments = r => { const c = notes(r).filter(e => e.kind === 'comment').reverse(); return `<div class="mk-cmts">${composer(r)}${c.map(cmtHtml).join('')}</div>`; };
  const cmtCount = r => notes(r).filter(e => e.kind === 'comment').length;

  /* ---------- the history: v2's events with the comments and reminders, newest first ---------- */
  function history(r) {
    const all = [...r.events.map(e => ({ e, v2: true })), ...notes(r).map(e => ({ e }))].sort((a, b) => b.e.at.localeCompare(a.e.at));
    return all.map(({ e, v2 }) => {
      if (e.kind === 'comment') return cmtHtml(e);
      const t = e.kind === 'reminded' ? `Sent a reminder to ${e.to === 'kitchen' ? 'the Kitchen' : user(e.to).name}` : R_EV[e.kind] + (e.kind === 'scheduled' ? ` · ${fmtDay(e.date)}` : '');
      return `<div class="act">${avatar(e.by === 'system' ? 'System' : user(e.by).name)}<div class="act__t"><p><b>${esc(youName(e.by))}</b> ${esc(t)}</p>${v2 && e.note ? `<p class="act__n">${esc(e.note)}</p>` : ''}<small>${fmtWhen(e.at)}</small></div></div>`;
    }).join('');
  }
  const actAll = r => `<div class="mk-actall"><span class="mk-sub">Approvals</span>${approvalsView(r)}<span class="mk-sub">History</span><div class="acts">${history(r)}</div></div>`;
  const lastLine = r => { const e = r.events[r.events.length - 1]; return `${youName(e.by)} · ${R_EV[e.kind]} · ${fmtWhen(e.at)}`; };
  window.mkActSheet = id => { const r = D.requests.find(x => x.id === id); if (r) openSheet(() => ({ title: 'Activity', body: actAll(r) })); };

  /* ---------- the parts of the request page ---------- */
  /* Open Diet / View Diet remember the request, as v2's own page does (Back comes back to it) */
  const ret = (r, d, embed) => ` data-main onclick="S.ret={h:'${embed ? '#/overview' : `#/requests/${r.id}`}',plan:${d.id},t:'${r.id}'${embed ? `,y:($('.ov__body')||{}).scrollTop||0};S.ovTab='req';S.ovRq='${r.id}'` : '}'}"`;
  function what(r, embed, icon = true) {
    const t = RT[r.type], p = plan(r.plan), nd = r.diet ? plan(r.diet) : null;
    const link = nd ? `<a class="lnk" href="${planHref(nd)}"${ret(r, nd, embed)}>View Diet${I('chevron_right', 18)}</a>` : `<a class="lnk" href="${planHref(p)}"${ret(r, p, embed)}>Open Diet${I('chevron_right', 18)}</a>`;
    const kind = `<div class="mk-kind">${icon ? I(t.icon, 20) : ''}<b>${esc(t.name)}</b>${r.reason ? `<span class="tag">${esc(r.reason)}</span>` : ''}</div>`;
    const text = r.text ? `<p class="mk-text">${esc(r.text)}</p>` : '';
    const stop = r.type === 'stop' && r.stopBy && r.stopBy !== 'items';
    const box = nd ? sugCard(nd, p)
      : stop ? `<div class="fe-diet"><span class="davatar davatar--s">${I('block', 20)}</span><span class="grow"><b>${r.stopBy === 'diet' ? 'All Food' : `${esc(r.changes.map(c => bandName(c.band)).join(', '))} Feed`}</b><small>${esc(dname(p))}</small></span></div>`
      : r.changes.length ? `<span class="sub sub--top">${esc(dname(p))}</span>${diffTable(rChangeRows(r))}` : dietCard(p);
    return { link, body: kind + text + box };
  }
  function by(r) {
    const u = user(r.by), at0 = r.events[0].at;
    const acts = r.by === S.user ? '' : `<span class="mk-by__acts">${iconBtn('call', `Call ${u.name}`, `toast('Calling ${esc(u.name)}')`)}${iconBtn('chat', `Chat with ${u.name}`, `toast('Chat with ${esc(u.name)}')`)}</span>`;
    return `<div class="rperson mk-by">${avatar(u.name)}<span class="grow"><b>${esc(youName(r.by))}</b><span>${esc(u.title)}</span><span>${wday(at0)} ${fmtDate(at0)}, ${fmtTime(at0)}</span></span>${acts}</div>`;
  }
  const files = r => (r.files || []).length ? fileTiles(r.files) : '<p class="mk-none">No Attachments</p>';
  function speciesHero(r) {
    const s = sp(r.sp), a = r.scope === 'animal' ? animal(r.ref) : null;
    const tag = a ? `AID: ${a.id}` : r.scope === 'species' ? 'Whole Species' : `${LEVEL_ONE[r.scope]}: ${placeName(r.scope, r.ref)}`;
    const pic = hasPhoto(r.sp) ? `<img src="${spPhoto(r.sp)}" alt="">` : `<span class="mk-b__ph"><img src="${ANTZ_LOGO}" alt=""></span>`;
    return `<div class="mk-b__hero">${pic}<span class="mk-b__d"><span class="mk-b__n">${esc(a && a.name ? `${a.name} · ${s.name}` : s.name)}</span><span class="mk-b__sci">${esc(s.sci)}</span><span class="tag">${esc(tag)}</span></span></div>`;
  }
  const cmtLabel = r => `Comments${cmtCount(r) ? ` (${cmtCount(r)})` : ''}`;

  /* ---------- the request page ---------- */
  S.mkOpen = S.mkOpen || {}; S.mkTab = S.mkTab || {};
  const _reqCol = reqCol;
  reqCol = function (r, embed = false) {
    if (!r || M.det === 'now') return _reqCol(r, embed);
    const w = what(r, embed, M.det !== 'a');   /* A: the row's own icon is the type's, so not twice */
    let body;
    if (M.det === 'a') {
      const shown = !!S.mkOpen[r.id];
      body = rrow('pets', 'Species', forCard(r)) + rrow(RT[r.type].icon, 'Changes', w.body, w.link) + rrow('person', 'Raised By', by(r)) + rrow('attach_file', 'Attachments', files(r))
        + rrow('forum', cmtLabel(r), comments(r))
        + rrow('history', 'Activity', shown ? actAll(r) : `<span class="mk-actsum">${esc(lastLine(r))}</span>`, rlink(shown ? 'Hide' : 'Show All', `S.mkOpen['${r.id}']=${!shown};render()`));
      body = `<div class="rq2-one">${body}</div>`;
    } else if (M.det === 'b') {
      const sec = (t, v, link = '') => `<section class="mk-b__sec"><div class="mk-b__h"><b>${t}</b>${link}</div>${v}</section>`;
      body = speciesHero(r) + sec('Changes', w.body, w.link) + `<div class="mk-b__two">${sec('Raised By', by(r))}${sec('Attachments', files(r))}</div>` + sec(cmtLabel(r), comments(r));
    } else {
      const tab = S.mkTab[r.id] || 'det';
      const segBar = `<div class="mk-c__seg">${seg([['det', 'Details'], ['act', 'Activity']], tab, `S.mkTab['${r.id}']='$K';render()`)}</div>`;
      const row = (l, v, link = '') => `<div class="mk-c__row"><div class="mk-c__l">${l}${link}</div><div class="mk-c__v">${v}</div></div>`;
      body = segBar + (tab === 'det' ? row('Species', forCard(r)) + row('Changes', w.body, w.link) + row('Raised By', by(r)) + row('Attachments', files(r)) + row(cmtLabel(r), comments(r))
        : `<div class="mk-c__act">${actAll(r)}</div>`);
    }
    body = `<div class="mk-body">${body}</div>`;
    const own = r.by === S.user && ['pending', 'pending_hn'].includes(r.state) ? iconBtn('more_vert', 'More', `reqMenu(event,'${r.id}')`) : '';
    const right = M.det === 'b' ? `<span class="rec__acts">${iconBtn('history', 'Activity', `mkActSheet('${r.id}')`)}${own}</span>` : own || '<span class="rq2-sp"></span>';
    const title = `<h2 class="mk-h2"><span>${r.id}</span>${flag(r.prio)}</h2>`;
    if (embed) return `<section class="ovrqd" data-k="ovrq-${r.id}"><header class="rq2-top mk-top"><span class="rq2-sp"></span>${title}${right}</header><div class="ovrqd__b">${body}</div>${statusBar(r)}</section>`;
    return `<section class="col col--main" data-k="rq-${r.id}"><header class="rq2-top mk-top">${foldBtn() || '<span class="rq2-sp"></span>'}${title}${right}</header><div class="col__body">${body}</div>${statusBar(r)}</section>`;
  };

  /* ---------- the switch bar's hook ---------- */
  window.mockGo = function () {
    closeSheet();
    if (M.page === 'ov') { S.ovTab = 'req'; go('#/overview'); } else go('#/requests');
  };
})();
