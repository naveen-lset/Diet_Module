// js/data.js — the demo zoo: people and roles, masters (time bands, items, preparations, cut sizes, units), places, species with taxonomy,
// animals, and the diet plans with their history. Shapes follow the live Kitchen & Diet backend (antz_kitchen_backend prisma DietPlan):
// one scope per plan, sharing slots that follow an owner, a new version on every save, history as audit events.
// Places, species, animals and items come from masters.js. Every date is relative to today, so the demo never goes stale.

const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const TODAY = iso(new Date());
function addDays(t, n) { const d = new Date(t + 'T12:00'); d.setDate(d.getDate() + n); return iso(d); }

/* ---------- people: the live roles (prisma migrations) ----------
   write = diet-plans.write · dietician = can be picked as the owner and certify · verify = diet-plans.verify · kitchen = Confirm by Kitchen ·
   super = SUPER_ADMIN (copy, unlink, transfer scope, merge) · import = Import Diet */
const USERS = [
  { id: 'u-aparna', name: 'Aparna', title: 'Dietitian', perms: ['write', 'dietician', 'verify', 'import', 'approve1', 'masters'] },
  { id: 'u-narendra', name: 'Narendra Murthy', title: 'Diet Manager', perms: ['write', 'verify', 'import'] },
  { id: 'u-suresh', name: 'Suresh Gowda', title: 'Kitchen Operator', perms: ['kitchen'] },
  { id: 'u-deepa', name: 'Deepa Iyer', title: 'Super Admin', perms: ['write', 'verify', 'kitchen', 'super', 'import', 'masters'] },
  { id: 'u-amruth', name: 'Amruth Reddy', title: 'Dietitian', perms: ['write', 'dietician', 'verify', 'masters'] },
  { id: 'u-manoj', name: 'Manoj Kumar', title: 'Kitchen Operator', perms: ['kitchen'] },
  /* diet requests (spec of 30 Nov 2026; owner, 5 Dec 2026: "Biologist or Site Manager can raise the request"): a Biologist or a Site
     Manager raises; the Dietitian approves first, the Head Nutritionist last; the kitchen acknowledges and confirms the day */
  { id: 'u-kiran', name: 'Kiran Rao', title: 'Biologist', perms: ['request'] },
  { id: 'u-ravi', name: 'Ravi Shankar', title: 'Site Manager', perms: ['request'] },
  { id: 'u-nisha', name: 'Nisha Menon', title: 'Head Nutritionist', perms: ['approve2', 'masters'] },
];
/* View As in the order a request moves (owner, 5 Dec 2026): who raises, who approves, the kitchen, then the diet roles */
const VIEWERS = ['u-kiran', 'u-ravi', 'u-aparna', 'u-nisha', 'u-suresh', 'u-narendra', 'u-deepa'];
const ROLE_DOES = {
  'u-aparna': 'Creates, edits and certifies diets; approves diet requests first; keeps the Diet Masters',
  'u-narendra': 'Creates, edits, shares and imports diets; verifies updates',
  'u-suresh': 'Confirms diets for the kitchen; acknowledges approved requests and confirms the day',
  'u-deepa': 'Everything, plus copy, transfer between scopes and merge',
  'u-kiran': 'Raises diet requests and follows them',
  'u-ravi': 'Raises diet requests for his site and follows them',
  'u-nisha': 'Gives the final approval to diet requests; keeps the Diet Masters',
};
const APPROVER1 = 'u-aparna', APPROVER2 = 'u-nisha';
/* the kitchen's reasons for a later start date */
/* the seed requests, one of each state (a Diet Change naming another diet: changes holds { op: 'diet', to: the plan asked for }): [id, type, stopBy, species, plan, scope, ref, prio, reason, title, text, changes, start, end, state, events].
   Owner, 5 Dec 2026: no dates on a request (start = the day the kitchen confirmed, once it has; no end), Replace An Item and Suggest New Diet
   are one Diet Change, no Section level (the section requests are for its site), and a change stays until another request changes it. */
/* who raised each seed request: the Biologist, or the Site Manager for three of them (owner, 5 Dec 2026: both can raise) */
const RAISED_BY = id => ['REQ38-00516', 'REQ38-00517', 'REQ38-00520'].includes(id) ? 'u-ravi' : 'u-kiran';
function SEED_REQUESTS(t) {
  const d = n => addDays(t, n), at = (n, hm) => `${d(n)}T${hm}`, it = n => ITEM_ID[n];
  const raised = (n, hm) => ({ kind: 'raised', by: 'u-kiran', at: at(n, hm) }), ok1 = (n, hm, note = '') => ({ kind: 'approved', by: 'u-aparna', at: at(n, hm), note }), ok2 = (n, hm) => ({ kind: 'approved2', by: 'u-nisha', at: at(n, hm) }), ack = (n, hm) => ({ kind: 'acked', by: 'u-suresh', at: at(n, hm) });
  return [
    ['REQ38-00513', 'stop', 'diet', 150254, 312, 'enclosure', 19996, 'normal', 'Health', 'Stop all food for a day · Quarantine Pen 1', 'Both birds in quarantine are on their weekly fast. No food for the day; water as usual.', [], d(1), d(1), 'approved', [raised(-1, '10:20'), ok1(-1, '15:05'), ok2(0, '08:30')]],
    ['REQ38-00514', 'change', '', 195022, 331, 'species', null, 'normal', 'Enrichment', 'Insect Rich Meerkat Diet · Meerkat', 'More variety for the mob: the insect-rich diet for two weeks, then their usual diet.', [{ op: 'diet', to: 330 }], d(2), d(16), 'rejected', [raised(-4, '11:40'), ok1(-3, '09:15'), { kind: 'rejected', by: 'u-nisha', at: at(-2, '14:10'), note: 'The insect-rich diet is for the breeding mob only. Ask for more mealworm in the evening feed instead.' }]],
    ['REQ38-00515', 'dec', '', 135332, 505, 'enclosure', 15229, 'normal', 'Weight Management', 'Less maize · Coypu Pond 6', 'Both coypu here are overweight. Halve the maize for two weeks, then we weigh them again.', [{ op: 'change', band: 4, item: it('Maize'), qty: 60, unit: 'g' }], d(-3), d(11), 'updated', [raised(-6, '09:30'), ok1(-6, '12:10'), ok2(-5, '10:00'), ack(-5, '15:20'), { kind: 'scheduled', by: 'u-suresh', at: at(-5, '15:22'), date: d(-3) }, { kind: 'updated', by: 'u-suresh', at: at(-3, '07:30') }]],
    ['REQ38-00516', 'stop', 'feed', 161818, 320, 'site', 212, 'normal', 'Transition', 'Stop the 07:00 feed · Primate World', 'The group moves to the new night enclosures. No morning feed so they travel on an empty stomach.', [{ op: 'stopband', band: 2 }], d(-2), d(-2), 'cancelled', [raised(-4, '12:15'), { kind: 'cancelled', by: 'u-kiran', at: at(-3, '09:30'), note: 'The transfer moved to next week.' }]],
    ['REQ38-00517', 'inc', '', 134467, 283, 'site', 29, 'normal', 'Seasonal Change', 'More apple · Green Valley Zoo', 'Cooler nights coming. A little more apple in the morning feed for three weeks.', [{ op: 'change', band: 2, item: it('Apple'), qty: 20, unit: 'g' }], d(3), d(21), 'scheduled', [raised(-3, '15:00'), ok1(-3, '17:40'), ok2(-2, '09:10'), ack(-1, '10:05'), { kind: 'scheduled', by: 'u-suresh', at: at(-1, '10:12'), date: d(3), note: 'Apples come from the Fruit Store on the 3rd.' }]],
    ['REQ38-00518', 'change', '', 195064, 286, 'species', null, 'normal', 'Weight Management', 'Moulting Polecat Diet · European Polecat', 'Three polecats lost weight after the moult. Back on the moulting diet for two weeks.', [{ op: 'diet', to: 509 }], d(2), d(15), 'acked', [raised(-2, '10:05'), ok1(-2, '13:30'), ok2(-1, '11:00'), ack(0, '08:00')]],
    ['REQ38-00519', 'change', '', 161818, 320, 'site', 214, 'normal', 'Health', 'Guava instead of grapes · Small Mammal House', 'Grapes look linked to loose stools in the marmosets. Try guava for a month.', [{ op: 'change', band: 3, item: it('Grapes'), to: it('Guava'), qty: 20, unit: 'g' }], d(1), d(30), 'pending', [raised(-1, '17:25')]],
    ['REQ38-00520', 'stop', 'diet', 360599, 266, 'enclosure', 19981, 'emergency', 'Medical', 'Stop all food today · Tortoise Yard 1', 'All the tortoises here go under light sedation for shell and beak checks this morning. No food today.', [], d(0), d(0), 'pending', [raised(0, '07:15')]],
    ['REQ38-00521', 'change', '', 135332, 273, 'enclosure', 15224, 'high', 'Post-op recovery', 'Sweet potato instead of carrot · Coypu Pond 1', 'Two coypu here had their molars trimmed. Steamed sweet potato instead of carrot for two weeks.', [{ op: 'change', band: 2, item: it('Carrot'), to: it('Sweet Potato'), qty: 200, unit: 'g' }], d(1), d(14), 'pending_hn', [raised(-1, '16:40'), ok1(0, '09:00', 'Fine for two weeks. Check their weight at the end.')]],
    ['REQ38-00522', 'dec', '', 161818, 320, 'site', 214, 'normal', 'Weight Management', 'Less mealworm · Small Mammal House', 'The marmosets put on weight in the cold weeks. Less mealworm for two weeks.', [{ op: 'change', band: 2, item: it('Mealworm'), qty: 3, unit: 'g' }], d(-20), d(-6), 'updated', [raised(-23, '10:00'), ok1(-23, '14:00'), ok2(-22, '09:30'), ack(-22, '11:00'), { kind: 'scheduled', by: 'u-suresh', at: at(-22, '11:05'), date: d(-20) }, { kind: 'updated', by: 'u-suresh', at: at(-20, '07:10') }]],
    ['REQ38-00523', 'stop', 'items', 150254, 313, 'enclosure', 19990, 'normal', 'Health', 'Stop banana · Paddock A', 'Loose droppings in Paddock A since the new banana batch. No banana for a week while we watch them.', [{ op: 'remove', band: 2, item: it('Banana') }], d(1), d(7), 'pending', [raised(0, '08:40')]],
  ].map(([id, type, stopBy, sp, plan, scope, ref, prio, reason, title, text, changes, start, end, state, events]) => ({ id, type, stopBy, sp, plan, scope, ref, by: RAISED_BY(id), prio, reason, title, text, changes: changes.some(c => c.op === 'diet') ? [] : changes, diet: (changes.find(c => c.op === 'diet') || {}).to || null, files: [],
    start: (events.find(e => e.kind === 'scheduled') || {}).date || null, state, events: events.map(e => e.by === 'u-kiran' ? { ...e, by: RAISED_BY(id) } : e) }));
}

/* ---------- masters ---------- */
/* the zoo's time bands (Masters › Time Bands: "Serve at" · "Remove leftovers by") */
const TIME_BANDS = [
  { id: 1, start: '05:00', end: '06:00' },
  { id: 2, start: '07:00', end: '10:00' },
  { id: 3, start: '12:00', end: '13:00' },
  { id: 4, start: '16:00', end: '18:00' },
];
const PREPS = ['Washed', 'Peeled', 'Chopped', 'Boiled', 'Steamed', 'Mashed', 'Raw', 'Soaked', 'Cooked', 'Fresh', 'Mixed'];
const CUTS = ['Whole', 'Halved', 'Cubes 2 cm', 'Diced 1 cm', 'Chunks 5 cm', 'Shredded', 'Leaves'];
const UNITS = ['g', 'kg', 'ml', 'ltr', 'pcs'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CHANGE_REASONS = ['Breeding', 'Enrichment', 'Health', 'Post-operative', 'Quarantine', 'Seasonal Change', 'Test Diet', 'Transition', 'Trial', 'Weight Management',
  'Winter', 'Summer', 'Monsoon', 'Medical', 'Behavioral', 'Recovery', 'Chronic Illness', 'Post-op recovery', 'Medication delivery', 'Juvenile', 'Senior', 'Gestation',
  'Lactation', 'Herd trending heavy', 'Underweight animal', 'Obesity management', 'Dry season', 'Pre-release conditioning', 'Trial Diet', 'Low-density herd',
  'Shared Enclosure', 'Other'];

/* nutrients per 100 g as fed: [kcal, protein g, fat g, carbohydrate g, fibre g, moisture %, calcium mg, phosphorus mg, vitamin A IU, vitamin D IU, vitamin E mg, vitamin C mg] */
const NUTRIENTS = [['Energy', 'kcal', 'Macros'], ['Protein', 'g', 'Macros'], ['Fat', 'g', 'Macros'], ['Carbohydrate', 'g', 'Macros'], ['Fibre', 'g', 'Macros'], ['Moisture', '%', 'Macros'],
  ['Calcium', 'mg', 'Minerals'], ['Phosphorus', 'mg', 'Minerals'], ['Vitamin A', 'IU', 'Vitamins'], ['Vitamin D', 'IU', 'Vitamins'], ['Vitamin E', 'mg', 'Vitamins'], ['Vitamin C', 'mg', 'Vitamins']];
const NUTRI_RAW = {
  Apple: [52, 0.3, 0.2, 13.8, 2.4, 86, 6, 11, 54, 0, 0.18, 4.6], Banana: [89, 1.1, 0.3, 22.8, 2.6, 75, 5, 22, 64, 0, 0.1, 8.7],
  Beans: [31, 1.8, 0.2, 7, 2.7, 90, 37, 38, 690, 0, 0.41, 12.2], Carrot: [41, 0.9, 0.2, 9.6, 2.8, 88, 33, 35, 16706, 0, 0.66, 5.9],
  Chicken: [145, 21, 6.5, 0, 0, 72, 11, 190, 40, 5, 0.3, 0], Curd: [61, 3.5, 3.3, 4.7, 0, 88, 121, 95, 99, 2, 0.06, 0.5],
  Fish: [105, 20, 2.5, 0, 0, 76, 25, 220, 50, 150, 0.5, 0], Maize: [86, 3.3, 1.4, 19, 2.7, 76, 2, 89, 187, 0, 0.07, 6.8],
  Milk: [61, 3.2, 3.3, 4.8, 0, 88, 113, 84, 162, 40, 0.05, 0], Papaya: [43, 0.5, 0.3, 10.8, 1.7, 88, 20, 10, 950, 0, 0.3, 61],
  Pineapple: [50, 0.5, 0.1, 13.1, 1.4, 86, 13, 8, 58, 0, 0.02, 47.8], Rice: [130, 2.7, 0.3, 28, 0.4, 68, 10, 43, 0, 0, 0.04, 0],
  Egg: [143, 12.6, 9.5, 0.7, 0, 76, 56, 198, 540, 82, 1.05, 0], Spinach: [23, 2.9, 0.4, 3.6, 2.2, 91, 99, 49, 9377, 0, 2.03, 28.1],
  'Sweet Potato': [86, 1.6, 0.1, 20.1, 3, 77, 30, 47, 14187, 0, 0.26, 2.4], Cucumber: [15, 0.7, 0.1, 3.6, 0.5, 95, 16, 24, 105, 0, 0.03, 2.8],
  Guava: [68, 2.6, 1, 14.3, 5.4, 81, 18, 40, 624, 0, 0.73, 228], Watermelon: [30, 0.6, 0.2, 7.6, 0.4, 91, 7, 11, 569, 0, 0.05, 8.1],
  Grapes: [69, 0.7, 0.2, 18.1, 0.9, 81, 10, 20, 66, 0, 0.19, 3.2], Pomegranate: [83, 1.7, 1.2, 18.7, 4, 78, 10, 36, 0, 0, 0.6, 10.2],
  Ragi: [336, 7.3, 1.3, 72, 11.5, 13, 344, 283, 42, 0, 0.22, 0], 'Sunflower Seeds': [584, 20.8, 51.5, 20, 8.6, 5, 78, 660, 50, 0, 35.2, 1.4],
  Mutton: [122, 20, 4, 0, 0, 75, 13, 180, 0, 0, 0.2, 0], Mealworm: [206, 18.7, 13.4, 3.9, 2, 62, 17, 285, 0, 0, 0.5, 0],
  Orange: [47, 0.9, 0.1, 11.8, 2.4, 87, 40, 14, 225, 0, 0.18, 53.2], Lime: [30, 0.7, 0.2, 10.5, 2.8, 88, 33, 18, 50, 0, 0.22, 29.1],
  Lemon: [29, 1.1, 0.3, 9.3, 2.8, 89, 26, 16, 22, 0, 0.15, 53], Grapefruit: [42, 0.8, 0.1, 10.7, 1.6, 88, 22, 18, 1150, 0, 0.13, 31.2],
};
const PIECE_G = { Egg: 50 };
/* mixes (Masters › Mixes): one line in a diet, made of items by share */
/* mixes and recipes (live: a DietMix with kind 'mix' or 'recipe', filed under a mix category). A mix lists its ingredients as shares;
   a recipe as what goes into it. [id, name, ingredients [item, %, preparation, cut], kind, category] */
const MIX_RAW = [
  [9001, 'Fruit Salad', [['Banana', 50, 'Peeled', 'Diced 1 cm'], ['Papaya', 30, 'Peeled', 'Diced 1 cm'], ['Apple', 20, 'Washed', 'Diced 1 cm']], 'mix', 'Fruit Mixes'],
  [9002, 'Greens Mix', [['Spinach', 40, 'Washed', 'Shredded'], ['Cucumber', 30, 'Washed', 'Cubes 2 cm'], ['Beans', 30, 'Fresh', 'Diced 1 cm']], 'mix', 'Vegetable Mixes'],
  [9003, 'Citrus Mix', [['Orange', 50, 'Peeled', 'Chunks 5 cm'], ['Grapefruit', 30, 'Peeled', 'Chunks 5 cm'], ['Lime', 20, 'Washed', 'Halved']], 'mix', 'Fruit Mixes'],
  [9004, 'Seed Mix', [['Sunflower Seeds', 40, 'Whole', ''], ['Maize', 35, 'Whole', ''], ['Ragi', 25, 'Whole', '']], 'mix', 'Grain & Seed Mixes'],
  [9005, 'Insect Mix', [['Mealworm', 70, 'Whole', ''], ['Egg', 30, 'Boiled', 'Diced 1 cm']], 'mix', 'Protein Mixes'],
  [9101, 'Ragi Porridge', [['Ragi', 40, 'Cooked', ''], ['Milk', 60, 'Boiled', '']], 'recipe', 'Porridges'],
  [9102, 'Egg & Rice Mash', [['Egg', 30, 'Boiled', 'Mashed'], ['Rice', 50, 'Cooked', ''], ['Carrot', 20, 'Steamed', 'Grated']], 'recipe', 'Soft Foods'],
  [9103, 'Chicken Stew', [['Chicken', 50, 'Boiled', 'Chunks 5 cm'], ['Sweet Potato', 30, 'Steamed', 'Cubes 2 cm'], ['Carrot', 20, 'Steamed', 'Diced 1 cm']], 'recipe', 'Cooked Meals'],
];
/* every diet item is filed under a category and an item type (live Masters › Diet Items: category › item type) */
const ITEM_CATS = [
  ['Fruits & Vegetables', { Fruit: ['Apple', 'Banana', 'Papaya', 'Pineapple', 'Guava', 'Watermelon', 'Grapes', 'Pomegranate', 'Orange', 'Lime', 'Lemon', 'Grapefruit'], Vegetable: ['Beans', 'Carrot', 'Spinach', 'Sweet Potato', 'Cucumber'] }],
  ['Grains & Seeds', { Grain: ['Maize', 'Rice', 'Ragi'], Seed: ['Sunflower Seeds'] }],
  ['Meat & Fish', { Poultry: ['Chicken'], 'Red Meat': ['Mutton'], Fish: ['Fish'] }],
  ['Dairy & Eggs', { Dairy: ['Milk', 'Curd'], Egg: ['Egg'] }],
  ['Live Feed', { Insect: ['Mealworm'] }],
];
const ITEM_CAT = {}; ITEM_CATS.forEach(([c, types]) => Object.entries(types).forEach(([t, names]) => names.forEach(n => { ITEM_CAT[n] = [c, t]; })));

/* ---------- places: real-looking names for the masters' test places ---------- */
const DEMO_SITES = [[210, 'Bird Park'], [211, 'Animal Hospital'], [212, 'Primate World'], [213, 'Night Safari'], [214, 'Small Mammal House'], [215, 'Tropical Zone']];
const SECTION_SITE = { 170: 29, 162: 47, 196: 57, 190: 57, 197: 57, 1899: 209, 159: 29, 902: 210, 903: 211, 904: 212, 905: 213, 178: 214, 155: 214, 172: 29, 164: 215, 160: 29, 184: 215, 163: 210, 901: 47, 203: 215 };
const NAMES = {
  sites: { 29: 'Green Valley Zoo', 47: 'Bird Conservation Centre', 57: 'Wetland Park', 209: 'Reptile Rescue Centre' },
  sections: { 162: 'Cassowary Paddocks', 164: 'Rainforest Walk', 170: 'Lovebird Aviary', 178: 'Marmoset Wing', 190: 'Coypu Land', 196: 'Coypu Marsh', 197: 'Coypu Burrows',
    902: 'Ratite Run', 903: 'Quarantine Yard', 904: 'Primate House', 905: 'Nocturnal House', 1899: 'Tortoise Yard', 159: 'Tortoise Pens', 155: 'Meerkat Mounds', 172: 'Mustelid Dens',
    160: 'Koi Pond', 184: 'Aquarium', 163: 'Chick Pens', 901: 'Paddocks', 203: 'Reptile House' },
  enclosures: { 15224: 'Coypu Pond 1', 15225: 'Coypu Pond 2', 15226: 'Coypu Pond 3', 15227: 'Coypu Pond 4', 15228: 'Coypu Pond 5', 15229: 'Coypu Pond 6', 15230: 'Coypu Pond 7',
    15231: 'Coypu Pond 8', 15232: 'Coypu Pond 9', 15233: 'Coypu Pond 10', 15234: 'Burrow 1', 15235: 'Burrow 2', 15236: 'Burrow 3', 15237: 'Burrow 4',
    14973: 'Lovebird Aviary 1', 14986: 'Lovebird Aviary 2', 14907: 'Tortoise Pen 1', 19981: 'Tortoise Yard 1', 14993: 'Polecat Den', 15194: 'Fish Tank 1',
    14913: 'Cassowary Paddock 1', 14914: 'Cassowary Paddock 2', 14915: 'Chick Pen 1', 14917: 'Chick Pen 3', 19990: 'Paddock A', 19991: 'Paddock B', 19992: 'Paddock C', 19993: 'Chick Pen 2',
    19994: 'Ratite Run 1', 19995: 'Ratite Run 2', 19996: 'Quarantine Pen 1', 19997: 'Quarantine Pen 2', 15116: 'Marmoset Cage 12', 15117: 'Marmoset Cage 13', 15119: 'Marmoset Cage 15',
    15112: 'Marmoset Cage 8', 15165: 'Marmoset Cage 9', 19998: 'Primate House 1', 19999: 'Primate House 2', 20000: 'Primate House 3', 20001: 'Nocturnal Room 1', 20002: 'Nocturnal Room 2',
    20003: 'Canopy Cage 1', 20004: 'Canopy Cage 2', 14897: 'Meerkat Mound 1', 14898: 'Meerkat Mound 2', 15320: 'Iguana House', 14918: 'Iguana Glasshouse 1', 14919: 'Iguana Glasshouse 2', 14908: 'Koi Pond' },
};
/* enclosures the masters put in sections the demo leaves out: moved into one the demo keeps */
const ENC_SECTION = { 14973: 170, 20003: 904, 20004: 904, 15165: 178, 15112: 178, 15117: 178, 15119: 178 };
/* species the demo adds (no diet yet), for Create Base Diet and Adopt: [tsn, name, sci, class, order, family, genus, enclosure, section, animals] */
const NEW_SPECIES = [
  [173836, 'Red-footed Tortoise', 'Chelonoidis carbonarius', 'reptilia', 'Testudines', 'Testudinidae', 'Chelonoidis', [30001, 'Tortoise Pen 2', 159], 'mffmu'],
  [177478, 'Rose-ringed Parakeet', 'Psittacula krameri', 'aves', 'Psittaciformes', 'Psittaculidae', 'Psittacula', [30002, 'Parakeet Aviary', 170], 'mfmfmfuu'],
  [572908, 'Black-tufted Marmoset', 'Callithrix penicillata', 'mammalia', 'Primates', 'Callitrichidae', 'Callithrix', [30003, 'Marmoset Cage 20', 178], 'mffm'],
  [625070, 'Blackbuck', 'Antilope cervicapra', 'mammalia', 'Artiodactyla', 'Bovidae', 'Antilope', [30004, 'Blackbuck Paddock', 901], 'mfffffm'],
];
/* the masters' species with their taxonomy (for Adopt: same genus → family → order → class) */
const TAXO = {
  135332: ['Rodentia', 'Echimyidae', 'Myocastor'], 134467: ['Psittaciformes', 'Psittaculidae', 'Agapornis'], 360599: ['Testudines', 'Testudinidae', 'Aldabrachelys'],
  195064: ['Carnivora', 'Mustelidae', 'Mustela'], 127302: ['Osteoglossiformes', 'Mormyridae', 'Gnathonemus'], 150254: ['Casuariiformes', 'Casuariidae', 'Casuarius'],
  161818: ['Primates', 'Callitrichidae', 'Callithrix'], 195022: ['Carnivora', 'Herpestidae', 'Suricata'], 132735: ['Squamata', 'Iguanidae', 'Iguana'], 235859: ['Cypriniformes', 'Cyprinidae', 'Cyprinus'],
};

/* ---------- the diet plans ----------
   [id, name, species, scope, ref, kind info, feeds, meta]
   kind info: {} base · { from, to, rec } dates (rec = every year, 'MM-DD') · { sex } · { target: [kind, from, to, unit] }
   feeds: [[band, [[item, qty, unit, prep, cut, days?, extra?]]]]; days = bit mask (bit 0 Mon … bit 6 Sun), 127 every day */
const WK = { all: 127, monThu: 9, mwf: 21, tts: 106, weekdays: 31, weekend: 96 };
const PLANS_RAW = t => [
  [273, 'Year Round Coypu Diet', 135332, 'species', null, {}, [[2, [['Carrot', 300, 'g', 'Washed', 'Cubes 2 cm'], ['Beans', 150, 'g', 'Fresh', 'Whole'], ['Spinach', 100, 'g', 'Washed', 'Shredded']]], [4, [['Maize', 100, 'g', 'Raw', 'Whole'], ['Apple', 100, 'g', 'Washed', 'Cubes 2 cm'], ['Cucumber', 150, 'g', 'Washed', 'Chunks 5 cm']]]],
    { cert: ['u-amruth', -40], kcert: ['u-suresh', -39], made: -90, note: 'Wash the greens twice. Cut on the day, not the night before.', site: 'Spread the food along the bank; collect what is left by 5 PM.', edits: [[-12, 'u-aparna', 'Weight Management', [['change', 4, 'Maize', 120, 100]]]] }],
  [503, 'Monsoon Coypu Diet', 135332, 'species', null, { from: '06-15', to: '09-30', rec: true }, [[2, [['Spinach', 200, 'g', 'Washed', 'Shredded'], ['Beans', 200, 'g', 'Fresh', 'Whole'], ['Carrot', 200, 'g', 'Washed', 'Cubes 2 cm']]], [4, [['Cucumber', 200, 'g', 'Washed', 'Chunks 5 cm'], ['Maize', 80, 'g', 'Raw', 'Whole']]]],
    { cert: ['u-amruth', -140], kcert: ['u-suresh', -138], made: -150, reason: 'Monsoon', remarks: 'Monsoon greens while they are fresh and cheap.' }],
  [317, 'Heavyweight Coypu Diet', 135332, 'species', null, { target: ['weight', 9, null, 'kg'] }, [[2, [['Spinach', 200, 'g', 'Washed', 'Shredded'], ['Cucumber', 200, 'g', 'Washed', 'Chunks 5 cm'], ['Carrot', 150, 'g', 'Washed', 'Cubes 2 cm']]], [4, [['Beans', 150, 'g', 'Fresh', 'Whole'], ['Apple', 50, 'g', 'Washed', 'Cubes 2 cm']]]],
    { cert: ['u-aparna', -16], kcert: ['u-suresh', -15], made: -30, reason: 'Weight Management', remarks: 'More greens, no maize, for coypu of 9 kg and over.', site: 'Weigh monthly; back to the base diet under 9 kg.' }],
  [505, 'Marsh Coypu Diet', 135332, 'site', 57, {}, [[2, [['Spinach', 150, 'g', 'Washed', 'Leaves'], ['Cucumber', 150, 'g', 'Washed', 'Chunks 5 cm'], ['Carrot', 200, 'g', 'Washed', 'Cubes 2 cm']]], [4, [['Maize', 120, 'g', 'Raw', 'Whole'], ['Sweet Potato', 80, 'g', 'Boiled', 'Cubes 2 cm', WK.mwf]]]],
    { cert: ['u-aparna', -9], made: -20, reason: 'Shared Enclosure', site: 'Feed on the dry bank, not in the water.', edits: [[-1, 'u-narendra', 'Health', [['add', 4, 'Sweet Potato', null, 80]]]] }],
  [506, 'Light Coypu Diet', 135332, 'enclosure', 15235, { from: addDays(t, -20), to: addDays(t, 40) }, [[2, [['Cucumber', 200, 'g', 'Washed', 'Chunks 5 cm'], ['Spinach', 150, 'g', 'Washed', 'Shredded']]], [4, [['Carrot', 100, 'g', 'Washed', 'Cubes 2 cm']]]],
    { cert: ['u-aparna', -20], kcert: ['u-suresh', -19], made: -21, reason: 'Weight Management', remarks: 'Six weeks of lighter food for Burrow 2.' }],
  [502, 'Soft Recovery Coypu Diet', 135332, 'animal', 215920, { from: addDays(t, -3), to: addDays(t, 11) }, [[2, [['Sweet Potato', 250, 'g', 'Mashed', ''], ['Carrot', 150, 'g', 'Steamed', 'Diced 1 cm']]], [4, [['Banana', 100, 'g', 'Mashed', ''], ['Rice', 80, 'g', 'Boiled', '']]]],
    { made: -3, reason: 'Post-op recovery', remarks: 'Jaw surgery; soft food for two weeks.', note: 'Mash fully. No whole pieces.', site: 'Hand-feed if he leaves the bowl.' }],

  [283, 'Year Round Lovebird Diet', 134467, 'species', null, {}, [[2, [['Sunflower Seeds', 10, 'g', 'Raw', 'Whole'], ['Apple', 15, 'g', 'Washed', 'Diced 1 cm'], ['Papaya', 10, 'g', 'Peeled', 'Diced 1 cm', WK.all, { alt: 'a1' }], ['Guava', 10, 'g', 'Washed', 'Diced 1 cm', WK.all, { alt: 'a1' }]]], [4, [['Ragi', 8, 'g', 'Soaked', 'Whole'], ['Grapes', 5, 'g', 'Washed', 'Halved', WK.monThu], ['Spinach', 5, 'g', 'Washed', 'Shredded']]]],
    { cert: ['u-amruth', -15], kcert: ['u-suresh', -14], made: -120, note: 'Seeds in a separate dish from the fruit.', site: 'Hang the fruit dish high; they do not feed on the floor.' }],
  [284, 'Breeding Lovebird Diet', 134467, 'site', 29, { from: '02-01', to: '04-30', rec: true }, [[2, [['Sunflower Seeds', 12, 'g', 'Raw', 'Whole'], ['Ragi', 10, 'g', 'Soaked', 'Whole'], ['Pomegranate', 5, 'g', 'Fresh', 'Whole']]], [4, [['Spinach', 8, 'g', 'Washed', 'Shredded'], ['Papaya', 10, 'g', 'Peeled', 'Diced 1 cm']]]],
    { made: -25, reason: 'Breeding', remarks: 'More seed and ragi for the laying season.' }],

  [263, 'Year Round Tortoise Diet', 360599, 'species', null, {}, [[2, [['Spinach', 400, 'g', 'Washed', 'Leaves'], ['Cucumber', 300, 'g', 'Washed', 'Chunks 5 cm'], ['Papaya', 250, 'g', 'Peeled', 'Chunks 5 cm', WK.monThu], ['Carrot', 200, 'g', 'Washed', 'Cubes 2 cm'], ['Banana', 100, 'g', 'Peeled', 'Chunks 5 cm', WK.all, { every: 10, from: -3 }]]]],
    { cert: ['u-amruth', -18], kcert: ['u-suresh', -17], made: -200, note: 'Scatter the greens; do not pile them.', site: 'Put the food in the shade.', remark: 'One diet for the tortoises and the iguanas. A change here changes both.',
      qmode: ['age', 'years', [[0, 5], [5, 20], [20, null]], [0.5, 0.8, 1]] }],
  [264, 'Winter Tortoise Diet', 360599, 'species', null, { from: '12-01', to: '02-28', rec: true }, [[3, [['Spinach', 300, 'g', 'Washed', 'Leaves'], ['Beans', 200, 'g', 'Fresh', 'Whole'], ['Sweet Potato', 150, 'g', 'Steamed', 'Chunks 5 cm'], ['Guava', 150, 'g', 'Washed', 'Halved']]]],
    { cert: ['u-amruth', -33], kcert: ['u-suresh', -30], made: -60, reason: 'Winter', remarks: 'Steamed roots for the cold months.' }],
  [266, 'Rescue Centre Tortoise Diet', 360599, 'site', 209, {}, [[2, [['Spinach', 350, 'g', 'Washed', 'Leaves'], ['Cucumber', 250, 'g', 'Washed', 'Chunks 5 cm'], ['Watermelon', 300, 'g', 'Fresh', 'Chunks 5 cm', WK.weekend], ['Carrot', 150, 'g', 'Washed', 'Cubes 2 cm']]], [4, [['Papaya', 200, 'g', 'Peeled', 'Chunks 5 cm', WK.weekdays]]]],
    { kcert: ['u-suresh', -6], made: -8, reason: 'Shared Enclosure', site: 'Weekend watermelon is for the keeper talk at 11.' }],
  [267, 'Shell Care Tortoise Diet', 360599, 'animal', 280088, { from: addDays(t, -10), to: addDays(t, 20) }, [[2, [['Spinach', 400, 'g', 'Washed', 'Leaves'], ['Carrot', 200, 'g', 'Washed', 'Cubes 2 cm'], ['Papaya', 200, 'g', 'Peeled', 'Chunks 5 cm']]], [4, [['Curd', 50, 'ml', 'Fresh', '', WK.mwf]]]],
    { cert: ['u-aparna', -10], kcert: ['u-suresh', -10], made: -10, reason: 'Health', remarks: 'Shell softening seen at the last check.', site: 'Calcium dust on the curd.' }],

  [286, 'Year Round Polecat Diet', 195064, 'species', null, {}, [[2, [['Chicken', 150, 'g', 'Raw', 'Chunks 5 cm']]], [4, [['Fish', 100, 'g', 'Raw', 'Whole', WK.mwf], ['Mutton', 50, 'g', 'Raw', 'Chunks 5 cm', WK.tts], ['Egg', 1, 'pcs', 'Raw', 'Whole', WK.all, { every: 14, from: -6 }]]]],
    { cert: ['u-aparna', -12], kcert: ['u-suresh', -11], made: -100, note: 'Cut chicken on the bone.', edits: [[-2, 'u-narendra', 'Weight Management', [['change', 2, 'Chicken', 170, 150]]]] }],
  [501, 'Breeding Polecat Diet', 195064, 'species', null, { from: '03-01', to: '05-31', rec: true }, [[2, [['Chicken', 200, 'g', 'Raw', 'Chunks 5 cm'], ['Egg', 1, 'pcs', 'Boiled', 'Halved']]], [4, [['Mutton', 120, 'g', 'Raw', 'Chunks 5 cm'], ['Fish', 80, 'g', 'Raw', 'Whole']]]],
    { cert: ['u-aparna', -30], made: -45, reason: 'Breeding' }],
  [509, 'Moulting Polecat Diet', 195064, 'species', null, { from: addDays(t, -60), to: addDays(t, -11) }, [[2, [['Chicken', 180, 'g', 'Raw', 'Chunks 5 cm'], ['Egg', 1, 'pcs', 'Boiled', 'Halved']]], [4, [['Fish', 100, 'g', 'Raw', 'Whole']]]],
    { cert: ['u-aparna', -60], made: -61, reason: 'Recovery', remarks: 'After the moult.' }],

  /* a true duplicate of the species diet, set up separately for one site (Diet Duplicates finds it at 100%) */
  [287, 'Mustelid Den Polecat Diet', 195064, 'site', 29, {}, [[2, [['Chicken', 150, 'g', 'Raw', 'Chunks 5 cm']]], [4, [['Fish', 100, 'g', 'Raw', 'Whole', WK.mwf], ['Mutton', 50, 'g', 'Raw', 'Chunks 5 cm', WK.tts], ['Egg', 1, 'pcs', 'Raw', 'Whole', WK.all, { every: 14, from: -6 }]]]],
    { made: -15, reason: 'Shared Enclosure', site: 'Feed in the den at dusk.' }],

  [307, 'Year Round Elephantnose Fish Diet', 127302, 'species', null, {}, [[2, [['Fish', 20, 'g', 'Raw', 'Diced 1 cm'], ['Mealworm', 10, 'g', 'Raw', 'Whole']]], [4, [['Mealworm', 10, 'g', 'Raw', 'Whole']]]],
    { cert: ['u-aparna', 0], kcert: ['u-suresh', -3], made: -70, site: 'Feed at dusk; the fish hide in daylight.' }],
  [308, 'Live Food Elephantnose Fish Diet', 127302, 'species', null, { from: addDays(t, 6), to: addDays(t, 20) }, [[2, [['Mealworm', 20, 'g', 'Raw', 'Whole']]], [4, [['Fish', 15, 'g', 'Raw', 'Diced 1 cm']]]],
    { made: -1, reason: 'Trial Diet', remarks: 'Two weeks of live food before the breeding trial.' }],

  [310, 'Year Round Cassowary Diet', 150254, 'species', null, {}, [[2, [['Papaya', 600, 'g', 'Peeled', 'Chunks 5 cm'], ['Banana', 500, 'g', 'Peeled', 'Whole'], ['Apple', 400, 'g', 'Washed', 'Chunks 5 cm']]], [4, [['Watermelon', 800, 'g', 'Fresh', 'Chunks 5 cm'], ['Guava', 300, 'g', 'Washed', 'Whole'], ['Egg', 2, 'pcs', 'Boiled', 'Halved', WK.all, { monthly: 1 }]]]],
    { cert: ['u-amruth', -7], kcert: ['u-suresh', -6], made: -160, note: 'Fruit at room temperature. Remove seeds from papaya.', remark: 'No pineapple: too acidic for two of the birds.', qmode: ['sex', null, null, [1.1, 0.9]],
      edits: [[-7, 'u-amruth', 'Seasonal Change', [['change', 2, 'Papaya', 700, 600], ['change', 4, 'Watermelon', 600, 800]]]] }],
  [316, 'Juvenile Cassowary Diet', 150254, 'species', null, { target: ['age', 0, 12, 'months'] }, [[2, [['Papaya', 200, 'g', 'Peeled', 'Diced 1 cm'], ['Banana', 150, 'g', 'Mashed', ''], ['Egg', 1, 'pcs', 'Boiled', 'Diced 1 cm']]], [4, [['Watermelon', 250, 'g', 'Fresh', 'Cubes 2 cm'], ['Guava', 100, 'g', 'Washed', 'Diced 1 cm']]]],
    { cert: ['u-amruth', -12], kcert: ['u-suresh', -11], made: -40, reason: 'Juvenile', remarks: 'Chicks up to 12 months.', note: 'Dice small; chicks choke on big pieces.', site: 'Feed in the shade, away from the adults.' }],
  [313, 'Paddock Cassowary Diet', 150254, 'site', 47, {}, [[2, [['Papaya', 650, 'g', 'Peeled', 'Chunks 5 cm'], ['Banana', 500, 'g', 'Peeled', 'Whole'], ['Apple', 300, 'g', 'Washed', 'Chunks 5 cm']]], [4, [['Watermelon', 900, 'g', 'Fresh', 'Chunks 5 cm'], ['Pomegranate', 150, 'g', 'Fresh', 'Whole', WK.weekend]]]],
    { cert: ['u-amruth', -14], made: -50, reason: 'Shared Enclosure' }],
  [311, 'Breeding Cassowary Diet', 150254, 'site', 210, {}, [[2, [['Papaya', 700, 'g', 'Peeled', 'Chunks 5 cm'], ['Banana', 600, 'g', 'Peeled', 'Whole'], ['Egg', 2, 'pcs', 'Boiled', 'Halved']]], [4, [['Watermelon', 900, 'g', 'Fresh', 'Chunks 5 cm'], ['Guava', 300, 'g', 'Washed', 'Whole'], ['Chicken', 150, 'g', 'Raw', 'Chunks 5 cm']]]],
    { made: -2, reason: 'Breeding', site: 'Eggs go in the nest-side tray, not the main bowl.' }],
  [312, 'Quarantine Cassowary Diet', 150254, 'site', 211, {}, [[2, [['Papaya', 500, 'g', 'Peeled', 'Chunks 5 cm'], ['Banana', 400, 'g', 'Peeled', 'Whole']]], [4, [['Guava', 300, 'g', 'Washed', 'Halved']]]],
    { cert: ['u-amruth', -22], kcert: ['u-suresh', -21], made: -30, reason: 'Quarantine', site: 'Quarantine keeper only. Wash the bowls separately.' }],
  [314, 'Light Cassowary Diet', 150254, 'enclosure', 19993, { from: addDays(t, -5), to: addDays(t, 25) }, [[2, [['Papaya', 400, 'g', 'Peeled', 'Chunks 5 cm'], ['Apple', 300, 'g', 'Washed', 'Chunks 5 cm']]], [4, [['Watermelon', 600, 'g', 'Fresh', 'Chunks 5 cm'], ['Cucumber', 200, 'g', 'Washed', 'Chunks 5 cm']]]],
    { cert: ['u-aparna', -5], kcert: ['u-suresh', -5], made: -5, reason: 'Weight Management', remarks: 'Lighter fruit for Chick Pen 2 for a month.' }],
  [315, 'Senior Cassowary Diet', 150254, 'animal', 280005, {}, [[2, [['Papaya', 500, 'g', 'Mashed', ''], ['Banana', 500, 'g', 'Mashed', '']]], [3, [['Egg', 1, 'pcs', 'Boiled', 'Halved', WK.mwf]]], [4, [['Watermelon', 700, 'g', 'Fresh', 'Cubes 2 cm'], ['Guava', 200, 'g', 'Washed', 'Diced 1 cm']]]],
    { cert: ['u-aparna', -8], kcert: ['u-suresh', -7], made: -26, reason: 'Senior', note: 'Serve the mash slightly warm.', site: 'Feed Bramble apart from the others.' }],

  [320, 'Year Round Marmoset Diet', 161818, 'species', null, {}, [[2, [['Fruit Salad', 60, 'g', 'Mixed', ''], ['Mealworm', 5, 'g', 'Raw', 'Whole', WK.mwf]]], [3, [['Grapes', 20, 'g', 'Washed', 'Halved'], ['Apple', 25, 'g', 'Washed', 'Diced 1 cm']]], [4, [['Curd', 20, 'ml', 'Fresh', ''], ['Ragi', 10, 'g', 'Cooked', '']]]],
    { cert: ['u-amruth', -40], kcert: ['u-suresh', -39], made: -180, site: 'Fruit on the high platform.', edits: [[0, 'u-aparna', 'Seasonal Change', [['change', 3, 'Grapes', 25, 20], ['change', 3, 'Apple', 20, 25]]]] }],
  [321, 'Insect Rich Marmoset Diet', 161818, 'site', 213, {}, [[2, [['Mealworm', 10, 'g', 'Raw', 'Whole'], ['Banana', 25, 'g', 'Peeled', 'Diced 1 cm']]], [3, [['Guava', 25, 'g', 'Washed', 'Diced 1 cm'], ['Pomegranate', 15, 'g', 'Fresh', 'Whole']]], [4, [['Curd', 25, 'ml', 'Fresh', '']]]],
    { cert: ['u-amruth', -13], made: -30, reason: 'Behavioral', remarks: 'Night feeders take more insects.' }],

  [331, 'Year Round Meerkat Diet', 195022, 'species', null, {}, [[2, [['Chicken', 80, 'g', 'Raw', 'Chunks 5 cm'], ['Egg', 1, 'pcs', 'Boiled', 'Halved', WK.monThu]]], [4, [['Mealworm', 20, 'g', 'Raw', 'Whole'], ['Carrot', 20, 'g', 'Washed', 'Diced 1 cm']]]],
    { cert: ['u-aparna', -19], kcert: ['u-suresh', -18], made: -110, site: 'Scatter the mealworm across the sand.' }],
  [330, 'Insect Rich Meerkat Diet', 195022, 'site', 214, {}, [[2, [['Mealworm', 40, 'g', 'Raw', 'Whole'], ['Egg', 1, 'pcs', 'Boiled', 'Halved']]], [4, [['Chicken', 60, 'g', 'Raw', 'Chunks 5 cm']]]],
    { cert: ['u-aparna', -34], made: -60, reason: 'Trial', off: [-6, 'u-aparna', 'Trial', 'The trial ended; back to the species diet.'] }],

  /* the Green Iguana follows the Tortoise base diet (a sharing slot), and has its own section diet */
  [264001, '', 132735, 'species', null, {}, null, { shareOf: 263, made: -150, adopt: true }],
  [341, 'Juvenile Iguana Diet', 132735, 'site', 215, {}, [[2, [['Greens Mix', 90, 'g', 'Mixed', ''], ['Papaya', 30, 'g', 'Peeled', 'Diced 1 cm']]], [4, [['Cucumber', 30, 'g', 'Washed', 'Diced 1 cm'], ['Guava', 20, 'g', 'Washed', 'Diced 1 cm']]]],
    { cert: ['u-amruth', -27], made: -35, reason: 'Juvenile' }],
  [340, 'Leafy Iguana Diet', 132735, 'enclosure', 15320, { from: addDays(t, -400), to: addDays(t, -18) }, [[2, [['Spinach', 120, 'g', 'Washed', 'Shredded'], ['Beans', 50, 'g', 'Fresh', 'Diced 1 cm'], ['Papaya', 40, 'g', 'Peeled', 'Diced 1 cm'], ['Cucumber', 40, 'g', 'Washed', 'Diced 1 cm']]]],
    { cert: ['u-narendra', -200], made: -401, reason: 'Trial' }],
];

/* old diet PDFs uploaded before the diets were built here (live OldDietPdfs): [species, file, days ago, uploaded by, dietitian, notes] */
const OLD_PDFS = [
  [150254, 'Cassowary diet – paddocks 2024.pdf', -420, 'u-narendra', 'u-amruth', 'Before the paddock move.'],
  [150254, 'Cassowary chick feeding 2023.pdf', -700, 'u-narendra', 'u-amruth', ''],
  [360599, 'Tortoise diet – rescue centre.pdf', -380, 'u-narendra', 'u-aparna', 'Scanned from the paper file.'],
];

/* ---------- build the data set ---------- */
let ITEM_ID = {};
function SEED(t) {
  const sitesKept = new Set(Object.values(SECTION_SITE));
  const sites = [...M_SITES.filter(([id]) => sitesKept.has(id)), ...DEMO_SITES].map(([id, name]) => ({ id, name: NAMES.sites[id] || name }));
  const sections = M_SECTIONS.filter(([id]) => SECTION_SITE[id]).map(([id, name]) => ({ id, name: NAMES.sections[id] || name, site: SECTION_SITE[id] }));
  const secIds = new Set(sections.map(s => s.id));
  const enclosures = M_ENCLOSURES.map(([id, name, sec, sp]) => ({ id, name: NAMES.enclosures[id] || name, section: ENC_SECTION[id] || sec, sp })).filter(e => secIds.has(e.section));
  const species = M_SPECIES.map(([id, name, sci, cls]) => ({ id, name, sci, cls, order: TAXO[id][0], family: TAXO[id][1], genus: TAXO[id][2] }));
  const encIds = new Set(enclosures.map(e => e.id));
  const animals = M_ANIMALS.filter(([, , enc]) => encIds.has(enc)).map(([id, sp, enc, sex, name]) => ({ id, sp, enc, sex, name, ageM: 18 + (id % 97) * 2, wt: sp === 135332 ? 6 + (id % 41) / 10 : null }));
  /* the cassowary chicks are young; the senior bird has a name */
  animals.filter(a => [14915, 19993].includes(a.enc)).forEach((a, i) => { a.ageM = 4 + i * 2; });
  const old = animals.find(a => a.id === 280005); old.name = 'Bramble'; old.ageM = 380;
  NEW_SPECIES.forEach(([id, name, sci, cls, order, family, genus, [eid, ename, sec], sexes]) => {
    species.push({ id, name, sci, cls, order, family, genus, added: true });
    enclosures.push({ id: eid, name: ename, section: sec, sp: id });
    [...sexes].forEach((s, i) => animals.push({ id: eid * 10 + i, sp: id, enc: eid, sex: s, name: '', ageM: 30 + i * 7, wt: null }));
  });
  const items = M_ITEMS.map(([id, name, unit, preps]) => ({ id, name, unit, preps, nutri: NUTRI_RAW[name] || null, pieceG: PIECE_G[name] || null, cat: (ITEM_CAT[name] || ['Other', 'Other'])[0], type: (ITEM_CAT[name] || ['Other', 'Other'])[1] }));
  ITEM_ID = Object.fromEntries(items.map(i => [i.name, i.id]));
  MIX_RAW.forEach(([id, name, parts, kind, cat]) => {
    const mix = parts.map(([n, pct, prep, cut]) => ({ item: ITEM_ID[n], pct, prep, cut }));
    const nutri = NUTRIENTS.map((_, i) => mix.reduce((s, p) => s + NUTRI_RAW[items.find(x => x.id === p.item).name][i] * p.pct / 100, 0));
    items.push({ id, name, unit: 'g', preps: ['Mixed'], nutri, pieceG: null, mix, kind, cat }); ITEM_ID[name] = id;
  });

  const at = (n, hm = '10:00') => `${addDays(t, n)}T${hm}`;
  const events = [];
  let evn = 0;
  const ev = (o) => { events.push({ id: 'E' + (++evn), ...o }); };
  const line = ([n, qty, unit, prep, cut, days = WK.all, x = {}], qm) => {
    const l = { item: ITEM_ID[n], qty, unit, prep: prep || '', cut: cut || '', days, alt: x.alt || '', note: '' };
    if (x.every) l.cad = { kind: 'every', n: x.every, anchor: addDays(t, x.from) };
    if (x.monthly) l.cad = { kind: 'monthly', day: x.monthly };
    if (qm) {
      const r = q => unit === 'pcs' ? Math.max(1, Math.round(qty * q)) : ['kg', 'ltr'].includes(unit) ? Math.round(qty * q * 20) / 20 : Math.max(5, Math.round(qty * q / 5) * 5);
      l.bq = qm[3].map(r);
    }
    return l;
  };
  /* one plan from its row (PLANS_RAW's shape; js/demo-more.js builds its rows the same way) */
  const mkPlan = ([id, name, sp, scope, ref, k, feeds, m]) => {
    const qm = m.qmode || null;
    const p = {
      id, lineage: id, ver: 1, name, sp, scope, ref, sex: k.sex || null,
      target: k.target ? { kind: k.target[0], from: k.target[1], to: k.target[2], unit: k.target[3] } : null,
      from: k.from || null, to: k.to || null, rec: !!k.rec,
      qmode: qm ? qm[0] : 'standard', bands: qm && qm[2] ? qm[2].map(([from, to]) => ({ from, to })) : [], bandUnit: qm ? qm[1] : null,
      feeds: feeds ? feeds.map(([band, rows]) => ({ band, adlib: false, note: '', items: rows.map(r => line(r, qm)) })) : [],
      note: m.note || '', siteNote: m.site || '', remark: m.remark || '', reason: m.reason || '', remarks: m.remarks || '',
      active: true, activation: addDays(t, m.made ?? -30), created: at(m.made ?? -30, '09:30'), createdBy: 'u-narendra',
      dietitian: m.cert ? m.cert[0] : null, dietAt: m.cert ? at(m.cert[1], '15:10') : null,
      kitchenBy: m.kcert ? m.kcert[0] : null, kitchenAt: m.kcert ? at(m.kcert[1], '11:40') : null,
      verified: true, review: false, shareOf: m.shareOf || null, versions: [],
    };
    if (qm && qm[0] === 'sex') p.feeds.forEach(f => f.items.forEach(l => { l.qm = l.bq[0]; l.qf = l.bq[1]; delete l.bq; }));
    ev({ type: 'create', plan: id, at: p.created, by: p.createdBy, adopt: !!m.adopt, src: m.shareOf || null });
    if (m.cert) ev({ type: 'cert', plan: id, at: p.dietAt, by: m.cert[0], to: m.cert[0], from: null });
    if (m.kcert) ev({ type: 'kcert', plan: id, at: p.kitchenAt, by: m.kcert[0] });
    /* earlier versions: what the line was before each edit */
    (m.edits || []).forEach(([n, by, reason, ch]) => {
      const before = JSON.parse(JSON.stringify(p.feeds));
      ch.forEach(([op, band, item, was]) => {
        const f = before.find(x => x.band === band);
        if (op === 'change') { const l = f.items.find(x => x.item === ITEM_ID[item]); if (l) l.qty = was; }
        if (op === 'add') f.items = f.items.filter(x => x.item !== ITEM_ID[item]);
      });
      p.versions.push({ ver: p.ver, at: at(n - 1, '09:00'), by: p.createdBy, feeds: before });
      p.ver += 1;
      ev({ type: 'edit', plan: id, at: at(n, '14:20'), by, reason, diff: ch.map(([op, band, item, was, now, unit]) => ({ op, band, item: ITEM_ID[item], was, now, ...(unit ? { unit } : {}) })), ver: p.ver });
    });
    if (m.off) { p.active = false; p.offReason = m.off[2]; p.offRemarks = m.off[3]; ev({ type: 'deactivate', plan: id, at: at(m.off[0], '16:00'), by: m.off[1], reason: m.off[2], remarks: m.off[3] }); }
    return p;
  };
  const plans = PLANS_RAW(t).map(mkPlan);
  /* the share event on the owner, for the iguana slot */
  plans.filter(p => p.shareOf).forEach(p => ev({ type: 'shared', plan: p.shareOf, at: p.created, by: p.createdBy, sp: p.sp, scope: p.scope, slot: p.id }));
  /* two updates wait for verification (hasReviewUpdate && !isVerified) */
  [505, 320].forEach(id => { const p = plans.find(x => x.id === id); p.verified = false; p.review = true; });
  const oldPdfs = OLD_PDFS.map(([sp, name, n, by, diet, note], i) => ({ id: i + 1, sp, name, at: at(n, '11:00'), by, diet, note }));
  const requests = SEED_REQUESTS(t);
  const out = { users: USERS, sites, sections, enclosures, species, animals, items, plans, events, oldPdfs, requests, rseq: 523, seq: 600, evn };
  /* more demo data for review at volume (js/demo-more.js): adds to the lists above, before the history is put in order */
  if (typeof moreDemo === 'function') moreDemo(t, out, { mkPlan, ev, at });
  events.sort((a, b) => a.at.localeCompare(b.at));
  out.evn = evn;
  return out;
}
