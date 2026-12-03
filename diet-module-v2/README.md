# Diet v2 · iPad prototype

The Diet pages of the live Kitchen & Diet web app, rebuilt for the iPad in two columns. It includes Diet by Species, the Directory, the Dashboard, Diet Changes, Import Diet and Diet Duplicates, and every flow on them. It uses the Antz phone and tablet design system: `assets/tokens.css` and `assets/antz.css` are copied unchanged from the Web Components library.

## Open it

- **No server is needed.** Double-click `index.html`; it works from `file://`.
- **Or serve it:** run `python3 -m http.server 8790` in this folder, then open http://127.0.0.1:8790/index.html.
- **URL options:**
  - `?f=landscape` or `?f=portrait`
  - `?pl=a`, `?pl=b` or `?pl=c` picks the portrait layout (see below)
  - `?as=dietitian`, `?as=manager`, `?as=kitchen` or `?as=admin`
  - `?fill` fills a real iPad's screen.
- **Prototype controls** (above the frame): frame, portrait layout (in portrait), viewing as, and Reset demo data.
- The demo data is saved in this browser under the key `antz-diet-v2-4`. It reseeds once a day.

## The layout

- **No rail: two containers only.** Diet opens on the **Diet Dashboard**; its floating **Quick Options** button (bottom right) opens a menu of the other Diet pages (Species, Requests, Directory, Changes, Import, Duplicates). Every other Diet page's header shows Back (to the Dashboard) and the page's name; there is no page menu (owner, 3 Dec 2026). Kitchen's header still opens its page menu. The avatar beside it switches who you view as.
- **Two columns on every page.** The left column chooses and the right column shows:
  - **Species:** the species list drills into one species (photo, facts, the five scopes, places and their plans). The right column shows the diet.
  - **Directory:** every diet; shared slots fold onto their owner.
  - **Dashboard:** the numbers are on the left. Tapping one shows its species, people or sites on the right. Diet Activity is the default on the right.
  - **Changes:** day tiles, type chips and the grouped list on the left. One change on the right, with a Was / Now table.
  - **Import:** the files queue on the left. On the right, the selected file's steps: resolve, then preview, then save.
  - **Duplicates:** the pairs on the left. On the right, the pair side by side, its differences and the merge.
- **The diet editor** is a full-screen form: live's create popup in three steps, or live's edit page (see *Diet configuration* below).
- **Two-column pickers:** Replace Diet, Move to Another Diet, Add Species and Adopt each show species on the left and a preview on the right.
- **Components follow the Antz design system's tablet specs** (antz-design-system-v2, `library/m-*.html`). The owner asked on 30 Nov: "Are you using proper components for iPad?" No native browser controls or popovers are left.
  - **Bottom sheet:** full screen width, up to 90 % tall. Title bar 20 / 16 with a shadow; pale-green body, padding 16; footer buttons 56 tall, half each. Only one sheet at a time: a list opened from inside a sheet swaps that sheet's content.
  - **Dropdown:** a 56 px field that opens a Bottom sheet titled with its label. Option rows have a radio; search appears with more than 7 options. A tap chooses and closes.
  - **Date field:** opens a Bottom sheet titled with its label: a month panel, 36 px days, Cancel + Done.
  - **Picker field** (records such as a diet): once picked, the record's row takes the field's place, with a Coral remove icon.
  - **Filter by:** the 326 px centred popup, for one-of filters (Certification, Updates).
  - **Confirm:** 358 px centred, buttons 56 tall.
  - **Menu (⋮)** for record actions and the page switcher.
  - **Field spacing:** 12 between a label and its field, 16 between paired fields.
- **Pure pass:**
  - No helper or explanation lines. Checks appear only after Create, Save or Send is tapped.
  - One spacing rhythm: 20 px inside a container (16 in portrait), 24 between sections, 12 inside one.
  - Plain section headings, no icons.

## Portrait: three layouts to pick from (1 Dec 2026)

The owner: "Landscape is fine, but portrait needs more work and iterations." At 834 px, a 300 px list beside the record left both containers cramped. The design system has no tablet portrait layout, so the prototype offers three. Switch between them with **Portrait layout** in the prototype controls, or `?pl=`.

| | What it does | Based on |
|---|---|---|
| **A · Side by side** | Both containers stay. Parts that were cramped now fit a narrow container: list statuses go under the name, foot buttons go to two lines rather than wrap their words, and date pairs stack in the form panel. The list can still be folded away. | the 30 Nov layout, fixed |
| **B · List slides over** (default) | The record takes the whole width. With nothing picked yet, the list is the whole page. Tapping a species opens its diet full page (owner, 1 Dec: "make it full page if I click one species"). The list slides in over the record (400 px, the one overlay dim) from the header's list button or a swipe from the left edge; picking a row slides it away; tapping the dim, swiping it left or Escape closes it. | Apple split view in portrait |
| **C · One at a time** | The list takes the whole width. Picking a row brings the record in, with a back arrow. Swipe from the left edge to go back. On the Dashboard, a Diet Activity row opens the activity. | Material list-detail on a medium screen |

**When the record comes forward (B and C):**
- Tapping a list row, or the row that is already picked, opens the record.
- Drilling into a species keeps the list in front.
- Switching pages starts on the list.
- Anything started from the record (a link, its menu, a sheet, a flow opened from it) keeps the record in front, and a diet created from the list opens when you save.
- A page with nothing picked yet always shows the list.

**Forms in B and C** (New Diet, New Diet Request) are one scroll, not two panels:
- New Diet: settings first (two columns), then Feeding Times, then Notes and Name. The nutrition strip stays at the bottom while the table is on screen.
- New Diet Request: the diet and What Do You Need, then the diet's foods to mark, then When, Why and Priority. When and Why appear once a diet is picked.

**Diet configuration, 2 Dec 2026** (owner: "Diet Configuration has to be proper. Don't add any additional features. Go through the Diet & Kitchen module… make the end-to-end flow"). Every field, label and rule follows live's `DietPlanEditorDrawer` (the spec is in the session scratchpad, `live-config-spec.md`). Only the layout is the tablet's. The owner's medical iPad flow inspired the order: choose the foods, then fill the amounts for all of them, then save.
- **Create = live's popup, three steps:** a step strip under the bar (✓ once seen and clear; only seen steps can be tapped), Back / Next / Create Plan in a bottom bar, and the first problem on the bar's left.
  1. **Basic Information:**
     - Start: New Diet | Adopt Existing.
     - Kind: before a base exists, only Base can be picked and the others are greyed. With a base: Seasonal · Time-Bound · Age Group · Weight Group at species scope; Year-Round · Seasonal · Time-Bound at a place.
     - Dates: seasonal day and month, or time-bound From – To.
     - The age or weight group.
     - Daily Amounts: Standard | By Sex | By Age | By Weight, with the bands.
     - The seasonal overlap shows live.
     - Adopt shows the ranked species and the diet preview below. Create Plan then saves a sharing slot.
  2. **Feeding Times:**
     - Prefill From Base Diet, Prefill From Diet (species → their diets with a preview → Copy This Diet), Add Time Band.
     - Each band has its time pill (Any Time, Ad Libitum, the saved bands; times already used are greyed), its count and note, + Item · + Mix · + Recipe, and ⋮ Band Note · Copy Band · Delete Band.
     - The table: No. · Item ("or …") · Preparation · Feeding Days (M T W T F S S) · Unit · Daily Amount · Notes · remove.
  3. **Daily Amounts:** the quantity switch, then every food's amounts. Standard has "Daily Amount". By Age or By Weight has "Daily" plus one column per band. By Sex has Female, Male and Unknown Sex; a blank Female or Male means the Daily amount. Then Why This Change? (Reason, Remarks), for everything but the first base, and Notes (Kitchen Note, Site Note, Remark).
- **Create Plan:** the checks, in live's wording and naming diets, not IDs:
  - band content;
  - duplicate times;
  - the bands;
  - the reason;
  - the server rules, including "must differ from the base diet".

  Then **When Should This Diet Take Effect?** (Today | Tomorrow | Pick a Date; not before today; not after a time-bound diet's end). There is no success toast; the new diet opens.
- **Edit = live's drawer, one page:**
  - Basic Information: the dates or group if any; the quantity mode, which the base doesn't have; the bands.
  - Feeding Times (N).
  - Notes.
  - The bar holds Delete Override (place diets → Deactivate), Cancel and Next. Next leads to **Why This Change?** (a reason is required for every edit, the base too), then Save Changes, then the activation sheet.
  - A shared diet first asks **Edit for All N Species** or **Only for {Species} (Make a Copy)**.
- **The item sheet** (Add or Edit Item / Mix / Recipe):
  - the food, with Change;
  - Prep | Cut;
  - Alternatives: "or" an item, Qty, Unit, ⋮ Add Note / Remove, its own Prep | Cut;
  - Feeding Days: Weekly with All · Weekdays · Weekend, Every Few Days, or Monthly, with the line "Next: Wed, 2 Dec · …";
  - Notes.

  It ends with Cancel · Add to Band, or Remove · Save. Closing with changes asks "Discard the Changes to This Item?". Amounts are typed in the table, as live.
- **Live behaviour kept:**
  - a new plan starts on one Any Time band;
  - Delete Band and remove line have no confirm, and the last band empties rather than going;
  - a unit change converts the amounts;
  - an edit with a later activation date waits as the diet's scheduled revision (`p.next`; the kitchen packs it from that day; History says "Takes effect …");
  - Restore Version brings back the quantity mode and bands;
  - Make a Copy keeps neither the group, the mode nor the reason.
- **Removed, because live doesn't have them:**
  - the nutrition strip;
  - the Name row (the name is still made automatically);
  - the success toasts;
  - the "Questions first" sheet. Its questions are now step 1, still asked first.
- **Not built (live features that create masters):** "Create “x”" for a new diet item, the New Mix / New Recipe / Duplicate tab, and creating a new Prep or Cut.
- **Tests:** `tools/cfgflows.mjs`, 59 checks; `tools/flows.mjs`, now 77.
- **Bottom bar, 2 Dec (owner: "Next, I don't want this much length"):** the buttons keep their own width on the right in every frame.

**The actual screen, 2 Dec (owner: "Why padding left, right, top and down? It has to show the actual screen"):** the containers now fill the screen. There is no gap at the screen's edges (`--gut` is 0), and where two containers stand side by side one hairline divides them. The screen's own 24 px corner clips the containers' outer corners. The full-screen forms' two panels do the same. Content padding inside a container is unchanged. This replaces the corner rule below: the Old PDF pill keeps 24 from the corner instead.

**Corners, 1 Dec (owner: "outer r = inner r + padding"):** the screen's corner is the container's 16 plus the gap to it (`--gut`, 12 in landscape and 10 in portrait), so the containers, the sliding list and the form panels follow the screen's curve. The form's top-right action follows it too. Labels sit in the middle of their pills (the day switch's were off). The scratchpad's `corner.mjs` measures every nested pair of rounded corners.

**Outlines, 1 Dec (owner: "remove outline, this kind of"):** option rows, pick rows and choice tiles have no outline. They are white on a sheet and page-coloured on a white panel; the chosen one is Surface green.

**Add a Species to a diet:** names instead of diet IDs. The action reads "Add 4 Species". Group headings keep the panel's padding. In a narrow panel, a species' status and its Overwrite / Keep Its Diet choice go under its name.

**Foods: Item, Mix, Recipe, as in live** (owner, 1 Dec: "in Web: item, mix, recipe, different different"):
- Each feeding time has **Item · Mix · Recipe**, as live's + Item + Mix + Recipe.
- Changing a food shows an **Item | Mix | Recipe** switch.
- **Items** are filed by category › item type, as in live Masters: Fruits & Vegetables › Fruit, Vegetable; Grains & Seeds; Meat & Fish; Dairy & Eggs; Live Feed. The sheet groups them by type.
- **Mixes and recipes** have their own categories (Fruit Mixes, Porridges…), and the most-used come first.
- A **mix** shows its ingredients' shares (Banana 50% · Papaya 30%). A **recipe** shows only what goes into it, as live does.
- The sheet: search ("Search by mix name or item"), then category chips with counts.
- **Not built:** live's "Create 'x'" for a new item, and the New Mix / New Recipe form inside the sheet.

**Bottom sheets, to the design system's tablet spec** (owner, 1 Dec: "proper bottom sheet"):
- the title alone (no subtitle line);
- the search, switch and chips at the top of the Pale green body, not in a white band;
- one option row per choice, full width;
- footer 16 padding, 16 gap, 56 buttons.

**The Apple feel** (tried 1 Dec 2026) was removed on 3 Dec 2026: the owner picked Feel · Current.

**Round 9, 1 Dec 2026 (owner's four points):**
1. **Diet by Species, as the live diet module's iPad page.**
   - **Left container:** a teal summary card (Species · Diets · Certified · Uncertified), search, a filter (Certified / Uncertified / No Diet), class chips, then species cards (photo, names, a diet-count tile).
   - **Right container: the species page.** A teal header (Species, name, scientific name, Population · Sites · Sections · Enclosures; Sites opens the sites sheet; Old PDFs, if any), Diets | Version History, the scope chips, and the diets as cards (kind, when, Currently Active / Uncertified). Place scopes list every place with its diets, or a Create link.
   - **A diet card opens Diet Details** in the same container.
   - The old left-hand species navigator is gone.
2. **The Home:**
   - The app opens on the Antz Home (`home/`, the live diet module's Home, copied).
   - Its Modules section shows **Diet** and **Kitchen**. Diet opens this module; Kitchen opens a Kitchen page that says the flow isn't built yet.
   - Every page's header has a back arrow to the Home.
   - The kitchen photo is CC0 (`home/assets/img/SOURCES-kitchen.txt`).
3. **Diet Details header, as live's:** a teal header with ‹, "Diet Details", Edit (only when you can edit), the PDF and the menu; then the diet's name and "Diet type: …". No Locked chip. The tabs are Overview (the certification, the facts, the table, the notes) · Nutrition · Applied To · History.
4. **Add a Species:**
   - The top button is the compact 40 size.
   - The species list has class chips with counts.
   - **When Should It Take Effect** is option rows (Today and Tomorrow with their dates, and Pick a Date with its date field).
   - **Scope stays Species-Wide / Site-Wide, as live.** `AddSpeciesToDietDialog` offers only those, because an added species follows the source diet's schedule.

**Small fixes in every frame:**
- the coverage numbers on the Dashboard had stacked into one per line;
- the editor's Time heading had lost its padding;
- the feeding-time cell's chevron sat on the time;
- the toast now sits above a container's foot buttons.

## Kitchen (1 Dec 2026, owner: "Same way can you make Kitchen")

The Home's **Kitchen** card opens the Kitchen module: the same two containers, page switcher and design-system parts as Diet, following live's Kitchen section (antz_kitchen_admin, branch frontend-design-changes) with live's wording. **Part 1 (done): the daily pages.**

| Page | Left container | Right container |
|---|---|---|
| **Packing** · tab Packing Stations | Kitchen, date (Today / Tomorrow / Other date…), station type, search; the notices "Diets have changed since these packages were calculated" (Review or recalculate), "N packages have no assigned station"; the stations with Packages · Packed · Remaining | The station's packages. Filters: site, section, keeper area, species, search; To pack / Partly packed / Packed; label status; feeding time; Time band + Item / Diet; mix Quantity / Percentage. The table is grouped by feeding time. Label preview steps through the labels; Print label; Print labels (N) asks first, then "Did the labels print?" (it must be answered). Printer settings; print queue. |
| **Packing** · tab Packing Calculations | Kitchen; Today · Tomorrow · Day after tomorrow · Next 7 days · Past & upcoming; each packing date with its status | The date: Packages, Packed / Protected, Last calculated; tabs Calculation results (by outcome) and Changed diets; Calculate / Recalculate (a review of the changed diets to approve; protected packages stay); View packages |
| **Packaging list** | A site, its sections and their keeper areas (and "Unassigned · N") | Tabs Packaging list (one date: calculate, then per station type Keeper area · Pack item · Weight / total) · Diet · Species · Ingredients · Enclosures · Forecast (period, Calculate forecast) · Wastage (Record: Load day, Uneaten / Inedible / Note, Save wastage; Report) · Piece Weights |
| **Prep Sheet** | Date range, Site, Species, Diet item, Preparation | Item · Cut size · Prep · Pieces · Amount, sortable |
| **Kitchen Dashboard** | Tabs Diet dashboard · Overview · Follow-ups & receipts; Warehouse; tiles; By site | Diet certification by species (Done / Pending, Dietician, Kitchen); inventory lists |

**The numbers are live's rule** (`js/k-data.js`):
- For each animal, its effective diet on the date. For each line fed that day (weekly days, every N days, monthly), the amount per animal (standard, sex, age band or weight band).
- These are summed per station type × keeper area × diet × feeding start × pack item.
- A non-veg line prepared "Boiled" goes to the Boiled station.
- Today is frozen at 00:01 (live's midnight job). A diet edited later shows as a change to review; the seed's Marmoset edit at 14:20 shows this in the Tropical Kitchen.
- Recalculation replaces eligible packages only. Packed, started or print-held ones stay (protected).

**Who sees what, as live:** Super Admin all four; Kitchen Operator Packing and Prep Sheet; the Diet roles none (a "View as Suresh" button).

**Part 2 (next): the setup pages.** Packing Stations Mgmt · Keeper Areas · Keeper Staff · Piece Weights · Species Alias · Wastage Setup.

## One spacing system (1 Dec 2026, owner: "still so many spacings, cards, paddings — give me the best idea")

The last layer of `css/v2.css` sets it; local only until the owner says yes.

- **Edges:** blocks start at `--pad` (20 landscape, 16 portrait); text in a card or a table starts 16 further in.
- **Rhythm:** 24 between sections · 12 between items · 8 between controls · 4 between a line and its sub-line.
- **Card:** corners 12, padding 16, 12 apart (`.kcard`, `.rqfact`, `.dcard`, `.spcard`). **Notice:** corners 12, padding 12/16 (`.kbanner`, `.kattn`, `.cert`, `.note`).
- **Figures:** the summary card and the header's figure band (see the next section).
- **Toolbars:** design system Search and filter. A station's packages: search + filter button, one chip row (status | times); site, section, keeper area, species and label status are on the **Filter screen** (`openSheet(fn,'screen')`, `kFilterScreen`, state `S.kpf` lists, several per category) with chips under the search. Station type and certification status: the Filter by popup (`kTypeFilter`, `kdStatusFilter`).
- **Type:** 12/14/16/20/24, weights 400/500/600; icons 16/20/24.

### Kitchen in the Diet module's three levels (1 Dec 2026, owner: "refer the Design Hub and how we built the Diet module — no hierarchy in Kitchen")

- **Teal on top.** Every Kitchen list opens with the Diet summary card (`kSum`). Every record opens with the Diet species header (`kHead`: eyebrow, title, line, four figures).
- **White controls.** Tabs, kitchen and date, search + filter, chips.
- **Page-coloured body (`.kbody`).** It holds white list cards (`kCardRow`: Diet's species card without a photo, one count tile), white notices (`kNote`) and white tables.
- **Dashboard wording.** It uses Diet's words: Species · Certified · Uncertified.

## Diet Requests (spec of 30 Nov 2026, as diet-module rev 41)

- **Page.** On the left, one chip row (whose ▾ · Pending · Approved · Closed · All; the kitchen sees To Update · Done) and search. On the right, the request: For, Diet, When, Why, What Changes (Diet Now struck → For These Dates), Details, and the Track (steps done, then the steps to come).
- **Raise.** The Biologist raises a request from a diet (**Raise Request** at the foot of the diet) or with + on the Requests page. The form is two columns: on the left, For, What Do You Need?, When (One Day · Several Days · A Week), Why, Priority and Goes To. On the right, the diet itself, where you mark the change:
  - Increase / Decrease: the new amount.
  - Stop Food: whole diet, some foods or a feeding time.
  - Replace An Item.
  - Suggest A New Item.
- **Approvals.** The Dietitian approves first, then the Head Nutritionist. Either can reject, with a reason. The requester can cancel while it is pending.
- **Kitchen.**
  - Acknowledge.
  - Confirm Start Date: as asked, or later with a reason. The end date stays, and a one-day request can't start later.
  - Mark Updated, from the start day.
  - After the end date the original diet is back (Completed). The diet itself is never edited.

## Who can do what (live roles)

| Viewing as | Role | Can |
|---|---|---|
| Aparna | Dietitian | Create and edit; certify as the dietitian; verify |
| Narendra Murthy | Diet Manager | Create, edit, share and import; verify |
| Suresh Gowda | Kitchen Operator | View; Confirm by Kitchen |
| Deepa Iyer | Super Admin | Everything, plus copy or move between scopes, unlink, assign or withdraw certifications, and merge duplicates |
| Kiran Rao | Biologist | Raises diet requests and follows them |
| Nisha Menon | Head Nutritionist | Gives the final approval to diet requests |

Aparna also gives the first approval to diet requests, and Suresh is the kitchen in the request flow. `?as=kiran` and `?as=nisha` open the app as those two.

A diet signed by a dietitian is **Locked** for everyone except the signer and a Super Admin. This is live's certification lock.

## Flows

The live Diet by Species flows:

- **Species list:** search, filters and the sites sheet.
- **Species band:** Photos, Old Diet PDFs and the species diet history.
- **Scopes:** Species, Site, Section, Enclosure and Animal, including Pick an Animal. A place with no diet says so, explains why, and offers Create.
- **Plan rows:** each shows its kind, status dot and dates. Inactive and expired plans fold away behind a toggle.
- **New Base Diet:** Configure New Diet or Adopt an Existing Diet. Adopt ranks species by genus, then family, order and class, and previews the diet before you adopt it.
- **New plan:** Year-Round, Seasonal, Time-Bound, Age Group or Weight Group, at any scope.
- **The editor:**
  - Feeding times: Any Time, Ad Libitum, clone and remove.
  - Items and mixes, each with preparation, cut size and unit.
  - Schedule: weekly days, every N days, or monthly.
  - Alternatives and notes.
  - Daily amounts: Standard, By Sex, By Age or By Weight, with bands.
  - Prefill from the base diet or from another diet.
  - The live validation messages.
- **Saving an edit:** Save asks "Why this change?", then "When should this diet take effect?". Every save makes a new version: certifications carry over and the update waits for verification.
- **Editing a shared diet:** you choose Edit for All Species, or Only for this species (that makes a copy).
- **Sharing:**
  - The Shared tab (Card or List view).
  - Add Species: scope, window, and overwrite or keep for each species.
  - Move to Another Diet, and Replace Diet.
  - Super Admin: Unlink and Adopt, and Unlink and Make an Independent Copy.
- **Make a Copy:** pick a species, scope and place; the editor opens with the copy filled in.
- **Copy or Move Between Scopes** (Super Admin).
- **Certification:**
  - Certify as the dietitian. A species-wide base diet held at several sites first asks how far the certification reaches. Items with no alternative are flagged, then you confirm.
  - Withdraw your certification.
  - Confirm by Kitchen.
  - Super Admin: assign a dietitian, restore the previous certification, or withdraw the kitchen confirmation.
  - Mark as Verified.
  - Certification history.
- **Lifecycle:** Deactivate (with a reason; the base diet and shared diets are blocked, as live) and Reactivate.
- **History:** every plan event, View Version and Restore Version.
- **Download PDF:** a preview page.
- **Animals on the diet today,** worked out by live's precedence: animal, then enclosure, section, site, species; then group and sex; then dates.

The other pages:

- **Directory:** All, Certified or Uncertified; an Updates filter; class chips.
- **Dashboard:**
  - Coverage by class.
  - Certified, for Today, Last 3 Days or All Time.
  - Certification by Site.
  - Diet Activity: Changed or New, by species or by person, for 1, 3 or 7 days.
- **Changes:** a week of day tiles and a month calendar; type chips; Was / Now for edits.
- **Import:** demo files covering a new species, missing masters (match, create or ignore), "Also apply this diet to other species", a conflict with Override, a species that isn't found, and a file skipped automatically. Ends with the Import Summary. Mass Import is included.
- **Duplicates:** scored on ingredients 45 %, quantities 25 %, schedule 15 %, preparation and cut 10 %, and alternatives 5 %. Each pair shows its differences to review, then Merge Into (Super Admin).

## Files

| File | Holds |
|---|---|
| `js/masters.js` | Sites, sections, enclosures, species, animals and items: the masters, copied from diet-module |
| `js/data.js` | People and roles, time bands, preparations, cut sizes, the reasons list, nutrients, mixes, the demo places, the diet plans and their history |
| `js/model.js` | Live's rules: kinds, validity, precedence, certification, sharing, versions, and every change with its history event |
| `js/ui.js` | State, the in-place redraw, sheets, popups, the menu, the confirm box, the full-screen cover and the toast |
| `js/table.js` | The Kitchen table (Time, Day, Item, Daily Amt; Female and Male; band columns) and Nutrition |
| `js/record.js` | One diet in the right column: certification line, tabs, Shared, History, the ⋮ menu |
| `js/v-species.js` | Diet by Species |
| `js/v-diets.js` | Directory and Dashboard |
| `js/v-changes.js` | Diet Changes |
| `js/v-tools.js` | Import Diet and Diet Duplicates |
| `js/editor.js` | Create, edit, adopt, prefill and the activation date |
| `js/requests.js` | Diet Requests: the list, one request, the approvals and kitchen steps, the New Request form |
| `js/flows.js` | Certify, kitchen, verify, lifecycle, restore, copy, replace, add and move species, transfer, unlink, PDF |
| `js/app.js` | Router, page switcher, which container is in front (portrait B and C), gestures, saving, prototype controls, fitting the frame |
| `css/v2.css` | The layout and the parts the library doesn't have |

## To confirm with the owner

0. **Portrait layout: A, B or C**, and **Feel: Apple or Current**. The others are removed once picked. (New Diet form: picked, Questions First.)

1. **Navigation.** It is in the left container's header (page switcher), so there are only two containers.
2. **"Year-Round" on kind tags** for plans with no dates, as on live's plan chips. The create flow still says "New Base Diet".
3. **Additions live doesn't have:**
   - the nutrition strip in the editor;
   - the Directory badge (uncertified diets, shown to dietitians);
   - Duplicates scanning as soon as it opens.
4. **Left out:**
   - the Masters pages (items, mixes, time bands…);
   - Diet Items Forecast (it's a Procurement page);
   - nothing from diet requests: they are now in v2 too (Diet Requests page).
