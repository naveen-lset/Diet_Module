// spacing review: content insets, gaps between stacked blocks, radii, card styles, type — per screen
import { launch } from './cdp.mjs';
const f = process.argv[2] || 'landscape';
const b = await launch({ width: 1300, height: 1300 });
await b.go(`http://127.0.0.1:8790/index.html?f=${f}&pl=b&as=admin#/kitchen`, 1500); await b.eval(`localStorage.clear();location.reload()`, 2200);
const R = `(()=>{const dev=document.querySelector('.device'),K=dev.getBoundingClientRect().width/dev.offsetWidth,out={inset:{},gap:{},radius:{},cards:{},font:{},weight:{}};
 const vis=e=>{const r=e.getBoundingClientRect();if(r.width<4||r.height<4)return false;for(let x=e;x&&x!==dev;x=x.parentElement){const s=getComputedStyle(x);if(s.display==='none'||s.visibility==='hidden')return false;}return true};
 const add=(o,k,v)=>{(o[k]=o[k]||[]).push(v)};
 const name=e=>e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/)[0]:'');
 for(const col of dev.querySelectorAll('.col, .sh, .flow .insp, .flow .canvas, .fcard')){ if(!vis(col))continue; const cr=col.getBoundingClientRect();
   /* content insets: text leaves */
   for(const e of col.querySelectorAll('*')){ if(!vis(e))continue; const t=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()); if(!t)continue; const r=e.getBoundingClientRect(); const x=Math.round((r.left-cr.left)/K); if(x<=60) add(out.inset,x,name(e)); }
   /* gaps between stacked siblings in block containers */
   for(const p of col.querySelectorAll('.lc, .rec__pad, .kfilters, .sppage__list, .plans, .col__body, .insp__body, .sh__body, .kcards, .dsec')){ if(!vis(p))continue; const kids=[...p.children].filter(vis); for(let i=1;i<kids.length;i++){ const a=kids[i-1].getBoundingClientRect(),c=kids[i].getBoundingClientRect(); if(c.top>=a.bottom-1&&Math.abs(c.left-a.left)<40){ const g=Math.round((c.top-a.bottom)/K); add(out.gap,g,name(p)+'>'+name(kids[i])); } } }
 }
 for(const e of dev.querySelectorAll('*')){ if(!vis(e))continue; const s=getComputedStyle(e),r=e.getBoundingClientRect(),rad=parseFloat(s.borderTopLeftRadius)||0;
   const painted=s.backgroundColor!=='rgba(0, 0, 0, 0)'||parseFloat(s.borderTopWidth)>0||s.boxShadow!=='none';
   if(painted&&rad>0&&rad<r.height/K/2-0.5) add(out.radius,Math.round(rad),name(e));
   if(painted&&rad>0&&s.backgroundColor!=='rgba(0, 0, 0, 0)'&&r.height/K>40&&r.width/K>120&&!e.matches('button,input,textarea,.az-chip,.tag,.az-pill')) add(out.cards,[s.backgroundColor,Math.round(rad),s.paddingTop,s.paddingLeft].join(' '),name(e));
   const t=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()); if(t){ add(out.font,Math.round(parseFloat(s.fontSize)),name(e)); add(out.weight,s.fontWeight,name(e)); } }
 const sum=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{n:v.length,ex:[...new Set(v)].slice(0,4).join(' ')}]));
 return {inset:sum(out.inset),gap:sum(out.gap),radius:sum(out.radius),cards:sum(out.cards),font:sum(out.font),weight:sum(out.weight)};})()`;
const screens = [
  ['k-stations', `S.kKitchen=2;location.hash='#/kitchen/packing/s/5'`], ['k-calc', `location.hash='#/kitchen/packing/calc/'+TODAY`],
  ['k-packaging', `location.hash='#/kitchen/packaging';S.kgSite=57;S.kgSec='190';S.kgTab='packaging';S.kgDone['57|190|all|'+TODAY]=1;render()`],
  ['k-prep', `location.hash='#/kitchen/prep'`], ['k-dash', `location.hash='#/kitchen/dashboard'`],
  ['d-species', `setUser('u-aparna');location.hash='#/species/360599'`], ['d-diet', `location.hash='#/species/360599/species/263'`], ['d-requests', `location.hash='#/requests'`],
];
const all = { inset: {}, gap: {}, radius: {}, cards: {}, font: {}, weight: {} };
for (const [n, js] of screens) { await b.eval(js + ';S.pane="main"', 1000); const r = await b.eval(R); for (const k in r) for (const [v, o] of Object.entries(r[k])) { const a = all[k][v] = all[k][v] || { n: 0, where: new Set(), ex: new Set() }; a.n += o.n; a.where.add(n); o.ex.split(' ').forEach(x => a.ex.add(x)); } }
const OK = { gap: [0, 4, 8, 12, 16, 20, 24, 32], radius: [4, 8, 10, 12, 16, 20], font: [12, 14, 16, 20, 24], weight: ['400', '500', '600'] };
for (const k of ['inset', 'gap', 'radius', 'font', 'weight', 'cards']) {
  console.log(`\n== ${k}`);
  Object.entries(all[k]).sort((a, b) => isNaN(a[0]) ? 0 : a[0] - b[0]).forEach(([v, o]) => { const bad = OK[k] && !OK[k].map(String).includes(String(v)); console.log(`${bad ? '✗' : ' '} ${String(v).padEnd(36)} ×${String(o.n).padEnd(4)} ${[...o.where].join(',').slice(0, 60)} | ${[...o.ex].slice(0, 5).join(' ')}`); });
}
await b.close();
