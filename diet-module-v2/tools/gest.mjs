import { launch } from './cdp.mjs';
const b = await launch({ width: 1000, height: 1300 });
await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', m); };
const swipe = async (x0, y, x1) => { await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
  for (let i = 1; i <= 6; i++) { await b.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 6, y }] }); await b.sleep(16); }
  await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await b.sleep(600); };
const rect = sel => b.eval(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()`);
for (const pl of (process.argv[2] || 'b,c').split(',')) {
  await b.go(`http://127.0.0.1:8790/index.html?f=portrait&pl=${pl}&as=dietitian`, 1200); await b.eval(`localStorage.clear();location.reload()`, 1500);
  await b.eval(`location.hash='#/species/135332';setTimeout(()=>{S.pane='main';render()},300)`, 900);
  const st = await b.eval(`[S.pane,S.frame,document.body.className,location.hash].join(' ')`); ok(st.startsWith('main'), `${pl}: record in front (${st})`);
  let m = await rect('.col--main'); await swipe(m.x + 10, m.y + 400, m.x + 260);
  ok(await b.eval(`S.pane`) === 'list', `${pl}: edge swipe brings the list`);
  if (pl === 'b') { const l = await rect('.col--list'); await swipe(l.x + 300, l.y + 600, l.x + 60);
    ok(await b.eval(`S.pane`) === 'main', 'b: swipe the list away');
    await b.eval(`showList()`, 500); await b.eval(`document.querySelector('.cols__dim').click()`, 600); ok(await b.eval(`S.pane`) === 'main', 'b: tap the dim closes the list');
    await b.eval(`showList()`, 500); await b.eval(`dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`, 600); ok(await b.eval(`S.pane`) === 'main', 'b: Escape closes the list'); }
  else { await b.eval(`document.querySelector('.col--list .row[aria-current]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.querySelector('.col--list .row[aria-current]').click()`, 700);
    ok(await b.eval(`S.pane`) === 'main', 'c: tapping the already-picked species opens it'); }
}
console.log(`gestures: ${pass} passed, ${fail} failed`, 'errors', b.errors); await b.close();
