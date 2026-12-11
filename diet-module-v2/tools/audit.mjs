import { launch } from './cdp.mjs';
const SP = (process.env.QA_OUT || '/tmp/diet-v2-qa');
const frame = process.argv[2] || 'landscape';
const b = await launch({ width: frame === 'portrait' ? 900 : 1260, height: frame === 'portrait' ? 1300 : 960 });
await b.go(`http://127.0.0.1:8790/index.html?f=${frame}&pl=${process.env.PL || "b"}&ef=${process.env.EF || "1"}&as=${process.argv[3] || 'dietitian'}`, 1200);
await b.eval(`localStorage.clear();location.reload()`, 1500);
const states = [
  ['species', `location.hash='#/species'`], ['sp-coypu', `location.hash='#/species/135332'`], ['sp-section', `location.hash='#/species/135332/section/196/505'`],
  ['sp-animal', `location.hash='#/species/135332/animal'`], ['sp-cass', `location.hash='#/species/150254/species/310'`], ['sp-tort-age', `location.hash='#/species/360599/species/263'`],
  ['sp-nut', `S.tab='nutrition';render()`], ['sp-shared', `S.tab='shared';render()`], ['sp-hist', `S.tab='history';render()`], ['sp-history', `location.hash='#/species/150254/history'`],
  ['sp-nodiet', `location.hash='#/species/625070'`], ['dir', `location.hash='#/diets'`], ['dir-uncert', `S.dTab='uncert';go('#/diets')`],
  ['overview', `location.hash='#/overview'`], ['overview-quick', `document.querySelector('.ovfab').click()`], ['overview-quick-close', `closeMenu()`],
  ['changes', `location.hash='#/changes'`], ['requests', `location.hash='#/requests'`], ['req-new', `startRequest(273)`], ['req-close', `FLOW=null;RQ=null;drawFlow()`], ['import', `location.hash='#/import'`], ['import-files', `imStart()`], ['dupes', `location.hash='#/dupes'`],
  ['ed-base', `location.hash='#/species/625070';startBase(625070)`], ['ed-adopt', `edStart('adopt');edAdoptSp(360599)`], ['ed-close', `ED=null;FLOW=null;drawFlow()`],
  ['ed-new', `location.hash='#/species/135332';startNew(135332,'species',null)`], ['ed-feed', `edNext();edPrefill(273)`], ['ed-item', `openLine(0,0)`], ['ed-close-item', `IT=null;closeSheet();drawFlow()`], ['ed-add', `openAdd(0,'item')`], ['ed-add-form', `itPickGo(ITEM_ID['Apple']);itAltAdd()`], ['ed-close-add', `IT=null;closeSheet();drawFlow()`], ['ed-band', `document.querySelector('.tpill').click()`], ['ed-band-close', `closeMenu()`], ['ed-amounts', `edNext()`], ['ed-reason', `document.getElementById('edreason').click()`], ['ed-reason-close', `closeSheet()`], ['ed-date', `edGo(0);setKind(ED.draft,'timebound');drawFlow();document.getElementById('edfrom').click()`], ['ed-date-close', `closeSheet()`], ['ed-age', `closeSheet();setKind(ED.draft,'age');drawFlow()`], ['ed-close2', `ED=null;FLOW=null;drawFlow()`],
  ['ed-edit', `location.hash='#/species/360599/species/263';startEdit(263,true)`], ['ed-why', `edNextEdit()`], ['ed-edit-close', `closeSheet();ED=null;FLOW=null;drawFlow()`],
  ['pick-replace', `startReplace(341)`], ['pick-close', `FLOW=null;drawFlow()`], ['add-species', `startAddSpecies(283)`], ['add-close', `FLOW=null;drawFlow()`],
  ['pop-cert', `location.hash='#/species/135332/animal/215920/502';setTimeout(()=>startCertify(502),50)`], ['pop-close', `closeSheet()`],
  ['pop-deact', `askDeactivate(506)`], ['pop-close2', `closeSheet()`], ['pop-copy', `startCopy(506)`], ['pop-close3', `closeSheet()`], ['pop-transfer', `setUser('u-deepa');startTransfer(286)`], ['pop-close4', `closeSheet()`],
  ['pop-old', `location.hash='#/species/150254';setTimeout(()=>oldPdfs(150254),50)`], ['pop-close5', `closeSheet()`], ['pdf', `openPdf(310)`], ['pdf-close', `FLOW=null;drawFlow()`],
  ['k-packing', `setUser('u-deepa');location.hash='#/kitchen/packing'`], ['k-station', `S.kKitchen=2;location.hash='#/kitchen/packing/s/5'`], ['k-review', `kReview(TODAY)`], ['k-review-close', `closeSheet()`],
  ['k-label', `kLabel(kDay(2,TODAY).packages.find(p=>p.stationId===5).id)`], ['k-label-close', `closeSheet()`], ['k-printer', `kPrinter()`], ['k-printer-close', `closeSheet()`],
  ['k-calc', `location.hash='#/kitchen/packing/calc/'+TODAY`], ['k-calc-changed', `S.kcTab='changed';render()`], ['k-calc-later', `location.hash='#/kitchen/packing/calc/'+addDays(TODAY,4)`],
  ['k-pk', `location.hash='#/kitchen/packaging';S.kgSite=57;S.kgSec='190';render()`], ['k-pk-list', `S.kgTab='packaging';S.kgDone['57|190|all|'+TODAY]=1;render()`], ['k-pk-species', `S.kgTab='species';render()`],
  ['k-pk-enc', `S.kgTab='enclosures';render()`], ['k-pk-fc', `S.kgTab='forecast';S.kgFcDone['57|190|all|next7']=nowStamp();render()`], ['k-pk-ws', `S.kgTab='wastage';S.kgWsLoaded=true;render()`],
  ['k-prep', `location.hash='#/kitchen/prep'`], ['k-dash', `location.hash='#/kitchen/dashboard'`], ['k-dash-ov', `S.kdTab='overview';render()`], ['k-back', `S.kdTab='diet';setUser('u-aparna');location.hash='#/species'`],
];
const AUDIT = `(()=>{const out={font:[],icon:[],over:[],small:[],cent:[]};
  const dev=document.querySelector('.device');
  const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
  for(const el of dev.querySelectorAll('*')){ if(!vis(el))continue; const cs=getComputedStyle(el);
    if(el.classList.contains('az-i')){ if(el.scrollWidth>el.clientWidth+2) out.icon.push(el.textContent+' in '+(el.parentElement.className||el.parentElement.tagName)); continue; }
    const own=[...el.childNodes].some(n=>n.nodeType===3&&n.data.trim()); if(own&&!/Inter/.test(cs.fontFamily)) out.font.push(el.tagName+'.'+el.className+': '+cs.fontFamily.slice(0,30));
    if(/^(BUTTON|A)$/.test(el.tagName)&&!el.closest('.mt')){const r=el.getBoundingClientRect(), K=document.querySelector('.device').getBoundingClientRect().width/document.querySelector('.device').offsetWidth; if(r.height/K<28&&!el.classList.contains('linkbtn')&&!el.classList.contains('tag')) out.small.push((el.textContent.trim()||el.getAttribute('aria-label')||'').slice(0,24)+' '+Math.round(r.height/K));}
  }
  for(const c of dev.querySelectorAll('.col__body,.insp__body,.canvas__body,.sh__body,.popcard__body,.pdfwrap,.lc,.col__top,.insp__top,.popv,.az-searchrow')){ if(c.scrollWidth>c.clientWidth+1) out.over.push((c.className)+' '+c.scrollWidth+'>'+c.clientWidth); }
  for(const btn of dev.querySelectorAll('.az-iconbtn,.rail__it,.az-filterbtn,.place__ic,.davatar')){ const i=btn.querySelector(':scope > .az-i'); if(!i||!vis(i))continue; const a=btn.getBoundingClientRect(),r=i.getBoundingClientRect();
    if(btn.classList.contains('rail__it'))continue; const dx=(r.left+r.width/2)-(a.left+a.width/2),dy=(r.top+r.height/2)-(a.top+a.height/2); if(Math.abs(dx)>1.5||Math.abs(dy)>1.5) out.cent.push((btn.getAttribute('aria-label')||btn.className).slice(0,30)+' dx'+dx.toFixed(1)+' dy'+dy.toFixed(1)); }
  return out;})()`;
const agg = { font: new Set(), icon: new Set(), over: new Set(), small: new Set(), cent: new Set() };
for (const [n, js] of states) {
  await b.eval(js, 450);
  const r = await b.eval(AUDIT);
  for (const k in r) r[k].forEach(x => agg[k].add(`${n}: ${x}`));
  if (process.argv[4] === 'shots') { const d = await b.eval(`(()=>{const d=document.querySelector('.device').getBoundingClientRect();return {x:d.x,y:d.y,w:d.width,h:d.height}})()`); await b.shot(`${SP}/shots/a-${frame}-${n}.png`, { x: d.x, y: d.y, width: d.w, height: d.h }); }
}
for (const k in agg) { console.log(`== ${k}: ${agg[k].size}`); [...agg[k]].slice(0, 25).forEach(x => console.log('  ' + x)); }
console.log('console errors:', b.errors.length ? b.errors.slice(0, 6) : 'none');
await b.close();
