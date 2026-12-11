import { launch } from './cdp.mjs';
const frame = process.argv[2] || 'landscape';
const b = await launch({ width: frame === 'portrait' ? 900 : 1260, height: frame === 'portrait' ? 1300 : 960 });
await b.go(`http://127.0.0.1:8790/index.html?f=${frame}&pl=${process.env.PL || 'b'}&ef=${process.env.EF || '1'}&as=${process.argv[3] || 'dietitian'}`, 1200);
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
states.push(['as-picked', `location.hash='#/species/150254';setTimeout(()=>{startAddSpecies(284);AS.pick=[625070,195022,572908,161818];drawFlow()},100)`], ['as-when', `asGo()`], ['as-close', `closeSheet();FLOW=null;drawFlow()`],
  ['menu', `location.hash='#/species/134467/species/283';setTimeout(()=>{const b=[...document.querySelectorAll('.dhead .az-iconbtn')].pop();planMenu({currentTarget:b,target:b,stopPropagation(){}},283)},250)`], ['menu-close', `closeMenu()`],
  ['b-list', `location.hash='#/species/135332';setTimeout(()=>{S.pane='list';render()},100)`], ['confirm', `askDeactivate(273)`], ['confirm-close', `closeSheet()`]);

const CORNERS = `(()=>{
 const dev=document.querySelector('.device'), out=[], K=dev.getBoundingClientRect().width/dev.offsetWidth;
 const vis=e=>{const r=e.getBoundingClientRect(); if(r.width<10||r.height<10) return false; for(let x=e;x&&x!==dev;x=x.parentElement){const s=getComputedStyle(x); if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0) return false;} return true;};
 const painted=s=>(s.backgroundColor!=='rgba(0, 0, 0, 0)')||parseFloat(s.borderTopWidth)>0||parseFloat(s.borderLeftWidth)>0||s.boxShadow!=='none'||s.backgroundImage!=='none';
 const rad=(s,c)=>parseFloat(s['border'+c+'Radius'])||0;
 const C=[['TopLeft',r=>[r.left,r.top],1,1],['TopRight',r=>[r.right,r.top],-1,1],['BottomLeft',r=>[r.left,r.bottom],1,-1],['BottomRight',r=>[r.right,r.bottom],-1,-1]];
 const rounded=(e,s)=>painted(s)&&C.some(c=>rad(s,c[0])>0);
 const desc=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className.trim()?'.'+e.className.trim().split(/\\s+/).slice(0,2).join('.'):'');
 const all=[...dev.querySelectorAll('*')].filter(e=>{const s=getComputedStyle(e); return painted(s)&&vis(e);});
 for(const e of all){
   const s=getComputedStyle(e), r=e.getBoundingClientRect();
   let a=e.parentElement, scrolled=false; while(a&&a!==dev){const as=getComputedStyle(a); if(rounded(a,as)&&vis(a)) break; if(/auto|scroll/.test(as.overflowY)&&a.scrollHeight>a.clientHeight+1) scrolled=true; a=a.parentElement;}
   if(scrolled) continue; /* inside a scrolling area its corners slide past the outer ones as you scroll */
   if(!a) continue;
   const as=getComputedStyle(a), ar=a.getBoundingClientRect(), clips=as.overflow!=='visible';
   for(const [c,p,sx,sy] of C){
     const ro=Math.min(rad(as,c),ar.width/K/2,ar.height/K/2); if(ro<=0) continue; const ri=Math.min(rad(s,c),r.width/K/2,r.height/K/2);
     const [ix,iy]=p(r),[ox,oy]=p(ar), dx=(ix-ox)*sx/K, dy=(iy-oy)*sy/K;
     if(dx<-0.5||dy<-0.5||Math.abs(dx-dy)>6) continue; const g=(dx+dy)/2; if(g>=ro) continue;
     if(clips&&g<=3) continue; if(g>=ro-1) continue; if(Math.abs(r.width-r.height)<2&&ri>=r.width/K/2-1) continue;
     const want=Math.max(0,ro-g);
     if(Math.abs(ri-want)>2.5) out.push(desc(e)+' '+c+' r'+Math.round(ri)+' inside '+desc(a)+' r'+Math.round(ro)+' gap '+Math.round(g)+' -> want '+Math.round(want));
   }
 }
 /* a label in a pill (segment, day switch) sits in the middle of its pill */
 for(const bt of dev.querySelectorAll('.az-segment > button, .dayseg > button')){ if(!vis(bt)) continue; const rg=document.createRange(); rg.selectNodeContents(bt); const t=rg.getBoundingClientRect(), b=bt.getBoundingClientRect(); if(!t.width) continue;
   const off=(t.left+t.right)/2-(b.left+b.right)/2; if(Math.abs(off)>2.5) out.push('label off-centre by '+Math.round(off)+'px: '+bt.textContent.trim()+' in '+desc(bt.parentElement)); }
 return [...new Set(out)];
})()`;
const agg = new Map();
for (const [n, js] of states) { try { await b.eval(js, 500); } catch (e) { console.log('step fail', n, e.message.slice(0, 120)); continue; }
  const r = await b.eval(CORNERS); r.forEach(x => { const k = x.replace(/ (TopLeft|TopRight|BottomLeft|BottomRight) /, ' '); if (!agg.has(k)) agg.set(k, n); }); }
console.log(`== corners: ${agg.size}`); for (const [k, n] of agg) console.log(`  [${n}] ${k}`);
console.log('console errors:', b.errors.length ? b.errors.slice(0, 6) : 'none');
await b.close();
