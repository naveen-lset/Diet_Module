# Kitchen module

The Kitchen pages of the Kitchen & Diet web app (its Operations menu: Packing · Packaging list · Prep Sheet · Kitchen Dashboard), rebuilt for the iPad with the same containers and design-system parts as Diet, and the web app's wording. Code: `js/k-data.js` (data and rules), `js/k-packing.js`, `js/k-pages.js`; data lives in `D.k`, seeded by `KSEED()`.

The Home's **Kitchen** card opens it (`?open=kitchen` starts there). Kitchen's header keeps a page menu (▾) for its four pages.

## Who sees what

| Role | Pages |
|---|---|
| Super Admin | Packing · Packaging list · Prep Sheet · Kitchen Dashboard |
| Kitchen Operator | Packing · Prep Sheet |
| Diet roles (Dietitian, Diet Manager, Biologist, Site Manager, Head Nutritionist) | None: the module shows a "View as Suresh Gowda (Kitchen Operator)" button |

## Pages

| Page | Left container | Right container |
|---|---|---|
| **Packing** · Packing Stations | Kitchen, date (Today / Tomorrow / Other date…), station type, search; notices "Diets have changed since these packages were calculated" (Review or recalculate) and "N packages have no assigned station"; the stations with Packages · Packed · Remaining | The station's packages. Search and a filter button (site, section, keeper area, species, label status on the Filter screen); one chip row (To pack / Partly packed / Packed · feeding times); Time band + Item / Diet; mix as Quantity / Percentage. The table is grouped by feeding time. Label preview steps through the labels; Print label; Print labels (N) asks first, then "Did the labels print?" (it must be answered). Printer settings; print queue. |
| **Packing** · Packing Calculations | Kitchen; Today · Tomorrow · Day after tomorrow · Next 7 days · Past & upcoming; each packing date with its status | The date: Packages, Packed / Protected, Last calculated; tabs Calculation results (by outcome) and Changed diets; Calculate / Recalculate (a review of the changed diets to approve; protected packages stay); View packages |
| **Packaging list** | A site, its sections and their keeper areas (and "Unassigned · N") | Tabs Packaging list (one date: calculate, then per station type Keeper area · Pack item · Weight / total) · Diet · Species · Ingredients · Enclosures · Forecast (period, Calculate forecast) · Wastage (Record: load the day, Uneaten / Inedible / Note per feeding, Save wastage; Report) · Piece Weights |
| **Prep Sheet** | Date range, Site, Species, Diet item, Preparation | Item · Cut size · Prep · Pieces · Amount, sortable |
| **Kitchen Dashboard** | Tabs Diet dashboard · Overview · Follow-ups & receipts; Warehouse; tiles; By site | Diet certification by species (Done / Pending, Dietician, Kitchen); inventory lists |

## How quantities are worked out

The web app's rule, in `js/k-data.js`:

1. For each animal, take its **effective diet on the date** (the Diet module's precedence: animal, enclosure, section, site, species; group and sex; dates).
2. For each line fed that day (weekly days, every N days from its first feed, or monthly), take the **amount per animal**: standard, by sex, by age band or by weight band.
3. Sum per **station type × keeper area × diet × feeding start × pack item**. Station types: Fruits · Vegetables · Non-veg · Boiled · Grains & Dairy · Cooked · Live Feed. A Non-veg line prepared "Boiled" goes to the Boiled station.
4. **Packages are frozen at 00:01** (the web app's midnight job), for the past week, today and tomorrow. A diet edited later in the day shows as a change to review; the seed's Marmoset edit at 14:20 shows this in the Tropical Kitchen.
5. **Recalculation** replaces eligible packages only. Protected work stays: a print waiting for confirmation, packing started, or a label printed. Past days keep their saved packages.

## Layout

Kitchen follows the Diet module's three levels:

- **Teal on top:** every Kitchen list opens with the summary card (`kSum`), every record with the teal header (`kHead`: eyebrow, title, line, four figures).
- **White controls:** tabs, kitchen and date, search + filter, chips.
- **Page-coloured body** (`.kbody`) holding white list cards (`kCardRow`), white notices (`kNote`) and white tables.

## Not built

The setup pages: Packing Stations Management · Keeper Areas · Keeper Staff · Piece Weights (setup) · Species Alias · Wastage Setup.
