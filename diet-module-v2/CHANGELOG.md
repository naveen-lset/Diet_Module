# Changelog

Releases of the Diet v2 iPad prototype to https://antz-diet-creation-request.pages.dev (Cloudflare Pages project `antz-diet-creation-request`, "Diet Creation & Request", since 3 Dec 2026; the releases up to `?v=52` went to https://antz-diet-v2-ipad.pages.dev). Each release raises the `?v=N` cache version in `index.html`. Newest first.

## 8 Dec 2026 · `?v=71` · committed 8cb1ddb (branch `explore/basic-information`), not deployed

- **Every dropdown = the Antz Select, its list under the field** (owner: "apply overall"): on pages and in sheets, compact ones in the Kitchen toolbars, the units inside amounts, the band's Feeding Time pill (times other bands use are off) and Diet Masters' Category / Type (+ New … still the first row). No dropdown opens a bottom sheet or a sheet step any more. **More than 7 options** (Reason, Cut, foods, species lists): the searchable Select: the field turns into a text box, the matches under it, × clears, Enter takes the first.

- **Prep, Cut and the unit in the food sheet: the list under the field is the Antz Select** (owner: "this kind of dropdown, use the proper Antz component"; then, on a bottom-sheet try at `?v=69`: "I asked proper dropdown only"): white, corners 5, the menu shadow, plain rows (16 px, 6 / 16 padding), the chosen row tinted Primary at 8 %, no tick and no lines; the field outlined green with its arrow turned up while open. Still opens at the field; the sheet stays.
- **Open Diet from a request opens the diet full page** (`?v=68`) (owner: "Sidesheet also opening, it has to open full details page; when I click back it has to [go to] that details page of the request"): from the Overview's Diet Changes the species list no longer slides over the diet in portrait. The header shows only **Back to the request** (no Show the List or Back to the List beside it); from the Overview, Back lands on Diet Changes with the same request picked and the page where it was scrolled.

## 7 Dec 2026 · `?v=67` · committed at the session close, not deployed (branch `explore/basic-information`)

- **Mix and recipe ingredients in every diet table** (Diet Details, Copy This Diet / Choose Diet preview, Version History, the PDF): no outline; the page colour as their background.
- **Raise Request · Priority = the Antz library's Priority picker:** a 36 px circle in the top bar (Normal "!", High "!!!", Emergency fire) opens **Set Priority** (326 wide, one grey row per level, a tick on the chosen one, one tap). The descriptions, radios and flags are gone from the picker; request cards keep their flags.

## 7 Dec 2026 · `?v=65` · deploy 16eb5a5e from commit 09d693f (branch `explore/basic-information`)

- **New Diet · Basic Information = E · Contextual** (owner's pick of five layouts): property rows with plain radios (Start, Kind, When, Animals), no repeated heading, fields and problems under their choice; each choice keeps its values while switching.
- **Daily Amounts step:** Standard · By Sex · By Age · By Weight in its header; a band editor above the table where each boundary is typed once.

## 7 Dec 2026 · `?v=64` · deploy a8198065 from commit 6243ef8

- **New Diet · Basic Information = D1** (owner's pick from the mockup): Start in the card header; Kind · When · Animals · Daily Amounts as option tiles on one grid. New **Kind** (Maintenance · Breeding · + New Kind for Diet Masters people) saved on the diet, in its name and on its cards. **When** and **Animals** are separate questions, so a seasonal age-group diet is possible.
- **Adopt Existing** keeps the title and the step strip (1 Basic Information → 2 Choose Diet) and the Kind / When / Animals questions.

## 5 Dec 2026 · `?v=63` · deploy 9bf8eb7c, then b121c442 from commit e8b95cd (GitHub `Diet_creations` f30dca9; Design Hub rev 2)

- **Overview · Diet Changes:** the request on the right is never taller than the screen leaves, so its status bar with the actions (the Dietitian's and Head Nutritionist's Approve / Reject, the kitchen's Acknowledge / Confirm Start Date / Updated) is always in view; it grows as the page scrolls.

## 5 Dec 2026 · `?v=62` · deploy b49f3d2f

- **Overview · Diet Directory:** the search fills the row, the filter button at its end.
- **Diet Details:** the figures under the name (Feeding Time · Items · Animals Today · Species) are gone, and with them the animals sheet.

## 5 Dec 2026 · `?v=61` · deploy 515980b7

- **Overview tabs:** Diet Directory · **Diet Changes** (was Diet Requests) · Recent Changes. The Diet Directory tab is the species list (search, filter, class chips with counts, a card per species that opens its species page). Diet Changes shows the requests on the left and the request picked on the right (approve, acknowledge and the rest right there).
- **New Request** button straight to the form (for the Biologist and Site Manager) in place of Quick Options; Import Diet, Remove Diet Duplicates and Diet Masters in the Overview's ⋮ menu, by role.
- **The request form:** titled **Diet Change** (no "Raise a request on a diet"); Request Type as four chips on the form (no sheet); Diet Applies To is a dropdown with a search and the species list only.

## 5 Dec 2026 · `?v=60` · deploy c63dbbd3

- **Overview opens on the Diet Directory** for every role (owner: "when I click the Diet it has to enter the Diet Directory, not Requests").

## 5 Dec 2026 · `?v=59` · deploy 1c9323ab

- **Fix:** opening a request on the iPad (portrait) showed it on the right half with the left half empty (the hidden list kept its width). Fixed.
- **Overview** is the new name of the Dashboard.
- **Diet Details → Back to the request:** a request's Open Diet / View Diet now leads to Diet Details with a Back arrow to that request.
- **Directory list** like the Diet by Species list: a white card per diet on the page colour, the open one outlined green; each card shows the name, its ID chip and its tags (no species name).
- **Overview's diet cards and Diet Masters' cards:** no › on the right; the Overview's cards no longer repeat the species.
- **Mixes in a diet:** no "Mix" tag when the name already says Mix, no "Mixed" preparation line.

## 5 Dec 2026 · `?v=58` · deploy 19945480 · review data

- **Review data:** 150 species (mammals, birds, reptiles, fish, amphibians), 871 animals, 277 diet plans of every kind (Year-Round, Seasonal, Time-Bound, Age-, Weight- and Sex-Based, Combined) at every level (species, site, enclosure, one animal), certified / kitchen-confirmed / uncertified / update pending / inactive; 20 species with no diet; 31 requests in every state; recent changes in the last 7 days. The demo data resets once (store `antz-diet-v2-10`).
- **Dashboard:** the species page's tabs (white bar, its shadow) with a white band under them for the tab's controls (grey search, request chips, Last 7 days), kept on top; the chips no longer run off the left edge; a request opens straight on its page.
- **Diet Masters:** the species page's tabs; search and chips in the white band (padding both ends); every item, mix and recipe a card; **Edit** in a bottom sheet (all fields, pickers as steps of the same sheet; Cancel and Save Changes).
- **Requests:** New Request is a floating button at the foot of the list; Select Request Type is one list of four (no Food Quantity Change heading, no gap).
- **From the owner's iPad screenshots:** the portrait list sheet no longer sticks half off the screen (only a clear sideways swipe moves it; a cancelled touch puts it back; the notch hides while it moves); Old Diet PDFs show their facts as rows; Version History's filters stay on top; the list header's line sits under the filter chips; the seam between the two containers is clearer; a change is titled by what happened ("Certified").
- **Storage:** only today's and tomorrow's kitchen packages are saved (the past week is made again on load), so the bigger demo stays inside the iPad's storage.

## 5 Dec 2026 · `?v=57` · deploy 0a470b9d

- **Diet Dashboard, the same page for every role** (owner's picks): white figure tiles (Species with a Diet · Live Diets · Pending Requests, the kitchen: New Requests) with no arrows; underline tabs **Diet Directory · Diet Requests · Recent Changes** on the page colour; every diet its own card (name, ID chip, Year-Round · where · when, species), all of them by infinite scroll; the Requests page's own chips (View All opens the chip picked); request cards two a row; the request chain starts on Diet Requests, the Diet Manager and Super Admin on the Directory. Quick Options: Raise Request · Import Diet · Remove Diet Duplicates · Diet Masters, each for the roles that may.
- **Diet Masters** (new, for the Dietitian, the Head Nutritionist and the Super Admin): Items · Mixes · Recipes, each added or edited on its own stepped page (Item: Details · Mix: Details → Items & Shares, 100% · Recipe: Details → Ingredients → Instructions), fields as the Kitchen & Diet codebase's masters; + New Category / + New Type; duplicate names refused; Create “…” from a diet's Add Item comes back ticked.
- **Roles:** the Site Manager (Ravi Shankar) raises requests like the Biologist; Dietitian approves first, then the Head Nutritionist, then the kitchen acknowledges and confirms the day.
- **Raise Request:** Increase · Decrease · Stop Food and one **Diet Change** (Replace An Item and Suggest New Diet joined); **no dates** (the kitchen confirms the start day: Today · Tomorrow · Another Day); a change stays until another request changes it (Updated sits in Closed); no animal counts; Diet Applies To = Whole Species · Site · Enclosure · Animal.
- **No Section-wise diets:** the species page shows Species · Site · Enclosure · Animal; the section diets moved to their site.
- **Reject** asks why in a centred popup; the Feeding Days panel's corners are 16.

## 3 Dec 2026 · `?v=53` · deploy d95716c2 · new link "Diet Creation & Request"

- **New link:** https://antz-diet-creation-request.pages.dev (owner: "rename the deployment link Diet Creation & Request"), on the Design Hub as Diet and Kitchen › Diet Creation & Request › Tablet (rev 1, in review).
- **Diet Requests as the live module:** request cards (the open one outlined green), the request page (teal head, rows, Activity, status bar with the action), Review Request before Send, Approve at once, Confirm Start Date, kitchen tabs New · Scheduled · Done.
- **The form kept simple:** Request Type and Describe Your Request, Diet Applies To, Dates, Attachments, Approval; priority as a centred popup. No Requesting To, Requester, What Changes or Reason.
- **Select Dates** as the live component: the switch across the sheet, the month panel, a week or range as one band.
- **Portrait side sheet:** a notch on its edge widens it (Standard 400 · Wide 560 · Widest 720; tap or drag; kept per page; animated).
- **Look:** white fields with the grey line everywhere; form cards and Dashboard panels and tiles 16 px; icons in option rows no longer stretch; no Antz logo in page headers; empty states centred; confirm popups without the close icon and with an outlined Cancel.
- **Fix:** in portrait the request page did not open (the list stayed full width).

## 3 Dec 2026 · `?v=52` · deploy 25b90f6c

- **Feeding Days column** in the editor reads like the diet table's Day column: "Every day", "Mon–Fri", "Every 3 days" with "From 3 Dec" under it, "Monthly, day 1", "Last day of month"; grey, as the Day column.
- **Band header:** the item count ("2 items") is removed.
- **Add Items animation:** Next folds the filled food to its line while the next one unfolds; the cards below slide; the new food's fields fade in; then it scrolls into view. Tapping a food's line animates the same way.
- **Fix:** the tails of g, y and p were cut off in one-line texts ending in "…" (the type tokens' line height of 1). Fixed for every such text without moving anything.

## 3 Dec 2026 · `?v=49` · deploy 976313b6

- **Feeding Days on its own panel** (in Add Items and the item screen): a pale panel with "Feeding Days" and the **Weekly | Every few days | Monthly** switch on one line (white track); the week as seven day tiles, white when off and teal when fed; the Every day / Weekdays / Weekend links and the "Next: …" line are gone.
- **Add Items as an accordion:** one food open at a time; the others one line each with ✓ or ⚠ and a summary; **Next · <food>** and **Done**.
- **Prep, Cut and the unit as dropdowns** that open their list at the field, so the sheet stays.
- The open food shows its type and group under its name.
- **Fix:** taps on ⋮ menu items (Band Note, Copy Band, Delete Band, and every other ⋮ menu) only closed the menu, because the menu sat under its veil. Every menu item works again.

## 3 Dec 2026 · `?v=46` · deploy eba40d18

- Add Items: each food's details on one row; Feeding Days in words.
- **Copy Band** adds the copy at the next free feeding time, right under the original, scrolled to and highlighted.

## 3 Dec 2026 · `?v=45` · deploy a882b736

- Dashboard spacing; **By Class** and **Needs Attention** as plain rows; **Recent Changes** as a list.
- Editor: Alternatives and Notes in Add Items; Copy Band feedback; the band note line; **every Kind can be picked** (the rule that a base diet must exist first was dropped).

## 3 Dec 2026 · `?v=41` · deploy 3efee7e8

- **Diet Dashboard** rebuilt from the design system's dashboard parts: four stat tiles, By Class, Needs Attention, Recent Changes, By Site bar list.

## 3 Dec 2026 · `?v=39` · deploy bab284ea

- Every load opens on the **Home**; `?open=species|kitchen` starts inside a module.
- The Overview became the **Diet Dashboard**, with **site chips** at the top; every figure taps through to the species list with its filter.
- **Quick Options** button with an animated card replaces the page menu on Diet pages.
- Picks applied: the current look (the Apple-style look was removed), Site / Section list as place cards, Add Items with details before adding (with Mon–Sun days).
- 37 fixes from a code review (shared-diet copies, age-band units, scheduled edits, every-N-days packing dates, Kitchen calculation timers, dashboard counts, request checks, role switching).

## 2 Dec 2026 · `?v=33` · deploy 8139fa44

- Eleven review points: picked species card, Old Diet PDFs in one sheet, tab rows, the design system's Animal card, Applied To cards, adding foods, one diet picker for Copy / Adopt / Replace, and more.
- **Copy / Paste Diet.**

## 2 Dec 2026 · `?v=32` · deploy b826268a

- Diet Details header with figures and a certification card; the Diet Overview as the first page.

## 2 Dec 2026 · `?v=25` · deploy efd5e35f

- **Diet configuration rebuilt to the web app's rules:** create in three steps, edit on one page, the item screen, Why This Change?, activation date, scheduled edits, Delete Override, Restore.
- Copy Another Diet; Add Species in two steps; bands as a compact table.
- The spacing system, and Kitchen in the Diet module's three levels.

## 1 Dec 2026 · `?v=9` · deploy 55f689f8

- First release: the Diet pages for the iPad in two containers (Diet by Species, Directory, Dashboard, Changes, Import, Duplicates) and the Kitchen daily pages (Packing, Packaging list, Prep Sheet, Kitchen Dashboard).
