# QA tools (the Dia that is already open, no dependencies; Node 22)

Serve the prototype first: `python3 tools/serve.py . 8790` (from `diet-module-v2/`; no-cache static server).

**Browser rule (owner, 2 Dec 2026):** never open Chrome, never start a second Dia, never open a window or tab. `cdp.mjs` connects to the
Dia that is already open and drives the prototype tab already open in it (`http://127.0.0.1:8790/…`, or the live link's tab with `BASE`);
at the end it hands the tab back (emulation cleared, detached). Dia asks *Allow debugging connection?* once per connection.
- **Once:** in Dia open `chrome://inspect/#remote-debugging` and turn on *Allow remote debugging for this browser instance*.
  Without it the tools stop with that instruction; they never start another Dia.
- **Run everything through one connection:** `node tools/qa.mjs` (all suites), `node tools/qa.mjs quick` (review2 in both frames),
  or `node tools/qa.mjs flows`. Single scripts (`node tools/flows.mjs`) still work, one Allow each.
- `BASE=https://antz-diet-v2-ipad.pages.dev/index.html` runs flows / review2 against the live link.
- Screenshots go to `$QA_OUT` (default `/tmp/diet-v2-qa`).

| Script | Checks |
|---|---|
| `node tools/flows.mjs [landscape|portrait]` | Diet flows, 77 (`PL=a|b|c` for portrait layouts) |
| `node tools/reqflows.mjs` | Diet Requests, 27 |
| `node tools/kflows.mjs [landscape|portrait]` | Kitchen, 54 (incl. the Filter screen) |
| `node tools/cfgflows.mjs [landscape|portrait]` | Diet configuration against live's rules, 59 (kinds, checks, item sheet, cadence, units, scheduled edit, reason, Delete Override, Restore, prefill) |
| `node tools/audit.mjs [frame] [as]` | type / icons / overflow / small targets / centring |
| `node tools/corner.mjs [frame]` | concentric corners |
| `node tools/gest.mjs` | gestures, 8 |
| `node tools/review2.mjs [frame]` | the owner's eleven points of 2 Dec (night) + Copy / Paste Diet, 30 |
| `node tools/qa.mjs [all\|quick\|name]` | every suite in one process, one Dia connection |
| `node tools/spacing.mjs [frame]` | off-scale gaps, radii, type, weights; card styles |
| `node tools/ba.mjs <name> <frame>` | screenshots of 8 key screens into `$QA_OUT/shots/<name>` |
| `node tools/refshots.mjs '<json>'` | screenshots of other builds (Design Hub references) |

Run them one at a time (or through `qa.mjs`): parallel runs can flake on motion checks.
