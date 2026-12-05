// js/table.js — the diet as the Kitchen table (Time | Day | Item | Daily Amt, + Female/Male or one column per age/weight band),
// read-only on a record and typed into in the editor. Time and day cells span their runs, as live's LiveMealTable.

const bandText = f => f.adlib ? 'Ad Libitum' : f.band ? `${band(f.band).start} – ${band(f.band).end}` : 'Any Time';
const bandOpts = () => TIME_BANDS.map(b => [String(b.id), `${b.start} – ${b.end}`]).concat([['any', 'Any Time'], ['adlib', 'Ad Libitum']]);
/* the amount columns of a plan: standard · sex (Daily, Female, Male) · age/weight (one per band) */
function amountCols(p) {
  if (p.qmode === 'sex') return { head: ['Daily Amt', 'Female', 'Male'], vals: l => [l.qty, l.qf, l.qm] };
  if (p.qmode === 'age' || p.qmode === 'weight') {
    const u = p.qmode === 'age' ? (p.bandUnit === 'months' ? 'm' : 'y') : 'kg';
    return { head: p.bands.map(b => b.to == null ? `${b.from}+ ${u}` : `${b.from}–${b.to} ${u}`), vals: l => l.bq || p.bands.map(() => l.qty), by: p.qmode === 'age' ? `By Age (${p.bandUnit || 'years'})` : 'By Weight (kg)' };
  }
  return { head: ['Daily Amt'], vals: l => [l.qty] };
}
/* a mix's or a recipe's tag beside its name, only when the name doesn't say it already ("Greens Mix" needs no Mix tag), and a line's
   preparation without "Mixed" on a mix (owner, 5 Dec 2026: "why these many Mix, Mixed and all?") */
const mixWord = it => it.kind === 'recipe' ? 'Recipe' : 'Mix';
const mixTag = (it, cls = 'tag tag--mix') => it && it.mix && !new RegExp(`\\b${mixWord(it)}\\b`, 'i').test(it.name) ? ` <span class="${cls}">${mixWord(it)}</span>` : '';
const lineSub = (l, it) => [l.prep, l.cut].filter(x => x && !(it && it.mix && x === 'Mixed')).join(' · ');
/* a line's item cell: name, mix parts, alternatives, the note */
function itemCell(l, f) {
  const it = item(l.item) || { name: 'Pick an item' };
  const sub = lineSub(l, it);
  const mix = it.mix ? `<span class="mixchips">${it.mix.map(m => `<span><b>${esc(item(m.item).name)}${it.kind === 'recipe' ? '' : ` · ${m.pct}%`}</b><small>${esc([m.prep, m.cut].filter(Boolean).join(' · '))}</small></span>`).join('')}</span>` : '';
  const alts = l.alt ? f.items.filter(x => x !== l && x.alt === l.alt) : [];
  return `<b>${esc(it.name)}</b>${mixTag(it)}${sub ? `<span class="mt__sub">${esc(sub)}</span>` : ''}${mix}${alts.length ? alts.map(a => `<span class="mt__alt">or ${esc(item(a.item).name)} · ${qtyText(a.qty, a.unit)}${a.prep ? ` (${esc(a.prep)})` : ''}</span>`).join('') : ''}${l.note ? `<span class="mt__note">${esc(l.note)}</span>` : ''}`;
}
/* the lines of a band to show: alternatives fold under their first line */
function shownLines(f, dow) {
  const seen = new Set();
  return f.items.filter(l => { if (l.alt) { if (seen.has(l.alt)) return false; seen.add(l.alt); } return !dow || fedOn(l, dow); });
}
function mealTable(p, { day = 0, wide = wideMain() } = {}) {
  const o = owner(p);
  if (!o.feeds.length) return `<div class="mt-empty">No feeding time bands in this plan.</div>`;
  const cols = amountCols(o), nb = cols.head.length, dayIn = !wide && nb > 1 && !day, showDay = !day && !dayIn, bandsHead = !!cols.by;
  const groups = o.feeds.map(f => ({ f, rows: shownLines(f, day) })).filter(g => g.rows.length);
  if (!groups.length) return `<div class="mt-empty">Nothing is fed on ${DAYS[day - 1]}.</div>`;
  const span = (wide ? 1 : 0) + (showDay ? 1 : 0) + 1 + nb;
  const body = groups.map(({ f, rows }) => {
    const tr = rows.map((l, i) => {
      let run = 1; while (i + run < rows.length && daysText(rows[i + run]) === daysText(l)) run++;
      const firstOfRun = i === 0 || daysText(rows[i - 1]) !== daysText(l);
      const time = wide && i === 0 ? `<td class="mt__t" rowspan="${rows.length}">${bandText(f)}${f.note ? `<span class="mt__bn">${esc(f.note)}</span>` : ''}</td>` : '';
      const dcell = showDay && firstOfRun ? `<td class="mt__d" rowspan="${run}">${esc(daysText(l))}${l.cad && l.cad.kind === 'every' ? `<span class="mt__sub">From ${fmtDate(l.cad.anchor, false)}</span>` : ''}</td>` : '';
      const amts = cols.vals(l).map(v => `<td class="mt__q">${v == null || v === '' ? '<span class="muted">—</span>' : qtyText(v, l.unit)}</td>`).join('');
      return `<tr>${time}${dcell}<td class="mt__i">${itemCell(l, f)}${dayIn ? `<span class="mt__dd">${I('event_repeat', 14)}${esc(daysText(l))}</span>` : ''}</td>${amts}</tr>`;
    }).join('');
    return (wide ? '' : `<tr class="mt__band"><td colspan="${span}"><span>${I('schedule', 18)}${bandText(f)}${f.note ? ` <small>· ${esc(f.note)}</small>` : ''}</span></td></tr>`) + tr;
  }).join('');
  const rs = bandsHead ? ' rowspan="2"' : '';
  const head = bandsHead
    ? `<tr>${wide ? `<th${rs}>Time</th>` : ''}${showDay ? `<th${rs}>Day</th>` : ''}<th${rs}>Item</th><th class="mt__bh" colspan="${nb}">Daily Amt · ${esc(cols.by)}</th></tr><tr class="mt__bands">${cols.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>`
    : `<tr>${wide ? '<th>Time</th>' : ''}${showDay ? '<th>Day</th>' : ''}<th>Item</th>${cols.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>`;
  return `<div class="mt-wrap"><table class="mt${wide ? ' mt--wide' : ''}${!wide && nb > 1 ? ' mt--pin' : ''}"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}
/* the day switch over the table: Full Week, then the seven days */
function daySwitch() {
  return `<div class="dayseg" role="tablist" aria-label="Day">${hl()}${['Full Week', ...DAYS].map((d, i) => `<button role="tab" aria-selected="${S.day === i}" onclick="S.day=${i};render()">${d}</button>`).join('')}</div>`;
}
/* nutrition: energy, then Macros / Minerals / Vitamins (live's Nutrition tab) */
function nutritionView(p, dow = 0) {
  const n = nutrition(p, dow);
  if (!n.g) return empty1('No nutrition is recorded against the items in this diet.', '', 'meerkat');
  const row = i => `<div class="az-keyval"><span>${NUTRIENTS[i][0]}</span><b>${fmtNum(i === 5 ? n.tot[i] : n.tot[i])} ${NUTRIENTS[i][1]}</b></div>`;
  const grp = (t, idx, extra = '') => `<section class="nucard"><h3>${t}</h3>${idx.map(row).join('')}${extra}</section>`;
  const r = caP(n);
  return `<div class="nu">
    <section class="nucard nucard--hero"><div><b>${Math.round(n.tot[0]).toLocaleString('en-IN')} kcal</b><span>Per animal, per day${dow ? ` · ${DAYS[dow - 1]}` : ' · Weekly average'}</span></div><div class="nucard__g"><b>${fmtNum(n.g)} g</b><span>Food as fed</span></div></section>
    ${grp('Macros', [1, 2, 3, 4, 5])}
    ${grp('Minerals', [6, 7], r ? `<div class="az-keyval"><span>Calcium : Phosphorus</span><b>${fmtNum(r)} : 1</b></div>` : '')}
    ${grp('Vitamins', [8, 9, 10, 11])}
  </div>`;
}
