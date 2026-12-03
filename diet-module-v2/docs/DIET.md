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

- **Site chips** at the top: All Sites, then each site. The whole dashboard follows the chosen site.
- **Four stat tiles:** Species Held · Certified · Uncertified · No Diet.
- **By Class:** one row per class with its count and a share bar.
- **Needs Attention:** Diets to certify · Updates to verify · Edited after certification · Waiting for a dietitian · Species with no diet · Diet requests (waiting for you).
- **Recent Changes:** the latest diet changes as a list (what changed, the diet and species, its status, when).
- **By Site:** a bar list of the sites (two columns when there are more than six).
- **Every number taps through** to Diet by Species with the matching filter on (site, certification, class, has-diet), or to the page it counts.

## Diet by Species

`#/species…`, `js/v-species.js`.

- **Left container:** a teal summary card (Species · Diets · Certified · Uncertified), search, a filter (Certified / Uncertified / No Diet), class chips with counts, then species cards (photo, common and scientific name, a diet-count tile).
- **Right container: the species.** A teal header (name, scientific name, Population · Sites · Sections · Enclosures; Sites opens the sites sheet; Old PDFs when there are any), then **Diets | Version History**, the scope chips (Species · Site · Section · Enclosure · Animal) and the diets as cards (kind, dates, Currently Active / Uncertified).
- **Place scopes** list every place as a card with its diets, or a Create link when it has none (with the reason it has none).
- **A diet card opens Diet Details** in the same container.
- **New diet:** New Base Diet (Configure New Diet, or Adopt an Existing Diet: species ranked by genus, then family, order and class, with a preview of the diet), or a new plan of any kind at any scope.
- **Animals on the diet today** follow the precedence rule: animal, then enclosure, section, site, species; then group and sex; then dates.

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

1. **Basic Information**
   - Start: **New Diet | Adopt Existing**.
   - **Kind:** Base (Year-Round) · Seasonal · Time-Bound · Age Group · Weight Group. Every kind can be picked.
   - Dates: seasonal day and month, or time-bound From – To; the age or weight group.
   - **Daily Amounts:** Standard | By Sex | By Age | By Weight, with the bands. The seasonal overlap shows as you go.
   - Adopt shows the ranked species and a preview of the diet; Create Plan then saves a sharing slot.
2. **Feeding Times**
   - **Prefill From Base Diet**, **Prefill From Diet** (species → their diets with a preview → Copy This Diet), **Add Time Band**.
   - Each **band** has its time pill (Any Time, Ad Libitum, the saved time bands; times already used are greyed), its note line, **+ Item · + Mix · + Recipe**, and **⋮ Band Note · Copy Band · Delete Band**.
   - **Copy Band** adds a new band right under it, at the next free feeding time, with a copy of the same foods; the screen scrolls to it and it is briefly highlighted.
   - The band's table: No. · Item (preparation under the name) · Feeding Days · Unit · Daily Amount · remove. **Feeding Days** reads like the diet table's Day column: "Every day", "Mon–Fri", "Sat, Sun", "Mon, Wed, Fri", "Every 3 days" with "From 3 Dec" under it, "Monthly, day 1", "Last day of month".
3. **Daily Amounts**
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
   - **Daily Amount** (with the unit as a dropdown inside the field: g / kg, ml / ltr, pcs) · **Prep** · **Cut**: dropdowns whose list opens at the field. Mixes and recipes have Daily Amount only. Cut is marked required (*) for foods counted in pieces.
   - **Feeding Days** on its own pale panel: the **Weekly | Every few days | Monthly** switch on the same line as the label, then:
     - Weekly: seven day tiles (Mon … Sun), white when off, teal when fed;
     - Every few days: Every *n* days + Starting (date);
     - Monthly: Day of the month, or **Last day**.
   - **Alternatives:** "Or Item N" (another food of the same kind) with its own amount, unit, prep and cut. Alternatives are fed on the same days as the food.
   - **Next · <next food>** checks the food, folds it to its line and opens the next one (animated); the last food has **Done**.
3. **Add N Items** puts the foods into the band in the order they were ticked (with their alternatives as one "or" group). It stays off while a food has a problem.

### The item screen

Tapping a food already in a band opens its own screen: the food (with Change), Prep | Cut, the same **Feeding Days** panel, Alternatives (each with ⋮ Add Note / Remove) and Notes. It ends with **Cancel · Add to Band**, or **Remove · Save**. Closing with changes asks "Discard the Changes to This Item?". Amounts are typed in the band's table.

### Edit

- One page: Basic Information (the dates or group if any, the quantity mode, the bands), Feeding Times (N), Notes. The bar holds Delete Override (place diets: Deactivate), Cancel and Next.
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

`#/requests`, `js/requests.js`.

- **List:** one chip row (whose requests ▾ · Pending · Approved · Closed · All; the kitchen sees To Update · Done) and search. One request on the right: For, Diet, When, Why, What Changes (the diet now, struck, then the change for those dates), Details, and the Track (steps done, then steps to come).
- **Raise:** a Biologist raises a request from a diet (**Raise Request** at the foot of the diet) or with + on the Requests page. On the left: For, What Do You Need?, When (One Day · Several Days · A Week), Why, Priority, Goes To. On the right, the diet itself, where the change is marked: Increase / Decrease (the new amount), Stop Food (whole diet, some foods or a feeding time), Replace An Item, Suggest A New Item.
- **Approvals:** the Dietitian approves first, then the Head Nutritionist. Either can reject with a reason. The requester can cancel while it is pending.
- **Kitchen:** Acknowledge → Confirm Start Date (as asked, or later with a reason; a one-day request can't start later) → Mark Updated from the start day. After the end date the original diet is back (Completed). The diet itself is never edited by a request.

## Other pages

- **Diet Directory** (`#/diets`): every diet; All, Certified or Uncertified; an Updates filter; class chips. Shared slots fold onto their owner.
- **Diet Changes** (`#/changes`): a week of day tiles and a month calendar, type chips, the grouped list; one change on the right with a Was / Now table.
- **Import Diet** (`#/import`): a files queue; per file resolve, then preview, then save. Demo files cover a new species, missing masters (match, create or ignore), "Also apply this diet to other species", a conflict with Override, a species that isn't found, and a file skipped automatically. Ends with the Import Summary. Mass Import included.
- **Diet Duplicates** (`#/dupes`): pairs scored on ingredients 45 %, quantities 25 %, schedule 15 %, preparation and cut 10 %, alternatives 5 %. Each pair shows its differences side by side, then Merge Into (Super Admin).

## Not built

- Creating masters from the editor: "Create 'x'" for a new item, the New Mix / New Recipe form, a new Prep or Cut.
- The Masters pages (items, mixes, time bands) and Diet Items Forecast.
