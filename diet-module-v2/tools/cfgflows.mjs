// Diet configuration, end to end, against live's rules (DietPlanEditorDrawer; spec of 2 Dec 2026).
// node tools/cfgflows.mjs [landscape|portrait]   (PL=a|b|c for portrait layouts). Screens go to $QA_OUT/shots/c-<frame>-*.png
import { launch } from './cdp.mjs';
const SP = (process.env.QA_OUT || '/tmp/diet-v2-qa');
const frame = process.argv[2] || 'landscape';
const b = await launch({ width: frame === 'portrait' ? 900 : 1260, height: frame === 'portrait' ? 1300 : 960 });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; if (process.env.V) console.log('ok', m); } else { fail++; console.log('FAIL', m); } };
const E = (x, w = 300) => b.eval(x, w);
const click = (sel, txt = '', w = 300) => E(`(()=>{const el=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.textContent.includes(${JSON.stringify(txt)})&&!e.disabled);if(!el)return 'none';el.click();return 'ok'})()`, w);
const setVal = (id, v) => E(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(!e)return 'none';e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));return 'ok'})()`);
const shot = async n => { const r = await E(`(()=>{const d=document.querySelector('.device').getBoundingClientRect();return {x:d.x,y:d.y,w:d.width,h:d.height}})()`, 0); await b.shot(`${SP}/shots/c-${frame}-${n}.png`, { x: r.x, y: r.y, width: r.w, height: r.h }); };
const close = () => E(`IT=null;SHEET=null;drawSheet();ED=null;FLOW=null;drawFlow();closeMenu()`, 300);
await b.go(`http://127.0.0.1:8790/index.html?f=${frame}&pl=${process.env.PL || 'b'}&as=admin`, 1200);
await E(`localStorage.clear();location.reload()`, 1600);
await E(`setUser('u-deepa')`, 300);

/* 1 · the kinds offered (live sheetKindOptions) */
await E(`startNew(135332,'species',null)`, 500);
ok(await E(`[...document.querySelectorAll('.cfprow[data-k="cfp-when"] .cfradio')].map(b=>b.lastChild.textContent).join('|')+'/'+ED.kind`, 0) === 'Year-Round|Seasonal|Time-Bound/seasonal', 'When: Year-Round · Seasonal · Time-Bound, Seasonal proposed (species has a base) (E, 7 Dec 2026)');
ok(await E(`edTitle()`, 0) === 'New Seasonal Maintenance Diet', 'title follows the When and the kind: New Seasonal Maintenance Diet');
await click('.cfradio', 'Time-Bound'); ok(await E(`edTitle()`, 0) === 'New Time-Bound Maintenance Diet' && await E(`ED.draft.from===TODAY&&ED.draft.to===addDays(TODAY,30)`, 0), 'time-bound proposes today → +30 days');
await close();
await E(`startNew(134467,'enclosure',14973)`, 500);
ok(await E(`ED.kind`, 0) === 'base' && await E(`![...document.querySelectorAll('.cfprow__l')].some(l=>l.textContent==='Animals')`, 0), 'place with no year-round: Year-Round proposed; no Animals question below species-wide');
ok(await E(`edTitle()`, 0) === 'New Enclosure-Wide Maintenance Diet', 'title: New Enclosure-Wide Maintenance Diet');
await close();
await E(`startNew(625070,'site',29)`, 500);
ok(await E(`ED.mode`, 0) === 'base' && await E(`edTitle()`, 0) === 'New Base Maintenance Diet', 'no base yet: any New goes to the species base (base first)');
await close();

/* 2 · Basic Information: seasonal overlap shows live; the age group checks */
await E(`startNew(360599,'species',null)`, 500);
await E(`ED.draft.from='12-15';ED.draft.to='01-31';drawFlow()`, 300);
ok((await E(`document.querySelector('.cfprops .cferr')?.textContent||''`, 0)).includes('Dates overlap with Winter Tortoise Diet'), 'seasonal overlap warns live, by name');
ok(await E(`stepErrors(0)[0]`, 0) === 'Dates overlap with Winter Tortoise Diet.', 'Next stops on the overlap');
await click('.cfradio', 'Age Group');
ok(await E(`!!document.getElementById('edtf')&&ED.draft.target.unit==='months'`, 0), 'age group: From / To, Months by default');
await setVal('edtf', '0'); ok((await E(`document.querySelector('.cfprops .cferr')?.textContent||''`, 0)).includes('An age group from 0 with no end covers every animal'), '0 with no end is refused');
await setVal('edtt', '6'); ok(!(await E(`stepErrors(0).length`, 0)), 'age 0 – 6 months is fine');
await shot('01-age-group');
await close();

/* 3 · Daily amounts: By Sex columns, blank Female = the Daily amount; the Daily amount is required */
await E(`startBase(625070)`, 500);
await E(`edNext()`, 300);   /* E: Basic Information has no Daily Amounts; By Sex is picked in the Daily Amounts step */
await E(`openAdd(0,'item')`, 300); await click('#ovl .az-option', 'Maize', 300); await click('#ovl .az-btn', 'Next', 300); await click('#ovl .az-btn', 'Add 1 Item', 500);
await E(`edNext()`, 300); await click('.cfhseg button', 'By Sex', 300);
ok(await E(`[...document.querySelectorAll('.cft th.c-amt')].map(t=>t.textContent).join('|')`, 0) === 'Female|Male|Unknown Sex', 'By Sex (in Daily Amounts): Female · Male · Unknown Sex');
await setVal('a0-0-1', '400');
ok(await E(`stepErrors(2)[0]`, 0) === 'Band 1 · Item 1 (Maize): qty must be > 0', 'the Daily amount (Unknown Sex) is required');
await setVal('a0-0-2', '500'); ok(!(await E(`stepErrors(2).length`, 0)), 'with the Daily amount set, no problem');
ok(await E(`cleanDraft(ED.draft).feeds[0].items[0].qf===null&&cleanDraft(ED.draft).feeds[0].items[0].qm===400`, 0), 'blank Female saves as blank (= the Daily amount)');
await shot('02-by-sex');
/* switching mode with values asks first and clears them */
await E(`edQmode('age')`, 300); ok(await E(`!!document.querySelector('.az-confirm')&&document.querySelector('.az-confirm').textContent.includes('Switch Quantity Mode?')`, 0), 'switching mode with values asks first');
await click('.az-confirm .az-btn', 'Switch', 300); ok(await E(`ED.draft.qmode==='age'&&ED.draft.bands.length===3&&ED.draft.feeds[0].items[0].qm==null`, 0), 'switch clears the sex amounts and seeds 0-1, 1-5, 5+');
await E(`ED.draft.bands[1].from=2;drawFlow()`, 200); ok(await E(`bandsError(ED.draft)`, 0) === 'Bands must be contiguous — no gaps or overlaps.', 'bands must touch');
await E(`ED.draft.bands[1].from=1;ED.draft.bands[2].to=9;drawFlow()`, 200); ok(await E(`bandsError(ED.draft)`, 0) === 'Exactly one band (the highest) must be open-ended (leave its “To” blank).', 'the highest band is open');
await close();

/* 4 · Feeding times: bands, the duplicate check, delete band, copy band */
await E(`startBase(625070)`, 500); await E(`edNext()`, 300);
ok(await E(`bandText(ED.draft.feeds[0])`, 0) === 'Any Time', 'a new plan starts on one Any Time band');
await E(`edAddBand()`, 300); ok(await E(`bandText(ED.draft.feeds[1])`, 0) === 'Ad Libitum', 'a new band takes a free time');
await E(`document.querySelectorAll('.tpill')[1].click()`, 300); ok(await E(`[...document.querySelectorAll('#selist > button')].find(o=>o.textContent.includes('Any Time')).disabled`, 0), 'a time already used can\'t be picked again'); await E(`closeMenu()`, 300);
await E(`ED.draft.feeds[1].adlib=false;ED.draft.feeds[1].band=null`, 0); ok(await E(`contentErrors(ED.draft).some(e=>e.startsWith('Band 2 (Any Time) is already used.'))`, 0), 'the duplicate band check (live wording)');
await E(`edDeleteBand(1)`, 200); await E(`edDeleteBand(0)`, 200); ok(await E(`ED.draft.feeds.length===1&&!ED.draft.feeds[0].items.length`, 0), 'the last band empties, never goes');
await E(`openAdd(0,'item')`, 300); await click('#ovl .az-option', 'Apple', 300); await click('#ovl .az-btn', 'Next', 300); await click('#ovl .az-btn', 'Add 1 Item', 400); await setVal('a0-0-0', '50');
await E(`edCopyBand(0)`, 300); ok(await E(`ED.draft.feeds.length===2&&ED.draft.feeds[1].items[0].item===ITEM_ID['Apple']&&bandKey(ED.draft.feeds[1])!==bandKey(ED.draft.feeds[0])`, 0), 'Copy Band duplicates the items on a free time');
await E(`bandMenu({stopPropagation(){},currentTarget:document.querySelector('.cfband__h .az-iconbtn')},0)`, 300);
ok((await E(`[...document.querySelectorAll('.az-menu a')].map(a=>[...a.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()).join('|')`, 0)).includes('Band Note|Copy Band|Delete Band'), 'band ⋮: Band Note · Copy Band · Delete Band'); await E(`closeMenu()`, 100);
/* the unit converts the amounts */
await E(`edUnit(0,0,'kg')`, 300); ok(await E(`ED.draft.feeds[0].items[0].unit==='kg'&&ED.draft.feeds[0].items[0].qty===0.05`, 0), 'g → kg converts 50 g to 0.05 kg');
/* removing a line: no confirm */
await E(`edRemoveLine(1,0)`, 300); ok(await E(`!ED.draft.feeds[1].items.length`, 0), 'remove line: no confirm');
await close();

/* 5 · the item sheet: feeding days, alternatives, its checks, discard */
await E(`startBase(625070)`, 500); await E(`edNext()`, 300);
await E(`openAdd(0,'item')`, 300); ok(await E(`IT.multi&&!IT.screen&&document.querySelector('#ovl .sh__title').textContent.includes('Add Items')&&!document.querySelector('#ovl .sh__grp')`, 0), 'adding is the food list alone, with no group labels');
ok(await E(`(()=>{const h=document.querySelector('#ovl .sh').offsetHeight;IT.cat='Live Feed';drawSheet();const h2=document.querySelector('#ovl .sh').offsetHeight;IT.cat='all';drawSheet();return Math.abs(h-h2)<2})()`, 0), 'the chooser keeps its height when the category changes');
await click('#ovl .az-option', 'Papaya', 300); await click('#ovl .az-option', 'Banana', 300);
ok(await E(`IT.sel.length===2`, 0), 'two foods ticked'); await click('#ovl .az-btn', 'Next', 300); await click('#ovl .az-btn', 'Add 2 Items', 500);
ok(await E(`ED.draft.feeds[0].items.length===2&&!SHEET&&!IT`, 0), 'Add 2 Items puts both in the band, no full page'); await E(`edRemoveLine(0,1);openLine(0,0)`, 400);
await E(`IT.line.days=127;drawFlow()`, 200); for (const d of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']) await E(`[...document.querySelectorAll('.cfg--item .fdays__day')].find(b=>b.textContent==='${d}').click()`, 150);
ok(await E(`IT.line.days===96&&!document.querySelector('.cfg--item .cflinks')`, 0), 'day tiles: Mon–Fri off leaves Sat, Sun (no quick links)');
await E(`IT.line.days=0;drawFlow()`, 200); await click('.flow__foot .az-btn', 'Save', 300);
ok(await E(`IT&&IT.err`, 0) === 'Pick at least one day for this item.', 'a food needs a day');
await E(`itCad('every')`, 300); ok(await E(`IT.line.cad.kind==='every'&&IT.line.cad.n===3&&!!document.getElementById('itn')`, 0), 'Every Few Days: every 3 days from today');
await E(`itCad('monthly')`, 300); await E(`IT.line.cad.day=-1;drawFlow()`, 200);
await click('.cfaddbtn', 'Add Alternative', 300); await E(`itAlt(0,{item:ITEM_ID['Papaya']});IT.alts[0].qty=10`, 0);
await click('.flow__foot .az-btn', 'Save', 300); ok(await E(`IT.err`, 0) === 'The main selection cannot also be its own alternative.', 'an alternative can\'t be the food itself');
await E(`itAlt(0,{item:ITEM_ID['Guava']});IT.alts[0].qty=0`, 0); await click('.flow__foot .az-btn', 'Save', 300);
ok(await E(`IT.err`, 0) === 'Enter a quantity greater than zero for each alternative.', 'an alternative needs a quantity');
await E(`IT.alts[0].qty=12;drawFlow()`, 200); await shot('03-item-sheet'); await click('.flow__foot .az-btn', 'Save', 500);
ok(await E(`ED.draft.feeds[0].items.length===2&&ED.draft.feeds[0].items[1].cad.day===-1&&daysText(ED.draft.feeds[0].items[0])==='Last day of month'`, 0), 'saved: Papaya on the last day of the month, or Guava');
await E(`openLine(0,0)`, 300); await E(`IT.line.note='Ripe only';drawFlow()`, 100);
await E(`itClose()`, 300); ok(await E(`!!document.querySelector('.az-confirm')&&document.querySelector('.az-confirm').textContent.includes('Discard the Changes to This Item?')`, 0), 'closing with changes asks to discard');
await click('.az-confirm .az-btn', 'Discard', 300); ok(await E(`!IT&&!ED.draft.feeds[0].items[0].note`, 0), 'discarded');
await close();

/* 6 · Daily Amounts step, the reason, Create Plan, activation limits */
await E(`location.hash='#/species/135332'`, 400);
await E(`startNew(135332,'species',null,{kind:'timebound'})`, 500); await E(`edNext()`, 300);
await E(`edPrefillBase()`, 300); await E(`edNext()`, 300);
ok(await E(`!!document.getElementById('edreason')`, 0), 'a dated diet asks Why This Change?');
ok(await E(`document.querySelector('.flow__foot .az-btn:last-child').disabled`, 0), 'Create Plan waits for the reason');
await E(`ED.draft.reason='Health';drawFlow()`, 200); await E(`edCreate()`, 400);
ok((await E(`ED.err`, 0)).startsWith('This diet has the same items and quantities as the base diet'), 'a dated diet must differ from the base');
await setVal(`a0-0-${await E(`amtCols(ED.draft).findIndex(c=>c.set==='qty')`, 0)}`, '777'); await E(`edCreate()`, 400);
ok(await E(`!!document.querySelector('#ovl .sh')&&document.querySelector('#ovl .sh').textContent.includes('When Should This Diet Take Effect?')`, 0), 'activation sheet');
await E(`ACT.pick='pick';ACT.date=addDays(TODAY,40);drawSheet()`, 200);
ok(await E(`document.querySelector('#ovl .sh').textContent.includes('Activation cannot be after this diet’s end date.')`, 0), 'a time-bound diet can\'t start after it ends');
await E(`ACT.pick='tomorrow';ACT.date=addDays(TODAY,1);drawSheet()`, 200); await shot('04-activation');
await click('#ovl .sh .az-btn', 'Save Diet', 800);
const tb = await E(`(D.plans.filter(p=>p.sp===135332&&kindOf(p)==='timebound').sort((a,b)=>b.id-a.id)[0]||{}).id`, 0);
ok(await E(`plan(${tb}).activation===addDays(TODAY,1)&&!plan(${tb}).name.includes('undefined')`, 0), 'created, taking effect tomorrow');
ok(await E(`!inForce(plan(${tb}))&&inForce(plan(${tb}),addDays(TODAY,1))`, 0), 'not in force before its activation day');

/* 7 · Edit: every edit needs a reason (the base too); a later activation waits as a scheduled revision */
await E(`location.hash='#/species/135332/species/'+livePlansOf(135332).find(isBase).id`, 400);
const bid = await E(`livePlansOf(135332).find(isBase).id`, 0);
await E(`startEdit(${bid},true)`, 500);
ok(await E(`edTitle()`, 0) === 'Edit Base Maintenance Diet' && await E(`!document.querySelector('.cfstep')`, 0), 'edit is one page, no steps');
ok(await E(`!document.getElementById('mdfrom')&&!document.getElementById('edfrom')`, 0), 'the base has no dates');
const before = await E(`owner(plan(${bid})).feeds[0].items[0].qty`, 0);
await setVal(`a0-0-${await E(`amtCols(ED.draft).findIndex(c=>c.set==='qty')`, 0)}`, '321');
await click('.flow__foot .az-btn', 'Next', 400);
ok(await E(`[...document.querySelectorAll('#ovl .sh .az-btn')].find(b=>b.textContent.includes('Save Changes')).disabled`, 0), 'editing the base needs a reason too');
await E(`ED.why.reason='Seasonal Change';drawSheet()`, 200); await click('#ovl .sh .az-btn', 'Save Changes', 600);
await E(`ACT.pick='tomorrow';ACT.date=addDays(TODAY,1);drawSheet()`, 200); await click('#ovl .sh .az-btn', 'Save Diet', 800);
ok(await E(`owner(plan(${bid})).feeds[0].items[0].qty===${before}&&owner(plan(${bid})).next&&owner(plan(${bid})).next.at===addDays(TODAY,1)`, 0), 'tomorrow: today\'s diet unchanged, the revision waits');
ok(await E(`contentOn(owner(plan(${bid})),addDays(TODAY,1)).feeds[0].items[0].qty===321`, 0), 'from tomorrow the kitchen gets the new amounts');
ok(await E(`D.events.some(e=>e.type==='edit'&&e.plan===owner(plan(${bid})).id&&e.from===addDays(TODAY,1))`, 0), 'History records when it takes effect');
await E(`startEdit(${bid},true)`, 500); ok(await E(`ED.draft.feeds[0].items[0].qty===321`, 0), 'a new edit starts from the scheduled revision'); await close();

/* 8 · Delete Override on a place diet; Restore Version brings the amounts mode back */
await E(`location.hash='#/species/135332/section/196/505'`, 400);
await E(`startEdit(505,true)`, 500); ok(await E(`!!document.querySelector('.flow__foot .az-btn--danger')`, 0), 'a place diet offers Delete Override');
await click('.flow__foot .az-btn', 'Delete Override', 400); ok(await E(`!!document.querySelector('#ovl .sh')&&document.querySelector('#ovl .sh').textContent.includes('Deactivate This Diet?')`, 0), 'Delete Override opens Deactivate');
await E(`DA.reason='Other';drawSheet()`, 200); await click('#ovl .sh .az-btn', 'Deactivate', 600);
ok(await E(`!plan(505).active&&!FLOW`, 0), 'deactivated, the editor closed');
await E(`(()=>{const p=owner(plan(263));savePlan(p,{...clone(p),qmode:'standard',bands:[],bandUnit:null,reason:'Other'},{});restoreVersion(p,p.ver-1,'Other');})()`, 200);
ok(await E(`owner(plan(263)).qmode==='age'&&owner(plan(263)).bands.length===3`, 0), 'Restore Version brings back By Age and its bands');

/* 9 · Prefill From Diet: species → its diets with a preview → Copy This Diet */
await E(`startNew(195022,'species',null,{kind:'seasonal'})`, 500); await E(`edNext()`, 300);
await E(`prefillPicker()`, 300); ok((await E(`document.querySelector('#ovl .sh__title').textContent`, 0)).includes('Copy Another Diet'), 'Copy Another Diet');
await click('#ovl .dsp__sp', 'Fischer', 400); ok(await E(`!SHEET.step&&!!document.querySelector('#ovl .dsp__r table')`, 0), 'the species\' diet previewed beside the list, one screen');
ok(await E(`[...document.querySelectorAll('#ovl .dsp__card .cert1')].some(c=>c.textContent.includes('Certified by'))`, 0), 'the diet says who certified it');
await shot('05-prefill');
await click('#ovl .az-btn', 'Copy This Diet', 500); ok(await E(`ED.draft.feeds.some(f=>f.items.some(l=>l.item===ITEM_ID['Sunflower Seeds']))&&!SHEET`, 0), 'copied the lovebird\'s foods');
await close();

/* 10 · Add a Species: overwriting a diet others follow leaves them on it; a diet someone else signed is never overwritten */
await E(`setUser('u-deepa');location.hash='#/species/134467/species/283'`, 400);
await E(`startAddSpecies(283);AS.pick=[360599];AS.step=2;drawFlow()`, 400);
ok((await E(`document.querySelector('.flow__foot .az-btn:last-child').textContent`, 0)).includes('Overwrite 1'), 'the button counts as live: Overwrite 1');
await E(`asGo()`, 300); await click('#ovl .sh .az-btn', 'Save Diet', 700);
ok(await E(`owner(plan(263)).id===283&&owner(plan(264001)).feeds.length>0&&owner(plan(264001)).id!==283`, 0), 'the tortoise moves; the iguanas keep their diet');
await E(`setUser('u-aparna');startAddSpecies(283);AS.pick=[161818];AS.step=2;drawFlow()`, 400);
ok(await E(`[...document.querySelectorAll('.asw button')].find(b=>b.textContent==='Overwrite').disabled&&document.querySelector('.flow__foot .az-btn:last-child').disabled`, 0), 'a diet Amruth signed can\'t be overwritten by Aparna');
await shot('06-add-species'); await close();

/* 11 · the floating New Plan button: species-wide at once; at a section, choose the section first */
await E(`setUser('u-aparna');location.hash='#/species/150254/section';S.pane='main';render()`, 600);
ok(await E(`!!document.querySelector('.spfab')&&!document.querySelector('.addrow')`, 0), 'one floating New Plan, no New Plan link per place');
await click('.spfab', 'New Plan', 500); ok(await E(`document.querySelector('#ovl .sh__title').textContent.includes('Choose a Section')`, 0), 'at a section: Choose a Section');
await click('#ovl .az-option', 'Chick Pens', 600); ok(await E(`!!FLOW&&ED.draft.scope==='section'&&placeName('section',ED.draft.ref)==='Chick Pens'`, 0), 'the new plan is for Chick Pens');
await close();
await E(`setUser('u-suresh');location.hash='#/species/150254/section';render()`, 500); ok(await E(`!document.querySelector('.spfab')`, 0), 'the kitchen sees no New Plan');
await E(`setUser('u-deepa')`, 200);

console.log(`\n${frame} configuration: ${pass} passed, ${fail} failed`);
console.log('console errors:', b.errors.length ? b.errors.slice(0, 5).join(' | ') : 'none');
await b.close();
