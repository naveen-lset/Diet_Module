# Antz Diet Module

This repo holds two Antz prototypes, one per branch:

| Branch | Holds | Live |
|---|---|---|
| [`main`](https://github.com/naveen-lset/Diet_Module/tree/main) | **Diet Request & View**: viewing diets (Diet module) and raising and approving diet requests (Help Desk), phone and iPad, as released | https://antz-diet-module.pages.dev |
| [`Diet_Request_View`](https://github.com/naveen-lset/Diet_Module/tree/Diet_Request_View) | Diet Request & View: the next work, merged into `main` when a release is approved | |
| [`Diet_creations`](https://github.com/naveen-lset/Diet_Module/tree/Diet_creations/diet-module-v2) | **Diet v2 iPad**: creating and managing diets, and the Kitchen module, in the folder `diet-module-v2/` | https://antz-diet-v2-ipad.pages.dev |

The rest of this README is about Diet Request & View. Diet v2 has its own README in `diet-module-v2/` on `Diet_creations`.

Phone and iPad prototype of the Antz **Diet** module and the **Help Desk** diet requests, opened from the Antz Home (Modules › Diet, Modules › Help Desk).

**Live:** https://antz-diet-module.pages.dev

- **Diet:** browse diets by species (first) or by diet. Nothing sits above the Species wise | Diet wise tabs; requests live in Help Desk. A species opens with a dark header as the Antz app's species page (name, scientific name, Population · Sites · Sections · Enclosures). Cards show no animal count. Diet Details has a **PDF** icon that opens the diet as Kitchen & Diet's diet PDF, full screen (tap the page to zoom). Diet Details › Applied to lists the species (photo, name, scientific name) with the places under each; History also shows every request raised on the diet (open ones as steps to come).
- **Diet (more):** A species shows its diets at every level (species, site, section, enclosure, animal). A diet shows its details, certifications, notes, nutrition and its own change history. The app only views diets; editing stays on the web.
- **Help Desk:** list, raise and approve requests. The list has four tabs that fit the width: **Pending · Approved · Closed · All** (Closed = Rejected, Canceled, Deleted, as chips under it).
- **Diet requests** (functional spec of 30 Nov 2026): a temporary change to an existing diet, for set dates; the original diet is never edited and comes back on its own after the end date.
  - Two categories: **Food Quantity Change** (Increase Food · Decrease Food: the new amount per food; Stop Food: the whole diet, some foods or a feeding time) and **Diet Change** (Replace An Item · Suggest A New Item).
  - Any level (species, site, section, enclosure or animal); a species or diet page fills in what it already knows. A start date, an end date and a reason are required; **Review Request** shows the request as the approvers will see it before it is sent.
  - **Dietitian** (first) then **Head Nutritionist** (final): approve or reject only, no edits. Approving changes no diet.
  - **Kitchen** (Kitchen Requests: New · Scheduled · Done): **Acknowledge** → **Confirm Start Date** (as requested, or later with a reason; the end date stays) → **Updated**, which puts in a time-bound diet (or the stopped feeds) from the confirmed day to the end date. After the end date the request is **Completed** by itself.
  - Statuses: Pending Dietitian Approval · Pending Head Nutritionist Approval · Approved · Acknowledged · Scheduled · Updated · Completed · Rejected · Canceled.
- **For** (who it is for) follows Kitchen & Diet's species and scope pickers: search a species, then Species-wide · Site-wide · Section-wide · Enclosure-wide · Animal-wide, each with how many diets are set there.
- **After approval, other departments** (as the Antz app's Help Desk): the department's team moves a request to **In progress**, can set a **Job in charge**, then moves it to **Completed** with completion notes, team size, people involved and attachments. A completed request can be moved back to In progress, with a reason. The Approved tab has the chips All · Approved · In progress · Completed.
- **The diet shows its requests:** Diet Details › Overview shows a request on the way (Requested; an approved change that starts later; an approved request in words for the kitchen). Once approved, an **Updated** card says what changed and who approved it, and the changed lines stay marked for 7 days. The request links to the diet as it is now.
- **Layouts:** the phone drills in one screen at a time with bottom sheets. The iPad (portrait and landscape) uses a split view.
- **Sheets** follow the Antz design system: a sheet is for a short choice or a few facts, never opens another sheet, and is never a place Back returns to. Leaving a sheet for a page closes it for good. A record's extra actions sit in a menu under ⋮.

This is a front-end prototype. It has no backend and no login, and it runs on demo data.

## Run locally

There is no build step. Serve the folder over HTTP, because the Home build loads JSON and `file://` will not work.

```bash
python3 -m http.server 8766 --bind 127.0.0.1
```

Open http://127.0.0.1:8766/

### URL options

| Option | Values | Effect |
|---|---|---|
| `?f=` | `phone` · `portrait` · `landscape` | Device frame |
| `?as=` | `kiran` · `hydar` · `suresh` · `manoj` | Person you view as |
| `?fill` | | Fill the window with no frame (a real phone or iPad fills on its own) |

Example: http://127.0.0.1:8766/?f=landscape&as=suresh

The controls above the device frame (Frame · Viewing as · Home · Reset demo data · Copy to Figma) are prototype tools, not part of the app. **Copy to Figma** loads Figma's capture script (mcp.figma.com) on first use, copies the screen in the frame as editable Figma layers, and opens its bar (Entire screen · Select element); paste with Cmd+V in Figma.

## Demo people

| Person | Role | Diet | Help Desk |
|---|---|---|---|
| Kiran Rao (`kiran`) | Biologist | View; **Raise Request** on a species or a diet | Raises diet requests and follows them |
| Ravi Shankar (`ravi`) | Site Manager | View | Raises diet requests |
| Aparna (`hydar`) | Dietitian | View; certifies diets | First approval: approves or rejects |
| Nisha Menon (`nisha`) | Head Nutritionist | View | Final approval: approves or rejects what the Dietitian approved |
| Suresh Gowda (`suresh`) | Kitchen Head | View | Kitchen Requests: Acknowledge, Confirm Start Date, Updated |
| Manoj Kumar (`manoj`) | Kitchen Operator | View | Works with the Kitchen Head on approved requests |

## Project structure

```
.
├── index.html            Entry point: device frame, scripts in load order
├── css/
│   ├── module.css        Frames, layouts, diet parts, Help Desk cards, forms, motion
│   └── diet.css          The Diet side's own rules: the Updated card, the species header, the diet PDF viewer and page
├── js/                   Plain scripts sharing globals; load order is set in index.html
│   ├── masters.js        Sites, sections, enclosures, species, animals, items, stock (generated, do not edit)
│   ├── data.js           People, departments, feed times, diets, nutrients, seed requests, change history
│   ├── model.js          Diet in force per level, Help Desk statuses and rules, approvals (no DOM)
│   ├── ui.js             State, top bar, sheets, diet tables, cards, in-place redraw (morph)
│   ├── diets.js          Diet module screens
│   ├── history.js        A diet's change history
│   ├── versions.js       A species' Version History (v1, v2 … for the whole species) and View Diet
│   ├── calpick.js        The calendar popup and date field used by the request form
│   ├── helpdesk.js       Help Desk list, request facts, the request page (boxes), status bar, Activity
│   ├── form.js           New Request (and Edit): the departments' forms and the diet request types
│   ├── suggest.js        Diet change: Suggest a change (anybody), Review request, Save it as; the species (scope picker), diet and reason search sheets
│   ├── reqviews.js       The request page's diet parts: low stock, what changes, what approving does, the diet now, attachment tiles
│   ├── pdf.js            The diet PDF: one A4 page as Kitchen & Diet prints it, in a full-screen viewer
│   └── app.js            Router, Home frame, prototype controls, saving, frame fitting
├── assets/               Antz Design phone and tablet system (copied unchanged, do not edit)
│   ├── tokens.css
│   ├── antz.css
│   ├── inter-latin.woff2
│   ├── material-symbols-rounded.woff2
│   └── species/          Species photos by taxonomy id (sources in SOURCES.txt)
└── home/                 Copy of the Antz Home build, shown in the frame
    ├── index.html        Unchanged, except one script at the end that opens Diet / Help Desk from the module tiles
    ├── review.css
    └── assets/           Home images, icons and data
```

### Routes

| Hash | Screen |
|---|---|
| `#/home` | Antz Home |
| `#/diets/...` | Diet module |
| `#/history/...` | A diet change, opened from a diet's history |
| `#/diets/:species/v/:n` | View Diet: the diet as it read in version n of the species |
| `#/requests/...` | Requests, the third tab of Diet (My Requests · My Approvals · All) and request details |
| `#/new` | Help Desk › New Request |

## Development notes

- **Demo data** is saved in `localStorage` under the `STORE` key in `js/app.js` and reseeds each day. Seed dates are relative to today. Bump the key whenever the shape of the data changes.
- **Redraws** happen in place (`morph` in `js/ui.js`). Each screen carries a `data-k` key: a new key is a new screen, the same key is the same screen updated.
- **Hover** rules sit inside `@media (hover: hover)`, so tapped rows don't stay shaded on touch screens.
- **Motion** turns off with the system's Reduce motion setting.
- Don't name a new class `.thumb`: the species photos already use it.
- The look follows Antz Design: Inter only, Antz type sizes, weights up to 600, 44 px tap targets.
- **Figma alignment (20 Nov 2026):** screens follow the Antz Mobile Handoff Figma.
  - Help Desk follows the Request Module (25 Sep 2025): the request card, My Approvals | All, and the request page with a dark header, one fact per row, Activity and the status bar.
  - Species cards follow the Collection species list (Aug 2025).
  - iPad landscape follows the Hospital iPad (Sep 2026).
- **Labels** follow the Antz Labeling Guidelines.
  - Labels, tabs, headers, buttons and statuses use Title Case, small words too ("Skip A Feed").
  - Sentences and hints keep only the first word capitalised.
  - `tcase()` in `js/ui.js` turns a label into Title Case where it is shown.
- **Animals** go by their AID ("AID 215920"), as in every Antz module.
- **The diet request form** is the Figma Help Desk form (Request Module, 15 Jul 2025), in sections:
  - Request Details: Requesting To, Request Type (opens Select Request Type) and the Requester, a card that opens its people (the requester can be someone else; `raisedBy` keeps who raised it);
  - For: the Figma Animal Card For Selection;
  - the type's own sections: When, or What Changes · How Long · Why;
  - Describe Your Request, for Diet Requests only (a Diet Change says why under Why, and its title is made for it);
  - Attachments If Any;
  - Approval: who approves. The 30 Nov 2026 types show the Dietitian (First Approval) and the Head Nutritionist (Final Approval); older types keep the Approver card.
- **Diet requests of the 30 Nov 2026 spec (rev 40–42):** What Changes / What Stops opens with the diet card (kind and animals; Change › when the place eats more than one diet). Dates open Select Dates: One Day · Several Days (each day tapped) · A Week · Date Range (`calOpen` modes `'run'`); separate days go through as `r.dates`, one time-bound diet per stretch of days (`runsOf`). The food sheet (`lsHtml`) is the Stepper row: Daily Amount · Per Animal on the left, − amount + on the right, Today → new, % chips; Increase / Decrease can't go the wrong way, the step follows the amount (`stepFor`). Review Request: Request Type, Requested By, For · What Changes, Dates, Reason · Approval. The kitchen's Confirm Start Date offers From Today when the approvals came after the asked day (`kFirstDay`).
- **Suggest New Diet (rev 46):** replaces Suggest A New Item in Diet Change (`sugdiet`, kind `diet`). No foods to add: Instead Of (what they eat now), Change To (a search sheet of the species' other diet plans, `dfSugSheet`) and a text box (`sugDietSec`). Approved and updated, the chosen plan runs time-bound where their diet is set (plan.js `placeOf`) for the dates, then the usual diet again. The request page shows New Diet Plan with View Diet (Open Diet once updated).
- **Approvers see no stock (rev 46):** the Dietitian and Head Nutritionist get no low-stock banner, Delay, Low Stock tag or stock lines in Approve (they only approve or reject).
- **Certification (rev 45):** one line (`certCard`): who certified it, or, for the Dietitian, what changed on the web since it was last certified (`webChange`) or "New diet", with Certify; the change is marked in the same diet table until she certifies (`webMarks`). Her bell lists each diet to certify and opens its Diet Details. No web-team comments.
- **iPad (rev 43):** the right pane's top bar has a side toggle (`sideBtn`, `S.sideOff`) that hides the list. Open Diet in a request opens `#/requests/<id>/diet` (`reqDietAsg`): the diet in the request's place, Back to it, no Raise Request. While an updated request runs, its diet shows the Diet Changed strip (`dietChangedStrip`: made / over / stop) with the changed lines marked (`reqMarks`), and the place rows say "Diet Changed · REQ…". The Kitchen Note, Site Note (for the keepers) and Remark sit under the diet plan in Overview (`dietNotes`). Diet items carry notes (`ITEM_NOTES`, Kitchen & Diet's DietPlanItem.notes), shown under the item in the table, the item sheet and the PDF. The PDF icon is `assets/ds/pdf.svg` (`PDF_IC`, `fileIc`).
- **Priority** sits on the form's header, as the Figma's Priority Selection (Request Module, 12 Aug 2025). The round icon opens Set Priority (`prioBtn` / `prioMenu` in `js/ui.js`). Every department's form has it.
- **What Changes** edits the diet in the form itself (`foodEditor` in `js/form.js`): meal cards by feed time, one row per food. A tap opens the food's sheet (`lsHtml`), after the Figma's Quantity sheet: a big amount with − and +, ±25 / 50 %, then Food, Preparation, Cut Size and Days rows.
- **How Long** is a segment (From Now On · For Some Days · Every Year), then the start, the days or the season, and the dates drawn as a line (`howBlock`). **Why** is reason chips, More Reasons (a search sheet) and a text box (`whySec2`).
- **Sheets** (`drawOverlay` in `js/ui.js`):
  - Rows have no outline: white on the sheet colour, and the picked one is a soft green.
  - One sheet stays on screen while its content changes. A second step slides in, the height eases to the new content, and a sheet with search keeps one height.
  - Select Species (`spPickHtml` in `js/suggest.js`): a species opens with Species · Site · Section · Enclosure · Animal as pinned tabs. Under them is a list with its own search, grouped under pinned headings.
- **The request page** (`paneRequest` in `js/helpdesk.js`) follows the Hub's Incident record. A dark head shows the title, the site and the time, with the requester on a darker strip. Below it is one white box per subject. The boxes rise in one after another and the status bar slides up.
- - **Diet home** opens with a stats card above the tabs (Species · Diets · Certified · Uncertified at the site picked), as the Lab and Mortality modules. Each number opens its list (`dietStats` in `js/diets.js`).

## Branches

| Branch | Holds |
|---|---|
| `main` | Diet Request & View, stable: what is live on Cloudflare. Only merged into, never committed to directly. |
| `Diet_Request_View` | Diet Request & View, ongoing work. Feature branches start here and merge back here. |
| `Diet_creations` | The Diet v2 iPad prototype (Diet creation + Kitchen) in `diet-module-v2/`, built on `main`. |
| `feature/<short-name>` | One change each, e.g. `feature/diet-filters`; fixes use `fix/<short-name>`. Deleted once merged. |

```bash
git checkout Diet_Request_View && git pull
git checkout -b feature/diet-filters
# ...work and commit...
git push -u origin feature/diet-filters
```

Open a pull request from `feature/diet-filters` into `Diet_Request_View`. When a round is approved, open a pull request from `Diet_Request_View` into `main`, merge it, and deploy from `main`.

## Deploy

The site is deployed to the Cloudflare Pages project `antz-diet-module`, from `main`. Deploy a clean copy, so git and local files are not published:

```bash
rsync -a --exclude '.git' --exclude '.DS_Store' --exclude 'HANDOFF_*.md' ./ ../deploy-diet-module/
npx -y wrangler@3 pages deploy ../deploy-diet-module --project-name antz-diet-module --branch main --commit-dirty=true
```

## Credits

The species photos are the lead images of their Wikipedia articles, from Wikimedia Commons, under CC BY-SA or similar licences. Sources are in `assets/species/SOURCES.txt` and `home/assets/img/species/CREDITS.md`. Check each licence before any use outside this prototype.
