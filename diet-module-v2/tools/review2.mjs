// The owner's eleven points of 2 Dec 2026 (night) and Copy / Paste Diet: one check per point, in landscape or portrait.
import { launch } from './cdp.mjs';
const frame = process.argv[2] || 'landscape';
const b = await launch({ width: frame === 'portrait' ? 900 : 1260, height: frame === 'portrait' ? 1300 : 960 });
const base = process.env.BASE || 'http://127.0.0.1:8790/index.html';
let pass = 0, fail = 0; const fails = [];
const ok = (c, m) => { if (c) { pass++; if (process.env.V) console.log('ok', m); } else { fail++; fails.push(m); console.log('FAIL', m); } };
const E = (x, w = 350) => b.eval(x, w);
const click = (sel, txt = '', w = 350) => E(`(()=>{const el=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.textContent.includes(${JSON.stringify(txt)})&&!e.disabled);if(!el)return 'none';el.click();return 'ok'})()`, w);
const D_SITES = 10;
const reset = `closeSheet();closeMenu();FLOW=null;ED=null;IT=null;drawFlow();`;
await b.go(`${base}?f=${frame}&pl=a&as=manager#/species`, 1500); await E(`localStorage.clear();location.reload()`, 2500);

/* 1 · the picked species card has the picked outline; no photo shows the Antz logo */
await E(`location.hash='#/species/150254'`, 600);
ok(await E(`(()=>{const c=document.querySelector('.row.spcard[aria-current="true"]');const a=getComputedStyle(c,'::after');return ['1px','1.5px'].includes(a.borderTopWidth)&&a.borderTopColor==='rgb(55, 189, 105)'&&getComputedStyle(c).boxShadow==='none'})()`, 0), '1 picked card: 1.5 green outline, no shadow');
ok(await E(`(()=>{const t=[...document.querySelectorAll('.row.spcard')].find(r=>r.textContent.includes('Rose-ringed'));return !!t.querySelector('.thumb--logo img[src$="antz-mark.svg"]')})()`, 0), '1 no photo: the Antz logo');

/* 3 · tab rows: a shadow, no line */
ok(await E(`(()=>{const t=getComputedStyle(document.querySelector('.rec__tabs'));return t.borderBottomWidth==='0px'&&t.boxShadow!=='none'})()`, 0), '3 tabs: shadow under, no line');

/* 2 · Old Diet PDFs: list left, preview right, buttons in the bar */
await E(`oldPdfs(150254)`, 600);
ok(await E(`document.querySelectorAll('#ovl .pdfsplit__l .pdfrow').length===2&&!!document.querySelector('#ovl .pdfsplit__r .pdfpage')&&document.querySelector('#ovl .sh__foot').parentElement.classList.contains('sh')`, 0), '2 PDFs: list left, preview right, the bar outside the body');
await click('#ovl .pdfrow', 'chick', 300);
ok(await E(`document.querySelector('#ovl .pdfrow.is-picked').textContent.includes('chick')&&document.querySelector('#ovl .pdfmeta').textContent.includes('chick')`, 0), '2 PDFs: a tap previews that PDF');
await E(reset, 300);

/* 9 · the menu: nothing the page already shows; Deactivate only where it can run */
const menu = async (id, user) => { await E(`${reset}setUser('${user}');S.tabFor=null;location.hash=planHref(plan(${id}))`, 700); await E(`document.querySelector('[aria-label="Plan Actions"]').click()`, 300);
  const t = await E(`[...document.querySelectorAll('#pop .menu a')].map(a=>[...a.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim())`, 0); await E(`closeMenu()`, 100); return t; };
let m = await menu(313, 'u-deepa');
ok(!m.includes('Edit') && !m.includes('History') && !m.includes('Download PDF'), '9 menu: no Edit, History or Download PDF (on the page already)');
ok(m.includes('Copy Diet') && m.includes('Replace Diet') && m.includes('Deactivate'), '9 menu: Copy Diet, Replace Diet, Deactivate (Super Admin, a site diet)');
m = await menu(273, 'u-deepa');
ok(!m.includes('Deactivate'), '9 menu: no Deactivate on the base diet (it can\'t be)');
await E(`setUser('u-narendra')`, 200);

/* 4 · the animals sheet: the design system's Animal card, which expands */
await E(`${reset}location.hash=planHref(plan(313))`, 500); await E(`animalsSheet(313)`, 500);
ok(await E(`document.querySelectorAll('#ovl .az-ac').length===eatersOf(plan(313)).length&&!!document.querySelector('#ovl .az-ac .az-ac-tag')&&document.querySelector('#ovl .az-ac .az-ac-l--aaid').textContent.startsWith('AID: ')`, 0), '4 animals: Animal cards with gender tag and AID');
await E(`document.querySelector('#ovl .az-ac-exp').click()`, 300);
ok(await E(`!!document.querySelector('#ovl .az-ac--big .az-ac-strip')`, 0), '4 animals: the corner expands the card');
await E(`AC_OPEN.clear();${reset}`, 300);

/* 5 · Applied To: species cards, the check box picks with the outline */
await E(`adopt(625070,plan(263),'species',null,{});S.tabFor=null;location.hash=planHref(plan(263))`, 600); await E(`S.tab='shared';render()`, 300);
ok(await E(`document.querySelectorAll('.shc').length===sharers(plan(263)).length&&!document.querySelector('.shc').textContent.includes('Taxonomy ID')`, 0), '5 Applied To: one card per species, no taxonomy ID');
await E(`document.querySelector('.shc__ck').click()`, 300);
ok(await E(`!!document.querySelector('.shc.is-picked')&&S.shSel.length===1`, 0), '5 Applied To: the check box picks the card');
await E(`S.shSel=[];S.tab='items';render()`, 200);

/* 8 · the confirm popup: Close top right, the action full width, Cancel as text under it */
await E(`confirmBox({icon:'help',title:'Test?',body:'One line.',ok:'Do It',js:'window.__did=1'})`, 300);
ok(await E(`(()=>{const c=document.querySelector('.az-confirm.cfm');const bs=[...c.querySelectorAll('.cfm__acts .az-btn')];return !!c.querySelector('.cfm__x')&&bs.length===2&&bs[0].textContent==='Do It'&&bs[1].textContent==='Cancel'&&bs[0].getBoundingClientRect().width===bs[1].getBoundingClientRect().width})()`, 0), '8 confirm: Close, the action, Cancel under it, full width');
await click('.cfm__acts .az-btn', 'Do It', 300); ok(await E(`window.__did===1&&!document.querySelector('.az-confirm')`, 0), '8 confirm: the action runs and closes');
await E(`confirmBox({icon:'block',title:'Notice',body:'x',ok:'OK',js:''})`, 300);
ok(await E(`document.querySelectorAll('.cfm__acts .az-btn').length===1`, 0), '8 confirm: a notice shows one button'); await E(`closeMenu()`, 100);

/* 6 · adding foods: A · details before adding, B · one by one */
await E(`${reset}setAiv('a');startNew(150254,'site',47)`, 500); await E(`edGo(1)`, 300); await E(`openAdd(0,'item')`, 300);
await click('#ovl .az-option', 'Apple', 200); await click('#ovl .az-option', 'Carrot', 200); await click('#ovl .az-btn', 'Next', 400);
ok(await E(`document.querySelectorAll('#ovl .itd').length===2&&!!document.querySelector('#ovl .itd .cfqty input')`, 0), '6A Next: a short form per food in the same sheet');
await E(`IT.det[ITEM_ID['Apple']].qty='120';IT.det[ITEM_ID['Apple']].cut='Halved';IT.det[ITEM_ID['Apple']].days=31;drawSheet()`, 200);
await click('#ovl .az-btn', 'Add 2 Items', 500);
ok(await E(`(()=>{const l=ED.draft.feeds[0].items.find(x=>x.item===ITEM_ID['Apple']);return !SHEET&&!IT&&ED.draft.feeds[0].items.length===2&&l.qty===120&&l.cut==='Halved'&&l.days===31})()`, 0), '6A Add: the foods land with their amount, cut and days');
await E(`${reset}setAiv('b');startNew(150254,'site',47)`, 500); await E(`edGo(1)`, 300); await E(`openAdd(0,'item')`, 300);
await click('#ovl .az-option', 'Apple', 200); await click('#ovl .az-option', 'Carrot', 200); await click('#ovl .az-btn', 'Add 2 Items', 600);
ok((await E(`document.querySelector('.flow .az-topbar__title').textContent`, 0)).startsWith('Item 1 of 2'), '6B Add: the first food\'s details open at once');
await click('.flow__foot .az-btn', 'Next Item', 500);
ok((await E(`document.querySelector('.flow .az-topbar__title').textContent`, 0)).startsWith('Item 2 of 2'), '6B Next Item: the second');
await click('.flow__foot .az-btn', 'Done', 500); ok(await E(`!IT&&!ED.queue&&ED.draft.feeds[0].items.length===2`, 0), '6B Done: back to the table');
await E(`${reset}setAiv('a')`, 200);

/* 7 · 10 · the diet picker: species left, the diet right, the main button at the bottom, the design system's search row */
await E(`S.shSel=[264001];startMoveSpecies(263)`, 600);
ok(await E(`!!document.querySelector('.flow .dsp__tools .az-searchrow .az-search')&&!!document.querySelector('.flow .dsp__r table')&&!!document.querySelector('.flow__foot .az-btn:not(.az-btn--outline)')&&!document.querySelector('.flow__bar .az-btn')`, 0), '10 Adopt: search row, preview, the Adopt button at the bottom');
ok(!(await E(`document.querySelector('.flow').textContent`, 0)).match(/D-\d/), '10 Adopt: no diet IDs');
await E(`S.shSel=[];${reset}`, 300);

/* 11 · History: version numbers and sentences, no diet IDs */
await E(`S.tabFor=null;location.hash=planHref(plan(273))`, 500); await E(`S.tab='history';render()`, 300);
ok(await E(`!!document.querySelector('.hist .hver.hver--now')&&!document.querySelector('.hist').textContent.includes('Plan edited')`, 0), '11 History: version marks, sentences');
ok(await E(`D.events.every(e=>{const x=evText(e);return !/D-\\d/.test(x.t+x.d)})`, 0), '11 History: no event names a diet by its ID');
await E(`location.hash='#/species/135332/history'`, 500);
ok(await E(`document.querySelectorAll('.shtl .hist__it').length>3&&!!document.querySelector('.shtl .hist__on a')`, 0), '11 Version History: the species timeline, each with its diet');
await E(`S.tab='items'`, 0);

/* Copy / Paste Diet: copy one diet, the bar on another species, Paste opens New Diet with its foods */
await E(`${reset}location.hash=planHref(plan(273))`, 500); await E(`copyDiet(273)`, 300);
ok(await E(`!document.querySelector('.pastebar')`, 0), 'paste: no bar on the copied diet itself');
await E(`location.hash='#/species/195022'`, 600);
ok(await E(`!!document.querySelector('.col--main .pastebar')&&document.querySelector('.pastebar').textContent.includes(dname(plan(273)))`, 0), 'paste: the bar on another species');
await click('.pastebar__go', 'Paste Diet', 600);
ok(await E(`!!FLOW&&ED&&ED.draft.sp===195022&&ED.draft.feeds.reduce((s,f)=>s+f.items.length,0)===owner(plan(273)).feeds.reduce((s,f)=>s+f.items.length,0)`, 0), 'paste: New Diet for this species with the copied foods');
await E(`${reset}`, 300); await click('.pastebar__x', '', 300); ok(await E(`CLIP===null&&!document.querySelector('.pastebar')`, 0), 'paste: × clears it');
await E(`S.user='u-suresh';CLIP=273;render()`, 300); ok(await E(`!document.querySelector('.pastebar')`, 0), 'paste: not for the kitchen'); await E(`CLIP=null;setUser('u-narendra')`, 200);

/* 3 Dec 2026: the link opens on Home; the Overview's site chips, its Needs Attention filled to the foot, and its three versions */
await E(`${reset}location.hash='#/species/150254'`, 400); await E(`location.reload()`, 2200);
ok(await E(`location.hash==='#/home'&&!document.getElementById('homefr').hidden`, 0), 'home: a reload with #/species opens on Home');
await E(`setUser('u-aparna');go('#/overview')`, 700);
for (const v of ['a']) {
  await E(`${reset}go('#/overview')`, 500);
  const m = JSON.parse(await E(`JSON.stringify((()=>{const ov=document.querySelector('.ov'),ch=ov.querySelector('.ovchips'),R=e=>e.getBoundingClientRect();
    const rows=[...ov.querySelectorAll('.ov__row')].map(row=>{const ps=[...row.children],hs=ps.map(p=>R(p).height);
      /* the space left under each panel's last line */
      const gaps=ps.map(p=>{const kids=[...p.querySelectorAll('button,tr,.dbprog,.ovbig')].filter(k=>R(k).height>0);const last=Math.max(...kids.map(k=>R(k).bottom));return Math.round(R(p).bottom-last)});
      return {diff:Math.round(Math.max(...hs)-Math.min(...hs)),gap:Math.max(...gaps)}});
    const clipSel='.dbr__t b,.dbstat .az-stat__label,.dbbars__l > span,.dbfeed__m > *';
    return {chipsFirst:ov.firstElementChild===ch,chips:ch.querySelectorAll('.az-chip').length,chipH:R(ch).height,rows,
      arrows:ov.querySelectorAll('button .az-i').length,
      over:[...ov.querySelectorAll('button')].filter(e=>e.scrollWidth>e.clientWidth+1).length,
      clip:[...ov.querySelectorAll(clipSel)].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.trim()),
      wide:ov.scrollWidth>ov.clientWidth+1}})())`, 0));
  ok(m.chipsFirst && m.chips === D_SITES + 1 && m.chipH >= 32, `dashboard ${v}: site chips across the top (${m.chips})`);
  ok(m.rows.every(r => r.diff <= 1 && r.gap <= 24), `dashboard ${v}: panels in a row the same height, no blank under their last line (${JSON.stringify(m.rows)})`);
  ok(!m.over && !m.clip.length && !m.wide, `dashboard ${v}: nothing overflows or is cut (${m.over} boxes; cut: ${m.clip.join(', ') || 'none'})`);
}
{
  /* Recent Changes (picked B · List, 3 Dec 2026): five rows, every photo a framed 48 square, what changed on at most two lines, the
     status and time never cut; By Class | Needs Attention (picked B · Plain rows): the rows of the two panels line up */
  const t = JSON.parse(await E(`JSON.stringify((()=>{const R=e=>e.getBoundingClientRect(),rows=[...document.querySelectorAll('.dbfeed__r')];
    const lh=e=>parseFloat(getComputedStyle(e).lineHeight)||22;
    const [l,r]=document.querySelector('.dbrow').children,yl=[...l.querySelectorAll('.dbr')].map(x=>Math.round(R(x).top)),yr=[...r.querySelectorAll('.dbr')].map(x=>Math.round(R(x).top));
    return {n:rows.length,thumbs:rows.filter(x=>{const t=x.querySelector('.thumb48');return Math.round(R(t).width)!==48||getComputedStyle(t).backgroundColor==='rgba(0, 0, 0, 0)'}).length,
      tall:rows.filter(x=>{const b=x.querySelector('.dbfeed__t b');return R(b).height>lh(b)*2+2}).length,
      cut:rows.filter(x=>[...x.querySelectorAll('.dbfeed__m > *')].some(e=>e.scrollWidth>e.clientWidth+1)).length,
      align:yl.length===4&&yr.length===4&&yl.every((y,i)=>Math.abs(y-yr[i])<=1)}})())`, 0));
  ok(t.n === 5 && !t.thumbs && !t.tall && !t.cut, `recent changes: 5 list rows, framed photos, change on ≤ 2 lines, status and time whole (${JSON.stringify(t)})`);
  ok(t.align, 'by class | needs attention: the rows line up across the two panels');
}
await click('.ovchips .az-chip', 'Green Valley Zoo', 500);
ok(await E(`S.site===D.sites[0].id&&document.querySelector('.dbstat .az-stat__value').textContent==='6'`, 0), 'dashboard: a site chip filters it');
await click('.ovchips .az-chip', 'All Sites', 500);
await click('.dbstat', 'Uncertified', 700);
ok(await E(`location.hash==='#/species'&&S.spCert==='uncert'`, 0), 'dashboard: Uncertified opens the species list, Uncertified on');

/* a ⋮ menu's item takes the tap (until 3 Dec 2026 the menu's veil sat above every menu, so a tap only closed it) */
await E(`${reset}setUser('u-aparna');location.hash='#/species/135332';startNew(135332,'species',null)`, 600); await E(`edNext();edPrefill(273)`, 500);
await E(`document.querySelector('.flow [data-k="band-0"] [aria-label="Band Options"]').click()`, 300);
ok(await E(`(()=>{const a=[...document.querySelectorAll('#pop .menu a')].find(x=>/Copy Band/.test(x.textContent));if(!a)return false;const r=a.getBoundingClientRect();return document.elementFromPoint(r.left+10,r.top+r.height/2).closest('a')===a})()`, 0), 'band menu: Copy Band is on top (not under the veil)');
const nb = await E(`ED.draft.feeds.length`, 0); await click('#pop .menu a', 'Copy Band', 500);
ok(await E(`ED.draft.feeds.length`, 0) === nb + 1, 'band menu: Copy Band adds a band');
await E(`${reset}`, 300);

/* Quick Options (owner, 3 Dec 2026): a popup with animation; Diet by Species opens the plain species list */
for (const v of ['a']) {
  await E(`${reset}go('#/overview')`, 600);
  await click('.dbstat', 'Uncertified', 600); await E(`go('#/overview')`, 600);   /* a Dashboard figure leaves Uncertified on */
  await E(`document.querySelector('.ovfab').click()`, 120);
  const mid = JSON.parse(await E(`JSON.stringify((()=>{const q=document.querySelector('#pop .qo');return {open:!!q,anim:q?q.getAnimations({subtree:true}).length:0}})())`, 0));
  await b.sleep(500);
  const q = JSON.parse(await E(`JSON.stringify((()=>{const q=document.querySelector('#pop .qo'),fab=document.querySelector('.ovfab'),cl=document.querySelector('#pop .qo__btn');const R=e=>e.getBoundingClientRect();
    const items=[...q.querySelectorAll('.qo__tile')];
    return {n:items.length,scrim:!!document.querySelector('#pop .qo-scrim'),close:!!cl&&/Close/.test(cl.textContent),over:cl?Math.abs(R(cl).right-R(fab).right)+Math.abs(R(cl).bottom-R(fab).bottom):99,
      above:R(q).bottom<=R(cl).top,inside:items.every(e=>R(e).left>=R(document.querySelector('.device')).left&&R(e).top>=R(document.querySelector('.device')).top),
      clip:items.filter(e=>e.scrollWidth>e.clientWidth+1).length}})())`, 0));
  ok(mid.open && mid.anim > 0, `quick options ${v}: opens with an animation (${mid.anim} running)`);
  ok(q.n === 6 && q.scrim && q.close && q.over <= 2 && q.above && q.inside && !q.clip, `quick options ${v}: 6 pages above the button, dim behind, the button is Close (${JSON.stringify(q)})`);
  await click('#pop .qo__tile', 'Diet by Species', 700);
  ok(await E(`location.hash==='#/species'&&S.spCert==='all'&&S.spCls==='all'&&!document.querySelector('#pop .qo')`, 0), `quick options ${v}: Diet by Species opens the whole species list (the Uncertified filter cleared)`);
  await E(`go('#/overview')`, 500); await E(`document.querySelector('.ovfab').click()`, 400); await E(`document.querySelector('#pop .qo-scrim').click()`, 400);
  ok(await E(`!document.querySelector('#pop .qo')&&getComputedStyle(document.querySelector('.ovfab')).visibility==='visible'`, 0), `quick options ${v}: a tap outside folds it back`);
}

/* Adding foods A (owner, 3 Dec 2026: "where is Days Selection?"): each ticked food has the seven day buttons; no day → Add is off */
await E(`${reset}setUser('u-aparna');location.hash='#/species/135332';startNew(135332,'species',null)`, 700);
await E(`edNext();openAdd(0,'item')`, 500);
await E(`itTick(ITEM_ID['Apple']);itTick(ITEM_ID['Carrot']);itDetails()`, 500);
/* an accordion, everything in place (owner, 3 Dec 2026): one food open, the other one line; no step opens over the form */
ok(await E(`document.querySelectorAll('#ovl .itd--open').length===1&&document.querySelectorAll('#ovl .itd--closed').length===1`, 0), 'adding foods: one food open, the other one line');
await E(`document.getElementById('itdp'+ITEM_ID['Apple']).click()`, 300);
ok(await E(`!!document.querySelector('#pop .menu--sel')&&!SHEET.step&&(()=>{const m=document.querySelector('#pop .menu--sel').getBoundingClientRect(),v=document.querySelector('#pop .menuveil');return document.elementFromPoint(m.left+20,m.top+20).closest('.menu--sel')!==null})()`, 0), 'adding foods: Prep opens its list at the field, above its veil, the sheet stays');
await click('#pop .menu--sel a', 'Chopped', 300);
ok(await E(`!SHEET.step&&IT.det[ITEM_ID['Apple']].prep==='Chopped'&&!document.querySelector('#pop .menu--sel')`, 0), 'adding foods: Chopped picked from the list');
await click('#ovl .itd--open .fdays__seg button', 'Every few days', 300);
ok(await E(`!SHEET.step&&IT.det[ITEM_ID['Apple']].cad&&IT.det[ITEM_ID['Apple']].cad.kind==='every'&&!document.querySelector('#ovl .itd--open .nextline')`, 0), 'adding foods: Every few days in place (no "Next:" line)');
await click('#ovl .itd--open .fdays__seg button', 'Weekly', 300);
await E(`IT.det[ITEM_ID['Apple']].days=0;drawSheet()`, 300);
ok(await E(`document.querySelector('#ovl .sh__foot .az-btn:last-child').disabled`, 0), 'adding foods: no day picked → Add is off');
ok(await E(`!document.querySelector('#ovl .itd--open .cflinks')&&!!document.querySelector('#ovl .itd--open .fdays')&&getComputedStyle(document.querySelector('#ovl .itd--open .fdays')).backgroundColor!=='rgba(0, 0, 0, 0)'`, 0), 'adding foods: Feeding Days on its own panel, no Every day / Weekdays / Weekend links');
for (const d of ['Wed', 'Sat', 'Sun']) await E(`[...document.querySelectorAll('#ovl .itd--open .fdays__day')].find(b=>b.textContent==='${d}').click()`, 200);
ok(await E(`IT.det[ITEM_ID['Apple']].days===(96|4)&&document.querySelectorAll('#ovl .itd--open .fdays__day[aria-pressed="true"]').length===3`, 0), 'adding foods: Wed, Sat, Sun tiles → Sat, Sun, Wed (3 teal)');
ok(await E(`(()=>{const n=document.querySelector('#ovl .itd--open .itd__name');return !!n&&n.children.length===2&&n.querySelector('small').getBoundingClientRect().top>n.querySelector('b').getBoundingClientRect().bottom-2})()`, 0), 'adding foods: the type · group sits under the name');
await click('#ovl .itd__foot .az-btn', 'Next', 400);
ok(await E(`IT.open===ITEM_ID['Carrot']&&/Wed, Sat, Sun/.test(document.querySelector('#ovl .itd--closed').textContent)`, 0), 'adding foods: Next closes Apple (its line reads its days) and opens Carrot');
await E(`IT.det[ITEM_ID['Apple']].qty='200';IT.det[ITEM_ID['Carrot']].qty='100';itAddPicked()`, 600);
ok(await E(`(()=>{const f=ED.draft.feeds[0].items;const a=f.find(l=>l.item===ITEM_ID['Apple']),c=f.find(l=>l.item===ITEM_ID['Carrot']);return a&&c&&a.days===100&&c.days===127&&a.qty===200})()`, 0), 'adding foods: Add puts both in the band with their days');
await E(`${reset}`, 300);

console.log(`\n${frame} review: ${pass} passed, ${fail} failed`); if (fails.length) console.log(fails.join('\n'));
console.log('console errors:', b.errors.length ? b.errors.slice(0, 8) : 'none');
await b.close();
