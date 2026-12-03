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
/* requester */
await E(`location.hash='#/requests'`, 500); await shot('01-kiran-list');
ok(await E(`S.rWho`, 0) === 'mine', 'kiran sees My Requests');
await E(`location.hash='#/requests/REQ38-00519'`, 400); ok(await E(`!!document.querySelector('.col__foot')?.textContent.includes('Cancel Request')`, 0), 'cancel offered on own pending');
await E(`location.hash='#/species/135332/species/273'`, 500); await shot('02-raise-on-diet');
ok(await click('.col__foot .az-btn', 'Raise Request', 500) === 'ok', 'raise request on diet');
ok(await E(`RQ&&RQ.plan===273`, 0), 'form prefilled with the diet');
await click('.flow .az-tile', 'Decrease Food', 300);
await setVal('rqq2-' + await E(`ITEM_ID['Carrot']`, 0), '200');
await E(`RQ.start='${await E('TODAY', 0)}';RQ.span='several';RQ.end=addDays(TODAY,4);drawFlow()`, 200);
await click('#rqr', '', 400); await setVal('pkq', 'weight'); await click('#ovl .az-option', 'Weight Management', 400); await setVal('rqt', 'Carrot down for five days while we weigh them.');
await shot('03-form');
const errs = await E(`rqErrors().join('|')`, 0); ok(!errs, 'form errors: ' + errs);
ok(await click('.flow__bar .az-btn', 'Send Request', 600) === 'ok', 'send');
const nid = await E(`D.requests[D.requests.length-1].id`, 0);
ok(await E(`D.requests.find(r=>r.id==='${nid}').state==='pending'&&location.hash.includes('${nid}')`, 0), 'request created ' + nid);
await shot('04-sent');
/* stop by feed + replace + addnew forms */
await E(`startRequest(320)`, 400); await click('.flow .az-tile', 'Stop Food', 300); await click('.canvas .az-segment button', 'A Feeding Time', 300); await click('.bandck', 'Stop This Feed', 300); await shot('05-stop-feed');
ok(await E(`RQ.feedsOff.length===1`, 0), 'stop a feeding time');
await click('.flow .az-tile', 'Replace An Item', 300); await click('.canvas .linkbtn', 'Replace', 300); ok(await E(`RQ.changes.length===1&&RQ.changes[0].to`, 0), 'replace row'); await shot('06-replace');
await click('.flow .az-tile', 'Suggest A New Item', 300); await click('.bandck', 'Add a Food', 300); ok(await E(`RQ.changes.length===1&&RQ.changes[0].op==='add'`, 0), 'add a food row');
await E(`FLOW=null;RQ=null;drawFlow()`, 300);
/* dietitian approves */
await as('u-aparna'); await E(`location.hash='#/requests/${nid}'`, 500); await shot('07-aparna');
ok(await click('.col__foot .az-btn', 'Approve', 400) === 'ok', 'aparna approve'); await click('#ovl .sh .az-btn', 'Approve', 400);
ok(await E(`D.requests.find(r=>r.id==='${nid}').state==='pending_hn'`, 0), 'now with head nutritionist');
/* head nutritionist: approve ours, reject 00521 */
await as('u-nisha'); await E(`location.hash='#/requests/${nid}'`, 500);
await click('.col__foot .az-btn', 'Approve', 400); await click('#ovl .sh .az-btn', 'Approve', 400);
ok(await E(`D.requests.find(r=>r.id==='${nid}').state==='approved'`, 0), 'approved twice');
await E(`location.hash='#/requests/REQ38-00521'`, 400); await click('.col__foot .az-btn', 'Reject', 300); await setVal('rrn', 'Carrot is fine; trim the pieces smaller instead.'); await click('#ovl .sh .az-btn', 'Reject', 400);
ok(await E(`D.requests.find(r=>r.id==='REQ38-00521').state==='rejected'`, 0), 'rejected 00521');
/* kitchen */
await as('u-suresh'); await E(`location.hash='#/requests'`, 500); await shot('08-kitchen-list');
ok(await E(`S.rTab`, 0) === 'todo', 'kitchen To Update tab');
await E(`location.hash='#/requests/${nid}'`, 400); ok(await click('.col__foot .az-btn', 'Acknowledge', 400) === 'ok', 'ack');
ok(await click('.col__foot .az-btn', 'Confirm Start Date', 400) === 'ok', 'confirm start date'); await shot('09-schedule');
await click('#ovl .sh .az-btn', 'Confirm', 400);
ok(await E(`D.requests.find(r=>r.id==='${nid}').state==='scheduled'`, 0), 'scheduled');
ok(await click('.col__foot .az-btn', 'Mark Updated', 400) === 'ok', 'mark updated (start today)');
ok(await E(`D.requests.find(r=>r.id==='${nid}').state==='updated'`, 0), 'updated'); await shot('10-updated');
await E(`location.hash='#/requests/REQ38-00517'`, 400); ok(await E(`document.querySelector('.col__foot .az-btn')?.disabled===true`, 0), 'future start: Mark Updated waits');
await E(`location.hash='#/requests/REQ38-00513'`, 400); await click('.col__foot .az-btn', 'Acknowledge', 300); await click('.col__foot .az-btn', 'Confirm Start Date', 300);
ok(await E(`[...document.querySelectorAll('#ovl .sh .az-tile')].find(e=>e.textContent.includes('Start Later')).disabled`, 0), 'one-day request: no later start'); await E(`closeSheet()`, 300);
await E(`location.hash='#/requests/REQ38-00518'`, 400); await click('.col__foot .az-btn', 'Confirm Start Date', 300);
await click('#ovl .sh .az-tile', 'Start Later', 300); await click('#rsr', '', 300); await click('#ovl .az-option', 'Item Not In Stock', 300); await shot('11-later');
await click('#ovl .sh .az-btn', 'Confirm', 400); ok(await E(`(()=>{const r=D.requests.find(r=>r.id==='REQ38-00518');return r.state==='scheduled'&&r.start>r.reqStart})()`, 0), 'later start with reason');
/* cancel as requester */
await as('u-kiran'); await E(`location.hash='#/requests/REQ38-00523'`, 400); await click('.col__foot .az-btn', 'Cancel Request', 300); await click('.az-confirm .az-btn', 'Cancel Request', 400);
ok(await E(`D.requests.find(r=>r.id==='REQ38-00523').state==='cancelled'`, 0), 'cancelled');
/* menu badges + page switcher */
await as('u-aparna'); await E(`location.hash='#/overview'`, 400); await E(`document.querySelector('.ovfab').click()`, 500); await shot('12-menu');
ok(await E(`(()=>{const m=document.querySelector('#pop .qo');return !!m&&!/Diet Dashboard/.test(m.textContent)&&/Diet Requests/.test(m.textContent)&&!!m.querySelector('.qo__n')})()`, 0), 'quick options: the other pages, with a badge'); await E(`closeMenu()`, 200);
ok(await E(`location.hash='#/species';new Promise(r=>setTimeout(()=>r(!document.querySelector('.col__top--app button.pgsw')&&!!document.querySelector('.pgsw--static')),300))`, 0), 'diet pages: the page name, no page menu');
/* motion: drill push/pop and scroll restore */
const was = await E(`(()=>{const c=document.querySelector('.col--list .col__body');c.scrollTop=300;return c.scrollTop})()`, 100); await E(`location.hash='#/species/135332'`, 120);
const moving = `[...document.querySelectorAll('.col')].some(c=>/\\b(push|pop|xfade|fadein)\\b/.test(c.className))`;
ok(await E(moving, 0), 'species page moves in'); await b.sleep(400);
await E(`location.hash='#/species'`, 120); ok(await E(moving, 0), 'back moves'); await b.sleep(400);
const now = await E(`document.querySelector('.col--list .col__body').scrollTop`, 0); ok(was > 0 && Math.abs(now - was) < 2, `list scroll restored ${was} → ${now}`);
console.log(`\n${frame} requests: ${pass} passed, ${fail} failed`); console.log('console errors:', b.errors.length ? b.errors.slice(0, 6) : 'none');
await b.close();
