// js/k-data.js — Kitchen: its setup (kitchens, station types, packing kiosks, keeper areas, keepers, species aliases, piece weights) and
// live's rule for what the kitchen packs: for a date, every animal's effective diet (diet plans × animals), each line that is fed that
// day, the amount per animal (standard / sex / age / weight), summed per station type × keeper area × diet × feeding time × pack item.
// Live: antz_kitchen_backend forecast.service (loadPerPlanRowsLive), packing-work.ts, packing-daily.service.ts.

const K_TYPES = ['Fruits', 'Vegetables', 'Non-veg', 'Boiled', 'Grains & Dairy', 'Cooked', 'Live Feed'];
/* the station type of a pack item: from the item's category (a mix by its category, a recipe is cooked) */
function kTypeOf(it, prep) {
  let t = it.mix ? (it.kind === 'recipe' ? 'Cooked' : ({ 'Fruit Mixes': 'Fruits', 'Vegetable Mixes': 'Vegetables', 'Grain & Seed Mixes': 'Grains & Dairy', 'Protein Mixes': 'Live Feed' }[it.cat] || 'Vegetables'))
    : ({ Fruit: 'Fruits', Vegetable: 'Vegetables', Grain: 'Grains & Dairy', Seed: 'Grains & Dairy', Poultry: 'Non-veg', 'Red Meat': 'Non-veg', Fish: 'Non-veg', Dairy: 'Grains & Dairy', Egg: 'Non-veg', Insect: 'Live Feed' }[it.type] || 'Vegetables');
  /* live: a non-veg row with the preparation "boiled" is packed at the Boiled station */
  if (t === 'Non-veg' && /boil/i.test(prep || '')) t = 'Boiled';
  return t;
}
const K_STAFF = [['Ravi Kumar', 29], ['Lakshmi Devi', 29], ['Mohan Rao', 29], ['Prakash Naik', 47], ['Anitha R', 47], ['Venkatesh B', 57], ['Geetha S', 57], ['Ramesh Gowda', 57],
  ['Kavya P', 209], ['Harish M', 210], ['Pooja D', 210], ['Arjun S', 211], ['Meena L', 212], ['Rajesh V', 212], ['Divya C', 213], ['Sunil Patil', 214], ['Rekha N', 214], ['Imran Khan', 215], ['Shobha T', 215], ['Naveen T', null]];
const K_ALIAS = { 360599: 'Giant Tortoise', 135332: 'Coypu', 195022: 'Meerkat', 150254: 'Cassowary', 161818: 'Marmoset', 572908: 'Marmoset', 132735: 'Iguana', 173836: 'Tortoise', 235859: 'Koi' };
/* the weight of one piece, per item and cut size, in the item's main unit (kg); null = a cut size with no weight yet */
const K_PIECE = { Banana: { Whole: 0.12, 'Chunks 5 cm': null }, Apple: { Whole: 0.15, Halved: 0.075 }, Egg: { Whole: 0.05, Halved: 0.025 }, Orange: { Whole: 0.13 }, Lemon: { Whole: null },
  Guava: { Whole: 0.11 }, Lime: { Halved: 0.015 }, Grapefruit: { Whole: null }, 'Sweet Potato': { Whole: 0.2 }, Pomegranate: { Whole: 0.25 } };
const K_FLAT = { Egg: 0.05 };

function KSEED() {
  const kitchens = [{ id: 1, name: 'Central Kitchen', type: 'KITCHEN', active: true, sites: [29, 47, 57, 209, 210, 211] },
    { id: 2, name: 'Tropical Kitchen', type: 'KITCHEN', active: true, sites: [212, 213, 214, 215] },
    { id: 3, name: 'Main Store', type: 'WAREHOUSE', active: true, sites: [] }];
  /* keeper areas: one per small section; larger sections split in two; a few enclosures are left unassigned */
  const areas = [], left = new Set([15230, 15165]);
  let aid = 500;
  D.sections.forEach(sec => {
    const encs = D.enclosures.filter(e => e.section === sec.id).map(e => e.id).filter(id => !left.has(id));
    if (!encs.length) return;
    const parts = encs.length <= 2 ? [encs] : [encs.slice(0, Math.ceil(encs.length / 2)), encs.slice(Math.ceil(encs.length / 2))];
    parts.forEach((p, i) => areas.push({ id: ++aid, siteId: sec.site, sectionId: sec.id, name: parts.length > 1 ? `${sec.name} ${'AB'[i]}` : sec.name, keeperIds: [], enclosureIds: p, active: true, version: 1, invalidEnclosureIds: [] }));
  });
  const staff = K_STAFF.map(([name, siteId], i) => ({ id: 700 + i, name, code: `KP-${101 + i}`, phone: `98450 ${String(10230 + i * 137).slice(0, 5)}`, siteId, active: i !== 16, postings: siteId ? [{ siteId, from: '2025-04-01', to: null, note: '' }] : [] }));
  areas.forEach(a => { const here = staff.filter(s => s.siteId === a.siteId && s.active); if (here.length) a.keeperIds = [here[a.id % here.length].id, ...(here.length > 1 && a.id % 3 === 0 ? [here[(a.id + 1) % here.length].id] : [])]; });
  const supervisors = D.sections.map(sec => { const here = staff.filter(s => s.siteId === sec.site && s.active); return { sectionId: sec.id, ids: here.length ? [here[0].id] : [] }; });
  /* packing kiosks: one per station type or two, each with the keeper areas of its kitchen's sites */
  const areasOfKitchen = k => areas.filter(a => k.sites.includes(a.siteId)).map(a => a.id);
  const kiosk = (id, name, kitchenId, types, login, skip = []) => { const all = areasOfKitchen(kitchens.find(k => k.id === kitchenId)).filter(x => !skip.includes(x));
    return { id, name, kitchenId, types, login, active: true, deleted: false, labelW: 78, labelH: 50, areas: Object.fromEntries(types.map(t => [t, all])), history: [{ at: `${addDays(TODAY, -40)}T10:00`, by: 'u-deepa', what: 'Kiosk created' }] }; };
  const burrows = areas.filter(a => a.sectionId === 197).map(a => a.id);
  const kiosks = [kiosk(1, 'Fruit Station', 1, ['Fruits'], 'kiosk.fruit'), kiosk(2, 'Veg Station', 1, ['Vegetables'], 'kiosk.veg', burrows), kiosk(3, 'Meat Station', 1, ['Non-veg', 'Boiled'], 'kiosk.meat'),
    kiosk(4, 'Dry Store Station', 1, ['Grains & Dairy', 'Live Feed'], null), kiosk(5, 'Tropical Fruit & Veg', 2, ['Fruits', 'Vegetables'], 'kiosk.tropical1'),
    kiosk(6, 'Tropical Protein', 2, ['Non-veg', 'Boiled', 'Grains & Dairy', 'Live Feed', 'Cooked'], 'kiosk.tropical2')];
  const aliases = { ...K_ALIAS };
  const pieces = JSON.parse(JSON.stringify(K_PIECE)), flat = { ...K_FLAT };
  /* the diet edits logged today happened at their logged time (so today's packages, frozen at 00:01, see them as changes) */
  D.events.filter(e => e.type === 'edit' && e.at.startsWith(TODAY)).forEach(e => { const o = plan(e.plan), v = o && [...(o.versions || [])].sort((x, y) => y.ver - x.ver)[0]; if (v && v.at < e.at) v.at = e.at; });
  return { kitchens, areas, staff, supervisors, kiosks, aliases, pieces, flat, days: {}, wastage: [], wsetup: [], printer: { method: 'BROWSER', w: 78, h: 50, pad: 2 }, kseq: 9000 };
}

/* ---------- lookups ---------- */
const kitchenOf = id => D.k.kitchens.find(x => x.id === id);
const kArea = id => D.k.areas.find(a => a.id === id);
const kStaff = id => D.k.staff.find(s => s.id === id);
const kKiosk = id => D.k.kiosks.find(x => x.id === id);
const kAreaOfEnc = encId => D.k.areas.find(a => a.active && a.enclosureIds.includes(encId)) || null;
const kKitchens = () => D.k.kitchens.filter(k => k.type === 'KITCHEN' && k.active);
const kAlias = tsn => D.k.aliases[tsn] || '';
const FEED_ORDER = f => f === 'Any time' ? '98' : f === 'Ad libitum' ? '99' : f;
/* "7:00 AM" from "07:00"; "Ad libitum" and "Any time" as they are */
const feedText = f => { if (!/^\d\d:\d\d$/.test(f)) return f; const [h, m] = f.split(':').map(Number); return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
const DOW = date => ((new Date(date + 'T12:00').getDay() + 6) % 7) + 1;
const dayLabel = date => new Date(date + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(/^(\w{3}) /, '$1, ');
const dayRel = date => date === TODAY ? 'Today' : date === addDays(TODAY, 1) ? 'Tomorrow' : date === addDays(TODAY, 2) ? 'Day after tomorrow' : '';

/* ---------- amounts: one animal's daily amount on a line; the plan's content as it was at a moment ---------- */
function kPerAnimal(o, l, a) {
  if (o.qmode === 'sex') return (a.sex === 'm' ? l.qm : a.sex === 'f' ? l.qf : null) ?? l.qty;
  if (o.qmode === 'age' || o.qmode === 'weight') {
    const v = o.qmode === 'age' ? (o.bandUnit === 'months' ? a.ageM : a.ageM / 12) : a.wt;
    const i = v == null ? -1 : (o.bands || []).findIndex(b => v >= b.from && (b.to == null || v < b.to));
    return i >= 0 && l.bq && l.bq[i] != null ? l.bq[i] : l.qty;
  }
  return l.qty;
}
/* a diet's content at a moment: if it was edited after that moment, the version it had then */
function kContentAt(o, at) {
  if (!at) return o;
  const later = (o.versions || []).filter(v => v.at > at).sort((x, y) => x.ver - y.ver)[0];
  return later ? { ...o, feeds: later.feeds, qmode: later.qmode || o.qmode, bands: later.bands || o.bands, ver: later.ver } : o;
}

/* ---------- what the kitchen packs on a date (live: packaging lines → work packages) ----------
   one row per station type × keeper area × diet × feeding start × pack item (item, unit, preparation, cut) */
function kLines(date, { sites = null, at = null } = {}) {
  const dow = DOW(date), rows = new Map();
  for (const a of D.animals) {
    const e = enc(a.enc), sec = section(e.section);
    if (sites && !sites.includes(sec.site)) continue;
    const p = dietOf(a, date); if (!p) continue;
    const ow = ownerOn(p, date), o = contentOn(kContentAt(ow, at), date), area = kAreaOfEnc(e.id);
    o.feeds.forEach(f => {
      const feeding = f.adlib ? 'Ad libitum' : f.band ? band(f.band).start : 'Any time';
      f.items.filter(l => l.item && (!l.alt || f.items.find(x => x.alt === l.alt) === l)).forEach(l => {
        if (!fedOn(l, dow, date)) return;
        const amt = kPerAnimal(o, l, a); if (!(amt > 0)) return;
        const it = item(l.item), type = kTypeOf(it, l.prep);
        const key = [type, area ? area.id : 'u' + sec.id, ow.id, feeding, l.item, l.unit, l.prep || '', l.cut || ''].join('|');
        let r = rows.get(key);
        if (!r) { r = { key, type, areaId: area ? area.id : null, sectionId: sec.id, siteId: sec.site, planId: p.id, ownerId: ow.id, ver: o.ver, feeding, itemId: l.item, unit: l.unit, prep: l.prep || '', cut: l.cut || '', required: 0, animals: 0, species: {}, encs: [], aids: [] }; rows.set(key, r); }
        r.required += amt; r.animals++; r.species[a.sp] = (r.species[a.sp] || 0) + 1; if (!r.encs.includes(e.id)) r.encs.push(e.id); r.aids.push(a.id);
      });
    });
  }
  return [...rows.values()];
}
/* the kiosk that packs a station type for a keeper area (none = "no assigned station") */
function kStationFor(kitchenId, type, areaId) {
  const k = D.k.kiosks.find(x => x.kitchenId === kitchenId && x.active && !x.deleted && x.types.includes(type) && areaId != null && (x.areas[type] || []).includes(areaId));
  return k ? k.id : null;
}
function kBuild(kitchenId, date, at = null) {
  const k = kitchenOf(kitchenId);
  /* a package doesn't keep the animal list (it is only for counting animals, and would bloat the saved data) */
  return kLines(date, { sites: k.sites, at }).map(({ aids, ...r }) => ({ ...r, id: ++D.k.kseq, day: date, kitchenId, stationId: kStationFor(kitchenId, r.type, r.areaId), packed: 0, status: 'PENDING', labels: 0, hold: false, labelAt: null }));
}
const kKey = (kitchenId, date) => `${kitchenId}|${date}`;
/* a packing date: NOT_CALCULATED until calculated; today and the past are frozen (the cron at zoo midnight); saved packages change only
   on an explicit recalculation */
function kDay(kitchenId, date) {
  const key = kKey(kitchenId, date);
  if (!D.k.days[key]) {
    const d = { kitchenId, day: date, status: 'NOT_CALCULATED', packages: [], results: [], firstAt: null, lastAt: null };
    if (date <= addDays(TODAY, 1) && date >= addDays(TODAY, -7)) {
      const at = date === TODAY ? `${TODAY}T00:01` : date === addDays(TODAY, 1) ? `${TODAY}T00:01` : `${date}T00:01`;
      d.packages = kBuild(kitchenId, date, at); d.status = 'READY'; d.firstAt = d.lastAt = at; d.results = d.packages.map(p => ({ id: p.id, outcome: 'UPDATED', reasons: [date < TODAY ? 'SAVED_REQUIREMENTS' : 'EFFECTIVE_REQUIREMENTS'] }));
      /* the past is packed and printed; today is part way through; tomorrow waits */
      d.packages.forEach((p, i) => {
        if (date < TODAY) { p.packed = p.required; p.status = 'PACKED'; p.labels = 1; }
        else if (date === TODAY && i % 5 < 2) { p.packed = p.required; p.status = 'PACKED'; p.labels = 1; }
        else if (date === TODAY && i % 7 === 3) { p.packed = Math.round(p.required * 0.4 * 100) / 100; p.status = 'PARTIAL'; p.labels = 1; }
        else if (date === TODAY && i % 9 === 4) p.labels = 1;
      });
    }
    D.k.days[key] = d;
  }
  return D.k.days[key];
}
/* the saved packages of the past week, today and tomorrow are made when the day's data is made (live: the cron at zoo midnight), not
   when someone first opens Kitchen: a diet changed earlier in the session then shows as a change to review, as it does live, instead
   of being silently in the packages or silently gone */
function kFreeze() { kKitchens().forEach(k => { for (let i = -7; i <= 1; i++) kDay(k.id, addDays(TODAY, i)); }); }
/* protected work (never replaced by a recalculation): a print waiting for confirmation, any packing started, or a label printed */
const kProtected = p => p.hold || p.status !== 'PENDING' || p.packed > 0 || p.labels > 0;
const K_STATUS = { PENDING: ['pending', 'To pack'], PARTIAL: ['neutral', 'Partially packed'], PACKED: ['positive', 'Packed'] };
const K_CALC = { NOT_CALCULATED: ['neutral', 'Not calculated'], CALCULATING: ['pending', 'Calculating'], READY: ['positive', 'Ready'], FAILED: ['negative', 'Failed'], INTERRUPTED: ['negative', 'Interrupted'] };

/* what changed since a date was calculated: the diets whose content or winner differs from the saved packages */
function kChanges(kitchenId, date) {
  const d = kDay(kitchenId, date);
  if (d.status !== 'READY' || date < TODAY) return [];
  const fresh = kLines(date, { sites: kitchenOf(kitchenId).sites }), saved = d.packages;
  const fk = new Map(fresh.map(r => [r.key, r])), sk = new Map(saved.map(p => [p.key, p])), by = new Map();
  const add = (ownerId, why, pkg) => { let x = by.get(ownerId); if (!x) by.set(ownerId, x = { ownerId, reasons: new Set(), affected: [], printed: 0, blocked: [], adds: 0 }); x.reasons.add(why); if (pkg) { x.affected.push(pkg.id); if (pkg.labels > 0 && !pkg.hold && pkg.status === 'PENDING' && !pkg.packed) x.printed++; if (pkg.hold || pkg.status !== 'PENDING' || pkg.packed > 0) x.blocked.push(pkg.id); } else x.adds++; };
  saved.forEach(p => { const f = fk.get(p.key); const o = plan(p.ownerId);
    if (!f) add(p.ownerId, 'NO_LONGER_REQUIRED', p);
    else if (Math.abs(f.required - p.required) > 1e-9) add(p.ownerId, o && o.ver !== p.ver ? 'DIET_REVISION' : 'REQUIREMENTS_CHANGED', p); });
  fresh.forEach(r => { if (!sk.has(r.key)) add(r.ownerId, plan(r.ownerId) && saved.some(p => p.ownerId === r.ownerId) ? 'DIET_REVISION' : 'NEW_DIET', null); });
  return [...by.values()];
}
/* calculate a date (first time) or apply an approved recalculation: eligible packages are replaced; protected ones stay */
function kCalculate(kitchenId, date, approve = null) {
  const d = kDay(kitchenId, date), at = nowStamp();
  if (date < TODAY) { d.status = d.packages.length ? 'READY' : 'NOT_CALCULATED'; return { ...d, results: [] }; }   /* the past keeps its saved packages */
  const fresh = kBuild(kitchenId, date);
  if (d.status === 'NOT_CALCULATED' || !d.packages.length) {
    d.packages = fresh; d.results = fresh.map(p => ({ id: p.id, outcome: 'UPDATED', reasons: ['EFFECTIVE_REQUIREMENTS'] }));
  } else {
    const fk = new Map(fresh.map(p => [p.key, p])), results = [], keep = [];
    d.packages.forEach(p => {
      const sel = !approve || approve.includes(p.ownerId), f = fk.get(p.key);
      /* the same amount is current, whatever the diet's version: its label stays good (the review counts it the same way, kChanges) */
      if (f && Math.abs(f.required - p.required) < 1e-9) { p.ver = f.ver; keep.push(p); fk.delete(p.key); results.push({ id: p.id, outcome: 'UNCHANGED', reasons: ['ALREADY_CURRENT'] }); return; }
      if (!sel) { keep.push(p); if (f) fk.delete(p.key); results.push({ id: p.id, outcome: 'RETAINED', reasons: ['NOT_APPROVED'] }); return; }
      const started = p.hold || p.status !== 'PENDING' || p.packed > 0;
      if (started) { keep.push(p); if (f) fk.delete(p.key); results.push({ id: p.id, outcome: 'RETAINED', reasons: [p.hold ? 'PRINT_RESERVED' : 'PACKING_STARTED'] }); return; }
      if (f) { fk.delete(p.key); const n = { ...f, labels: 0 }; keep.push(n); results.push({ id: n.id, outcome: 'UPDATED', reasons: p.labels ? ['APPROVED_LABEL_REPLACEMENT'] : ['EFFECTIVE_REQUIREMENTS'], was: p.id }); }
      else results.push({ id: p.id, outcome: 'REMOVED', reasons: ['SUPERSEDED_REQUIREMENTS'], gone: p });
    });
    fk.forEach(f => { if (!approve || approve.includes(f.ownerId)) { keep.push(f); results.push({ id: f.id, outcome: 'UPDATED', reasons: ['EFFECTIVE_REQUIREMENTS'] }); } });
    d.packages = keep; d.results = results;
  }
  d.status = 'READY'; d.firstAt = d.firstAt || at; d.lastAt = at;
  return d;
}

/* ---------- display: the prescribed unit kept; grams ≥ 1000 as kg; a piece line with a known piece weight shows it ---------- */
function kQty(q, u) {
  if (u === 'g') return q >= 1000 ? `${fmtNum(Math.round(q) / 1000)} kg` : `${Math.round(q)} gm`;
  if (u === 'ml') return q >= 1000 ? `${fmtNum(Math.round(q) / 1000)} ltr` : `${Math.round(q)} ml`;
  return `${fmtNum(q)} ${u}`;
}
function kPieceKg(itemId, cut) { const it = item(itemId), w = D.k.pieces[it.name]; const v = w && cut && w[cut] != null ? w[cut] : D.k.flat[it.name]; return v || null; }
function kQtyFull(r) { const s = kQty(r.required, r.unit); if (r.unit !== 'pcs') return s; const kg = kPieceKg(r.itemId, r.cut); return kg ? `${s} (${kQty(r.required * kg * 1000, 'g')})` : s; }
/* totals by unit, like live's "Required: 12 kg 400 gm · 6 pcs" */
function kTotals(rows) { const t = {}; rows.forEach(r => { const u = r.unit; t[u] = (t[u] || 0) + r.required; }); return Object.entries(t).map(([u, q]) => kQty(q, u)).join(' · '); }
const kSpeciesText = r => Object.entries(r.species).map(([tsn, n]) => `${sp(+tsn).name} (${n})`).join(', ');
