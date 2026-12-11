# Tests and tools

Browser test suites for the prototype. Node 22, no dependencies. They talk to the browser over the DevTools protocol (`cdp.mjs`).

## Serve the prototype

```bash
python3 tools/serve.py . 8790     # from diet-module-v2/; a static server that sends no-cache headers
```

## Mockups

- `mockups/requests/` — the Diet Requests mockup (10–11 Dec 2026), waiting for the owner's pick. `python3 tools/mockups/requests/serve.py . 8791`, then http://127.0.0.1:8791/mock/requests.html; check: `JSDOM=<path to a node_modules/jsdom> node tools/mockups/requests/check.cjs`.

## How the suites reach the browser

The suites **never start a browser, open a window or open a tab.** `cdp.mjs` connects to a Chromium-based browser that is already running and drives the prototype tab already open in it; at the end it hands the tab back as it was (emulation cleared, detached).

1. Once, in the browser: open `chrome://inspect/#remote-debugging` and turn on **Allow remote debugging for this browser instance**. (`cdp.mjs` looks for the browser's `DevToolsActivePort` file; it is set up for Dia: `~/Library/Application Support/Dia/User Data`.)
2. Open http://127.0.0.1:8790/index.html in a tab (or the live link, with `BASE`, see below).
3. Run a suite. The browser asks **Allow debugging connection?** once per connection; the suite waits up to two minutes.

Without the setting, or without the prototype tab, the suites stop and say what to do.

## Run

```bash
node tools/qa.mjs            # every suite through one connection (one Allow)
node tools/qa.mjs quick      # review2 in both frames
node tools/qa.mjs flows      # one suite
node tools/flows.mjs         # a single script on its own (one Allow)
```

- `BASE=https://antz-diet-creation-request.pages.dev/index.html node tools/flows.mjs` runs against the live link (open it in a tab first).
- Screenshots go to `$QA_OUT` (default `/tmp/diet-v2-qa`).
- Run suites one at a time, or through `qa.mjs`: parallel runs can flake on motion checks.

## Suites

| Script | Checks |
|---|---|
| `flows.mjs [landscape\|portrait]` | Diet flows end to end (`PL=a\|b\|c` for the portrait layouts) |
| `cfgflows.mjs [landscape\|portrait]` | Diet configuration against the web app's rules: kinds, checks, the item screen, feeding days, units, scheduled edits, reasons, Delete Override, Restore, prefill |
| `reqflows.mjs` | Diet Requests: raise, approve, kitchen steps; Quick Options |
| `kflows.mjs [landscape\|portrait]` | Kitchen pages, including the Filter screen |
| `review2.mjs [frame]` | Review points: Home on load, Dashboard, Quick Options, Add Items accordion and its dropdowns, Feeding Days panel, ⋮ menus |
| `gest.mjs` | Gestures (swipes, the sliding list) |
| `audit.mjs [frame] [as]` | Type, icons, overflow, small tap targets, centring |
| `corner.mjs [frame]` | Concentric corners |
| `spacing.mjs [frame]` | Off-scale gaps, radii, type sizes and weights; card styles |
| `ba.mjs <name> <frame>` | Screenshots of eight key screens into `$QA_OUT/shots/<name>` |
| `refshots.mjs '<json>'` | Screenshots of reference builds |
| `qa.mjs [all\|quick\|name]` | Every suite in one process, one connection |
