import { launch } from './cdp.mjs';
const SP = (process.env.QA_OUT || '/tmp/diet-v2-qa');
const list = JSON.parse(process.argv[2]);
const b = await launch({ width: 1194, height: 834 });
for (const [n, url, wait, js] of list) {
  try { await b.go(url, wait || 3500); if (js) await b.eval(js, 1800); await b.shot(`${SP}/shots/ref/${n}.png`, { x: 0, y: 0, width: 1194, height: 834 }); console.log('ok', n, await b.eval(`location.href`)); }
  catch (e) { console.log('fail', n, e.message.slice(0, 120)); }
}
await b.close();
