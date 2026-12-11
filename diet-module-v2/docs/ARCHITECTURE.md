# Architecture

How the prototype's code is put together. There is no framework, bundler or build step: plain scripts share globals and are loaded in order by `index.html`.

## Page and layers

`index.html` holds the iPad frame and five layers, from bottom to top:

| Layer | Holds | Drawn by |
|---|---|---|
| `#app` | The pages (one or two containers) | `render()` in `js/app.js` |
| `#flow` | Full-screen forms: the diet editor, New Request, the item screen | `openFlow()`, `drawFlow()`, `closeFlow()` in `js/ui.js` |
| `#ovl` | Sheets: Bottom sheet, the Filter by popup, the Filter screen, small centred cards (confirm) | `openSheet()`, `sheetStep()`, `stepBack()`, `drawSheet()`, `closeSheet()` |
| `#pop` | Menus (⋮), every dropdown's list (under its field), Set Priority, Quick Options | `openMenu()`, `pickOpen()`, `closeMenu()` |
| `#toast` | The toast | `toast()` |

Inside `#pop` the menu sits above its veil (`#pop .menuveil` z-index 55, `#pop .menu` 57), so a tap on a menu item reaches the item; a tap anywhere else lands on the veil and closes the menu.

Script order (see `index.html`): `masters.js` → `data.js` → `model.js` → `ui.js` → `table.js` → `record.js` → `v-species.js` → `v-diets.js` → `v-changes.js` → `v-tools.js` → `editor.js` → `flows.js` → `requests.js` → `k-data.js` → `k-packing.js` → `k-pages.js` → `app.js`.

## State

| Global | Where | Holds |
|---|---|---|
| `D` | `js/model.js` | All demo data: diets (`D.plans`), history, requests, items, places; Kitchen in `D.k` |
| `S` | `js/ui.js` | UI state: user, frame, portrait layout, filters, open tabs, the picked site |
| `ED` | `js/editor.js` | The diet being created or edited (`ED.draft`: feeds, bands, quantity mode, notes) |
| `IT` | `js/editor.js` | Add Items / the item screen: the ticked foods (`IT.sel`), their details (`IT.det`), the open one (`IT.open`) |
| `FLOW`, `SHEET` | `js/ui.js` | The open full-screen form and the open sheet (with its current step) |

Rules that don't touch the DOM live in `js/model.js` (kinds, validity, precedence, certification, sharing, versions, history events) and `js/k-data.js` (the Kitchen quantity rule).

## Rendering

- Every screen is a function that returns an HTML string (`vOverview()`, `vSpecies()`, `itDetailsView()` …). Event handlers are inline `onclick` strings that call global functions.
- `render()` builds the page for the current route and redraws it **in place** with `morph(el, html)` (`js/ui.js`): elements that stay the same are kept, so focus, scroll and running animations survive a redraw.
- Each screen carries a `data-k` key. A new key means a new screen; the same key means the same screen, updated.
- Sheets and forms redraw the same way (`drawSheet()`, `drawFlow()`), keeping the focused field and its caret.
- The sliding highlight under tabs and switches (`<i class="hl">`) is placed by `positionHl()` after each redraw.

## Routing

- Hash routes: `route()` splits `location.hash` (`#/species/135332/site/57` → `['species', '135332', 'site', '57']`); `view(parts)` picks the page; `go(hash)` navigates.
- **Every load starts on `#/home`.** A small script at the end of `js/app.js` replaces the hash on load; `?open=species|kitchen` starts inside a module instead.
- `#/dash` (an old route) is redirected to `#/overview`.
- Pages are listed in `PAGES` (Diet) and `KPAGES` (Kitchen) in `js/app.js`, each with its title, icon and who may see it. Quick Options (`QO_GO` in `js/v-diets.js`) opens the Diet pages.

### Adding a Diet page

1. Add a row to `PAGES` (`[key, title, icon, () => can(...)]`).
2. Add a `case` to `view()` in `js/app.js` returning the page's HTML.
3. Add its entry to `QO_GO` so Quick Options can open it.

## Saving

- `storeSave()` writes `{ day, D, S: { user, frame, site, pl } }` to `localStorage` under `STORE` (`antz-diet-v2-5`).
- On load, saved data from today is used; otherwise the data is reseeded (`SEED(TODAY)`, `KSEED()`) so seed dates stay relative to today.
- **Bump `STORE` whenever the data's shape changes**, or browsers keep loading the old shape.
- Reset demo data (prototype controls) clears it and reseeds.

## Cache versions

Every CSS and JS link in `index.html` ends in `?v=N` (18 places). Raise N for every release so iPads and browsers fetch the new files. `tools/serve.py` sends no-cache headers for local work.

## Motion

- `calm()` (`js/ui.js`) is true when the system's Reduce motion is on; animations check it and skip.
- Examples: sheets slide in and out; Quick Options opens as an animated card; in Add Items, Next folds the filled food and unfolds the next (`itdMove()` animates each card's height, then fades the opened card's rows in).

## Type and clipping

The design system's type tokens set `line-height: 1`. A one-line text that hides its overflow (for the "…") would cut the tails of g, y and p. Such texts get `padding-block: .2em; margin-block: -.2em` (one rule at the end of `css/v2.css`): room inside, the same taken back outside, so nothing moves. Add any new ellipsis text to that rule.

## Tests

`tools/` holds browser suites that drive the prototype in a tab that is already open, over the DevTools protocol (`tools/cdp.mjs`, Node 22, no dependencies). See [tools/README.md](../tools/README.md).
