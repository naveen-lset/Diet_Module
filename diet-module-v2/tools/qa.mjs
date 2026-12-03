// node tools/qa.mjs [all|quick|<suite name>] — runs the suites one after another in ONE Node process, through one connection to the
// Dia that is already open, driving the prototype tab the owner has open (owner, 2 Dec 2026: never open Chrome or another Dia,
// never a new window or tab; one "Allow debugging connection?" per run).
// BASE=https://antz-diet-creation-request.pages.dev/index.html runs flows / review2 against the live link.
import { hold, closeAll, disconnect } from './cdp.mjs';

const ALL = [
  ['flows.mjs', 'landscape'], ['flows.mjs', 'portrait', { PL: 'a' }], ['flows.mjs', 'portrait', { PL: 'b' }], ['flows.mjs', 'portrait', { PL: 'c' }],
  ['cfgflows.mjs', 'landscape'], ['cfgflows.mjs', 'portrait'], ['reqflows.mjs', ''], ['kflows.mjs', 'landscape'], ['kflows.mjs', 'portrait'],
  ['review2.mjs', 'landscape'], ['review2.mjs', 'portrait'], ['gest.mjs', ''],
  ['audit.mjs', 'landscape'], ['audit.mjs', 'portrait'], ['corner.mjs', 'landscape'], ['corner.mjs', 'portrait'], ['spacing.mjs', 'landscape'],
];
const PLAN = { all: ALL, quick: [['review2.mjs', 'landscape'], ['review2.mjs', 'portrait']] };
const which = process.argv[2] || 'all';
const list = PLAN[which] || ALL.filter(([f]) => f.replace('.mjs', '') === which);
if (!list.length) { console.log(`No suite "${which}". Use all, quick or one of: ${[...new Set(ALL.map(x => x[0].replace('.mjs', '')))].join(', ')}`); process.exit(2); }

hold(true);
let n = 0;
for (const [file, frame, env = {}] of list) {
  n++;
  console.log(`\n=== ${file} ${frame} ${Object.entries(env).map(([k, v]) => `${k}=${v}`).join(' ')}`.trimEnd());
  const was = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  Object.assign(process.env, env);
  process.argv.length = 2; if (frame) process.argv[2] = frame;
  try { await import(new URL(`./${file}?run=${n}`, import.meta.url)); }
  catch (e) { console.log('SUITE STOPPED:', String(e && e.message || e).split('\n')[0].slice(0, 300)); if (/remote control|allow the connection|No Dia tab|Dia is not open/.test(String(e && e.message))) break; }
  await closeAll();   /* a suite that stopped part-way still hands the tab back */
  for (const [k, v] of Object.entries(was)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
}
await disconnect();
console.log('\n=== DONE (the prototype tab is handed back; nothing was opened or closed)');
