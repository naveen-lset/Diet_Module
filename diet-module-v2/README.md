# Antz Diet v2 · iPad prototype

iPad prototype of the Antz **Diet** module (creating and managing diets) and the **Kitchen** module, opened from the Antz Home (Modules › Diet, Modules › Kitchen). It rebuilds the Diet and Kitchen pages of the Kitchen & Diet web app for the iPad, in landscape and portrait, using the Antz phone and tablet design system.

**Live:** https://antz-diet-creation-request.pages.dev ("Diet Creation & Request"; on the Design Hub as Diet and Kitchen › Diet Creation & Request › Tablet). Until 3 Dec 2026 it was https://antz-diet-v2-ipad.pages.dev, which still serves the build of 3 Dec morning.

This is a front-end prototype. It has no backend and no login, and it runs on demo data saved in the browser.

- **Diet:** the Diet Dashboard, Diet by Species, Diet Details, the diet editor (create, edit, adopt, prefill, feeding times, foods, amounts), sharing, certification, history, Diet Requests, the Diet Directory, Diet Changes, Import Diet and Diet Duplicates.
- **Kitchen:** Packing (stations and calculations), the Packaging list, the Prep Sheet and the Kitchen Dashboard, with the Kitchen & Diet quantity rule.

## Documentation

| Document | What it covers |
|---|---|
| [docs/DIET.md](docs/DIET.md) | Every Diet screen and flow: Dashboard, species, Diet Details, the editor, sharing, certification, requests, the other pages |
| [docs/KITCHEN.md](docs/KITCHEN.md) | The Kitchen pages, how quantities are worked out, who sees what |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the code works: scripts, state, rendering, routing, overlays, saving, cache versions |
| [docs/UI-GUIDELINES.md](docs/UI-GUIDELINES.md) | The design-system parts used and the layout rules every screen follows |
| [tools/README.md](tools/README.md) | The browser test suites and how to run them |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each release |

## Run locally

There is no build step. Serve the folder over HTTP: the Home loads JSON, which a `file://` page cannot do.

```bash
python3 tools/serve.py . 8790     # a static server that sends no-cache headers
# or
python3 -m http.server 8790
```

Open http://127.0.0.1:8790/index.html

### URL options

| Option | Values | Effect |
|---|---|---|
| `?f=` | `landscape` · `portrait` | iPad frame |
| `?pl=` | `a` · `b` · `c` | Portrait layout (default `b`, see [docs/UI-GUIDELINES.md](docs/UI-GUIDELINES.md#portrait-layouts)) |
| `?as=` | `dietitian` · `manager` · `kitchen` · `admin` · `biologist` · `sitemanager` · `nutritionist` (or the first name: `aparna`, `narendra`, `suresh`, `deepa`, `kiran`, `ravi`, `nisha`) | Person you view as |
| `?open=` | `species` · `kitchen` | Opens the Diet module or the Kitchen module instead of the Home |
| `?fill` | | Fills the window with no frame (a real iPad fills on its own) |

Example: http://127.0.0.1:8790/index.html?f=portrait&as=kitchen&open=kitchen

Every load and reload starts on the Home, whatever `#/…` the address carries; `?open=` is the way to start inside a module.

**Prototype controls** above the frame (Frame · Portrait layout · Viewing as · Reset demo data) are tools for review, not part of the app.

## Demo people

Permissions are the `perms` of each person in `js/data.js` (`can(p)` in `js/model.js`; there is no blanket Super Admin rule, so a new permission goes on Deepa too). `masters` opens Diet Masters: the Dietitians (Aparna, Amruth), the Head Nutritionist (Nisha) and the Super Admin (Deepa).

| Person | Role | Can |
|---|---|---|
| Aparna (`dietitian`) | Dietitian | Create and edit diets; certify as the dietitian; verify; first approval of diet requests; Diet Masters |
| Narendra Murthy (`manager`) | Diet Manager | Create, edit, share and import diets; verify updates |
| Suresh Gowda (`kitchen`) | Kitchen Operator | View diets; confirm them for the kitchen; Kitchen Packing and Prep Sheet; the kitchen steps of diet requests |
| Deepa Iyer (`admin`) | Super Admin | Everything (Diet Masters too), plus copy or move between scopes, unlink, assign or withdraw certifications, merge duplicates, every Kitchen page |
| Kiran Rao (`biologist`) | Biologist | Raises diet requests and follows them |
| Ravi Shankar (`sitemanager`) | Site Manager | Raises diet requests for his site and follows them (5 Dec 2026: a Biologist or a Site Manager raises) |
| Nisha Menon (`nutritionist`) | Head Nutritionist | Final approval of diet requests; Diet Masters |

Amruth Reddy (Dietitian) and Manoj Kumar (Kitchen Operator) appear in the data but are not in the Viewing as list.

A diet certified by a dietitian is **locked** for everyone except the person who certified it and a Super Admin.

## Project structure

```
diet-module-v2/
├── index.html          Entry point: the iPad frame, the overlay layers, scripts in load order (each with ?v=N)
├── css/
│   └── v2.css          Layout, frames and every part the design-system library doesn't have
├── js/                 Plain scripts sharing globals; the load order is set in index.html
│   ├── masters.js      Sites, sections, enclosures, species, animals, items (the masters, copied from the Diet Request module)
│   ├── data.js         People and roles, time bands, preparations, cut sizes, reasons, nutrients, mixes, demo places, diets and history
│   ├── demo-more.js    Review data (5 Dec 2026): 136 more species to make 150, their places, animals, diets of every kind and state, requests (seeded, the same every load)
│   ├── model.js        The Kitchen & Diet rules: kinds, validity, precedence, certification, sharing, versions, history events (no DOM)
│   ├── ui.js           State, the in-place redraw, sheets, menus, dropdowns, date picker, confirm box, toast, full-screen forms
│   ├── table.js        The diet table (Time, Day, Item, Daily Amt; by sex; band columns) and Nutrition
│   ├── record.js       One diet: certification, tabs (Overview · Nutrition · Applied To · History), the ⋮ menu
│   ├── v-diets.js      Diet Dashboard, Quick Options, Diet Directory
│   ├── v-species.js    Diet by Species
│   ├── v-changes.js    Diet Changes
│   ├── v-tools.js      Import Diet and Diet Duplicates
│   ├── editor.js       Create, edit, adopt, prefill, feeding times, Add Items, the item screen, activation date
│   ├── requests.js     Diet Requests, as the live module: cards, the request page, approvals, kitchen steps, the form + Review Request
│   ├── v-masters.js    Diet Masters: Items · Mixes · Recipes, the stepped add page, New Category / Type, Create from Add Item
│   ├── flows.js        Certify, kitchen confirm, verify, lifecycle, restore, copy, replace, add and move species, unlink, PDF
│   ├── k-data.js       Kitchen data and the quantity rule (packages, stations, calculations)
│   ├── k-packing.js    Kitchen Packing: stations, packages, labels, calculations
│   ├── k-pages.js      Packaging list, Prep Sheet, Kitchen Dashboard
│   └── app.js          Router, page headers, which container is in front, gestures, saving, prototype controls, frame fitting
├── assets/             Antz phone and tablet design system (tokens.css, antz.css copied unchanged), fonts, icons,
│   ├── species/        species photos by taxonomy id (sources in SOURCES.txt)
│   ├── empty/          empty-state illustrations
│   └── prio/           priority icons
├── home/               Copy of the Antz Home build shown in the frame; its Diet and Kitchen cards open the modules
│   └── assets/         Home images, icons and data (species photo credits in img/species/CREDITS.md)
└── tools/              Browser test suites and the no-cache server (see tools/README.md)
```

### Routes

| Hash | Screen |
|---|---|
| `#/home` | Antz Home |
| `#/overview` | Diet Dashboard (`#/dash` redirects here) |
| `#/species` · `#/species/:tsn` · `#/species/:tsn/:scope[/:ref][/:plan]` · `#/species/:tsn/history` | Diet by Species, a species, a scope, a diet |
| `#/requests[/…]` | Diet Requests and one request |
| `#/diets[/…]` | Diet Directory |
| `#/changes[/…]` | Diet Changes |
| `#/import` | Import Diet |
| `#/dupes` | Diet Duplicates |
| `#/kitchen/packing` · `#/kitchen/packaging` · `#/kitchen/prep` · `#/kitchen/dashboard` | Kitchen pages |

## Development notes

- **Plain scripts, no framework.** Each screen is a function returning an HTML string; `render()` redraws in place with `morph()`. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- **Demo data** is saved in `localStorage` under the `STORE` key in `js/app.js` (`antz-diet-v2-9`) and reseeds once a day. Bump the key whenever the shape of the data changes.
- **Cache versions.** Every CSS and JS link in `index.html` carries `?v=N`. Raise N (all 18 places) whenever you ship, so browsers fetch the new files.
- **Design system first.** Use the parts in `assets/antz.css` as the library specifies them; add CSS to `css/v2.css` only for what the library doesn't have. See [docs/UI-GUIDELINES.md](docs/UI-GUIDELINES.md).
- **Motion** turns off with the system's Reduce motion setting (`calm()` in `js/ui.js`).
- **Names, not IDs.** Diets are shown by their names; a diet's ID appears once, in its details.

## Tests

The suites in `tools/` drive the prototype in a browser tab that is already open (they never start a browser). See [tools/README.md](tools/README.md).

## Deploy

Cloudflare Pages project **antz-diet-creation-request** (since 3 Dec 2026; was `antz-diet-v2-ipad`). Deploy a clean copy without the notes and the tools:

```bash
rsync -a --delete --exclude .DS_Store --exclude README.md --exclude 'HANDOFF_*.md' --exclude CHANGELOG.md \
  --exclude docs --exclude tools --exclude .git --exclude .wrangler --exclude .gitignore ./ /tmp/deploy-v2/
npx -y wrangler@3 pages deploy /tmp/deploy-v2 --project-name antz-diet-creation-request --branch main --commit-dirty=true
```

Raise the `?v=N` cache version first, and add the release to [CHANGELOG.md](CHANGELOG.md). Then update the Design Hub entry `antz-kitchen/diet-creation-and-request/tablet` with the new deploy link.

## Credits

- Antz phone and tablet design system: `assets/tokens.css`, `assets/antz.css` (Antz Web Components library).
- Inter and Material Symbols Rounded fonts.
- Species photos: see `assets/species/SOURCES.txt` and `home/assets/img/species/CREDITS.md`. Kitchen photo: CC0 (`home/assets/img/SOURCES-kitchen.txt`).
