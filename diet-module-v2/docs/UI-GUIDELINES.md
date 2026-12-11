# UI guidelines

The rules every screen follows. The source of truth is the **Antz phone and tablet design system** (the Web Components library's `m-*.html` specs, with `assets/tokens.css` and `assets/antz.css` copied unchanged). Where the library has a part, use it as specified; `css/v2.css` only adds what the library doesn't have. The library's tablet specs come before general platform advice.

## Screen

- **The actual screen.** Containers fill the iPad screen with no outer gap. Where two containers stand side by side, one hairline divides them. The screen's own corner clips the containers' outer corners; anything placed near a screen corner keeps 24 px clear of it.
- **Two containers in landscape:** the left one chooses (a list, filters), the right one shows (the record).
- **Full-screen forms** (the diet editor, New Request, the item screen) cover the page; their actions sit in a bottom bar, buttons at their own width on the right.

### Portrait layouts

Portrait (834 px) is too narrow for a list beside a record, so there are three layouts (`?pl=`, or Portrait layout in the prototype controls):

| | Layout | What it does |
|---|---|---|
| A | Side by side | Both containers stay; parts that were cramped are rearranged to fit. The list can be folded away. |
| **B** (default) | List slides over | The record takes the whole width. The list slides in over it (one dim) as a side sheet: Standard 400 px, Wide 560 or Widest 720, set with the notch on its edge (tap = one step wider, then back; drag = any width, settling on the nearest; ← / → keys) and kept per page in `S.slw` (`drawNotch`, app.js) from the header's list button or a swipe from the left edge; picking a row slides it away. With nothing picked, the list is the whole page. |
| C | One at a time | The list takes the whole width; picking a row brings the record in, with a back arrow. Swipe from the left edge to go back. |

In B and C, anything started from the record keeps the record in front, and switching pages starts on the list. Forms become one scroll instead of two panels.

## Components

| Part | Use | Notes |
|---|---|---|
| **Bottom sheet** | Short choices and a few facts | Full screen width, up to 90 % tall; the title alone (no subtitle) with Close; a pale body; footer buttons 56 tall. **One sheet at a time:** a sheet never opens another sheet, and Back never reopens a sheet. |
| **Dropdown** | A value in a form | A 56 px field (40 compact in a toolbar; the unit inside an amount; the band's Feeding Time pill). Everywhere (owner, 8 Dec 2026: "I asked proper dropdown only", "apply overall") it opens its list **right under the field** as the library's **Select, open** (`select.html`): 4 below, white, corners 5, the menu shadow, 8 top and bottom; rows 6 / 16 with Body 16, the chosen row Primary at 8 %, the pressed row Hover grey, a disabled row at 38 %, no tick or lines; the field outlined green with its arrow up while open. One tap chooses and closes; a tap outside or Escape keeps the choice; a sheet under it stays put. **More than 7 options:** the searchable Select (Autocomplete): the field turns into a text box (× clears, Enter takes the first match), the matches under it with corners 10 and the card shadow. "+ New …" (Diet Masters) is the list's first row. Never a bottom sheet or a sheet step. One implementation: `sel()` / `popSel()` → `pickOpen()` in `js/ui.js`. Records (species, animals) use a Picker field, not this. |
| **Date field** | A date | Opens a month panel (36 px days), Cancel + Done. |
| **Picker field** | A record (a diet, a food) | Once picked, the record's row takes the field's place, with a remove icon. |
| **Segmented control** | Switching a view or a mode | The library's spec: a 45 px track, padding 4, corners 8; segments corners 5; the chosen one Antz green with white semibold text. On a pale panel the track is white. Not for picking a value in a form (use a Dropdown). |
| **Chips** | Filters | 32 tall, corners 8; off: page tone with teal text; on: teal with white text. Plain: no coloured dots. |
| **Filter by** popup | A one-of filter (certification, updates) | 326 px, centred. Several-of filters use the Filter screen. |
| **Menu (⋮)** | A record's extra actions | Opens under its icon, right edges lined up. |
| **Confirm** | Destructive or final steps | 358 px, centred, buttons 56 tall. |
| **Stat tile**, **Bar list** | Dashboard figures | Every figure taps through to its list. |
| **Add button** | Quick Options on the Diet Dashboard | The tablet pill in Add blue, bottom right. |
| **Toast** | A short confirmation | Sits above a container's foot buttons. |

## Colour

- Content sits on **white**, with thin dividers, on the page colour (`--Background`). A card is never the same colour as the page.
- Light green is only for status pills, the selected item and the design system's form-field fill. No light-green content fills.
- One dim behind an overlay at a time; a sheet over a form only lifts.
- Use the design system's colours with a meaning (Primary green, Add blue, Tertiary orange, gold, Error red) rather than one dark teal everywhere.

## Spacing and corners

- **Edges:** content starts 20 px inside a container (16 in portrait); text inside a card or table starts 16 further in.
- **Rhythm:** 24 between sections · 12 between items · 8 between controls · 4 between a line and its sub-line. 12 between a label and its field, 16 between paired fields.
- **Cards:** corners 12, padding 16, 12 apart. **Notices:** corners 12, padding 12 / 16.
- **Concentric corners:** an outer corner = the inner corner + the padding between them. Measure nested corners; don't eyeball them. Owner's exception: cards and panels stay 16 even where the sum is larger (the request form cards, 8 + 16; the Feeding Days panel, tiles 8 + padding 12, 16 since 5 Dec 2026).
- **No outline on options:** option rows, pick rows and choice tiles have no 1 px line. White on a sheet's pale body; page colour on a white panel; the chosen one is Surface green.

## Type

- Inter only. Sizes 12 / 14 / 16 / 20 / 24; weights 400 / 500 / 600 (never bolder). Icons 16 / 20 / 24 (Material Symbols Rounded).
- Labels, tabs, headers, buttons and statuses in Title Case; sentences and hints capitalise only the first word.
- One-line texts that end in "…" need room for descenders (see [ARCHITECTURE.md](ARCHITECTURE.md#type-and-clipping)).
- Show diets by **name**; a diet's ID appears once, in its details.

## Forms

- Plain rows, label then answer; one main button. No box inside a box.
- Ask the deciding questions first and reveal the fields they lead to.
- No helper or explanation lines; checks appear only after Create, Save or Send is tapped, with the first problem named.
- Long lists of the same fields (Add Items) open **one item at a time**: the open one in full, the rest one line each with their state.

## Empty states

One illustration per meaning, 150 px: a meerkat for "nothing yet", a seal for "no match", a sloth for "do a step first". Copy follows the Web Components library.

## Motion

Short and purposeful (about 200–360 ms, ease-out): sheets slide, Quick Options opens as a card, the accordion folds and unfolds, tab and switch highlights slide. Everything respects Reduce motion.
