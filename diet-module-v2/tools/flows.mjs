import { launch } from './cdp.mjs';
const SP = (process.env.QA_OUT || '/tmp/diet-v2-qa');
const frame = process.argv[2] || 'landscape';
const b = await launch({ width: frame === 'portrait' ? 900 : 1260, height: frame === 'portrait' ? 1300 : 960 });
const base = process.env.BASE || 'http://127.0.0.1:8790/index.html';
let pass = 0, fail = 0; const fails = [];
const ok = (c, m) => { if (c) { pass++; if (process.env.V) console.log('ok', m); } else { fail++; fails.push(m); console.log('FAIL', m); } };
const E = (x, w = 350) => b.eval(x, w);
/* click the first element matching sel whose text includes txt */
const click = (sel, txt = '', w = 350) => E(`(()=>{const el=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.textContent.includes(${JSON.stringify(txt)})&&!e.disabled);if(!el)return 'none';el.click();return 'ok'})()`, w);
const shot = async (n) => { const r = await E(`(()=>{const d=document.querySelector('.device').getBoundingClientRect();return {x:d.x,y:d.y,w:d.width,h:d.height}})()`, 0); await b.shot(`${SP}/shots/f-${frame}-${n}.png`, { x: r.x, y: r.y, width: r.w, height: r.h }); };
const setVal = (id, v) => E(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(!e)return 'none';e.value=${JSON.stringify(v)};e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));return 'ok'})()`);
await b.go(`${base}?f=${frame}&pl=${process.env.PL || "b"}&ef=${process.env.EF || "1"}&as=dietitian`, 1200);
await E(`localStorage.clear();location.reload()`, 1500);
const asUser = async u => { await E(`setUser('${u}')`, 300); };

/* 1 Create base diet for Blackbuck: live's three steps (Basic Information → Feeding Times → Daily Amounts) */
const QI = `amtCols(ED.draft).findIndex(c=>c.set==='qty')`;
await E(`location.hash='#/species/625070'`, 500);
ok(await click('.col--main .az-btn', 'Create Species Diet', 600) === 'ok', 'create base button');
ok(await E(`!!document.querySelector('.flow')`, 0), 'editor opened');
ok(await E(`document.querySelectorAll('.cfstep').length`, 0) === 3, 'three steps');
ok(await E(`document.querySelectorAll('.cfprops .cfradio:disabled').length`, 0) === 0 && await E(`edTitle()`, 0) === 'New Base Maintenance Diet', 'every answer open for the first diet (owner, 3 Dec 2026); New Base Maintenance Diet');
await shot('01-editor-empty');
ok(await click('.flow__foot .az-btn', 'Next', 400) === 'ok', 'next to feeding times');
/* live's three kinds: a mix shows its shares, a recipe what goes into it */
{ const m = await E(`(()=>{openAdd(0,'mix');const t=document.querySelector('#ovl .sh').innerText;IT=null;closeSheet();openAdd(0,'recipe');const r=document.querySelector('#ovl .sh').innerText;IT=null;closeSheet();drawFlow();return [t.includes('Add Mixes')&&/Banana 50%/.test(t), r.includes('Add Recipes')&&/Ragi, Milk/.test(r)&&!/Ragi 40%/.test(r)]})()`, 300);
  ok(m[0], 'mix sheet: shares'); ok(m[1], 'recipe sheet: ingredients, no shares'); }
ok(await click('.addb', 'Item', 400) === 'ok', 'add item');
ok(await E(`!!IT&&IT.multi&&!!document.querySelector('#ovl .sh')`, 0), 'the food list opened');
await setVal('itemq', 'carr'); ok(await click('#ovl .az-option', 'Carrot', 400) === 'ok', 'tick carrot');
ok((await click('#ovl .az-btn', 'Next', 300), await click('#ovl .az-btn', 'Add 1 Item', 500)) === 'ok', 'add 1 item (version A: Next, the details, Add)');
await E(`openLine(0,0)`, 400);
ok(await E(`!SHEET&&!!document.querySelector('.cfg--item .fdays')`, 0), 'a tap on the row opens its details');
ok(await click('#itpp', '', 300) === 'ok' && await E(`!SHEET&&!!document.querySelector('#pop #selist')`, 0), 'preparation opens its list under the field');
await click('#selist > button', 'Washed', 300); ok(await E(`IT.line.prep==='Washed'&&!SHEET&&!document.querySelector('#selist')`, 0), 'prep set, the list closed');
await click('.flow__foot .az-btn', 'Save', 500);
ok(await E(`ED.draft.feeds[0].items.length===1&&!SHEET`, 0), 'carrot added to the band');
await setVal('a0-0-0', '300'); ok(await E(`ED.draft.feeds[0].items[0].qty===300`, 0), 'amount typed in the table');
await shot('02-editor-item');
ok(await click('.cfcard__h .az-btn', 'Add Time Band', 400) === 'ok', 'add band');
const nb = await E(`ED.draft.feeds.findIndex(f=>!f.items.length)`, 0); await E(`openAdd(${nb},'item')`, 300); await click('#ovl .az-option', 'Apple', 300); await click('#ovl .az-btn', 'Next', 300); await click('#ovl .az-btn', 'Add 1 Item', 400);
await E(`openLine(${nb},0)`, 400); await click('.cfaddbtn', 'Add Alternative', 300); await E(`itAlt(0,{item:ITEM_ID['Guava']});IT.alts[0].qty=120`, 200);
await click('.flow__foot .az-btn', 'Save', 400); await setVal(`a${nb}-0-0`, '150');
ok(await E(`ED.draft.feeds[${nb}].items.length===2&&!!ED.draft.feeds[${nb}].items[0].alt&&ED.draft.feeds[${nb}].items[1].alt===ED.draft.feeds[${nb}].items[0].alt`, 0), 'the alternative joins a choice group');
await E(`document.querySelector('.tpill').click()`, 300); ok(await E(`!SHEET&&!!document.querySelector('#pop #selist')`, 0), 'feeding time list under the pill'); await shot('02b-band-list'); await E(`closeMenu()`, 300);
await shot('03-editor-filled');
ok(await click('.flow__foot .az-btn', 'Next', 400) === 'ok', 'next to daily amounts');
ok(await E(`!document.getElementById('edreason')`, 0), 'first base: no reason asked');
ok(await E(`[0,1,2].flatMap(stepErrors).length`, 0) === 0, 'no editor errors: ' + await E(`[0,1,2].flatMap(stepErrors).join('|')`, 0));
ok(await click('.flow__foot .az-btn', 'Create Plan', 500) === 'ok', 'create plan click');
await shot('04-activation');
ok(await click('#ovl .sh .az-btn', 'Save Diet', 800) === 'ok', 'save diet');
ok(await E(`D.plans.some(p=>p.sp===625070&&isBase(p)&&p.feeds.length===2)`, 0), 'blackbuck base created');
ok(await E(`location.hash.startsWith('#/species/625070/species/')`, 0), 'routed to new plan');
await shot('05-created');

/* 2 Adopt for Red-footed Tortoise (Start: Adopt Existing) */
await E(`location.hash='#/species/173836'`, 500);
await click('.col--main .az-btn', 'Create Species Diet', 600);
ok(await click('.cfradio', 'Adopt Existing', 400) === 'ok', 'adopt start');
ok(await E(`document.querySelectorAll('.cfstep').length`, 0) === 2, 'adopt keeps a step strip: Basic Information → Choose Diet (owner, 7 Dec 2026)');
ok(await click('.flow__foot .az-btn', 'Next', 400) === 'ok', 'adopt: next to Choose Diet');
ok(((await E(`document.querySelector('.dsp__sp')?.textContent`, 0)) || '').includes('Aldabra'), 'ranked: same family first, picked at once');
ok(await click('.dsp__sp', 'Aldabra', 400) === 'ok', 'pick aldabra');
ok(await E(`!!document.querySelector('.dsp__r table')&&document.querySelector('.dsp__card .cert1').textContent.length>0`, 0), 'its diet beside the list, with who certified it');
await shot('06-adopt');
ok(await click('.flow__foot .az-btn', 'Create Plan', 500) === 'ok', 'adopt: create plan');
await click('#ovl .sh .az-btn', 'Save Diet', 800);
ok(await E(`D.plans.some(p=>p.sp===173836&&p.shareOf===263)`, 0), 'adopted slot follows 263');

/* 3 New seasonal plan for Coypu, prefilled from the base */
await E(`location.hash='#/species/135332'`, 500);
ok(await click('.spfab', 'New Plan', 600) === 'ok', 'new plan (the floating button)');
ok(await E(`ED.kind`, 0) === 'seasonal', 'default kind seasonal');
await click('.flow__foot .az-btn', 'Next', 400);
await click('.cfcard__h .az-btn', 'Prefill From Base Diet', 400);
ok(await E(`ED.draft.feeds.some(f=>f.items.length)`, 0), 'base bands copied');
await setVal(`a0-0-${await E(QI, 0)}`, '999');   /* a seasonal diet must differ from the base (live DIET_PLAN_SAME_AS_BASE) */
await click('.flow__foot .az-btn', 'Next', 400);
await click('#edreason', '', 400); ok(await E(`!SHEET&&!!document.querySelector('#pop .selac #selq')&&!!document.querySelector('#selist.selist--ac')`, 0), 'reason: the searchable list under the field'); await setVal('selq', 'win'); await click('#selist > button', 'Winter', 400);
ok(await E(`ED.draft.reason`, 0) === 'Winter' && !(await E(`!!document.querySelector('#selist')`, 0)), 'reason picked, list closed');
await shot('07-new-seasonal');
const e3 = await E(`[0,1,2].flatMap(stepErrors).join('|')`, 0); ok(!e3, 'seasonal errors: ' + e3);
await click('.flow__foot .az-btn', 'Create Plan', 500); await click('#ovl .sh .az-btn', 'Save Diet', 800);
ok(await E(`D.plans.some(p=>p.sp===135332&&p.rec&&p.reason==='Winter')`, 0), 'seasonal created');

/* 4 Edit a plan Aparna signed (505) → Next → Why This Change? → Save Changes → when */
await E(`location.hash='#/species/135332/section/196/505'`, 500);
ok(await click('.rec__acts .az-btn', 'Edit', 600) === 'ok', 'edit button');
await setVal(`a0-0-${await E(QI, 0)}`, '175');
await click('.flow__foot .az-btn', 'Next', 500);
ok(await E(`!!document.querySelector('#ovl .sh')&&document.querySelector('#ovl .sh').textContent.includes('Why This Change')`, 0), 'why dialog');
ok(await E(`[...document.querySelectorAll('#ovl .sh .az-btn')].find(b=>b.textContent.includes('Save Changes')).disabled`, 0), 'save changes waits for a reason');
await click('#whyr', '', 400); ok(await E(`!!SHEET.step`, 0), 'reason list swaps into the same sheet'); await click('#ovl .az-option', 'Health', 400);
ok(await E(`ED.why.reason`, 0) === 'Health' && !(await E(`!!SHEET.step`, 0)), 'back to the why step'); await shot('08-why');
await click('#ovl .sh .az-btn', 'Save Changes', 700);
ok(await click('#ovl .sh .az-btn', 'Save Diet', 800) === 'ok', 'activation after why');
ok(await E(`plan(505).ver===3&&plan(505).feeds[0].items[0].qty===175&&!plan(505).verified`, 0), 'version 3 saved, unverified');

/* 5 Verify */
ok(await click('.col__foot .az-btn', 'Mark as Verified', 400) === 'ok', 'verify button');
ok(await E(`plan(505).verified&&!updatePending(plan(505))`, 0), 'verified');

/* 6 Certify 502 (animal scope, no alternatives) */
await E(`location.hash='#/species/135332/animal/215920/502'`, 500);
ok(await click('.col__foot .az-btn', 'Certify as', 500) === 'ok', 'certify button');
ok(await E(`CF.step`, 0) === 'alts', 'alts step');
await shot('09-cert-alts');
await click('#ovl .sh .az-btn', 'Continue', 300);
await click('#ovl .sh .az-checkrow', 'I confirm', 300); await shot('10-cert-confirm');
await click('#ovl .sh .az-btn', 'Certify', 500);
ok(await E(`plan(502).dietitian==='u-aparna'`, 0), 'certified 502');

/* 7 Kitchen confirms 284 */
await asUser('u-suresh');
await E(`location.hash='#/species/134467/section/170/284'`, 500);
ok(await click('.col__foot .az-btn', 'Confirm by Kitchen', 400) === 'ok', 'kitchen button');
await click('.az-confirm .az-btn', 'Confirm', 400);
ok(await E(`plan(284).kitchenBy==='u-suresh'`, 0), 'kitchen confirmed');
ok(await E(`!document.querySelector('.rec__acts .az-btn')`, 0), 'kitchen sees no Edit');

/* 8 Deactivate / reactivate 506 as manager */
await asUser('u-narendra');
await E(`location.hash='#/species/135332/enclosure/15235/506'`, 500);
await E(`askDeactivate(506)`, 400); await click('#dar', '', 400); await click('#ovl .az-option', 'Health', 400); await shot('11-deactivate');
await click('#ovl .sh .az-btn', 'Deactivate', 400);
ok(await E(`!plan(506).active`, 0), 'deactivated');
await E(`askReactivate(506)`, 300); await click('.az-confirm .az-btn', 'Reactivate', 400);
ok(await E(`plan(506).active`, 0), 'reactivated');
await E(`askDeactivate(273)`, 300); ok(await E(`document.querySelector('.az-confirm')?.textContent.includes('base diet')`, 0), 'base blocked'); await E(`closeMenu()`, 200);

/* 9 Add species to Lovebird diet 283 */
await E(`location.hash='#/species/134467/species/283'`, 500);
await E(`S.tab='shared';render()`, 300);
ok(await click('.shbar .az-btn', 'Add Species', 600) === 'ok', 'add species');
ok(await click('.aspick', 'Rose-ringed', 300) === 'ok', 'pick parakeet');
ok(await click('.flow__foot .az-btn', 'Next', 400) === 'ok', 'add species: next');
await shot('12-add-species');
ok(await click('.flow__foot .az-btn', 'Add 1', 500) === 'ok', 'add confirm');
await click('#ovl .sh .az-btn', 'Save Diet', 700);
ok(await E(`D.plans.some(p=>p.sp===177478&&p.shareOf===283)`, 0), 'parakeet follows 283');
ok(await E(`sharedCount(plan(283))`, 0) === 1, 'shared count 1');

/* 10 Replace 341 with the tortoise diet */
await E(`location.hash='#/species/132735/section/164/341'`, 500);
await E(`startReplace(341)`, 500); await click('.dsp__sp', 'Aldabra', 400); await shot('13-replace');
ok(await click('.flow__foot .az-btn', 'Follow', 600) === 'ok', 'replace click (the button at the bottom)');
ok(await E(`!!plan(341).shareOf&&owner(plan(341)).sp===360599`, 0), '341 follows a tortoise diet');

/* 11 Make a copy of 506 into Coypu Pond 6 */
await E(`startCopy(506)`, 400); await E(`MC.scope='enclosure';MC.ref=15229;drawSheet()`, 300); await shot('14-copy');
await click('#ovl .sh .az-btn', 'Continue', 900);
ok(await E(`!!FLOW&&ED.mode==='new'&&ED.kind==='timebound'&&ED.draft.ref===15229`, 0), 'copy opens editor timebound');
await E(`ED.draft.reason='Health'`, 0);   /* live: a copy does not carry the reason */
const e11 = await E(`[0,1,2].flatMap(stepErrors).join('|')`, 0); ok(!e11, 'copy errors: ' + e11);
await E(`edCreate()`, 500); await click('#ovl .sh .az-btn', 'Save Diet', 800);
ok(await E(`D.plans.some(p=>p.scope==='enclosure'&&p.ref===15229&&kindOf(p)==='timebound')`, 0), 'copy created');

/* 12 Super admin: transfer + unlink copy + shared edit + merge */
await asUser('u-deepa');
await E(`location.hash='#/species/195064/species/286'`, 500);
await E(`startTransfer(286)`, 300); ok(await E(`document.querySelector('#ovl .sh').textContent.includes('already has')`, 0), 'transfer names the existing site diet'); await click('#ovl .sh .az-checkrow', 'Deactivate the existing', 300); await click('#ovl .sh .az-checkrow', 'I have reviewed', 300); await shot('15-transfer');
await click('#ovl .sh .az-btn', 'Copy Diet', 600);
ok(await E(`D.plans.some(p=>p.sp===195064&&p.scope==='site'&&p.feeds.length)`, 0), 'transfer copy to site');
await E(`askUnlinkCopy(264001)`, 300); await click('#ovl .sh .az-btn', 'Unlink and Create', 600);
ok(await E(`!plan(264001).active&&D.plans.some(p=>p.sp===132735&&isBase(p)&&!p.shareOf&&p.active)`, 0), 'unlink copy');
await E(`location.hash='#/species/360599/species/263'`, 500);
await E(`startEdit(263)`, 400); ok(await E(`document.querySelector('#ovl .sh')?.textContent.includes('Edit a Shared Diet')`, 0), 'shared edit choice'); await shot('16-shared-edit');
await click('#ovl .sh .az-btn', 'All ', 600); ok(await E(`ED&&ED.forAll===true`, 0), 'edit for all'); await E(`closeFlow()`, 400);
await E(`location.hash='#/dupes'`, 600); await shot('17-dupes');
const pairs = await E(`DU.pairs.length`, 0); ok(pairs > 0, 'duplicate pairs found ' + pairs);
await click('.col__foot .az-btn', 'Merge Into', 300); await click('.az-confirm .az-btn', 'Merge', 600);
ok(await E(`D.events.some(e=>e.type==='replace'&&e.merge)`, 0), 'merged');

/* 13 Import */
await asUser('u-narendra');
await E(`location.hash='#/import'`, 400); await click('.imbtns .az-btn', 'Choose Files', 500); await shot('18-import');
await E(`IM.files[0].missing.forEach(m=>m.done='create');render()`, 300);
await click('.col__foot .az-btn', 'Continue to Preview', 400); await shot('19-import-preview');
await click('.col__foot .az-btn', 'Save Diet', 500);
ok(await E(`document.querySelector('.az-confirm')?.textContent.includes('Already Has')`, 0), 'import conflict (blackbuck has base)');
await click('.az-confirm .az-btn', 'Override', 500);
ok(await E(`IM.files[0].state`, 0) === 'overridden', 'import overridden');
for (let i = 0; i < 4; i++) { await click('.col__foot .az-btn', 'Continue to Preview', 300); await click('.col__foot .az-btn', 'Save Diet', 400); await E(`document.querySelector('.az-confirm .az-btn:last-child')?.click()`, 400); await E(`document.querySelector('.col__foot .az-btn')?.textContent.includes('Skip')&&!document.querySelector('.col__foot .az-btn')?.textContent.includes('Preview')&&IM.cur!=='sum'&&IM.files[IM.cur]&&!IM.files[IM.cur].sp?imSkip(IM.cur):0`, 300); }
await shot('20-import-progress');
ok(await E(`D.plans.some(p=>p.sp===235859&&isBase(p))`, 0), 'koi imported');

/* 14 Changes detail with diff, dashboard drill-downs */
await E(`location.hash='#/changes'`, 400);
const evid = await E(`D.events.filter(e=>e.type==='edit').sort((a,b)=>b.at.localeCompare(a.at))[0].id`, 0);
await E(`location.hash='#/changes/${evid}'`, 500); ok(await E(`!!document.querySelector('.col--main .tbl')`, 0), 'change diff table'); await shot('21-change-diff');
/* the old Diet Dashboard page is the Dashboard now (owner, 3 Dec 2026) */
await E(`location.hash='#/dash'`, 500); ok(await E(`location.hash==='#/overview'&&!!document.querySelector('.ov')`, 0), 'old #/dash opens the Diet Dashboard'); await shot('22-dash');
await click('.ovtile', 'Species with a Diet', 500); ok(await E(`location.hash==='#/species'&&S.spHas==='with'`, 0), 'Species with a Diet opens the species list'); await shot('23-dash-species');
await E(`location.hash='#/diets'`, 500); await shot('25-directory');
await E(`location.hash='#/species/150254/species/310'`, 500); await shot('26-cassowary-sex');
await E(`S.tab='nutrition';render()`, 300); await shot('27-nutrition');
await E(`S.tab='history';render()`, 300); await shot('28-history');
await E(`location.hash='#/species/360599/species/263'`, 400); await E(`S.tab='items';render()`, 300); await shot('29-age-bands');
await E(`location.hash='#/species/150254/history'`, 500); await shot('30-species-history');
await E(`openPdf(310)`, 500); await shot('31-pdf'); await E(`closeFlow()`, 300);
console.log(`\n${frame}: ${pass} passed, ${fail} failed`); if (fails.length) console.log(fails.join('\n'));
console.log('console errors:', b.errors.length ? b.errors.slice(0, 8) : 'none');
await b.close();
