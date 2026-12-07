// js/model.js — lookups and the live Kitchen & Diet rules (antz_kitchen_backend/src/diet-plans): kinds, validity, precedence, certification,
// sharing, versions, and every change a person can make. Each change writes a history event, as live writes an AuditLog row.

let D = null;
const by = (k, id) => D[k].find(x => x.id === id);
const user = id => by('users', id) || { id, name: 'Someone', title: '', perms: [] };
const me = () => user(S.user);
const can = p => me().perms.includes(p);
const sp = id => by('species', id);
const plan = id => by('plans', id);
const item = id => by('items', id);
const animal = id => by('animals', id);
const enc = id => by('enclosures', id);
const section = id => by('sections', id);
const site = id => by('sites', id);
const band = id => TIME_BANDS.find(b => b.id === id);

/* ---------- places ---------- */
const encOfAnimal = a => enc(a.enc);
const sectionOfEnc = e => section(e.section);
const siteOfAnimal = a => site(sectionOfEnc(encOfAnimal(a)).site);
/* the levels a diet is set at (owner, 5 Dec 2026: no Section-wise diets; the sections stay in the zoo's places and paths) */
const LEVELS = ['species', 'site', 'enclosure', 'animal'];
const LEVEL_NAME = { species: 'Species-wide', site: 'Site-wide', section: 'Section-wide', enclosure: 'Enclosure-wide', animal: 'Animal-wide' };
const LEVEL_ONE = { species: 'Species', site: 'Site', section: 'Section', enclosure: 'Enclosure', animal: 'Animal' };
const LEVEL_ICON = { species: 'pets', site: 'location_on', section: 'grid_view', enclosure: 'fence', animal: 'cruelty_free' };
const animalName = a => a.name ? `${a.name}` : `${sp(a.sp).name} ${a.id}`;
function placeName(scope, ref) {
  if (scope === 'species') return 'Every animal';
  if (scope === 'site') return site(ref).name;
  if (scope === 'section') return section(ref).name;
  if (scope === 'enclosure') return enc(ref).name;
  const a = animal(ref); return a ? animalName(a) : 'Animal';
}
function placePath(scope, ref) {
  if (scope === 'species') return 'Every animal of the species, at every site';
  if (scope === 'site') return site(ref).name;
  if (scope === 'section') { const s = section(ref); return `${site(s.site).name} › ${s.name}`; }
  if (scope === 'enclosure') { const e = enc(ref), s = section(e.section); return `${site(s.site).name} › ${s.name} › ${e.name}`; }
  const a = animal(ref), e = enc(a.enc), s = section(e.section); return `${s.name} › ${e.name}`;
}
/* the animals a place holds, for a species */
function animalsAt(spId, scope, ref) {
  return D.animals.filter(a => a.sp === spId && (scope === 'species' || (scope === 'animal' && a.id === ref) ||
    (scope === 'enclosure' && a.enc === ref) || (scope === 'section' && enc(a.enc).section === ref) || (scope === 'site' && section(enc(a.enc).section).site === ref)));
}
const speciesAnimals = spId => D.animals.filter(a => a.sp === spId);
/* the places a species lives in, per level */
function placesOf(spId, level) {
  const an = speciesAnimals(spId);
  if (level === 'animal') return an.map(a => a.id);
  const encs = [...new Set(an.map(a => a.enc))];
  if (level === 'enclosure') return encs;
  const secs = [...new Set(encs.map(e => enc(e).section))];
  if (level === 'section') return secs;
  return [...new Set(secs.map(s => section(s).site))];
}
const inSite = (spId, siteId) => siteId === 'all' || speciesAnimals(spId).some(a => section(enc(a.enc).section).site === siteId);

/* ---------- a plan: its owner, ID, kind and dates ---------- */
/* a sharing slot has no content of its own: it follows its owner's (no chains) */
const owner = p => p.shareOf ? plan(p.shareOf) : p;
const did = p => 'D-' + (p.shareOf || p.id);
const dname = p => owner(p).name;
const isBase = p => p.scope === 'species' && !p.sex && !p.from && !p.to && !p.target;
function kindOf(p) {
  if (p.target) return p.target.kind === 'age' ? 'age' : 'weight';
  if (p.sex && (p.from || p.to)) return 'combined';
  if (p.sex) return 'sex';
  if (p.from || p.to) return p.rec ? 'seasonal' : 'timebound';
  return 'base';
}
/* the diet's own kind (owner, 7 Dec 2026: "save it on the diet and show it on its name and cards"; Diet Masters people add kinds):
   Maintenance · Breeding · any kind added since. A label only — it doesn't change who eats the diet (when and which animals do). Diets
   saved before have none: Maintenance. A sharing slot (Adopt) keeps the kind picked when it was adopted. */
const DIET_KINDS = [{ id: 'maint', name: 'Maintenance' }, { id: 'breed', name: 'Breeding' }];
const dietKinds = () => D.dietKinds || (D.dietKinds = JSON.parse(JSON.stringify(DIET_KINDS)));
const purposeOf = p => p.purpose || (p.shareOf ? owner(p).purpose : '') || 'maint';
const purposeName = p => (dietKinds().find(k => k.id === purposeOf(p)) || dietKinds()[0]).name;
const KIND_LABEL = { base: 'Year-Round', seasonal: 'Seasonal', timebound: 'Time-Bound', sex: 'Sex-Based', combined: 'Combined', age: 'Age-Based', weight: 'Weight-Based' };
const KIND_TAG = { base: 'yr', seasonal: 'sea', timebound: 'tb', sex: 'grp', combined: 'grp', age: 'grp', weight: 'grp' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtMD = md => { const [m, d] = md.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };
const fmtDate = (s, year = true) => { if (!s) return ''; const [y, m, d] = s.slice(0, 10).split('-').map(Number); return `${d} ${MONTHS[m - 1]}${year ? ' ' + y : ''}`; };
const fmtDay = s => { const n = Math.round((new Date(s.slice(0, 10) + 'T12:00') - new Date(TODAY + 'T12:00')) / 864e5); return n === 0 ? 'Today' : n === -1 ? 'Yesterday' : n === 1 ? 'Tomorrow' : fmtDate(s, s.slice(0, 4) !== TODAY.slice(0, 4)); };
const fmtTime = s => s.slice(11, 16);
const fmtWhen = s => `${fmtDay(s)}, ${fmtTime(s)}`;
const targetText = t => !t ? '' : t.to == null ? `${t.from} ${t.unit} and ${t.kind === 'age' ? 'older' : 'above'}` : `${t.from}–${t.to} ${t.unit}`;
const sexText = s => ({ male: 'Male', female: 'Female', undetermined: 'Undetermined' }[s] || '');
/* when: "Every year, 15 Jun – 30 Sep" · "5 Nov – 9 Jan 2027" · "" for a base */
function whenText(p) {
  if (!p.from && !p.to) return '';
  if (p.rec) return `Every year, ${fmtMD(p.from)} – ${fmtMD(p.to)}`;
  return `${fmtDate(p.from, p.from.slice(0, 4) !== p.to.slice(0, 4))} – ${fmtDate(p.to)}`;
}
/* who it is for, beyond the place: "9 kg and above" · "Male" */
const forText = p => [p.sex ? sexText(p.sex) : '', p.target ? targetText(p.target) : ''].filter(Boolean).join(' · ');

/* ---------- validity (diet-plan-validity.ts) ---------- */
function inWindow(p, day) {
  if (p.activation && day < p.activation) return false;   /* nothing is in force before its activation day */
  if (!p.from && !p.to) return true;
  if (p.rec) { const md = day.slice(5), a = p.from, b = p.to; return a <= b ? md >= a && md <= b : md >= a || md <= b; }
  return (!p.from || day >= p.from) && (!p.to || day <= p.to);
}
const isExpired = p => !p.rec && p.to && p.to < TODAY;
/* a diet that starts later: a time-bound window that hasn't opened, or a diet created to take effect on a later day (dietOf leaves it out
   until then, so its card must not say Active) */
const startsOn = p => [p.activation && p.activation > TODAY ? p.activation : null, !p.rec && p.from && p.from > TODAY ? p.from : null].filter(Boolean).sort().pop() || null;
const isScheduled = p => p.active && !!startsOn(p);
const inForce = (p, day = TODAY) => p.active && inWindow(p, day);
/* the plan's state, as the card's status line */
function stateOf(p) {
  if (!p.active) return { k: 'inactive', label: 'Inactive', tone: 'neutral' };
  if (isExpired(p)) return { k: 'expired', label: 'Expired', tone: 'neutral' };
  if (isScheduled(p)) return { k: 'scheduled', label: `Scheduled from ${fmtDate(startsOn(p))}`, tone: 'pending' };
  if (p.rec && !inWindow(p, TODAY)) return { k: 'season', label: 'Out of season', tone: 'neutral' };
  return { k: 'active', label: 'Active', tone: 'positive' };
}
const isLive = p => p.active && !isExpired(p);

/* ---------- precedence (diet-plan-precedence.ts): which plan an animal eats on a day ---------- */
const LEVEL_RANK = { animal: 0, enclosure: 1, section: 2, site: 3, species: 4 };
const spec = p => (p.target ? 4 : 0) + (p.sex ? 2 : 0) + (p.from || p.to ? 1 : 0);
function gates(p, a) {
  if (p.scope !== 'species') return true;
  if (p.sex && p.sex !== { m: 'male', f: 'female', u: 'undetermined' }[a.sex]) return false;
  if (p.target) {
    const v = p.target.kind === 'age' ? (p.target.unit === 'years' ? a.ageM / 12 : a.ageM) : a.wt;
    if (v == null) return false;
    if (v < p.target.from || (p.target.to != null && v >= p.target.to)) return false;
  }
  return true;
}
function covers(p, a) {
  if (p.sp !== a.sp) return false;
  if (p.scope === 'species') return true;
  if (p.scope === 'animal') return p.ref === a.id;
  const e = enc(a.enc);
  if (p.scope === 'enclosure') return p.ref === e.id;
  if (p.scope === 'section') return p.ref === e.section;
  return p.ref === section(e.section).site;
}
function dietOf(a, day = TODAY) {
  const c = D.plans.filter(p => inForce(p, day) && covers(p, a) && gates(p, a) && (!p.shareOf || owner(p).active || owner(p).feeds.length));
  c.sort((x, y) => LEVEL_RANK[x.scope] - LEVEL_RANK[y.scope] || spec(y) - spec(x) || (x.rec - y.rec) || y.created.localeCompare(x.created) || y.id - x.id);
  return c[0] || null;
}
/* the animals eating a plan today */
const eatersOf = p => D.animals.filter(a => { const w = dietOf(a); return w && w.id === p.id; });
/* who the plan is for (its place, its gates), whether or not it is in force today */
const forAnimals = p => D.animals.filter(a => covers(p, a) && gates(p, a));

/* ---------- certification and review ---------- */
const certOwner = p => owner(p);
const isCertified = p => !!(certOwner(p).dietitian || certOwner(p).kitchenBy);
const updatePending = p => certOwner(p).review && !certOwner(p).verified;
/* signer lock: once a dietitian has signed, only that signer or a Super Admin may edit */
const lockedFor = p => { const o = certOwner(p); return !!o.dietitian && o.dietitian !== S.user && !can('super'); };
const canEdit = p => can('write') && p.active && !isExpired(p) && !lockedFor(p);
/* the species sharing a plan's content: the owner and every live slot following it */
function sharers(p) {
  const o = owner(p);
  return [o, ...D.plans.filter(x => x.shareOf === o.id && x.active)];
}
const sharedCount = p => sharers(p).filter(x => x.active).length - 1;

/* ---------- amounts and nutrition ---------- */
const PER_G = { g: 1, kg: 1000, ml: 1, ltr: 1000 };
function grams(qty, unit, it) { if (unit === 'pcs') return qty * ((it && it.pieceG) || 50); return qty * (PER_G[unit] || 1); }
const fmtNum = n => (Math.round(n * 100) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const qtyText = (q, u) => `${fmtNum(q)} ${u}`;
/* is a line fed on a weekday (1 = Mon … 7 = Sun), or on a date for every-N-days and monthly lines */
function fedOn(l, dow, date) {
  /* every N days from the first feed date: nothing before that date (the editor's "Next: …" preview already skips those days) */
  if (l.cad && l.cad.kind === 'every' && date) { const n = Math.round((new Date(date + 'T12:00') - new Date(l.cad.anchor + 'T12:00')) / 864e5); return n >= 0 && n % l.cad.n === 0; }
  if (l.cad && l.cad.kind === 'monthly' && date) { const d = +date.slice(8, 10), last = new Date(+date.slice(0, 4), +date.slice(5, 7), 0).getDate(); return l.cad.day === -1 ? d === last : d === l.cad.day; }
  if (l.cad) return true;
  return !dow || !!(l.days & (1 << (dow - 1)));
}
const daysText = l => {
  if (l.cad && l.cad.kind === 'every') return `Every ${l.cad.n} days`;
  if (l.cad && l.cad.kind === 'monthly') return l.cad.day === -1 ? 'Last day of month' : `Monthly, day ${l.cad.day}`;
  if (l.days === 127) return 'Every day';
  if (l.days === 31) return 'Mon–Fri';
  if (l.days === 96) return 'Sat, Sun';
  return DAYS.filter((_, i) => l.days & (1 << i)).join(', ');
};
/* a day's nutrients for one animal (standard amounts; band 0 for sex/age/weight) */
function nutrition(p, dow = 0) {
  const o = owner(p), tot = NUTRIENTS.map(() => 0); let g = 0;
  o.feeds.forEach(f => {
    const seen = new Set();
    f.items.forEach(l => {
      if (l.alt) { if (seen.has(l.alt)) return; seen.add(l.alt); }
      if (dow && !fedOn(l, dow)) return;
      const it = item(l.item), q = l.qm != null ? l.qm : l.bq ? l.bq[l.bq.length - 1] : l.qty, gr = grams(q, l.unit, it);
      const share = dow ? 1 : (l.cad ? (l.cad.kind === 'every' ? 1 / l.cad.n : 12 / 365) : [...Array(7)].filter((_, i) => l.days & (1 << i)).length / 7);
      g += gr * share;
      if (it && it.nutri) it.nutri.forEach((v, i) => { tot[i] += (i === 5 ? v * gr : v * gr / 100) * share; });
    });
  });
  if (g) tot[5] = tot[5] / g;
  return { g, tot };
}
const caP = n => n.tot[7] ? (n.tot[6] / n.tot[7]) : 0;

/* ---------- history ---------- */
function log(type, p, extra = {}) { D.evn = (D.evn || 0) + 1; D.events.push({ id: 'E' + D.evn, type, plan: p.id, at: nowStamp(), by: S.user, ...extra }); }
const nowStamp = () => { const d = new Date(); return `${TODAY}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const eventsOf = p => D.events.filter(e => e.plan === p.id || (e.slot && e.slot === p.id) || (p.shareOf && e.plan === p.shareOf && ['edit', 'cert', 'kcert', 'verify'].includes(e.type))
  || (p.histFrom && e.plan === p.histFrom && e.at <= p.created));   /* a transfer that kept the history */
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- the changes people make (each one: guard, change, history) ---------- */
/* create rules 1–5 (diet-plans.service create()) */
/* an age group in months (live diet-plan-target.ts converts years ×12 before it compares) */
const tMonths = (t, v) => v == null ? v : t.kind === 'age' && t.unit === 'years' ? v * 12 : v;
function identityKey(p) { return [p.sp, p.scope, p.ref, p.sex, p.from, p.to, p.rec, p.target ? `${p.target.kind}${tMonths(p.target, p.target.from)}-${tMonths(p.target, p.target.to)}` : ''].join('|'); }
/* edit: live runs the same duplicate and group rules on an update (BE:1831-1863), without the base-first and reason rules */
function checkNew(p, ignoreId = null, { edit = false } = {}) {
  const live = D.plans.filter(x => x.active && x.sp === p.sp && x.id !== ignoreId);
  const dup = live.find(x => identityKey(x) === identityKey(p) && !isExpired(x));
  if (dup) return `An active diet plan already exists for this species with the same scope, sex, age group and date window (${dname(dup)}). Edit that diet instead.`;
  /* (live: "Create a base diet for this species before adding other plans." — dropped here, owner 3 Dec 2026: every kind may be first) */
  if (p.rec) {
    if (!p.from || !p.to) return 'A seasonal diet needs both a start and an end date — the window repeats yearly between them.';
    const ov = live.find(x => x.rec && x.scope === p.scope && x.ref === p.ref && x.sex === p.sex && sameAnimals(x, p) && seasonsOverlap(x, p));
    if (ov) return `Dates overlap with existing seasonal plan ${dname(ov)} (${whenText(ov).replace('Every year, ', '')}). Two seasonal plans cannot cover the same period.`;
  }
  if (p.from && p.to && !p.rec && p.from > p.to) return 'Valid from must not be after Valid to';
  if (p.target) {
    const other = live.find(x => x.target && x.target.kind !== p.target.kind);
    if (other) return `This species already has ${other.target.kind === 'weight' ? 'a weight' : 'an age'}-group diet (${dname(other)}, ${targetText(other.target)}). A species can use age groups or weight groups, not both.`;
    if (p.target.from === 0 && p.target.to == null) return `${p.target.kind === 'age' ? 'An age' : 'A weight'} group from 0 with no end covers every animal — edit the base diet instead.`;
    const ov = live.find(x => x.target && x.target.kind === p.target.kind && rangesOverlap(x.target, p.target) && (!!x.rec === !!p.rec));
    if (ov) { const W = p.target.kind === 'age' ? 'Age' : 'Weight'; return `${W} group ${targetText(p.target)} overlaps ${dname(ov)} (${targetText(ov.target)}). ${W} groups of one species cannot overlap — each animal must match a single group diet.`; }
  }
  if (!edit && !isBase(p) && !p.reason && !p.shareOf) return 'A change reason is required for non-base diets.';
  return '';
}
/* a scheduled revision keeps who the diet is for and when (live refuses it otherwise) */
const SCHED_ID_MSG = 'A scheduled revision must keep the same sex, validity window, and target group. Activate identity changes today, or edit only the scheduled diet contents.';
const identityChanged = (a, b) => ['sex', 'from', 'to', 'rec', 'target'].some(k => JSON.stringify(a[k] ?? null) !== JSON.stringify(b[k] ?? null));
function seasonsOverlap(a, b) {
  const days = p => { const out = new Set(), [m1, d1] = p.from.split('-').map(Number), [m2, d2] = p.to.split('-').map(Number); let m = m1, d = d1, n = 0;
    while (n++ < 370) { out.add(`${pad(m)}-${pad(d)}`); if (m === m2 && d === d2) break; d++; if (d > new Date(2025, m, 0).getDate()) { d = 1; m = m % 12 + 1; } } return out; };
  const A = days(a); return [...days(b)].some(x => A.has(x));
}
/* two diets for the same animals: both for all of them, or overlapping groups of one kind (owner, 7 Dec 2026: a seasonal age-group diet
   and the seasonal diet for all animals may share a season — the group one is more specific, spec() ranks it first) */
const sameAnimals = (a, b) => (!a.target && !b.target) || (!!a.target && !!b.target && a.target.kind === b.target.kind && rangesOverlap(a.target, b.target));
const rangesOverlap = (a, b) => tMonths(a, a.from) < (tMonths(b, b.to) ?? Infinity) && tMonths(b, b.from) < (tMonths(a, a.to) ?? Infinity);
const newId = () => (D.seq = (D.seq || 600) + 1);
function blankPlan(spId, scope = 'species', ref = null) {
  return { id: 0, lineage: 0, ver: 1, name: '', sp: spId, scope, ref, sex: null, target: null, from: null, to: null, rec: false, qmode: 'standard', bands: [], bandUnit: null,
    feeds: [], note: '', siteNote: '', remark: '', reason: '', remarks: '', active: true, activation: TODAY, created: '', createdBy: S.user,
    dietitian: null, dietAt: null, kitchenBy: null, kitchenAt: null, verified: true, review: false, shareOf: null, versions: [] };
}
function createPlan(draft) {
  const p = clone(draft); p.id = p.lineage = newId(); p.created = nowStamp(); p.createdBy = S.user; p.activation = p.activation || TODAY;
  if (!p.name) p.name = autoName(p);
  D.plans.push(p); log('create', p, { bands: p.feeds.length, items: p.feeds.reduce((s, f) => s + f.items.length, 0) });
  return p;
}
function autoName(p) {
  const n = sp(p.sp).name, k = kindOf(p);
  const lead = { base: p.scope === 'species' ? 'Year Round' : placeName(p.scope, p.ref), seasonal: p.reason || 'Seasonal', timebound: p.reason || 'Time-Bound', sex: sexText(p.sex), combined: sexText(p.sex), age: targetText(p.target), weight: targetText(p.target) }[k];
  /* the diet's kind in its name ("Year Round Coypu Maintenance Diet"), unless the lead already says it (reason Breeding + kind Breeding) */
  const pk = purposeName(p);
  return `${lead} ${n} ${lead.toLowerCase().includes(pk.toLowerCase()) ? '' : pk + ' '}Diet`;
}
/* every save is a new version; certifications carry over, verification resets (update()) */
function diffFeeds(a, b) {
  const out = [];
  const bandsAll = [...new Set([...a.map(f => f.band), ...b.map(f => f.band)])];
  bandsAll.forEach(bd => {
    const fa = a.find(f => f.band === bd) || { items: [] }, fb = b.find(f => f.band === bd) || { items: [] };
    fb.items.forEach(l => { const o = fa.items.find(x => x.item === l.item); if (!o) out.push({ op: 'add', band: bd, item: l.item, now: l.qty, unit: l.unit });
      else if (o.qty !== l.qty || o.unit !== l.unit || o.prep !== l.prep || o.cut !== l.cut || o.days !== l.days || JSON.stringify(o.bq) !== JSON.stringify(l.bq) || o.qm !== l.qm || o.qf !== l.qf) out.push({ op: 'change', band: bd, item: l.item, was: o.qty, now: l.qty, unit: l.unit, wasPrep: o.prep, prep: l.prep, wasCut: o.cut, cut: l.cut, wasDays: daysText(o), days: daysText(l) }); });
    fa.items.forEach(o => { if (!fb.items.some(x => x.item === o.item)) out.push({ op: 'remove', band: bd, item: o.item, was: o.qty, unit: o.unit }); });
  });
  return out;
}
const PLAN_KEYS = ['name', 'feeds', 'note', 'siteNote', 'remark', 'reason', 'remarks', 'from', 'to', 'rec', 'qmode', 'bands', 'bandUnit', 'sex', 'target', 'purpose'];
/* live: every edit is a new revision that takes effect on the activation date the user picks ("When should this diet take effect?").
   Today → the revision applies now. A later day → it waits as the diet's scheduled revision (p.next); the diet in force until then is
   unchanged, the kitchen packs the new content from that day (contentOn), and a new edit starts from it (diet-plans.service update()). */
/* a saved version holds the whole revision (live restores all of it): the content, the amounts, the dates, the group, the sex, the notes */
const VER_KEYS = PLAN_KEYS.filter(k => k !== 'reason' && k !== 'remarks');
const snapshot = o => ({ ver: o.ver, at: nowStamp(), by: S.user, ...Object.fromEntries(VER_KEYS.map(k => [k, clone(o[k] ?? null)])) });
function savePlan(p, draft, { forAll = true, activation = TODAY } = {}) {
  const o = owner(p);
  const tgt0 = p.shareOf && forAll ? o : p;
  /* live: a scheduled revision keeps who the diet is for and when */
  if (activation > TODAY && identityChanged(tgt0, draft)) return SCHED_ID_MSG;
  /* "Only for X (Make a Copy)": a sharing slot takes its own content (a fork); on the owner, the other species are forked off first, so
     the edit changes this species alone (live SharedDietEditChoice) */
  if (p.shareOf && !forAll) forkPlan(p, { silent: true });
  else if (!p.shareOf && !forAll) handOff(p);
  const tgt = p.shareOf && forAll ? o : p;
  const base = tgt.next ? { ...tgt, ...tgt.next.draft } : tgt;
  const diff = diffFeeds(base.feeds, draft.feeds);
  const head = ['name', 'note', 'siteNote', 'remark', 'reason', 'remarks', 'from', 'to', 'rec', 'qmode'].filter(k => JSON.stringify(base[k]) !== JSON.stringify(draft[k]));
  if (activation > TODAY) {
    tgt.next = { at: activation, by: S.user, stamp: nowStamp(), ver: tgt.ver + 1, draft: Object.fromEntries(PLAN_KEYS.map(k => [k, clone(draft[k] ?? null)])) };
    log('edit', tgt, { reason: draft.reason, diff, head, ver: tgt.ver + 1, from: activation });
    return tgt;
  }
  tgt.versions.push(snapshot(tgt));
  PLAN_KEYS.forEach(k => { tgt[k] = clone(draft[k] ?? null); });
  tgt.next = null;
  tgt.ver += 1; tgt.verified = false; tgt.review = true;
  log('edit', tgt, { reason: draft.reason, diff, head, ver: tgt.ver });
  return tgt;
}
/* a diet's content on a day: its scheduled revision once that day has come */
const contentOn = (o, day) => o.next && o.next.draft && day >= o.next.at ? { ...o, ...o.next.draft } : o;
/* Restore Version: the whole revision comes back (live BE:2196-2211) — foods, amounts, quantity mode and bands, the dates, the group,
   the sex, the notes and the name — after the same identity checks as an edit. Older versions saved only some of these; what a version
   doesn't hold stays as it is. Returns '' or the reason it can't be restored. */
function restoreVersion(p, ver, reason) {
  const o = owner(p), v = o.versions.find(x => x.ver === ver); if (!v) return 'That version is no longer available.';
  const back = Object.fromEntries(VER_KEYS.filter(k => Object.prototype.hasOwnProperty.call(v, k)).map(k => [k, clone(v[k])]));
  if (back.qmode && !('bandUnit' in back)) back.bandUnit = back.qmode === 'age' ? (o.bandUnit || 'years') : back.qmode === 'weight' ? 'kg' : null;
  const next = { ...o, ...back };
  if (identityChanged(o, next)) { const err = checkNew(next, o.id, { edit: true }); if (err) return err; }
  const diff = diffFeeds(o.feeds, next.feeds);
  o.versions.push(snapshot(o));
  Object.assign(o, back);
  o.ver += 1; o.verified = false; o.review = true;
  log('restore', o, { from: ver, ver: o.ver, reason, diff });
  return '';
}
/* Certify as dietician (self only; a Super Admin may assign) · withdraw */
function certify(p, who = S.user) { const o = certOwner(p); const was = o.dietitian; o.dietitian = who; o.dietAt = nowStamp(); log('cert', o, { from: was, to: who }); }
function uncertify(p) { const o = certOwner(p); const was = o.dietitian; o.dietitian = null; o.dietAt = null; log('cert', o, { from: was, to: null }); }
function kitchenConfirm(p) { const o = certOwner(p); o.kitchenBy = S.user; o.kitchenAt = nowStamp(); log('kcert', o, {}); }
function kitchenWithdraw(p) { const o = certOwner(p); o.kitchenBy = null; o.kitchenAt = null; log('kcert', o, { withdrawn: true }); }
function verify(p, on = true) { const o = certOwner(p); o.verified = on; if (on) o.review = false; log('verify', o, { on }); }
/* Deactivate: never the base; not while others share it */
function deactivateBlock(p) {
  if (isBase(p) && !p.shareOf) return 'This is the base diet. It can’t be deactivated. Replace it with a new base.';
  const n = p.shareOf ? 0 : D.plans.filter(x => x.shareOf === p.id && x.active).length;
  if (n) return `This diet is shared by ${plural(n, 'other species', 'other species')} — fork or replace those first.`;
  return '';
}
function deactivate(p, reason, remarks) { p.active = false; p.offReason = reason; p.offRemarks = remarks; log('deactivate', p, { reason, remarks }); }
function reactivateBlock(p) {
  const tmp = { ...p, active: true }; const live = D.plans.filter(x => x.active && x.id !== p.id && x.sp === p.sp);
  const dup = live.find(x => identityKey(x) === identityKey(p));
  if (dup) return `${dname(dup)} already covers the same place and dates. Deactivate it first.`;
  if (p.rec) { const ov = live.find(x => x.rec && x.scope === p.scope && x.ref === p.ref && seasonsOverlap(x, tmp)); if (ov) return `It would overlap ${dname(ov)} (${whenText(ov)}).`; }
  if (isExpired(p)) return `It ended on ${fmtDate(p.to)}. Make a new time-bound diet instead.`;
  return '';
}
function reactivate(p) { p.active = true; p.offReason = ''; p.offRemarks = ''; log('reactivate', p, {}); }
/* Adopt: a new sharing slot for a species that follows another species' diet */
function adopt(spId, src, scope = 'species', ref = null, { from = null, to = null, rec = false, activation = TODAY } = {}) {
  const s = owner(src), p = blankPlan(spId, scope, ref);
  Object.assign(p, { id: newId(), shareOf: s.id, from, to, rec, activation, created: nowStamp(), createdBy: S.user, qmode: s.qmode });
  p.lineage = p.id; D.plans.push(p);
  log('create', p, { adopt: true, src: s.id }); log('shared', s, { sp: spId, scope, slot: p.id });
  return p;
}
/* Replace: the slot now follows another diet ("Replaced — now follows D-x") */
function replaceWith(p, src) {
  const s = owner(src);
  if (owner(p).id === s.id) return 'This diet already follows the chosen schedule.';
  if (p.id === s.id) return 'A diet cannot share itself.';
  const was = p.shareOf;
  /* live: the other species on this diet keep it — only this slot moves (handOff) */
  if (!p.shareOf) { handOff(p); p.feeds = []; p.next = null; }
  p.shareOf = s.id; p.verified = false; p.review = true;
  log('replace', p, { src: s.id, was }); log('shared', s, { sp: p.sp, scope: p.scope, slot: p.id });
  return '';
}
/* Replace on a later day (Add Species → Overwrite with "take effect" after today): the diet keeps its own content until that day, then
   follows the other diet — a scheduled revision whose content is the other diet's (live: a new row in the lineage that activates then).
   Its followers keep the content they have now. */
function replaceOn(p, src, day) {
  if (!day || day <= TODAY) return replaceWith(p, src);
  const s = owner(src);
  if (owner(p).id === s.id) return 'This diet already follows the chosen schedule.';
  if (p.id === s.id) return 'A diet cannot share itself.';
  if (!p.shareOf) handOff(p);
  p.next = { at: day, by: S.user, stamp: nowStamp(), ver: p.ver + 1, follow: s.id };
  log('replace', p, { src: s.id, was: p.shareOf, from: day }); log('shared', s, { sp: p.sp, scope: p.scope, slot: p.id, from: day });
  return '';
}
/* the diet whose content a plan has on a day: its owner's, or the diet a scheduled Replace makes it follow from that day */
const ownerOn = (p, day) => p.next && p.next.follow && day >= p.next.at ? owner(plan(p.next.follow)) : owner(p);
/* when a diet stops being the content its followers share (an owner-only edit, Replace, Merge), the followers keep it: the first one
   (an active one first) takes a copy of the content, its pending revision included, and the rest follow that copy. Inactive followers
   move too, so none is left pointing at an emptied diet that it would eat from on reactivation. */
function handOff(o) {
  const fol = D.plans.filter(x => x.shareOf === o.id);
  if (!fol.length) return null;
  const heir = fol.find(x => x.active) || fol[0];
  forkPlan(heir, { silent: true });
  fol.filter(x => x !== heir).forEach(x => { x.shareOf = heir.id; log('replace', x, { src: heir.id, was: o.id }); log('shared', heir, { sp: x.sp, scope: x.scope, slot: x.id }); });
  return heir;
}
/* Fork: the slot stops sharing and takes its own copy (certifications come along) */
function forkPlan(p, { silent = false } = {}) {
  const s = owner(p); if (!p.shareOf) return;
  const rename = n => n.replace(sp(s.sp).name, sp(p.sp).name);
  /* the copy carries the shared diet's pending revision too: it was this species' schedule as well. Only the content keys of that
     revision come along — the dates and group stay this slot's own */
  const next = s.next && s.next.follow ? null : s.next ? { ...clone(s.next), draft: { ...Object.fromEntries(['feeds', 'qmode', 'bands', 'bandUnit', 'note', 'siteNote', 'remark'].map(k => [k, clone(s.next.draft[k])])), ...Object.fromEntries(['from', 'to', 'rec', 'sex', 'target'].map(k => [k, clone(p[k] ?? null)])), name: rename(s.next.draft.name || s.name), reason: s.next.draft.reason, remarks: s.next.draft.remarks } } : null;
  Object.assign(p, { feeds: clone(s.feeds), qmode: s.qmode, bands: clone(s.bands), bandUnit: s.bandUnit, note: s.note, siteNote: s.siteNote, remark: s.remark,
    purpose: p.purpose || s.purpose, name: rename(s.name), dietitian: s.dietitian, dietAt: s.dietAt, kitchenBy: s.kitchenBy, kitchenAt: s.kitchenAt, verified: false, review: true, shareOf: null, next });
  log('fork', p, { src: s.id }); log('unshared', s, { sp: p.sp, slot: p.id });
  if (!silent) return p;
}
/* Copy (unlink), Super Admin: an independent diet from the shared content; the old slot retires */
function copyIndependent(p, keepCert) {
  const s = owner(p), n = clone(s);
  Object.assign(n, { id: newId(), sp: p.sp, scope: p.scope, ref: p.ref, from: p.from, to: p.to, rec: p.rec, sex: p.sex, target: p.target, purpose: p.purpose || s.purpose, shareOf: null, versions: [], ver: 1,
    name: s.name.replace(sp(s.sp).name, sp(p.sp).name), created: nowStamp(), createdBy: S.user, activation: TODAY });
  n.lineage = n.id;
  if (!keepCert) Object.assign(n, { dietitian: null, dietAt: null, kitchenBy: null, kitchenAt: null, verified: true, review: false });
  p.active = false; D.plans.push(n);
  log('copy', n, { src: s.id, slot: p.id, keepCert });
  return n;
}
/* Transfer scope, Super Admin: species ↔ site, copy or move */
/* keepHist: the new diet carries the old one's versions, and its History shows the old one's events before the transfer */
function transferScope(p, toScope, siteId, mode, keepCert, keepHist = false) {
  const n = clone(p);
  Object.assign(n, { id: newId(), scope: toScope, ref: toScope === 'site' ? siteId : null, versions: keepHist ? clone(p.versions || []) : [], ver: keepHist ? p.ver : 1, created: nowStamp(), createdBy: S.user, activation: TODAY, histFrom: keepHist ? p.id : null });
  n.lineage = n.id;
  if (!keepCert) Object.assign(n, { dietitian: null, dietAt: null, kitchenBy: null, kitchenAt: null, verified: true, review: false });
  if (toScope === 'site' && !n.reason) n.reason = 'Transition';
  D.plans.push(n);
  if (mode === 'move') p.active = false;
  log('transfer', n, { mode, fromScope: p.scope, fromRef: p.ref, toScope, toRef: n.ref, src: p.id });
  return n;
}
/* Merge (Diet Duplicates), Super Admin: every species on the other diet now follows the keeper */
function mergeInto(keep, drop) {
  const k = owner(keep);
  /* inactive followers move too: left behind they would point at an emptied diet (owner() looks one level up only) */
  const moved = [drop, ...D.plans.filter(x => x.shareOf === drop.id)];
  moved.forEach(x => { const was = x.shareOf || x.id; if (x.id === drop.id) { x.feeds = []; x.next = null; } x.shareOf = k.id; x.verified = false; x.review = true; log('replace', x, { src: k.id, was, merge: true }); });
  log('shared', k, { sp: drop.sp, scope: drop.scope, slot: drop.id, merge: true });
  return moved.filter(x => x.active).length;
}
