// before/after screenshots of the key screens (Kitchen + Diet), landscape and portrait B
import { launch } from './cdp.mjs';
const SP = (process.env.QA_OUT || '/tmp/diet-v2-qa');
const out = process.argv[2] || 'before', f = process.argv[3] || 'landscape';
const { mkdirSync } = await import('node:fs'); mkdirSync(`${SP}/shots/${out}`, { recursive: true });
const b = await launch({ width: 1300, height: 1300 });
await b.go(`http://127.0.0.1:8790/index.html?f=${f}&pl=b&as=admin#/kitchen`, 1500); await b.eval(`localStorage.clear();location.reload()`, 2200);
const shot = async n => { const d = await b.eval(`(()=>{const d=document.querySelector('.device').getBoundingClientRect();return {x:d.x,y:d.y,w:d.width,h:d.height}})()`); await b.shot(`${SP}/shots/${out}/${f}-${n}.png`, { x: d.x, y: d.y, width: d.w, height: d.h }); };
const steps = [
  ['k1-stations', `S.kKitchen=2;location.hash='#/kitchen/packing/s/5'`],
  ['k2-calc', `location.hash='#/kitchen/packing/calc/'+TODAY`],
  ['k3-packaging', `location.hash='#/kitchen/packaging';S.kgSite=57;S.kgSec='190';S.kgTab='packaging';S.kgDone['57|190|all|'+TODAY]=1;render()`],
  ['k4-prep', `location.hash='#/kitchen/prep'`],
  ['k5-dash', `location.hash='#/kitchen/dashboard'`],
  ['d1-species', `setUser('u-aparna');location.hash='#/species/360599'`],
  ['d2-diet', `location.hash='#/species/360599/species/263'`],
  ['d3-requests', `location.hash='#/requests'`],
];
for (const [n, js] of steps) { await b.eval(js + ';S.pane="main"', 1100); await shot(n); }
console.log(out, f, 'errors', b.errors.slice(0, 3)); await b.close();
