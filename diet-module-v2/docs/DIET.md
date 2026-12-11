# Diet module

The Diet module's screens and flows, as built in the prototype. Wording, rules and checks follow the Kitchen & Diet web app; the layout is the iPad's (two containers side by side in landscape, see [UI-GUIDELINES.md](UI-GUIDELINES.md) for portrait).

- [Navigation](#navigation)
- [Diet Dashboard](#diet-dashboard)
- [Diet by Species](#diet-by-species)
- [Diet Details](#diet-details)
- [Creating and editing a diet](#creating-and-editing-a-diet)
- [Sharing a diet](#sharing-a-diet)
- [Certification and lifecycle](#certification-and-lifecycle)
- [Diet Requests](#diet-requests)
- [Other pages](#other-pages)
- [Not built](#not-built)

## Navigation

- The app opens on the **Antz Home**. Its **Diet** card opens the Diet Dashboard; its **Kitchen** card opens Kitchen.
- The **Diet Dashboard** is the module's first page. Its **Quick Options** button (bottom right, Add blue) opens an animated card with the other pages: Diet by Species, Diet Requests, Diet Directory, Diet Changes, Import Diet, Diet Duplicates. A badge shows what waits for you (requests to approve, diets to certify).
- Every other Diet page's header has **Back** (to the Dashboard) and the page's name; Diet pages have no page menu. The avatar at the right of the header switches who you view as.
- Pages are shown by role: Import Diet needs the import permission; Diet Duplicates needs write or Super Admin.

## Diet Dashboard

`#/overview`, `vOverview()` in `js/v-diets.js`.

The same page for every role, set by the role (owner, 5 Dec 2026, picked from the dashboard-by-role mockup).

- **Site chips** at the top: All Sites, then each site. The whole dashboard follows the chosen site.
- **Three white figure tiles** (no Certified / Uncertified / No Diet): Species with a Diet (opens Diet by Species, with-a-diet on) · Live Diets (opens the Diet Directory) · the role's request figure: the count of its first request chip in its own view, Pending Requests (the kitchen: New Requests), which opens the Diet Requests tab on that chip.
- **Three tabs as on the species page** (the white bar and its shadow) with a white band under them for the tab's controls (the grey search, the request chips and View All, Last 7 days and View All Changes); both stay on top while the cards scroll: **Diet Directory · Diet Requests · Recent Changes**. The request chain (Biologist, Site Manager, Dietitian, Head Nutritionist, Kitchen) starts on Diet Requests; the Diet Manager and the Super Admin on the Diet Directory.
  - **Diet Directory:** its own search (diets, IDs, species), then every diet as its own card (v2's diet card): the name and its ID in a small chip; Year-Round · where · when; the species; the Directory's tags (Uncertified, Update Pending, Ended…). Two a row in landscape, one in portrait; 20 at a time, the next 20 as you scroll.
  - **Diet Requests:** (a card opens the request page itself, in front) the Requests page's own chip row (whose ▾ · Pending · Approved · Closed · All; the kitchen: Kitchen Requests · New · Scheduled · Done), the same choice as the Requests page (View All opens it on the chip picked), then up to six request cards, two a row.
  - **Recent Changes:** the last 7 days in a white panel, View All Changes.
- **Quick Options** (the button at the foot): Raise Request · Import Diet · Remove Diet Duplicates, each for the roles that may do it; a role with none has no button.

## Diet by Species

`#/species…`, `js/v-species.js`.

- **Left container:** a teal summary card (Species · Diets · Certified · Uncertified), search, a filter (Certified / Uncertified / No Diet), class chips with counts, then species cards (photo, common and scientific name, a diet-count tile).
- **Right container: the species.** A teal header (name, scientific name, Population · Sites · Enclosures; Sites opens the sites sheet; Old PDFs when there are any), then **Diets | Version History**, the scope chips (Species · Site · Enclosure · Animal; no Section-wise diets since 5 Dec 2026, the demo's section diets moved to their site) and the diets as cards (kind, dates, Currently Active / Uncertified).
- **Place scopes** list every place as a card with its diets, or a Create link when it has none (with the reason it has none).
- **A diet card opens Diet Details** in the same container.
- **New diet:** New Base Diet (Configure New Diet, or Adopt an Existing Diet: species ranked by genus, then family, order and class, with a preview of the diet), or a new plan of any kind at any scope.
- **Animals on the diet today** follow the precedence rule: animal, then enclosure, site, species; then group and sex; then dates.

## Diet Details

`js/record.js`.

- A teal header: Back, "Diet Details", Edit (when you may edit), PDF and ⋮; the diet's name and kind.
- Tabs **Overview · Nutrition · Applied To · History**:
  - **Overview:** the certification card, the facts, the diet table (Time · Day · Item · Daily Amt, with Female / Male or band columns where the diet has them; rows with the same days share one Day cell, and an every-few-days line shows "From <date>"), the notes.
  - **Nutrition:** energy per animal per day, then Macros, Minerals (with Calcium : Phosphorus), Vitamins; weekly average or one day.
  - **Applied To:** the species and places sharing this diet.
  - **History:** every event, View Version, Restore Version.
- **⋮ menu:** Make a Copy, sharing actions, certification actions, Deactivate / Reactivate, Download PDF (a preview page), as the role allows.

## Creating and editing a diet

`js/editor.js`. The editor is a full-screen form.

### Create: three steps

A step strip under the bar (✓ once seen and clear; only seen steps can be tapped), Back / Next / Create Plan in the bottom bar, and the first problem shown on the bar's left.

1. **Basic Information** (owner's pick E · Contextual, 7 Dec 2026, from five layouts). Property rows: the label on the left, the answers on the right as plain radios; the fields a choice opens sit right under it and its problems under them; no "Basic Information" heading (the step strip names the step).
   - **Start:** New Diet · Adopt Existing.
   - **Kind:** Maintenance · Breeding · any kind added since · **+ New Kind** (Diet Masters people: a centred popup, one Name field). Saved on the diet (`purpose`), in its name ("Year Round Coypu Maintenance Diet") and on its cards (tag + line); older diets read Maintenance. A label only: it doesn't change who eats the diet.
   - **When:** Year-Round · Seasonal (From | To: day and month) · Time-Bound (From | To: dates).
   - **Animals** (species-wide diets only; groups gate only there): All Animals · Age Group (From | To (Not Included) | Months or Years) · Weight Group (From | To in kg). When and Animals are separate, so a diet can be seasonal *and* for an age group (live can't); a group diet doesn't clash with the all-animals diet of the same season.
   - Each choice keeps its own values while you switch (the Seasonal and Time-Bound dates, the age and weight group, the age and weight bands).
   - The title follows the answers: "New Seasonal Age-Group Breeding Diet".
   - **Adopt Existing** keeps the same title, a step strip (1 Basic Information → 2 Choose Diet) and the same rows. Choose Diet shows the ranked species and a preview of the diet; Create Plan then saves a sharing slot with the kind, dates and group picked.
2. **Feeding Times**
   - **Prefill From Base Diet**, **Prefill From Diet** (species → their diets with a preview → Copy This Diet), **Add Time Band**.
   - Each **band** has its time pill (Any Time, Ad Libitum, the saved time bands; times already used are greyed), its note line, **+ Item · + Mix · + Recipe**, and **⋮ Band Note · Copy Band · Delete Band**.
   - **Copy Band** adds a new band right under it, at the next free feeding time, with a copy of the same foods; the screen scrolls to it and it is briefly highlighted.
   - The band's table: No. · Item (preparation under the name) · Feeding Days · Unit · Daily Amount · remove. **Feeding Days** reads like the diet table's Day column: "Every day", "Mon–Fri", "Sat, Sun", "Mon, Wed, Fri", "Every 3 days" with "From 3 Dec" under it, "Monthly, day 1", "Last day of month".
3. **Daily Amounts**
   - How much is set here (E): Standard · By Sex · By Age · By Weight in the card's header; for By Age / By Weight the bands sit right above the table, each boundary typed once (Band 1's start; each band's end, which the next band starts from; the last band "and older / and above"); Add Band splits the last band, removing one joins it to the next.
   - The quantity switch, then every food's amounts: Standard has Daily Amount; By Age / By Weight has one column per band; By Sex has Female, Male and Unknown Sex (a blank Female or Male means the Daily amount).
   - **Why This Change?** (Reason, Remarks) for everything but a first base diet.
   - **Notes:** Kitchen Note, Site Note, Remark.

**Create Plan** runs the checks (band content, duplicate times, the bands, the reason, "must differ from the base diet"), using diet names, not IDs. Then **When Should This Diet Take Effect?** (Today | Tomorrow | Pick a Date; not before today; not after a time-bound diet's end). The new diet opens.

### Adding foods (Add Items)

**+ Item / + Mix / + Recipe** on a band opens the chooser:

1. **Choose:** search, category chips, then tick one or more foods. Items are filed by category › item type (Fruits & Vegetables › Fruit, Vegetable; Grains & Seeds; Meat & Fish; Dairy & Eggs; Live Feed). Mixes show their ingredients' shares; recipes show what goes into them. The foot reads **Next · N Items**.
2. **Details, one food at a time (accordion):**
   - One food is open; the others are one line each with ✓ (complete) or ⚠ (what is missing) and a summary ("200 g · Chopped · Cubes 2 cm · Every day"). Tapping a line opens it.
   - The open food: its name with its type and group under it ("Papaya", "Fruit · Fruits & Vegetables"); **+ Alternative**, **+ Note**, ×.
   - **Daily Amount** (with the unit as a dropdown inside the field: g / kg, ml / ltr, pcs) · **Prep** · **Cut**: dropdowns whose list opens under the field, drawn as the library's Select (the chosen row tinted, no tick). Mixes and recipes have Daily Amount only. Cut is marked required (*) for foods counted in pieces.
   - **Feeding Days** on its own pale panel: the **Weekly | Every few days | Monthly** switch on the same line as the label, then:
     - Weekly: seven day tiles (Mon … Sun), white when off, teal when fed;
     - Every few days: Every *n* days + Starting (date);
     - Monthly: Day of the month, or **Last day**.
   - **Alternatives:** "Or Item N" (another food of the same kind) with its own amount, unit, prep and cut. Alternatives are fed on the same days as the food.
   - **Next · <next food>** checks the food, folds it to its line and opens the next one (animated); the last food has **Done**.
3. **Add N Items** puts the foods into the band in the order they were ticked (with their alternatives as one "or" group). It stays off while a food has a problem.

For the Dietitian, the Head Nutritionist and the Super Admin the chooser starts with a **Create “…”** row (when the search finds no food by that name; otherwise **New Item / Mix / Recipe**). It opens the Diet Masters add page with the name filled in; after Create the diet comes back with the new food ticked. Back from the page returns to the diet.

### The item screen

Tapping a food already in a band opens its own screen: the food (with Change), Prep | Cut, the same **Feeding Days** panel, Alternatives (each with ⋮ Add Note / Remove) and Notes. It ends with **Cancel · Add to Band**, or **Remove · Save**. Closing with changes asks "Discard the Changes to This Item?". Amounts are typed in the band's table.

### Edit

- One page: Basic Information (heading kept: no steps here; the kind can change; When and Animals shown locked; the dates or group values; a Daily Amounts row — locked on a base — with the bands), Feeding Times (N), Notes. The bar holds Delete Override (place diets: Deactivate), Cancel and Next.
- Next leads to **Why This Change?** (a reason is required for every edit), then Save Changes, then the activation date. An edit that takes effect later waits as the diet's scheduled revision; History says "Takes effect …".
- A shared diet first asks **Edit for All N Species** or **Only for {Species} (Make a Copy)**.
- Every save is a new version: certifications carry over and the update waits for verification.

### Kept as the web app does it

- A new plan starts with one Any Time band.
- Delete Band and removing a line have no confirm; the last band empties rather than going.
- A unit change converts the amounts.
- Restore Version brings back the quantity mode and bands.
- Make a Copy keeps neither the group, the mode nor the reason.

## Sharing a diet

- The **Applied To** tab (card or list view).
- **Add Species:** scope (Species-Wide / Site-Wide), when it takes effect (Today / Tomorrow / Pick a Date), and Overwrite or Keep Its Diet for each species.
- **Move to Another Diet**, **Replace Diet**.
- **Super Admin:** Unlink and Adopt, Unlink and Make an Independent Copy, **Copy or Move Between Scopes**.
- **Make a Copy:** pick a species, scope and place; the editor opens with the copy filled in.

## Certification and lifecycle

- **Certify as the dietitian.** A species-wide base diet held at several sites first asks how far the certification reaches. Items with no alternative are flagged before you confirm.
- **Withdraw** your certification; **Confirm by Kitchen**; **Mark as Verified**; the certification history.
- **Super Admin:** assign a dietitian, restore the previous certification, withdraw the kitchen confirmation.
- A certified diet is **locked** for everyone except the certifying dietitian and a Super Admin.
- **Deactivate** (with a reason; the base diet and shared diets are blocked) and **Reactivate**.

## Diet Requests

`#/requests`, `js/requests.js`. Since 3 Dec 2026 (owner: "A, build it in v2") these are the live Diet module's request screens (rev 46): its cards, its request page and its form, in v2's two containers. v2's own earlier request screens are gone.

- **List:** one chip row (whose requests ▾ · Pending · Approved · Closed · All; the kitchen sees Kitchen Requests: New · Scheduled · Done) and search, then live's request cards on the page colour: the type's icon, the request ID and the priority flag; "Type • Requester • time"; the description; Applies To (the species and the place); the status strip ("Since 15 min"). The open card has a green outline.
- **One request** (live's request page): the ID in the top bar (⋮ = Cancel Request for the requester while it is pending); a teal head with the type, the flag, when it was raised and the requester with call and chat; then one row per fact: Requested Site, Description (what was asked), For (the animal card; no animal list), Diet (Open Diet; older requests: What Changes / What Stops / New Diet Plan; Open Diet / View Diet opens Diet Details full page, in portrait too, with Back to the request as the only way back in its header, and from the Overview's Diet Changes Back returns to the same request and scroll), Requested By, Approvals, Attachments. Landscape shows the rows in two columns, portrait in one. Then Activity, and the status bar at the foot with the action that is yours.
- **Raise** (a full-screen cover, one column): **Raise Request** at the foot of a diet (where and which diet filled in) or the **New Request** floating button at the foot of the Requests list (since 5 Dec 2026). Kept simple (owner, 3 Dec 2026: "no Requesting To, I'm already in the Diet; no Requester; no What Changes; what kind of request and a text box is enough; no Reason, they write everything in the text"): **Request Details** (Request Type · Describe Your Request, a text box that asks in the type's words) → **Diet Applies To** (the species or the place, and the diet; no animal count) → **Attachments If Any** → **Approval** (First: the Dietitian, Final: the Head Nutritionist; shown, not chosen). Priority is the Antz library's Priority picker (since 7 Dec 2026): a coloured circle at the top right (Normal "!", High "!!!", Emergency fire) opens **Set Priority**, a small centred list with a tick on the chosen level; one tap sets it. **Review Request** opens the request as the approvers will see it, in three cards; **Send Request** sends it. The requester is the person raising it.
  - **Types:** one list of four, Increase Food · Decrease Food · Stop Food · **Diet Change** (owner, 5 Dec 2026: Replace An Item and Suggest New Diet are one option; no Food Quantity Change heading). The words say which food, how much and why.
  - **Diet Applies To** lists every place with a diet in force, by species: Whole Species · Site · Enclosure · Animal (no Section since 5 Dec 2026).
  - **No dates** (owner, 5 Dec 2026): the requester does not pick dates; the kitchen confirms the start day.
  - Requests raised before (the demo's seeded ones) keep their food table (Feeding Time · Food · Was · Now) and Reason on the request page.
- **Approvals:** the Dietitian approves first, then the Head Nutritionist. Approve goes at once; Reject asks why in a centred popup (the confirm box with a Why field: Reject stays off until there is a reason, Cancel outlined under it, no ×).
- **Kitchen:** Acknowledge → Confirm Start Date (Today · Tomorrow · Another Day, and an optional note) → Updated from the start day. There is no end date: the change stays until another request changes it (owner, 5 Dec 2026), so an Updated request sits in Closed (the kitchen's Done). The diet itself is never edited by a request.

## Diet Masters

`#/masters`, from the Dashboard's Quick Options tile **Diet Masters** (owner, 5 Dec 2026: "That is called Diet Masters. Yes if Head Nutritionist or Dietitian can access"). Only people with the `masters` permission open it: the Dietitians, the Head Nutritionist and the Super Admin. Anyone else has no tile, the link lands on the Dashboard, and their Add Item has no Create row. File: `js/v-masters.js`.

- **The page:** Items | Mixes | Recipes as the species page's tabs (white bar and shadow), the grey search and the category chips in the white band under them (both on top); then a card per food (its name; what it is or what goes into it; New and how many diets use it), two a row in landscape; **New Item / Mix / Recipe** at the foot. A tap on a card opens **Edit** in a bottom sheet (owner, 5 Dec 2026): every field one after the other (Details, then Items & Shares or Ingredients, then Instructions), its dropdowns and Add as steps of the same sheet, Cancel and Save Changes; leaving with changes asks first.
- **The add page** (`#/masters/new/<item|mix|recipe>`; `#/masters/edit/<id>` still opens a food on a page): its own page with Back and the steps of the create-diet flow; the design system's Text Field, Dropdown (its list under the field, + New Category / + New Type as the first row) and inline Add button; labels, values and one-line errors only (shown after Next or Create). A field is the full width unless two belong together; no row has an empty half.
  - **Item** · one step: Name · Category | Item Type (off until a category is chosen) · Unit of Measure (kg · g · ltr · ml).
  - **Mix** · Details: Name · Mix Category | Unit of Measure → Items & Shares: Add Item (a searchable sheet, ticks two a row), a share field per item with % inside, the **Total** as a figure; at least two items; Create only when the shares make 100 % (±0.5).
  - **Recipe** · Details: Name · Unit of Measure → Ingredients: Add Ingredient, an amount per item with its unit inside the field (the unit is a dropdown; kg · g · ltr · ml · pcs), **Makes 1 kg** beside the button; at least one ingredient → Instructions (optional). Filed under Other.
  - **New Category / New Type:** the first row of the Category and Item Type sheets. A centred popup with a Name field (no ×, outlined Cancel); a name already there, in any case, is refused. The new one is kept and picked. A new item category starts with no types, so its first Item Type is made the same way.
  - A name already used by any item, mix or recipe (any case) is refused. Leaving with changes asks "Discard This Item?"; saving a food that diets use asks "Save Changes in N Diets?".
- **Kept as the Kitchen & Diet web app (Masters › Diet Items, Mixes, Recipes, Diet categories, Item types):** the required fields above; item types belong to a category; pieces are never an item's main unit; a mix or recipe is measured by weight or volume; a mix's shares total 100 % within ±0.5 and need two items; a recipe's amounts are per 1 unit of the recipe, each in its own unit; recipes have no category. **Not here (web only):** item codes and the category code prefix, alternate units, preparations and cut sizes, procurement items, nutrition entry, substitutes in a mix, Effective From, Description, deactivate and history.

## Other pages

- **Diet Directory** (`#/diets`): every diet; All, Certified or Uncertified; an Updates filter; class chips. Shared slots fold onto their owner.
- **Diet Changes** (`#/changes`): a week of day tiles and a month calendar, type chips, the grouped list; one change on the right with a Was / Now table.
- **Import Diet** (`#/import`): a files queue; per file resolve, then preview, then save. Demo files cover a new species, missing masters (match, create or ignore), "Also apply this diet to other species", a conflict with Override, a species that isn't found, and a file skipped automatically. Ends with the Import Summary. Mass Import included.
- **Diet Duplicates** (`#/dupes`): pairs scored on ingredients 45 %, quantities 25 %, schedule 15 %, preparation and cut 10 %, alternatives 5 %. Each pair shows its differences side by side, then Merge Into (Super Admin).

## Not built

- A new Prep or Cut from the editor.
- Masters for time bands, preparations and cut sizes, and Diet Items Forecast.
