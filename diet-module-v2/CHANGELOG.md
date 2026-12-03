# Changelog

Releases of the Diet v2 iPad prototype to https://antz-diet-creation-request.pages.dev (Cloudflare Pages project `antz-diet-creation-request`, "Diet Creation & Request", since 3 Dec 2026; the releases up to `?v=52` went to https://antz-diet-v2-ipad.pages.dev). Each release raises the `?v=N` cache version in `index.html`. Newest first.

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
