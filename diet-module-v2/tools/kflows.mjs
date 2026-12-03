// Kitchen flows: roles, Packing (stations, packages, labels, printer, recalculation, calculations), Packaging list (8 tabs, calculate,
// forecast, wastage), Prep Sheet, Kitchen Dashboard
import { launch } from './cdp.mjs';
const frame = process.argv[2] || 'landscape';
const b = await launch({ width: frame === 'portrait' ? 900 : 1260, height: frame === 'portrait' ? 1300 : 960 });
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; if (process.env.V) console.log('ok', m); } else { fail++; console.log('FAIL', m); } };
const E = (x, w = 350) => b.eval(x, w);
await b.go(`http://127.0.0.1:8790/index.html?f=${frame}&pl=${process.env.PL || 'b'}&as=admin#/kitchen`, 1500); await E(`localStorage.clear();location.reload()`, 2200);
/* roles: the Super Admin sees the four; the Kitchen Operator sees Packing and Prep Sheet; a Dietitian sees none */
ok(await E(`KPAGES.filter(p=>p[3]()).length`, 0) === 4, 'super admin: 4 kitchen pages');
await E(`setUser('u-suresh')`, 400); ok(await E(`KPAGES.filter(p=>p[3]()).map(p=>p[1]).join()`, 0) === 'Packing,Prep Sheet', 'kitchen operator: Packing, Prep Sheet');
await E(`setUser('u-aparna');go('#/kitchen')`, 500); ok(await E(`document.body.innerText.includes('The Kitchen pages are for the kitchen team')`, 0), 'dietitian: kitchen team only');
await E(`setUser('u-deepa');location.hash='#/kitchen/packing'`, 600);
/* Packing Stations */
ok(await E(`document.querySelectorAll('.col--list .kstation').length`, 0) === 4, 'central kitchen: 4 stations');
ok(await E(`/no assigned station/.test(document.querySelector('.col--list').innerText)`, 0), 'unassigned banner');
await E(`S.kKitchen=2;render()`, 300); ok(await E(`/Diets have changed/.test(document.querySelector('.col--list').innerText)`, 0), 'tropical: diets changed banner');
await E(`location.hash='#/kitchen/packing/s/6'`, 600);
const n0 = await E(`document.querySelectorAll('.kpkg').length`, 0); ok(n0 > 5, 'station packages listed ' + n0);
ok(!(await E(`/Unresolved diet changes/.test(document.querySelector('.col--main').innerText)`, 0)), 'no attention line where nothing changed');
const chSt = await E(`kPkg(kChanges(2,TODAY)[0].affected[0]).stationId`, 0); await E(`location.hash='#/kitchen/packing/s/${chSt}'`, 600);
ok(await E(`/Unresolved diet changes/.test(document.querySelector('.col--main').innerText)`, 0), 'attention line on the station with changes');
await E(`location.hash='#/kitchen/packing/s/6'`, 600);
/* the spacing round: search + filter on one row; the Filter screen (rail, tick boxes, Clear / Apply); filters in use as chips */
ok(await E(`document.querySelectorAll('.col--main .kpkbar .az-searchrow .az-filterbtn').length`, 0) === 1, 'packages: search + filter button on one row');
ok(await E(`document.querySelectorAll('.col--main .kpkbar .chiprow').length`, 0) === 1, 'packages: status and times in one chip row');
await E(`document.querySelector('.col--main .kpkbar .az-filterbtn').click()`, 500);
ok(await E(`!!document.querySelector('#ovl .fscr') && document.querySelectorAll('#ovl .fscr__cat').length === 5`, 0), 'filter screen: 5 categories');
const nAll = await E(`document.querySelectorAll('.kpkg').length`, 0);
await E(`document.querySelector('#ovl .fscr__cat:nth-child(5)').click()`, 300); await E(`document.querySelectorAll('#ovl .fscr .az-option')[0].click()`, 300);
ok(await E(`document.querySelector('#ovl .fscr__cat:nth-child(5) b')?.textContent`, 0) === '1', 'filter screen: tick count on the rail');
await E(`[...document.querySelectorAll('#ovl .fscr__f .az-btn')].find(x=>x.textContent.includes('Apply')).click()`, 500);
ok(!(await E(`!!document.querySelector('#ovl .fscr')`, 0)), 'filter screen: Apply closes it');
ok(await E(`document.querySelectorAll('.col--main .kpkbar .az-fchip').length`, 0) === 1 && await E(`document.querySelector('.col--main .az-filterbtn span:not(.az-i)')?.textContent`, 0) === '1', 'filter chip + count on the button');
ok(await E(`[...document.querySelectorAll('.kpkg')].every(r=>r.innerText.includes('Label not printed'))`, 0), 'label filter: not printed only');
await E(`document.querySelector('.col--main .kpkbar .az-fchip').click()`, 400); ok(await E(`document.querySelectorAll('.kpkg').length`, 0) === nAll, 'chip close: filter off');
await E(`kFilterScreen(6)`, 300); await E(`document.querySelectorAll('#ovl .fscr .az-option')[0].click()`, 200); await E(`[...document.querySelectorAll('#ovl .fscr__f .az-btn')].find(x=>x.textContent.includes('Clear')).click()`, 200);
ok(await E(`document.querySelectorAll('#ovl .fscr .az-option[aria-checked="true"]').length`, 0) === 0, 'Clear Filters unticks'); await E(`closeSheet()`, 300);
await E(`kTypeFilter()`, 400); ok(await E(`!!document.querySelector('#ovl .az-fby')`, 0), 'station type: Filter by popup'); await E(`document.querySelectorAll('#ovl .az-fby__o')[1].click()`, 400);
ok(await E(`document.querySelectorAll('.col--list .az-fchip').length`, 0) === 1, 'station type chip'); await E(`S.kType='all';render()`, 300);
await E(`S.kpStatus='PACKED';render()`, 300); ok(await E(`[...document.querySelectorAll('.kpkg')].every(r=>r.innerText.includes('Packed'))`, 0), 'status filter: packed only');
await E(`S.kpStatus='all';S.kpGroup='diet';render()`, 300); ok(await E(`document.querySelectorAll('.kgrp').length`, 0) > 0, 'group by diet');
await E(`S.kpGroup='item';S.kpFeed=[...document.querySelectorAll('.col--main .chiprow .az-chip')].some(c=>c.textContent.includes('7:00 AM'))?'07:00':'all';render()`, 300);
ok(await E(`[...document.querySelectorAll('.kpk .mt__band')].length`, 0) === 1, 'feeding time filter');
await E(`S.kpFeed='all';render()`, 300);
/* label preview, print one, the "Did the labels print?" answer */
await E(`document.querySelector('.kpkg .kact .az-iconbtn').click()`, 500); ok(await E(`!!document.querySelector('#ovl .klabel')`, 0), 'label preview');
await E(`document.querySelectorAll('#ovl .klabelnav .az-iconbtn')[1].click()`, 300); ok(await E(`/2 of/.test(document.querySelector('#ovl .klabelnav').innerText)`, 0), 'step to the next label');
await E(`closeSheet()`, 300);
const before = await E(`kDay(2,TODAY).packages.filter(p=>p.stationId===6&&p.labels>0).length`, 0);
await E(`S.kpPrint='not';render()`, 300); await E(`document.querySelector('.kprint > .az-btn').click()`, 500);
ok(await E(`!!document.querySelector('#pop .az-confirm')`, 0), 'print: asks first');
await E(`[...document.querySelectorAll('#pop .az-btn')].find(x=>x.textContent.includes('Print labels')).click()`, 500);
ok(await E(`SHEET&&SHEET.locked&&/Did the labels print/.test(document.querySelector('#ovl').innerText)`, 0), 'did the labels print: answer required');
await E(`document.querySelector('#ovl .scrim').click()`, 200); ok(await E(`!!SHEET`, 0), 'the dim does not close it');
await E(`[...document.querySelectorAll('#ovl .az-btn')].find(x=>x.textContent.includes('Confirm printed')).click()`, 500);
ok(await E(`kDay(2,TODAY).packages.filter(p=>p.stationId===6&&p.labels>0).length`, 0) > before, 'labels marked printed');
/* printer settings */
await E(`kPrinter()`, 400); await E(`[...document.querySelectorAll('#ovl .az-option')].find(x=>x.textContent.includes('Epson')).click()`, 300);
ok(await E(`!!document.getElementById('kpip')`, 0), 'ePOS asks for the printer address');
await E(`[...document.querySelectorAll('#ovl .az-btn')].find(x=>x.textContent.includes('Save settings')).click()`, 400); ok(await E(`D.k.printer.method==='EPOS'`, 0), 'printer settings saved');
/* recalculation review: approve the changed diet; protected packages stay */
await E(`kReview(TODAY)`, 500); ok(await E(`/Year Round Marmoset Diet/.test(document.querySelector('#ovl').innerText)&&/protected package/.test(document.querySelector('#ovl').innerText)`, 0), 'review lists the changed diet and protected packages');
await E(`[...document.querySelectorAll('#ovl .az-btn')].find(x=>x.textContent.includes('Approve')).click()`, 2200);
ok(await E(`kDay(2,TODAY).results.some(r=>r.outcome==='RETAINED')&&kDay(2,TODAY).status==='READY'`, 0), 'recalculated: protected retained');
/* Packing Calculations: calculate a later date */
const later = await E(`addDays(TODAY,3)`, 0);
await E(`location.hash='#/kitchen/packing/calc/${later}'`, 600); ok(await E(`/Not calculated/.test(document.querySelector('.col--main').innerText)`, 0), 'later date not calculated');
await E(`[...document.querySelectorAll('.col--main .col__foot .az-btn')].find(x=>x.textContent.includes('Calculate')).click()`, 400);
ok(await E(`kDay(2,'${later}').status==='CALCULATING'`, 0), 'calculating');
await b.sleep(1700); ok(await E(`kDay(2,'${later}').status==='READY'&&kDay(2,'${later}').packages.length>0`, 0), 'calculated with packages');
await E(`S.kcOut='UPDATED';render()`, 300); ok(await E(`document.querySelectorAll('.col--main .kcard').length`, 0) > 0, 'results by outcome');
await E(`S.kcTab='changed';location.hash='#/kitchen/packing/calc/'+TODAY`, 500); ok(await E(`document.querySelector('.col--main').innerText.length>50`, 0), 'changed diets tab');
/* Packaging list */
await E(`location.hash='#/kitchen/packaging';S.kgSite=57;S.kgSec='190';S.kgArea='all';render()`, 600);
for (const t of ['diet', 'species', 'ingredients', 'enclosures', 'pieces']) { await E(`S.kgTab='${t}';render()`, 250); ok(await E(`document.querySelector('.col--main .rec__pad').innerText.length>20`, 0), 'packaging tab ' + t); }
await E(`S.kgTab='packaging';render()`, 300); await E(`[...document.querySelectorAll('.col--main .az-btn')].find(x=>x.textContent.includes('Calculate packaging list')).click()`, 600);
ok(await E(`document.querySelectorAll('.col--main .kgsec').length`, 0) > 0, 'packaging list calculated');
await E(`S.kgTab='forecast';render()`, 300); await E(`[...document.querySelectorAll('.col--main .az-btn')].find(x=>x.textContent.includes('Calculate forecast')).click()`, 600);
ok(await E(`document.querySelectorAll('.col--main .tbl tbody tr').length`, 0) > 0, 'forecast calculated');
await E(`S.kgTab='wastage';S.kgWs='record';render()`, 300); await E(`[...document.querySelectorAll('.col--main .az-btn')].find(x=>x.textContent.includes('Load day')).click()`, 500);
await E(`(()=>{const i=document.querySelector('.kws input[type=number]');i.value='20';i.dispatchEvent(new Event('input',{bubbles:true}))})()`, 200);
await E(`[...document.querySelectorAll('.col--main .az-btn')].find(x=>x.textContent.includes('Save wastage')).click()`, 400); ok(await E(`D.k.wastage.length`, 0) > 0, 'wastage saved');
await E(`S.kgWs='report';render()`, 300); ok(await E(`/%/.test(document.querySelector('.col--main').innerText)`, 0), 'wastage report shows a share');
/* Prep Sheet */
await E(`location.hash='#/kitchen/prep'`, 600); const pr = await E(`document.querySelectorAll('.col--main tbody tr').length`, 0); ok(pr > 0, 'prep sheet rows ' + pr);
await E(`S.prSort='amount';S.prDir=1;render()`, 300); ok(await E(`(()=>{const v=[...document.querySelectorAll('.col--main tbody tr td:last-child')].map(t=>parseFloat(t.textContent));return v[0]>=v[v.length-1]})()`, 0), 'sorted by amount');
await E(`S.prRange='tomorrow';render()`, 300); ok(await E(`/Wed|Thu|Fri|Sat|Sun|Mon|Tue/.test(document.querySelector('.col--main .khead').innerText)`, 0), 'tomorrow');
/* Kitchen Dashboard */
await E(`location.hash='#/kitchen/dashboard'`, 600); ok(await E(`/Uncertified/.test(document.querySelector('.col--list .ksum').innerText)`, 0), 'diet dashboard tiles');
await E(`S.kdSite='29';render()`, 300); ok(await E(`/Green Valley Zoo/.test(document.querySelector('.col--main .khead').innerText)`, 0), 'by site');
await E(`S.kdTab='overview';render()`, 300); ok(await E(`/Products/.test(document.querySelector('.col--list').innerText)`, 0), 'overview tab');
/* the Home's Kitchen card lands here */
await E(`go('#/home')`, 600); await E(`window.postMessage({antzOpen:'kitchen'},'*')`, 600); ok(await E(`location.hash.startsWith('#/kitchen')`, 0), 'home → kitchen');
console.log(`\n${frame} kitchen: ${pass} passed, ${fail} failed`); console.log('console errors:', b.errors.length ? b.errors.slice(0, 6) : 'none');
await b.close();
