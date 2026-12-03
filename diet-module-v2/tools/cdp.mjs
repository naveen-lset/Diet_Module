// Minimal browser driver over the DevTools protocol (no dependencies; Node 22 WebSocket).
//
// The owner's rule (2 Dec 2026): "Don't open Chrome for screenshots, open Dia; once you took the screenshot close it", then
// "Don't open Dia again — one was already running", and, after a run opened a blank window in Dia's other profile,
// "I have already opened Dia [with the prototype] — use that".
// So this driver NEVER starts a browser, never opens a tab or a window and never makes a profile folder:
//   - it connects to the Dia that is already open (its "Allow remote debugging for this browser instance" switch, on
//     chrome://inspect/#remote-debugging, writes DevToolsActivePort in Dia's user data folder; Dia asks "Allow debugging
//     connection?" once per connection);
//   - launch() attaches to the prototype tab the owner already has open (the tab whose address starts with the test origin:
//     http://127.0.0.1:8790, or BASE's origin for the live link), brings it to the front and drives it;
//   - close() hands the tab back as it is (emulation cleared, detached); nothing is closed; no other tab is ever touched;
//   - all launches in one Node process share one connection, so tools/qa.mjs runs every suite through one "Allow";
//   - if Dia's switch is off, or no prototype tab is open, it stops with what to do. It never opens anything itself.
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';

const DIA_DATA = join(homedir(), 'Library/Application Support/Dia/User Data');
const HELP = 'Dia is not allowing remote control. In Dia open  chrome://inspect/#remote-debugging  and turn on "Allow remote debugging for this browser instance" (once), then run this again. No second Dia was started.';
const SCRATCH = (process.env.QA_OUT || '/tmp/diet-v2-qa');
mkdirSync(SCRATCH, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const activePort = () => { try { const [port, path] = readFileSync(join(DIA_DATA, 'DevToolsActivePort'), 'utf8').trim().split('\n'); return port && path ? { port, path } : null; } catch (e) { return null; } };
const diaOpen = () => { try { execSync('pgrep -x Dia', { stdio: 'ignore' }); return true; } catch (e) { return false; } };

/* ---------- one connection per process, to the running Dia ---------- */
let CONN = null;
async function connect() {
  if (CONN) return CONN;
  if (!diaOpen()) throw new Error('Dia is not open. Open Dia with the prototype in a tab, then run again. Nothing was opened.');
  const ap = activePort(); if (!ap) throw new Error(HELP);
  const ws = new WebSocket(`ws://127.0.0.1:${ap.port}${ap.path}`);
  const opened = await Promise.race([new Promise(r => ws.addEventListener('open', () => r(true), { once: true })), new Promise(r => ws.addEventListener('error', () => r(false), { once: true })),
    sleep(120000).then(() => 'wait')]);   /* Dia asks "Allow debugging connection?": up to 2 minutes to press Allow */
  if (opened !== true) throw new Error(opened === 'wait' ? 'Dia did not allow the connection within 2 minutes (press Allow in Dia, then run again).' : HELP);
  let id = 0; const pend = new Map(), listeners = new Set();
  ws.addEventListener('message', m => { const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { const { ok, no } = pend.get(d.id); pend.delete(d.id); d.error ? no(new Error(JSON.stringify(d.error))) : ok(d.result); }
    else if (d.method) listeners.forEach(f => f(d)); });
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pend.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
  CONN = { ws, send, listeners };
  return CONN;
}
/* hand back every tab this process is driving (emulation cleared, detached); nothing is closed */
const SESSIONS = new Map();   // sessionId → targetId
async function release(sessionId) {
  const c = CONN; if (!c) return;
  for (const [m, p] of [['Emulation.clearDeviceMetricsOverride', {}], ['Emulation.setFocusEmulationEnabled', { enabled: false }]]) { try { await Promise.race([c.send(m, p, sessionId), sleep(1500)]); } catch (e) {} }
  try { await Promise.race([c.send('Target.detachFromTarget', { sessionId }), sleep(1500)]); } catch (e) {}
  SESSIONS.delete(sessionId);
}
export async function closeAll() { for (const s of [...SESSIONS.keys()]) await release(s); }
export async function disconnect() { await closeAll(); try { CONN && CONN.ws.close(); } catch (e) {} CONN = null; }
const bail = async (code, e) => { if (e) console.error(e); await disconnect(); process.exit(code); };
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => bail(130));
process.on('uncaughtException', e => bail(1, e));
process.on('unhandledRejection', e => bail(1, e));
/* tools/qa.mjs holds the connection between suites; a single script lets go when it hands its tab back */
let HOLD = false;
export const hold = (on = true) => { HOLD = on; };

/* ---------- the prototype tab: the API the test scripts use ---------- */
const ORIGIN = (() => { try { return new URL(process.env.BASE || 'http://127.0.0.1:8790/index.html').origin; } catch (e) { return 'http://127.0.0.1:8790'; } })();
export async function launch({ width = 1400, height = 1300 } = {}) {
  const c = await connect();
  const { targetInfos } = await c.send('Target.getTargets');
  /* the local prototype answers on 127.0.0.1 and on localhost: either address in the tab counts */
  const origins = process.env.BASE ? [ORIGIN] : [ORIGIN, ORIGIN.replace('127.0.0.1', 'localhost')];
  const tab = targetInfos.find(x => x.type === 'page' && origins.some(o => x.url.startsWith(o)));
  if (!tab) {
    /* say which local tabs Dia has (only 127.0.0.1 / localhost addresses are named; other tabs are just counted) */
    const pages = targetInfos.filter(x => x.type === 'page'), local = pages.filter(x => /^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(x.url)).map(x => x.url);
    const proto = pages.filter(x => /Antz Diet v2/.test(x.title || '') || /diet-module-v2|:8790/.test(x.url)).map(x => `"${x.title}" at ${x.url}`);
    const ctx = Object.values(pages.reduce((m, x) => { m[x.browserContextId || '?'] = (m[x.browserContextId || '?'] || 0) + 1; return m; }, {}));
    throw new Error(`No Dia tab shows ${ORIGIN}. Open the prototype (${ORIGIN}/index.html) in a Dia tab, then run again. Nothing was opened. Dia has ${pages.length} tabs (per profile: ${ctx.join(' + ')}); local ones: ${local.length ? local.join(', ') : 'none'}; prototype-like: ${proto.length ? proto.join(', ') : 'none'}.`);
  }
  const targetId = tab.targetId;
  await c.send('Target.activateTarget', { targetId }).catch(() => {});   /* in front, so its timers and drawing run at full speed */
  const { sessionId } = await c.send('Target.attachToTarget', { targetId, flatten: true });
  SESSIONS.set(sessionId, targetId);
  const send = (method, params = {}) => c.send(method, params, sessionId);
  const errors = [];
  const onEv = e => { if (e.sessionId !== sessionId) return;
    if (e.method === 'Runtime.exceptionThrown') errors.push(e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text);
    if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') errors.push(e.params.args.map(a => a.value || a.description).join(' '));
    if (e.method === 'Log.entryAdded' && e.params.entry.level === 'error' && !/favicon/.test(e.params.entry.url || '')) errors.push(e.params.entry.text + ' ' + (e.params.entry.url || '')); };
  c.listeners.add(onEv);
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});
  const api = {
    send, errors,
    async go(url, wait = 700) { await send('Page.navigate', { url }); await sleep(wait); },
    /* wait until the page has loaded (a reload may still be under way), then evaluate */
    async ready() { for (let i = 0; i < 100; i++) { try { const r = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true }); if (r.result && r.result.value === 'complete') return; } catch (e) {} await sleep(150); } },
    async eval(expr, wait = 0) { await api.ready(); const r = await Promise.race([send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 8000 }), new Promise((_, no) => setTimeout(() => no(new Error('HUNG: ' + expr.slice(0, 120))), 10000))]); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); if (wait) await sleep(wait); return r.result.value; },
    async shot(file, clip) { mkdirSync(dirname(file), { recursive: true }); const r = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: clip.scale || 1 } } : {}) }); writeFileSync(file, Buffer.from(r.data, 'base64')); return file; },
    sleep,
    /* hand the tab back as it is: nothing is closed */
    async close() { c.listeners.delete(onEv); await release(sessionId); if (!SESSIONS.size && !HOLD) await disconnect(); },
  };
  return api;
}
