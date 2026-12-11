// Offline check of the Diet Requests mockup (10–11 Dec 2026), jsdom, against serve.py on :8791 (v2 at /, this folder at /mock/).
// Run from diet-module-v2: python3 tools/mockups/requests/serve.py . 8791, then JSDOM=<path to a node_modules/jsdom> node tools/mockups/requests/check.cjs
const { JSDOM, VirtualConsole } = require(process.env.JSDOM || 'jsdom');
const fs = require('fs'), path = require('path');
const INJ = fs.readFileSync(path.join(__dirname, 'inject.js'), 'utf8');
let pass = 0, fail = 0; const errs = [];
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

async function open(as, f) {
  const vc = new VirtualConsole(); vc.on('jsdomError', e => errs.push(`${as}/${f}: ${String(e.message || e)}`));
  const dom = await JSDOM.fromURL(`http://127.0.0.1:8791/index.html?f=${f}&as=${as}&open=species`, { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(win) { win.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }); } });
  const w = dom.window; await new Promise(r => w.addEventListener('load', r)); await new Promise(r => setTimeout(r, 300));
  w.MOCK = { det: 'b', blink: 'strip', page: 'ov', as, f }; w.eval(INJ);
  return w;
}
const tick = () => new Promise(r => setTimeout(r, 30));

(async () => {
  for (const f of ['landscape', 'portrait']) for (const as of ['aparna', 'nisha', 'kiran', 'suresh']) {
    const w = await open(as, f), doc = w.document, G = s => w.eval(s), $ = s => doc.querySelector(s), $$ = s => [...doc.querySelectorAll(s)];
    const click = el => { if (!el) throw new Error('nothing to click'); new w.Function('event', el.getAttribute('onclick')).call(el, { currentTarget: el, target: el, stopPropagation() {} }); };
    const tag = `${as}/${f}`;
    const late = G('D.requests.filter(mkLate).map(r=>r.id)');
    ok(late.length === 3, `${tag} three late requests (${late})`);
    ok(G('D.requests.filter(mkLate).every(r=>mkDays(r)>7&&rOpen(r))'), `${tag} late = open and over 7 days`);
    const det = () => (w.MOCK.page === 'ov' ? $('.ovrqd') : $('.col--main'));
    for (const page of ['ov', 'req']) {
      w.MOCK.page = page; w.MOCK.det = 'b'; G('mockGo()'); await tick();
      const where = `${tag}/${page}`;
      ok(G("route()[0]") === (page === 'ov' ? 'overview' : 'requests'), `${where} page`);
      if (page === 'ov') {
        const tabs = $$('.ovtabs .az-tab').map(b => b.textContent.trim());
        ok(tabs.includes('Diet Requests') && !tabs.includes('Diet Changes'), `${where} tab names ${tabs}`);
        ok($('.ovtabs .az-tab[aria-selected="true"]').textContent.trim() === 'Diet Requests', `${where} Diet Requests tab open`);
      }
      /* the card: the kind of request is the headline, no request ID anywhere on it */
      const cards = $$('.hdcard');
      ok(cards.length > 0, `${where} cards shown`);
      ok(cards.every(c => G(`RT[D.requests.find(r=>r.id==='${c.dataset.id}').type].name`) === c.querySelector('.hdcard__id').textContent.trim()), `${where} card headline = kind`);
      ok(cards.every(c => !/REQ\d/.test(c.textContent)), `${where} no request ID on the cards`);
      ok(cards.every(c => !/ • .* • /.test(c.querySelector('.hdcard__by').textContent)), `${where} by-line is person • time only`);
      for (const blink of ['off', 'strip', 'tag', 'ring']) {
        w.MOCK.blink = blink; G('render()'); await tick();
        const cs = $$('.hdcard'), lateCards = cs.filter(c => late.includes(c.dataset.id)), others = cs.filter(c => !lateCards.includes(c));
        const has = c => blink === 'strip' ? !!c.querySelector('.az-strip--negative.mk-blink') : blink === 'tag' ? !!c.querySelector('.hdcard__top .tag--err.mk-blink') : blink === 'ring' ? c.classList.contains('mk-ring') : false;
        const any = c => !!c.querySelector('.mk-blink') || c.classList.contains('mk-ring');
        ok(others.every(c => !any(c)), `${where}/${blink} only late cards blink`);
        if (blink === 'off') ok(cs.every(c => !any(c)), `${where} off: nothing blinks`);
        else ok(lateCards.length > 0 && lateCards.every(has), `${where}/${blink} late cards blink (${lateCards.length} shown)`);
        if (blink === 'strip') ok(lateCards.every(c => /^\d+ Days$/.test(c.querySelector('.az-strip__time').textContent)), `${where} strip shows days`);
      }
      w.MOCK.blink = 'strip';
      for (const v of ['now', 'a', 'b', 'c']) {
        w.MOCK.det = v; G('render()'); await tick();
        const d = det(); if (!d || !d.querySelector('.rq2-top')) { ok(false, `${where}/${v} details missing`); continue; }
        const txt = d.textContent, id = (d.querySelector('.mk-h2 > span') || d.querySelector('.rq2-top h2')).textContent.trim();
        if (v === 'now') { ok(!!d.querySelector('.rq2-hd') && /Requested Site/.test(txt), `${where} now = v2's page`); continue; }
        ok(/^REQ\d/.test(id), `${where}/${v} request ID on the page's top bar (${id})`);
        ok(!d.querySelector('.rq2-hd'), `${where}/${v} no dark header`);
        ok(!/Which Species|What Changes|Requested By|Requested Site|Description/.test(txt), `${where}/${v} no old labels`);
        const want = v === 'b' ? ['Changes', 'Raised By', 'Attachments', 'Comments'] : ['Species', 'Changes', 'Raised By', 'Attachments', 'Comments'];
        for (const l of want) ok(txt.includes(l), `${where}/${v} has ${l}`);
        ok(want.every((l, i) => i === 0 || txt.indexOf(want[i - 1]) < txt.indexOf(l)), `${where}/${v} order ${want}`);
        if (v === 'b') ok(d.querySelector('.mk-b__hero .mk-b__n') && !d.querySelector('.mk-b__l'), `${where}/b species shown, no label`);
        ok(!!d.querySelector('.sbar'), `${where}/${v} status bar kept`);
        ok(!!d.querySelector('.mk-h2 .az-flag, .mk-h2 .az-flag--img'), `${where}/${v} flag on top`);
        ok(!!d.querySelector('a.lnk[href^="#/species/"]'), `${where}/${v} Open Diet link`);
        /* the comment box: write, send, it shows with your name */
        const inp = d.querySelector('#mkcmt'); ok(!!inp && inp.placeholder === 'Add Your Comment', `${where}/${v} comment box`);
        ok(!!d.querySelector('.mk-comp__att') && !!d.querySelector('.mk-send'), `${where}/${v} attach + send`);
        const n0 = G(`(D.requests.find(r=>r.id==='${id}').mkc||[]).filter(e=>e.kind==='comment').length`);
        inp.value = `Test comment ${v}`; click(d.querySelector('.mk-send')); await tick();
        const d2 = det();
        ok(G(`(D.requests.find(r=>r.id==='${id}').mkc||[]).filter(e=>e.kind==='comment').length`) === n0 + 1, `${where}/${v} comment saved`);
        ok(d2.querySelector('.mk-cmt .mk-cmt__n') && d2.querySelector('.mk-cmt .mk-cmt__n').textContent === `Test comment ${v}` && /You/.test(d2.querySelector('.mk-cmt .mk-cmt__w').textContent), `${where}/${v} newest comment on top, by You`);
        ok(d2.querySelector('#mkcmt').value === '', `${where}/${v} box empties`);
        if (v === 'a') {
          ok(!d2.querySelector('.apv'), `${where}/a approvals folded`);
          click([...d2.querySelectorAll('.rq2-row .lnk')].find(b => b.textContent.includes('Show All'))); await tick();
          ok(!!det().querySelector('.apv') && det().querySelector('.acts').textContent.includes(`Test comment ${v}`), `${where}/a Show All: approvals + history with the comment`);
          click([...det().querySelectorAll('.rq2-row .lnk')].find(b => b.textContent.includes('Hide'))); await tick();
        }
        if (v === 'b') {
          click(det().querySelector('.rq2-top [aria-label="Activity"]')); await tick();
          ok(!!doc.querySelector('#ovl .apv') && doc.querySelector('#ovl .acts').textContent.includes(`Test comment ${v}`), `${where}/b Activity sheet with the comment`);
          G('closeSheet()'); await tick();
        }
        if (v === 'c') {
          const segb = [...det().querySelectorAll('.mk-c__seg button')];
          ok(segb.length === 2 && segb[0].getAttribute('aria-selected') === 'true', `${where}/c Details first`);
          click(segb[1]); await tick();
          ok(!!det().querySelector('.mk-c__act .apv') && !/Raised By/.test(det().textContent), `${where}/c Activity tab`);
          click(det().querySelectorAll('.mk-c__seg button')[0]); await tick();
        }
      }
      /* a late request's page: Open N Days on the status bar */
      w.MOCK.det = 'b';
      const lc = $$('.hdcard').find(c => late.includes(c.dataset.id));
      if (lc) {
        if (page === 'ov') click(lc); else G(`go('#/requests/${lc.dataset.id}')`);
        await tick();
        ok(/^Open \d+ Days$/.test((det().querySelector('.sbar .mk-sbtag') || {}).textContent || ''), `${where} late page: Open N Days`);
        w.MOCK.blink = 'off'; G('render()'); await tick();
        ok(!det().querySelector('.mk-sbtag'), `${where} off: no days tag on the page`);
        w.MOCK.blink = 'strip';
      }
    }
    /* reminders: the requester sends one to whoever acts next, once a day; the one it goes to sees it */
    const r0 = G("D.requests.filter(mkLate).find(r=>r.state==='pending').id");
    w.MOCK.page = 'req'; w.MOCK.det = 'b'; G(`go('#/requests/${r0}')`); await tick();
    const remBtn = () => [...det().querySelectorAll('.sbar .az-btn')].find(b => /Remind/.test(b.textContent));
    if (as === 'kiran') {
      ok(remBtn() && /Send Reminder$/.test(remBtn().textContent.trim()) && !remBtn().disabled, `${tag} Send Reminder on own request (last one was yesterday)`);
      click(remBtn()); await tick();
      ok(/Send a Reminder\?/.test($('#pop').textContent) && /Aparna/.test($('#pop').textContent) && /mail/.test($('#pop').textContent), `${tag} reminder popup names Aparna, app + mail`);
      ok(!$('#pop .az-confirm [aria-label="Close"]') && !!$('#pop .cfm__cancel'), `${tag} popup: no ×, outlined Cancel`);
      click($('#cfm-ok')); await tick();
      ok(G(`D.requests.find(r=>r.id==='${r0}').mkc.filter(e=>e.kind==='reminded'&&e.at.slice(0,10)===TODAY).length`) === 1, `${tag} reminder saved`);
      ok(remBtn() && remBtn().disabled && /Reminded Today/.test(remBtn().textContent), `${tag} Reminded Today after sending`);
      G(`mkRemindGo('${r0}')`); await tick();
      ok(G(`D.requests.find(r=>r.id==='${r0}').mkc.filter(e=>e.kind==='reminded'&&e.at.slice(0,10)===TODAY).length`) === 1, `${tag} only once a day`);
      click(det().querySelector('.rq2-top [aria-label="Activity"]')); await tick();
      ok(/Sent a reminder to Aparna/.test($('#ovl').textContent), `${tag} reminder in the history`);
      G('closeSheet()');
    } else {
      ok(!remBtn(), `${tag} no Send Reminder for others`);
    }
    if (as === 'aparna') {
      ok(/Reminder from Kiran/.test((det().querySelector('.sbar .mk-remline') || {}).textContent || ''), `${tag} Aparna sees the reminder on the status bar`);
      const ap = det().querySelector('.sbar .az-btn--approve');
      ok(!!ap, `${tag} Approve still there`);
      if (ap) { click(ap); await tick(); ok(G(`D.requests.find(r=>r.id==='${r0}').state`) === 'pending_hn', `${tag} Approve still works`); }
    }
    if (as === 'nisha') ok(!det().querySelector('.mk-remline'), `${tag} reminder only for the one it went to`);
    w.close();
  }
  ok(errs.length === 0, `no script errors: ${errs.slice(0, 5).join(' | ')}`);
  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
