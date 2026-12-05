import { launch } from './cdp.mjs';
const SP = (process.env.QA_OUT || '/tmp/diet-v2-qa');
const frame = process.argv[2] || 'landscape';
const b = await launch({ width: frame === 'portrait' ? 900 : 1260, height: frame === 'portrait' ? 1300 : 960 });
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; if (process.env.V) console.log('ok', m); } else { fail++; console.log('FAIL', m); } };
const E = (x, w = 350) => b.eval(x, w);
const click = (sel, txt = '', w = 350) => E(`(()=>{const el=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.textContent.includes(${JSON.stringify(txt)})&&!e.disabled);if(!el)return 'none';el.click();return 'ok'})()`, w);
const setVal = (id, v) => E(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(!e)return 'none';e.value=${JSON.stringify(v)};e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));return 'ok'})()`);
const shot = async n => { const d = await E(`(()=>{const d=document.querySelector('.device').getBoundingClientRect();return {x:d.x,y:d.y,w:d.width,h:d.height}})()`, 0); await b.shot(`${SP}/shots/r-${frame}-${n}.png`, { x: d.x, y: d.y, width: d.w, height: d.h }); };
await b.go(`http://127.0.0.1:8790/index.html?f=${frame}&pl=${process.env.PL || "b"}&ef=${process.env.EF || "1"}&as=kiran`, 1200); await E(`localStorage.clear();location.reload()`, 1500);
const as = u => E(`setUser('${u}')`, 300);
/* requester: live's cards, the open one outlined green; Cancel in the ⋮ menu */
await E(`location.hash='#/requests'`, 500); await shot('01-kiran-list');
ok(await E(`S.rWho`, 0) === 'mine', 'kiran sees My Requests');
ok(await E(`document.querySelectorAll('.hdcard').length>0&&document.querySelectorAll('.hdcard[aria-current="true"]').length===1&&getComputedStyle(document.querySelector('.hdcard[aria-current="true"]')).boxShadow.includes('55, 189, 105')`, 0), 'request cards, the open one outlined green');
await E(`location.hash='#/requests/REQ38-00519'`, 400); ok(await E(`!!document.querySelector('.rq2-top [aria-label="More"]')`, 0), 'cancel offered on own pending (more menu)');
await E(`location.hash='#/species/135332/species/273'`, 500); await shot('02-raise-on-diet');
ok(await click('.col__foot .az-btn', 'Raise Request', 500) === 'ok', 'raise request on diet');
ok(await E(`RQ&&RQ.plan===273&&document.querySelectorAll('.rqs').length===1`, 0), 'form prefilled with the diet; Request Details only');
await click('.rqs .dtsel', '', 400); await click('#ovl .az-option', 'Decrease Food', 400);
ok(await E(`[...document.querySelectorAll('.rqs__t > span:not(.az-i):not(.az-req)')].map(s=>s.textContent).join('|')==='Request Details|Diet Applies To|Attachments If Any|Approval'`, 0), 'the simple form: type + text, diet, attachments, approval (no dates since 5 Dec 2026)');
ok(await E(`!/animals?\b/.test(document.querySelector('.rqf .fe-diet').textContent)`, 0), 'no animal count on the diet');
ok(await E(`!/Requesting To|Requester|What Changes|Reason/.test(document.querySelector('.rqf').textContent)`, 0), 'no Requesting To, Requester, What Changes or Reason');
ok(await E(`(()=>{const r=document.querySelector('#flow .dtsel__ic, #flow .forcard img');return !!r})()`, 0), 'type tile shows');
await setVal('rqt', 'Carrot down to 150 g in the 07:00 feed while we weigh them.');
await shot('04-form');
const errs = await E(`rqErrors().join('|')`, 0); ok(!errs, 'form errors: ' + errs);
ok(await click('.flow__foot .az-btn', 'Review Request', 600) === 'ok', 'review request'); await shot('05-review');
ok(await E(`document.querySelectorAll('#ovl .rvw').length===3&&document.querySelector('#ovl').textContent.includes('Carrot down to 150 g')&&!/Dates/.test(document.querySelector('#ovl').textContent)`, 0), 'review: three cards with the words, no dates');
ok(await click('#ovl .sh__foot .az-btn', 'Send Request', 800) === 'ok', 'send');
const nid = await E(`D.requests[D.requests.length-1].id`, 0);
ok(await E(`D.requests.find(r=>r.id==='${nid}').state==='pending'&&location.hash.includes('${nid}')&&document.querySelector('.rq2-top h2')?.textContent==='${nid}'`, 0), 'request created and opened ' + nid);
await shot('06-sent');
/* each type asks in its own words; the option rows' icons keep their size */
await E(`startRequest(320)`, 400); await click('.rqs .dtsel', '', 400);
ok(await E(`[...document.querySelectorAll('#ovl .az-option .dtsel__ic')].every(e=>e.getBoundingClientRect().width<60)`, 0), 'type icons not stretched'); await shot('07-types');
ok(await E(`[...document.querySelectorAll('#ovl .az-option b')].map(b=>b.textContent).join('|')==='Increase Food|Decrease Food|Stop Food|Diet Change'`, 0), 'types: Increase · Decrease · Stop · Diet Change');
await click('#ovl .az-option', 'Stop Food', 400);
ok(await E(`document.getElementById('rqt')?.placeholder.includes('What stops')`, 0), 'stop food: the text box asks what stops');
await E(`FLOW=null;RQ=null;drawFlow()`, 300);
/* the Dietitian approves at once, then the Head Nutritionist */
await as('u-aparna'); await E(`location.hash='#/requests/${nid}'`, 500); await shot('09-aparna');
ok(await click('.sbar .az-btn', 'Approve', 400) === 'ok', 'aparna approve');
ok(await E(`D.requests.find(r=>r.id==='${nid}').state==='pending_hn'`, 0), 'now with head nutritionist');
await as('u-nisha'); await E(`location.hash='#/requests/${nid}'`, 500);
await click('.sbar .az-btn', 'Approve', 400);
ok(await E(`D.requests.find(r=>r.id==='${nid}').state==='approved'`, 0), 'approved twice');
await E(`location.hash='#/requests/REQ38-00521'`, 400); await click('.sbar .az-btn', 'Reject', 300); await setVal('rrn', 'Carrot is fine; trim the pieces smaller instead.'); ok(await E(`!!document.querySelector('#pop .cfm #rrn')&&document.getElementById('cfm-ok').disabled===false&&!document.querySelector('#pop .cfm .az-iconbtn')`, 0), 'reject: centred popup, no close icon, Reject on with a reason'); await click('#pop .cfm .az-btn', 'Reject', 400);
ok(await E(`D.requests.find(r=>r.id==='REQ38-00521').state==='rejected'&&!!document.querySelector('.sbar--bad')`, 0), 'rejected 00521');
/* kitchen: New · Scheduled · Done */
await as('u-suresh'); await E(`S.rTab=null;location.hash='#/requests'`, 500); await shot('10-kitchen-list');
ok(await E(`S.rTab`, 0) === 'new', 'kitchen New tab');
await E(`location.hash='#/requests/${nid}'`, 400); ok(await click('.sbar .az-btn', 'Acknowledge', 400) === 'ok', 'ack');
ok(await click('.sbar .az-btn', 'Confirm Start Date', 400) === 'ok', 'confirm start date'); await shot('11-schedule');
ok(await E(`[...document.querySelectorAll('#ovl .az-option b')].map(b=>b.textContent).join('|')==='Today|Tomorrow|Another Day'`, 0), 'the kitchen picks the day: Today · Tomorrow · Another Day');
await click('#ovl .sh__foot .az-btn', 'Confirm', 400);
ok(await E(`(()=>{const r=D.requests.find(r=>r.id==='${nid}');return r.state==='scheduled'&&r.start===TODAY})()`, 0), 'scheduled from today');
ok(await click('.sbar .az-btn', 'Updated', 400) === 'ok', 'updated (starts today)');
ok(await E(`D.requests.find(r=>r.id==='${nid}').state==='updated'&&rTab(D.requests.find(r=>r.id==='${nid}'))==='closed'`, 0), 'updated, and in Closed (stays until changed again)'); await shot('12-updated');
await E(`location.hash='#/requests/REQ38-00517'`, 400); ok(await E(`document.querySelector('.sbar .az-btn')?.disabled===true`, 0), 'future start: Updated waits');
await E(`location.hash='#/requests/REQ38-00518'`, 400); await click('.sbar .az-btn', 'Confirm Start Date', 300);
await click('#ovl .az-option', 'Another Day', 300); await setVal('ksn', 'Polecat mince comes on Tuesday.'); await shot('13-later');
await click('#ovl .sh__foot .az-btn', 'Confirm', 400); ok(await E(`(()=>{const r=D.requests.find(r=>r.id==='REQ38-00518');return r.state==='scheduled'&&r.start===addDays(TODAY,2)})()`, 0), 'another day: the day after tomorrow');
/* cancel as requester, from the more menu */
await as('u-kiran'); await E(`location.hash='#/requests/REQ38-00523'`, 400); await click('.rq2-top [aria-label="More"]', '', 300); await click('#pop .az-menu a', 'Cancel Request', 300); await click('.az-confirm .az-btn', 'Cancel Request', 400);
ok(await E(`D.requests.find(r=>r.id==='REQ38-00523').state==='cancelled'`, 0), 'cancelled');
/* menu badges + page switcher */
await as('u-aparna'); await E(`location.hash='#/overview'`, 400); await E(`document.querySelector('.ovfab').click()`, 500); await shot('14-menu');
ok(await E(`(()=>{const m=document.querySelector('#pop .qo');return !!m&&[...m.querySelectorAll('.qo__tile b')].map(b=>b.textContent).join('|')==='Import Diet|Remove Diet Duplicates'})()`, 0), 'quick options: the Dietitian\'s actions (Import Diet, Remove Diet Duplicates)'); await E(`closeMenu()`, 200);
ok(await E(`location.hash='#/species';new Promise(r=>setTimeout(()=>r(!document.querySelector('.col__top--app button.pgsw')&&!!document.querySelector('.pgsw--static')),300))`, 0), 'diet pages: the page name, no page menu');
/* motion: drill push/pop and scroll restore */
const was = await E(`(()=>{const c=document.querySelector('.col--list .col__body');c.scrollTop=300;return c.scrollTop})()`, 100); await E(`location.hash='#/species/135332'`, 120);
const moving = `[...document.querySelectorAll('.col')].some(c=>/\\b(push|pop|xfade|fadein)\\b/.test(c.className))`;
ok(await E(moving, 0), 'species page moves in'); await b.sleep(400);
await E(`location.hash='#/species'`, 120); ok(await E(moving, 0), 'back moves'); await b.sleep(400);
const now = await E(`document.querySelector('.col--list .col__body').scrollTop`, 0); ok(was > 0 && Math.abs(now - was) < 2, `list scroll restored ${was} → ${now}`);
console.log(`\n${frame} requests: ${pass} passed, ${fail} failed`); console.log('console errors:', b.errors.length ? b.errors.slice(0, 6) : 'none');
await b.close();
