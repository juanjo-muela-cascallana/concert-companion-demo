// QA for Concert Companion MVP (P3-02). Run: node qa-mvp.mjs   (from /workspace/cc-qa)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = '/workspace/concert-companion';
const APP = path.join(ROOT, 'app/index.html');
const SHOTS = path.join(ROOT, 'app/shots');
const REPORT = path.join(ROOT, 'docs/qa-mvp-01.md');
fs.mkdirSync(SHOTS, { recursive: true });

// local static server over app/
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, 'app', decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  fs.readFile(f.endsWith('/') ? f + 'index.html' : f, (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(d); } });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const HTTP = `http://127.0.0.1:${server.address().port}/index.html`;
const FILE = 'file://' + APP;
const BASES = [['file', FILE], ['http', HTTP]];

// timeline (minutes from start): boundaries at end of steps 1..12
const DUR = [5, 2, 1, 5, 14, 12, 20, 2, 17, 6, 15, 12, 0];
const OFF = DUR.map((_, i) => DUR.slice(0, i).reduce((a, b) => a + b, 0)); // OFF[i] = start of step i+1 (min)
const END_MIN = OFF[12]; // 111
const T = (h, m, s = 0, d = 10) => new Date(2026, 11, d, h, m, s, 0).getTime();
const START = T(19, 25); // ?start=19:25 today 10 Dec
const at = min => START + min * 60000;

const results = [];
const notes = [];
function rec(n, name, env, lang, width, pass, measured, shot = '') {
  results.push({ n, name, env, lang, width, res: pass === null ? 'BLOCKED' : pass ? 'PASS' : 'FAIL', measured: String(measured ?? ''), shot });
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function open(base, { query = '', time = null, width = 390, height = 844, lang = null, lvl = null, step = null, reducedMotion, hasTouch, isMobile, offlineAfterLoad = false, clock = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion, hasTouch, isMobile });
  const page = await ctx.newPage();
  const errs = [], reqs = [], bad = [];
  page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text() + (m.location()?.url ? ' @ ' + m.location().url : '')); });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('request', r => reqs.push(r.url()));
  if (clock) await page.clock.install({ time: time ?? new Date(2026, 11, 10, 12, 0, 0) });
  const ls = {}; if (lang) ls.cc_lang = lang; if (lvl !== null) ls.cc_lvl = String(lvl); if (step !== null) ls.cc_step = String(step);
  await page.addInitScript(ls => { try { if (!sessionStorage.getItem('qa_init')) { localStorage.clear(); for (const k in ls) localStorage.setItem(k, ls[k]); sessionStorage.setItem('qa_init', '1'); } } catch (e) {} }, ls);
  await page.goto(base + query, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  if (offlineAfterLoad) await ctx.setOffline(true);
  return { ctx, page, errs, reqs, bad };
}
const S = page => page.evaluate(() => {
  const strip = document.getElementById('strip');
  const where = document.querySelector('#card .where span')?.textContent || '';
  const m = / (\d+) /.exec(' ' + where.replace(/^\D+/, ''));
  const dots = [...document.querySelectorAll('#dots button')];
  return {
    strip: strip.innerText.replace(/\s+/g, ' ').trim(),
    stripOff: strip.classList.contains('off'),
    b2l: !!strip.querySelector('[data-b2l]'), go: !!strip.querySelector('[data-go]'),
    shown: +(document.querySelector('#dots button.cur')?.textContent || 0),
    liveMark: dots.findIndex(b => b.classList.contains('live')) + 1,
    dotsOff: document.getElementById('dots').classList.contains('off'),
    cardTitle: document.querySelector('#card h3')?.textContent.trim() || '',
    card: document.getElementById('card').innerText.trim(),
    now: Date.now(),
  };
});
const goView = async (page, v) => { await page.evaluate(v => location.hash = '#' + v, v); await page.waitForTimeout(250); };
const shot = async (page, name, clipSel = null) => {
  const p = path.join(SHOTS, name);
  if (clipSel) { const b = await page.locator(clipSel).boundingBox(); await page.screenshot({ path: p, clip: { x: 0, y: 0, width: page.viewportSize().width, height: Math.ceil(b.y + b.height) + 4 } }); }
  else await page.screenshot({ path: p });
  return 'app/shots/' + name;
};
const hscroll = page => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, bw: document.body.scrollWidth }));

// ---------- A1: console errors ----------
for (const [env, base] of BASES) for (const width of [360, 390, 768, 1280]) for (const lang of ['en', 'es']) {
  const { ctx, page, errs, bad } = await open(base, { query: '?start=19:25', time: at(2), width, height: width >= 768 ? 900 : 844, lang });
  for (const v of ['stage', 'program', 'etiquette', 'note', 'now']) await goView(page, v);
  for (const q of ['', '?debug=1', '?start=abc', '?start=2026-02-31T10:00', '?start=2026-12-10T19:00']) { await page.goto(base + q); await page.waitForTimeout(200); }
  const fav = errs.filter(e => /favicon\.ico/.test(e));
  const appErrs = errs.filter(e => !/favicon\.ico/.test(e));
  rec(1, 'No console/page errors (all screens; URLs plain, debug, invalid start)', env, lang, width, appErrs.length === 0, (appErrs.length ? appErrs.join(' | ') : '0 app errors') + (fav.length ? '; favicon.ico 404 ×' + fav.length + ' (the browser asks the local test server for a favicon; the app has no favicon link and makes no such request)' : '') + (bad.length ? '; HTTP ≥400: ' + bad.join(', ') + ' (browser favicon request to the test server, not an app request)' : ''));
  await ctx.close();
}

// ---------- A2: defaults ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, {});
  const r = await page.evaluate(() => ({ lang: document.querySelector('#langSeg [aria-pressed=true]')?.dataset.lang, lvl: document.querySelector('#lvlSeg [aria-pressed=true]')?.textContent.trim(), htmllang: document.documentElement.lang }));
  rec(2, 'Fresh browser defaults: EN, Nerd', env, '-', '-', r.lang === 'en' && /nerd/i.test(r.lvl), `lang=${r.lang}, level=${r.lvl}`);
  await ctx.close();
}

// ---------- A3: toggles re-render every screen; open program pieces stay open ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, { query: '?start=19:25', time: at(20) });
  await goView(page, 'program');
  await page.locator('details.piece > summary').first().click(); await page.waitForTimeout(200);
  const out = []; let ok = true;
  const snap = () => page.evaluate(() => ['now', 'stage', 'program', 'etiquette', 'note'].map(v => v + '=' + document.getElementById(v).innerText.replace(/\s+/g, ' ').trim()).join('\n') + '\nstrip=' + document.getElementById('strip').innerText + '\nopen=' + [...document.querySelectorAll('details.piece')].map(d => +d.open).join(','));
  const s0 = await snap();
  await page.click('#langSeg [data-lang=es]'); await page.waitForTimeout(200); const s1 = await snap();
  await page.click('#langSeg [data-lang=en]'); await page.waitForTimeout(200); const s2 = await snap();
  const lv = {};
  for (const l of [0, 1]) { await page.click(`#lvlSeg [data-lvl="${l}"]`); await page.waitForTimeout(200); lv[l] = await snap(); }
  await page.click('#lvlSeg [data-lvl="2"]'); await page.waitForTimeout(200); const s3 = await snap();
  const views = ['now', 'stage', 'program', 'etiquette', 'note'];
  const part = (s, v) => { const a = s.split('\n'); const i = a.findIndex(x => x.startsWith(v + '=')); let j = a.findIndex((x, k) => k > i && views.some(w => x.startsWith(w + '=')) || x.startsWith('strip=')); return a.slice(i, j).join('\n'); };
  for (const v of views) {
    const langChanged = part(s0, v) !== part(s1, v);
    const backSame = part(s0, v) === part(s2, v);
    const lvlChanged = part(s0, v) !== part(lv[0], v) || part(s0, v) !== part(lv[1], v);
    out.push(`${v}:lang ${langChanged ? 'changed' : 'UNCHANGED'}/${backSame ? 'restored' : 'NOT restored'}; level ${v === 'program' || v === 'now' ? (lvlChanged ? 'changed' : 'UNCHANGED') : 'n/a'}`);
    if (!langChanged || !backSame) ok = false;
    if ((v === 'program' || v === 'now') && !lvlChanged) ok = false;
  }
  const open0 = /open=(\S*)/.exec(s0)[1], openAll = [s1, s2, lv[0], lv[1], s3].map(s => /open=(\S*)/.exec(s)[1]);
  const openOk = open0.startsWith('1') && openAll.every(o => o === open0);
  if (!openOk) ok = false;
  out.push(`open pieces: before=${open0} after=${openAll.join('/')}`);
  rec(3, 'Language/level toggles re-render every screen; open program pieces stay open', env, 'EN↔ES', '-', ok, out.join('; '));
  await ctx.close();
}

// ---------- A4: glossary links ----------
for (const [env, base] of BASES) for (const lang of ['en', 'es']) {
  const { ctx, page, errs } = await open(base, { lang });
  await goView(page, 'program');
  await page.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
  const keys = await page.evaluate(() => [...new Set([...document.querySelectorAll('button.g[data-g]')].map(b => b.dataset.g))]);
  const raw = await page.evaluate(() => (document.body.innerText.match(/\[\[[^\]]*\]\]/g) || []));
  const bad = [];
  for (const k of keys) {
    const btn = page.locator(`button.g[data-g="${k}"]`).first();
    await btn.scrollIntoViewIfNeeded(); await btn.click(); await page.waitForTimeout(80);
    const r = await page.evaluate(() => ({ on: document.getElementById('pop').classList.contains('on'), t: document.getElementById('popT').textContent.trim(), d: document.getElementById('popD').textContent.trim() }));
    if (!r.on || !r.t || !r.d) bad.push(k);
    await page.click('#popX');
  }
  rec(4, 'Every glossary link opens an entry', env, lang.toUpperCase(), '-', keys.length > 0 && bad.length === 0 && raw.length === 0, `${keys.length} distinct keys tested${bad.length ? ', failed: ' + bad.join(',') : ', all open with title+text'}${raw.length ? ', unrendered [[..]]: ' + raw.join(' ') : ''}`);
  await ctx.close();
}

// ---------- A5: tracker 13 steps, Back/Next disabled, persistence outside window ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, {}); // default TL 5 Dec -> after end -> offline
  const n = await page.locator('#dots button').count();
  await page.click('#dots [data-st="0"]'); const b1 = await page.$eval('#pv', e => e.disabled);
  await page.click('#dots [data-st="12"]'); const n13 = await page.$eval('#nx', e => e.disabled);
  await page.click('#dots [data-st="5"]');
  const before = (await S(page)).shown;
  await page.reload(); await page.waitForTimeout(300);
  const after = (await S(page)).shown;
  rec(5, 'Tracker 13 steps; Back disabled on 1, Next disabled on 13; outside window step persists after reload', env, 'EN', '-', n === 13 && b1 && n13 && before === 6 && after === 6, `dots=${n}, backDisabled@1=${b1}, nextDisabled@13=${n13}, step before reload=${before}, after=${after}`);
  await ctx.close();
}

// ---------- A6: applause lines ----------
const CLAP = { en: { none: '', welcome: 'Applause is welcome.', ends: 'Applause is welcome when it ends.', hold: 'Hold your applause.' }, es: { none: '', welcome: 'Puedes aplaudir.', ends: 'Puedes aplaudir al terminar.', hold: 'No aplaudas todavía.' } };
const EXP = ['none', 'welcome', 'welcome', 'ends', 'hold', 'ends', 'none', 'welcome', 'hold', 'hold', 'hold', 'ends', 'welcome'];
for (const [env, base] of BASES) for (const lang of ['en', 'es']) {
  const { ctx, page } = await open(base, { lang });
  const bad = [], got = [];
  for (let i = 0; i < 13; i++) {
    await page.click(`#dots [data-st="${i}"]`);
    const c = await page.evaluate(() => document.querySelector('#card .clap')?.textContent.trim() || '');
    got.push(`${i + 1}:${c || '(none)'}`);
    if (c !== CLAP[lang][EXP[i]]) bad.push(`${i + 1} expected "${CLAP[lang][EXP[i]]}" got "${c}"`);
  }
  rec(6, 'Applause line correct for each of the 13 steps (Appendix C)', env, lang.toUpperCase(), '-', bad.length === 0, bad.length ? bad.join('; ') : got.join(' | '));
  await ctx.close();
}

// ---------- A7: stage wedges, keyboard, drawer close ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, { width: 390 });
  await goView(page, 'stage');
  const ids = await page.evaluate(() => [...document.querySelectorAll('#map .w')].map(g => g.dataset.s));
  const st = () => page.evaluate(() => ({ open: document.getElementById('drw').classList.contains('open'), sel: document.querySelector('#map .w.sel')?.dataset.s || null }));
  const tap = id => page.evaluate(id => document.querySelector(`#map .w[data-s="${id}"] path`).dispatchEvent(new MouseEvent('click', { bubbles: true })), id);
  const bad = [];
  for (const id of ids) { await tap(id); const a = await st(); if (!a.open || a.sel !== id) bad.push(`click ${id}`); await tap(id); const b = await st(); if (b.open) bad.push(`re-tap ${id}`); }
  // keyboard
  const kb = [];
  for (const key of ['Enter', ' ']) {
    await page.focus('#map .w[data-s="ob"]'); await page.keyboard.press(key); const a = await st(); kb.push(`${key === ' ' ? 'Space' : key}:${a.open ? 'opens' : 'FAIL'}`); if (!a.open) bad.push('keyboard ' + key);
    await page.keyboard.press('Escape'); const b = await st(); kb.push(`Esc closes:${!b.open}`); if (b.open) bad.push('Esc');
  }
  const ti = await page.evaluate(() => [...document.querySelectorAll('#map .w')].every(g => g.getAttribute('tabindex') === '0'));
  await tap('hn'); await page.click('#drwX'); const x = await st(); if (x.open) bad.push('×');
  await tap('hn'); await goView(page, 'now'); const sc = await st(); if (sc.open) bad.push('screen change');
  rec(7, 'Stage: every wedge clickable + keyboard (Enter/Space); drawer closes ×, Esc, re-tap, screen change', env, 'EN', 390, ids.length === 17 && ti && bad.length === 0, `wedges=${ids.length}, focusable=${ti}, ${kb.join(', ')}, ×:${!x.open}, screen change:${!sc.open}${bad.length ? '; FAIL: ' + bad.join(',') : ''}`);
  await ctx.close();
}

// ---------- A8: piece and family filters ----------
const PIECE = { m: ['hp', 'tbn', 'tuba', 'perc', 'keys'], s: ['hp', 'tuba', 'perc', 'keys'], k: [] }; // expected dimmed (perc plays only Shostakovich)
const FAMILY = { str: ['vn1', 'vn2', 'va', 'vc', 'cb', 'hp'], ww: ['fl', 'ob', 'cl', 'bsn'], br: ['hn', 'tpt', 'tbn', 'tuba'], pc: ['perc', 'timp', 'keys'] };
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, {});
  await goView(page, 'stage');
  const dim = () => page.evaluate(() => [...document.querySelectorAll('#map .w.off')].map(g => g.dataset.s).sort().join(','));
  const all = await page.evaluate(() => [...document.querySelectorAll('#map .w')].map(g => g.dataset.s));
  const out = []; let ok = true;
  for (const f of ['m', 's', 'k']) { await page.click(`#pieces2 [data-f="${f}"]`); const d = await dim(); const e = [...PIECE[f]].sort().join(','); out.push(`piece ${f}: dimmed=[${d}] expected=[${e}]`); if (d !== e) ok = false; }
  await page.click('#pieces2 [data-f="all"]');
  for (const f of Object.keys(FAMILY)) { await page.click(`#fbar [data-fam="${f}"]`); const d = await dim(); const e = all.filter(x => !FAMILY[f].includes(x)).sort().join(','); out.push(`family ${f}: dimmed=[${d}] expected=[${e}]`); if (d !== e) ok = false; }
  rec(8, 'Piece filter and family filter dim the correct sections', env, 'EN', '-', ok, out.join('; '));
  await ctx.close();
}

// ---------- A9: pitch bars ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, {});
  await goView(page, 'stage');
  const tap = id => page.evaluate(id => document.querySelector(`#map .w[data-s="${id}"] path`).dispatchEvent(new MouseEvent('click', { bubbles: true })), id);
  const bar = () => page.evaluate(() => ({ fill: !!document.querySelector('#drw .pr .fill'), dotted: !!document.querySelector('#drw .pr .un'), subs: [...document.querySelectorAll('#drw [data-sub]')].map(b => b.textContent.trim()) }));
  const out = []; let ok = true;
  for (const id of ['vn1', 'fl', 'tbn', 'timp', 'keys']) { await tap(id); const r = await bar(); out.push(`${id}: ${r.fill ? 'pitch bar' : r.dotted ? 'dotted' : 'none'}`); if (!r.fill) ok = false; await tap(id); }
  await tap('perc'); let r = await bar();
  const subsOut = [];
  const n = Math.max(1, r.subs.length);
  for (let i = 0; i < n; i++) { if (r.subs.length) { await page.click(`#drw [data-sub="${i}"]`); } const b = await bar(); subsOut.push(`${r.subs[i] || 'perc'}:${b.fill ? 'pitch bar' : b.dotted ? 'dotted' : 'none'}`); }
  out.push('perc: ' + subsOut.join(', '));
  if (!subsOut.some(s => s.endsWith('dotted'))) ok = false;
  rec(9, 'Pitch bars for pitched instruments; dotted track for unpitched', env, 'EN', '-', ok, out.join('; '));
  await ctx.close();
}

// ---------- A10: hover tooltip / no sticky hover after touch ----------
for (const [env, base] of BASES) {
  let { ctx, page } = await open(base, { width: 1280, height: 900 });
  await goView(page, 'stage');
  const hov = () => page.evaluate(() => ({ tip: getComputedStyle(document.getElementById('tip')).display !== 'none', hov: document.getElementById('map').classList.contains('hov'), dimOthers: [...document.querySelectorAll('#map .w')].filter(g => !g.classList.contains('lit')).length }));
  let box = await page.locator('#map .w[data-s="va"] path').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.75); await page.waitForTimeout(300);
  const m1 = await hov();
  await page.mouse.move(5, 600); await page.waitForTimeout(300);
  const m2 = await hov();
  await ctx.close();
  ({ ctx, page } = await open(base, { width: 390, hasTouch: true, isMobile: true }));
  await goView(page, 'stage');
  const cdp = await ctx.newCDPSession(page);
  box = await page.locator('#map .w[data-s="vc"] path').boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height * 0.75;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const t1 = await hov();
  const ok = m1.tip && m1.hov && !m2.tip && !m2.hov && !t1.tip && !t1.hov;
  rec(10, 'Mouse hover tooltip + dimming; no hover effect sticks after touch', env, 'EN', '1280/390', ok, `mouse over: tooltip=${m1.tip} dim=${m1.hov}; mouse out: tooltip=${m2.tip}; touch tap then Esc: tooltip=${t1.tip} dim=${t1.hov}`);
  await ctx.close();
}

// ---------- Live states helpers ----------
const isLive = s => /^● (live|en directo) ·/i.test(s.strip) && !s.stripOff;
const isOff = s => /^(offline · manual|sin conexión · manual) ·/i.test(s.strip) && s.stripOff;
const isDemo = s => /^demo ·/i.test(s.strip);

// ---------- B14: before start / no start / invalid ----------
for (const [env, base] of BASES) for (const lang of ['en', 'es']) {
  const cases = [['before start (now = start − 1 min)', '?start=19:25', T(19, 24), null], ['no start param (TL 5 Dec, past)', '', new Date(2026, 11, 10, 12, 0).getTime(), null], ['invalid ?start=abc', '?start=abc', new Date(2026, 11, 10, 12, 0).getTime(), null], ['invalid date ?start=2026-02-31T19:25', '?start=2026-02-31T19:25', new Date(2026, 11, 10, 12, 0).getTime(), null]];
  for (const [label, q, time] of cases) {
    const { ctx, page, errs } = await open(base, { query: q, time, lang });
    const s = await S(page);
    const afterEnd = !label.startsWith('before'); const ok = isOff(s) && (afterEnd ? s.shown === 13 && s.liveMark === 13 : s.shown === 1 && s.liveMark === 0) && s.card.length > 0 && errs.length === 0;
    rec(14, `Before start / no start / invalid start: Offline · manual, step kept (${label})`, env, lang.toUpperCase(), 390, ok, `strip="${s.strip}", shown=${s.shown}, live marker=${s.liveMark || 'none'}, errors=${errs.length}`);
    // manual controls work
    if (label.startsWith('before')) {
      await page.click('#nx'); const a = (await S(page)).shown;
      await page.click('#dots [data-st="6"]'); const b = await S(page);
      await page.click('#pv'); const c = (await S(page)).shown;
      rec(14, 'Manual controls work before start (Next, step grid, Back)', env, lang.toUpperCase(), 390, a === 2 && b.shown === 7 && c === 6 && isOff(b), `after Next=${a}, grid 7=${b.shown}, Back=${c}, strip="${b.strip}"`);
    }
    await ctx.close();
  }
}

// ---------- B15 + P3-01 AC2: in window start+5 -> Live step 1; 12 boundaries ----------
const boundaryRows = [];
for (const [env, base] of BASES) {
  { const { ctx, page } = await open(base, { query: '?start=19:25', time: at(2) });
    const s = await S(page);
    rec(2.5, 'P3-01 AC2: ?start= 2 min ago → Live, step = step for 2 min elapsed (step 1)', env, 'EN', 390, isLive(s) && s.shown === 1 && s.liveMark === 1, `strip="${s.strip}", shown=${s.shown}, live marker=${s.liveMark}`);
    await ctx.close(); }
  const delays = [];
  for (let k = 1; k <= 12; k++) {
    const b = at(OFF[k]);
    const { ctx, page } = await open(base, { query: '?start=19:25', time: b - 2000 });
    const s0 = await S(page);
    let changed = null;
    for (let t = -2000; t <= 12000; t += 250) {
      await page.clock.runFor(250);
      const s = await S(page);
      if (s.shown !== s0.shown || s.strip !== s0.strip) { changed = { t: s.now - b, s }; break; }
    }
    const s1 = changed ? changed.s : await S(page);
    const expFrom = k, expTo = k + 1;
    const endCase = k === 12;
    const okState = endCase ? isOff(s1) : isLive(s1);
    const ok = s0.shown === expFrom && s1.shown === expTo && changed && changed.t >= 0 && changed.t <= 10000 && okState;
    delays.push(changed ? changed.t : null);
    boundaryRows.push({ env, k, from: s0.shown, to: s1.shown, delay: changed ? changed.t / 1000 : null, strip: s1.strip, ok });
    rec(15, `Boundary ${k}: step ${expFrom} → ${expTo}${endCase ? ' (end of window → Offline, step 13)' : ''}`, env, 'EN', 390, ok, `before=${s0.shown} ("${s0.strip}"); after=${s1.shown} ("${s1.strip}"); delay=${changed ? (changed.t / 1000).toFixed(2) + ' s' : 'no change within 12 s'}`);
    await ctx.close();
  }
  const ds = delays.filter(d => d !== null).sort((a, b) => a - b);
  const p95 = ds.length ? ds[Math.min(ds.length - 1, Math.ceil(0.95 * ds.length) - 1)] / 1000 : null;
  rec(15, 'All 12 boundaries: p95 delay ≤ 10 s', env, 'EN', 390, ds.length === 12 && p95 <= 10, `max=${ds.length ? (ds[ds.length - 1] / 1000).toFixed(2) : '-'} s, p95=${p95} s`);
}

// ---------- B16: after end ----------
for (const [env, base] of BASES) {
  { const { ctx, page } = await open(base, { query: '?start=19:25', time: at(END_MIN), step: null });
    const s = await S(page);
    rec(16, 'After end (now = end exactly): Offline · manual, step 13', env, 'EN', 390, isOff(s) && s.shown === 13 && s.liveMark === 13, `strip="${s.strip}", shown=${s.shown}, live marker=${s.liveMark}, grid ink-subtle=${s.dotsOff}`);
    await ctx.close(); }
  { const { ctx, page } = await open(base, { query: '?start=19:25', time: at(END_MIN + 30), step: 4 });
    const s = await S(page);
    rec(16, 'After end, stored cc_step=5 restored (moved by hand earlier)', env, 'EN', 390, isOff(s) && s.shown === 5, `strip="${s.strip}", shown=${s.shown}`);
    await ctx.close(); }
  { // following listener crosses the end while page is open
    const { ctx, page } = await open(base, { query: '?start=19:25', time: at(END_MIN) - 3000 });
    await page.clock.runFor(5000); const s = await S(page);
    rec(16, 'Following listener crosses end while open → Offline, shown moves to step 13', env, 'EN', 390, isOff(s) && s.shown === 13, `strip="${s.strip}", shown=${s.shown}`);
    await ctx.close(); }
  { // manual listener crosses the end
    const { ctx, page } = await open(base, { query: '?start=19:25', time: at(END_MIN) - 3000 });
    await page.click('#dots [data-st="3"]');
    await page.clock.runFor(5000); const s = await S(page);
    rec(16, 'Manual listener (step 4) crosses end while open → Offline, keeps step 4', env, 'EN', 390, isOff(s) && s.shown === 4, `strip="${s.strip}", shown=${s.shown}`);
    await ctx.close(); }
}

// ---------- B17: ?start formats ----------
for (const [env, base] of BASES) {
  { const { ctx, page } = await open(base, { query: '?start=19:25', time: T(19, 27) });
    const s = await S(page);
    rec(17, '?start=HH:MM uses today\'s local date', env, 'EN', 390, isLive(s) && s.shown === 1, `today 10 Dec 19:15, ?start=19:25 → "${s.strip}", shown=${s.shown}`);
    await ctx.close(); }
  { const { ctx, page } = await open(base, { query: '?start=2026-12-08T19:25', time: T(19, 27, 0, 8) });
    const s = await S(page);
    rec(17, '?start=YYYY-MM-DDTHH:MM uses that date', env, 'EN', 390, isLive(s) && s.shown === 1, `now 8 Dec 19:15, ?start=2026-12-08T19:25 → "${s.strip}", shown=${s.shown}`);
    await ctx.close(); }
  { const { ctx, page } = await open(base, { query: '?start=2026-12-11T19:25', time: T(19, 27, 0, 8) });
    const s = await S(page);
    rec(17, '?start= future date → before start → Offline', env, 'EN', 390, isOff(s), `now 8 Dec 19:15, ?start=2026-12-11T19:25 → "${s.strip}", shown=${s.shown}`);
    await ctx.close(); }
  { const { ctx, page } = await open(base, { query: '?start=19:25', time: T(19, 27, 0, 8) });
    const s = await S(page);
    rec(17, '?start=HH:MM on another day uses that day (8 Dec)', env, 'EN', 390, isLive(s), `now 8 Dec 19:15 → "${s.strip}"`);
    await ctx.close(); }
}

// ---------- B18: manual override + Back to live ----------
for (const [env, base] of BASES) for (const how of ['Next', 'Back', 'grid']) {
  const { ctx, page } = await open(base, { query: '?start=19:25', time: at(20) }); // 20 min: step 5 (13..27)
  const s0 = await S(page);
  if (how === 'Next') await page.click('#nx'); else if (how === 'Back') await page.click('#pv'); else await page.click('#dots [data-st="8"]');
  const s1 = await S(page);
  const manualOk = isLive(s0) && s0.shown === 5 && s1.b2l && /● live/i.test(s1.strip) && s1.shown !== s1.liveMark;
  await page.click('#strip [data-b2l]');
  const s2 = await S(page);
  rec(18, `Manual override via ${how} → Manual + "Back to live"; one tap → live step`, env, 'EN', 390, manualOk && isLive(s2) && s2.shown === 5 && !s2.b2l, `live="${s0.strip}" shown=${s0.shown}; after ${how}: strip="${s1.strip}" shown=${s1.shown} BackToLive btn=${s1.b2l}; after tap: strip="${s2.strip}" shown=${s2.shown}`);
  await ctx.close();
}
{ // other screens: strip shows Go to now playing in Manual
  const { ctx, page } = await open(FILE, { query: '?start=19:25', time: at(20) });
  await page.click('#nx'); await goView(page, 'stage'); const s = await S(page);
  rec(18, 'Manual on other screens: strip action = "Go to now playing"', 'file', 'EN', 390, s.go && !s.b2l, `strip="${s.strip}", go=${s.go}`);
  await ctx.close();
}

// ---------- B19: live catches up with manual step ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, { query: '?start=19:25', time: at(OFF[5]) - 10000 }); // step 5
  await page.click('#nx'); // shown 6
  const s1 = await S(page);
  await page.clock.runFor(12000); // cross into step 6
  const s2 = await S(page);
  rec(19, 'While Manual, live step reaches manual step → Live again', env, 'EN', 390, s1.b2l && s1.shown === 6 && isLive(s2) && s2.shown === 6 && !s2.b2l, `manual: "${s1.strip}" shown=${s1.shown} b2l=${s1.b2l}; after boundary: "${s2.strip}" shown=${s2.shown} b2l=${s2.b2l}`);
  await ctx.close();
}

// ---------- B20: network loss mid-window ----------
for (const [env, base] of BASES) {
  const { ctx, page, errs } = await open(base, { query: '?start=19:25', time: at(OFF[4]) - 3000 });
  await ctx.setOffline(true);
  await page.clock.runFor(5000);
  const s = await S(page);
  await page.click('#nx'); const m = await S(page);
  await page.click('#strip [data-b2l]'); const b = await S(page);
  for (const v of ['stage', 'program', 'now']) await goView(page, v);
  rec(20, 'Network loss mid-window: step still changes at boundary; not blank; manual + Back to live work', env, 'EN', 390, s.shown === 5 && isLive(s) && m.b2l && b.shown === 5 && isLive(b) && s.card.length > 0, `after boundary offline: "${s.strip}" shown=${s.shown}; Next→ manual b2l=${m.b2l}; Back to live shown=${b.shown}; errors=${errs.length}${errs.length ? ' (' + errs.join(' | ').slice(0, 200) + ')' : ''}`);
  await ctx.close();
}

// ---------- A13: offline after first load, navigate ----------
for (const [env, base] of BASES) {
  const { ctx, page, errs } = await open(base, { offlineAfterLoad: true });
  const out = []; let ok = true;
  for (const v of ['stage', 'program', 'etiquette', 'note', 'now']) { await goView(page, v); const on = await page.evaluate(v => document.getElementById(v).classList.contains('on') && document.getElementById(v).innerText.trim().length > 20, v); out.push(`${v}:${on}`); if (!on) ok = false; }
  await page.click('#langSeg [data-lang=es]'); const es = await page.evaluate(() => document.documentElement.lang);
  await page.click('#lvlSeg [data-lvl="0"]'); const lv = await page.evaluate(() => document.querySelector('#lvlSeg [aria-pressed=true]').dataset.lvl);
  out.push(`lang=${es}`, `lvl=${lv}`); if (es !== 'es' || lv !== '0') ok = false;
  const fatal = errs.filter(e => !/fonts\.(googleapis|gstatic)/.test(e));
  rec(13, 'Offline after first load: screens, language, level work', env, 'EN→ES', 390, ok && fatal.length === 0, out.join(', ') + `; errors=${errs.length}${errs.length ? ' (' + errs.join(' | ').slice(0, 160) + ')' : ''}`);
  await ctx.close();
}

// ---------- B21: background return ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, { query: '?start=19:25', time: at(OFF[4]) - 60000 }); // step 4
  const s0 = await S(page);
  // jump clock without running timers (sleeping tab), then fire visibilitychange
  await page.clock.setSystemTime(at(OFF[6]) + 5000); // step 6 (crossed boundaries 4 and 5)
  const s1 = await S(page);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const s2 = await S(page);
  rec(21, 'Background return: visibilitychange after jump across 2 boundaries (step 4 → 7) → correct step', env, 'EN', 390, s0.shown === 4 && s2.shown === 7 && isLive(s2), `before=${s0.shown}; after jump, before event=${s1.shown}; after visibilitychange=${s2.shown} "${s2.strip}"`);
  await ctx.close();
}

// ---------- B22: reload in window ignores cc_step ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, { query: '?start=19:25', time: at(20), step: 10 });
  const s = await S(page);
  await page.reload(); await page.waitForTimeout(300); const s2 = await S(page);
  rec(22, 'Reload in window → Live at live step (stored cc_step=11 ignored)', env, 'EN', 390, isLive(s) && s.shown === 5 && isLive(s2) && s2.shown === 5, `load: "${s.strip}" shown=${s.shown}; reload: "${s2.strip}" shown=${s2.shown}`);
  await ctx.close();
}

// ---------- B23: demo / replay ----------
for (const [env, base] of BASES) for (const spd of [1, 30, 60]) for (const offline of [false, true]) {
  if (offline && spd !== 60) continue;
  const { ctx, page, errs } = await open(base, { offlineAfterLoad: offline });
  await page.evaluate(() => document.getElementById('demo').open = true);
  await page.click(`[data-spd="${spd}"]`);
  await page.click('#dPlay');
  const seq = [(await S(page))];
  const seen = new Set([seq[0].liveMark]);
  const totalReal = END_MIN * 60 / spd; // seconds of real time for full replay
  const stepReal = totalReal / 100;
  for (let i = 0; i < 110; i++) { await page.clock.runFor(Math.ceil(stepReal * 1000)); const s = await S(page); seen.add(s.liveMark); }
  const endS = await S(page);
  const paused = await page.$eval('#dPlay', e => e.getAttribute('aria-pressed'));
  const clk = await page.evaluate(() => document.getElementById('dclk')?.innerText || '');
  const all = [...Array(13)].every((_, i) => seen.has(i + 1));
  // pause test
  let pauseOk = true;
  if (spd === 60 && !offline) {
    await page.click('#dRe'); await page.clock.runFor(5000);
    await page.click('#dPlay'); const p1 = await page.evaluate(() => document.getElementById('dclk').innerText);
    await page.clock.runFor(20000); const p2 = await page.evaluate(() => document.getElementById('dclk').innerText);
    pauseOk = p1 === p2;
    await page.click('#dPlay'); await page.clock.runFor(5000); const p3 = await page.evaluate(() => document.getElementById('dclk').innerText);
    pauseOk = pauseOk && p3 !== p2;
    notes.push(`Demo pause (${env}): clock at pause "${p1}", +20 s "${p2}", resume +5 s "${p3}"`);
    // restart
    await page.click('#dRe'); const r = await S(page); const rc = await page.evaluate(() => document.getElementById('dclk').innerText);
    notes.push(`Demo restart (${env}): live marker=${r.liveMark}, shown=${r.shown}, clock="${rc}", strip="${r.strip}"`);
    rec(23, 'Demo restart → step 1 and playing', env, 'EN', 390, r.liveMark === 1 && r.shown === 1 && /7:25 pm/.test(rc), `live=${r.liveMark}, shown=${r.shown}, clock="${rc}"`);
  }
  rec(23, `Demo ${spd}×${offline ? ', network blocked after first load' : ''}: runs 1 → 13, stops at Bows, strip "Demo"`, env, 'EN', 390, all && endS.liveMark === 13 && isDemo(endS) && paused === 'false' && pauseOk, `steps seen=${[...seen].sort((a, b) => a - b).join(',')}; end strip="${endS.strip}", demo marker=${endS.liveMark}, clock="${clk}", playing=${paused}${spd === 60 && !offline ? ', pause ok=' + pauseOk : ''}`);
  await ctx.close();
}
{ // demo strip on other screens, and demo manual override
  const { ctx, page } = await open(FILE, {});
  await page.evaluate(() => document.getElementById('demo').open = true);
  await page.click('#dPlay'); await page.clock.runFor(25 * 60 * 1000 / 60 * 1000); // 25 s real = 25 min at 60x -> step 3/4
  const a = await S(page);
  await page.click('#dots [data-st="9"]'); const m = await S(page);
  let b2 = null; if (m.b2l) { await page.click('#strip [data-b2l]'); b2 = await S(page); }
  await page.reload(); const r = await S(page);
  rec(23, 'Demo: manual override + Back to live; reload leaves Demo', 'file', 'EN', 390, isDemo(a) && m.b2l && b2 && b2.shown === a.liveMark && !/^demo/i.test(r.strip), `demo: "${a.strip}" marker=${a.liveMark}; manual: shown=${m.shown} b2l=${m.b2l}; back to live: shown=${b2?.shown}; after reload: "${r.strip}"`);
  await ctx.close();
}

// ---------- C24: review panel ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, {});
  const a = await page.evaluate(() => ({ rv: !!document.getElementById('rv'), dbg: !!document.getElementById('dbg'), txt: /mockup states/i.test(document.body.innerText) }));
  await page.goto(base + '?debug=1'); await page.waitForTimeout(200);
  const b = await page.evaluate(() => ({ dbg: !!document.getElementById('dbg') }));
  rec(24, 'No "Mockup states" panel without ?debug=1; debug panel only with ?debug=1', env, 'EN', 390, !a.rv && !a.dbg && !a.txt && b.dbg, `plain: rv=${a.rv}, dbg=${a.dbg}, text "Mockup states"=${a.txt}; ?debug=1: dbg=${b.dbg}`);
  await ctx.close();
}

// ---------- C25 + A11: strip title visible, no horizontal scroll ----------
const stripRows = [];
for (const [env, base] of BASES) for (const width of [360, 390]) for (const lang of ['en', 'es']) {
  const states = [
    ['Live', { query: '?start=19:25', time: at(OFF[12]) - 60000 }, async () => {}],            // live step 12 = longest title
    ['Manual', { query: '?start=19:25', time: at(OFF[12]) - 60000 }, async p => { await p.click('#dots [data-st="2"]'); await p.evaluate(() => window.scrollTo(0, 0)); }],
    ['Offline', { query: '', time: T(12, 0) }, async p => { await p.click('#dots [data-st="11"]'); await p.evaluate(() => window.scrollTo(0, 0)); }], // after end, shown step 12 by hand
    ['Demo', { query: '', time: T(12, 0) }, async p => { await p.evaluate(() => document.getElementById('demo').open = true); await p.click('#dPlay'); await p.clock.runFor((OFF[11] + 1) * 60 * 1000 / 60); await p.click('#dPlay'); await p.evaluate(() => window.scrollTo(0, 0)); }],
  ];
  for (const [stName, opt, prep] of states) {
    const { ctx, page } = await open(base, { ...opt, width, lang });
    await prep(page); await page.waitForTimeout(200);
    const r = await page.evaluate(() => {
      const tx = document.querySelector('#strip .tx'), si = document.querySelector('#strip .si');
      const cs = getComputedStyle(tx);
      const range = document.createRange(); range.selectNodeContents(tx);
      const rects = [...range.getClientRects()].filter(r => r.width > 0);
      const box = tx.getBoundingClientRect();
      const clippedX = rects.some(r => r.right > box.right + 0.5 || r.left < box.left - 0.5);
      const clippedY = rects.some(r => r.bottom > si.getBoundingClientRect().bottom + 0.5);
      const lines = new Set(rects.map(r => Math.round(r.top))).size;
      return { text: tx.textContent.replace(/\s+/g, ' ').trim(), ellipsis: cs.textOverflow === 'ellipsis' && cs.overflow !== 'visible', clippedX, clippedY, lines, stripH: +document.getElementById('strip').getBoundingClientRect().height.toFixed(1), scrollW: tx.scrollWidth, clientW: tx.clientWidth };
    });
    const hs = await hscroll(page);
    const stateOk = stName === 'Live' ? isLive({ strip: (await S(page)).strip, stripOff: (await S(page)).stripOff }) : true;
    const ok = !r.ellipsis && !r.clippedX && !r.clippedY && r.scrollW <= r.clientW + 1;
    stripRows.push({ env, width, lang, stName, ...r, hscroll: hs.sw > hs.cw, ok });
    let sh = '';
    if (env === 'file' && width === 390 && lang === 'es' && stName !== 'Demo') sh = await shot(page, `strip-390-es-${stName.toLowerCase()}.png`);
    rec(25, `Strip full title visible: ${stName}`, env, lang.toUpperCase(), width, ok, `"${r.text}" lines=${r.lines}, strip h=${r.stripH}px, ellipsis=${r.ellipsis}, clipped=${r.clippedX || r.clippedY}, scrollW/clientW=${r.scrollW}/${r.clientW}`, sh);
    if (width === 360) {
      const tb = env === 'file' && lang === 'es' && stName === 'Offline' ? await shot(page, 'topbar-360-es-offline.png', '.bar') : '';
      rec(11, `No horizontal scroll at 360 px (Now playing, ${stName})`, env, lang.toUpperCase(), 360, hs.sw <= hs.cw && hs.bw <= hs.cw, `scrollWidth=${hs.sw}, clientWidth=${hs.cw}`, tb);
      for (const v of ['stage', 'program', 'etiquette', 'note']) { await goView(page, v); const h2 = await hscroll(page); rec(11, `No horizontal scroll at 360 px (${v}, ${stName})`, env, lang.toUpperCase(), 360, h2.sw <= h2.cw && h2.bw <= h2.cw, `scrollWidth=${h2.sw}, clientWidth=${h2.cw}`); }
    }
    await ctx.close();
  }
}

// ---------- C26: touch targets ----------
for (const [env, base] of BASES) for (const width of [360, 390, 1280]) for (const lang of ['en', 'es']) {
  const { ctx, page } = await open(base, { query: '?start=19:25', time: at(20), width, height: 900, lang });
  const size = sel => page.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [+(r.width).toFixed(1), +(r.height).toFixed(1)]; }), sel);
  const groups = {};
  groups['top-bar EN/ES'] = await size('#langSeg button');
  groups['top-bar level'] = await size('#lvlSeg button');
  groups['step grid (13)'] = await size('#dots button');
  await page.evaluate(() => document.getElementById('demo').open = true);
  groups['demo Play/Restart'] = await size('#dPlay, #dRe');
  groups['demo speed'] = await size('#dc [data-spd]');
  await page.click('#nx'); // manual -> Back to live
  groups['Back to live'] = await size('#strip [data-b2l]');
  await goView(page, 'stage');
  groups['strip Go to now playing'] = await size('#strip [data-go]');
  groups['stage piece filter'] = await size('#pieces2 button');
  groups['stage family filter'] = await size('#fbar button');
  await page.evaluate(() => document.querySelector('#map .w[data-s="perc"] path').dispatchEvent(new MouseEvent('click', { bubbles: true })));
  groups['drawer sub-instrument'] = await size('#drw [data-sub]');
  const bad = [];
  const summ = [];
  for (const [g, arr] of Object.entries(groups)) {
    const small = arr.filter(([w, h]) => w < 44 || h < 44);
    const min = arr.length ? Math.min(...arr.map(([w, h]) => Math.min(w, h))) : 0;
    summ.push(`${g}: n=${arr.length}, min=${min}`);
    if (!arr.length || small.length) bad.push(`${g} (${small.length}/${arr.length} < 44)`);
  }
  rec(26, 'Touch targets ≥ 44×44 px (listed controls)', env, lang.toUpperCase(), width, bad.length === 0, summ.join('; ') + (bad.length ? '; SMALL: ' + bad.join(', ') : ''));
  await ctx.close();
}

// ---------- C27: intro line ----------
const INTRO = { en: 'The tracker follows the concert by itself. You will always see what is happening and what to listen for. You can move it by hand whenever you like.', es: 'El seguimiento avanza solo con el concierto. Siempre verás qué está pasando y qué escuchar. Puedes moverlo a mano cuando quieras.' };
for (const [env, base] of BASES) for (const lang of ['en', 'es']) {
  const { ctx, page } = await open(base, { lang });
  const t = await page.evaluate(() => document.querySelector('[data-t=nowS]').textContent.trim());
  const old = /tap next as the evening|pulsa siguiente según/i.test(await page.content());
  rec(27, 'Intro line nowS = new live-mode text; old "Tap Next…" gone', env, lang.toUpperCase(), '-', t === INTRO[lang] && !old, `"${t}"${old ? '; OLD TEXT PRESENT' : ''}`);
  await ctx.close();
}


// ---------- P3-04: demo tweaks (agnostic stage + note, 5 min settling, 30x default) ----------
{
  const src = fs.readFileSync(APP, 'utf8');
  const bad = src.match(/juanjo|that.s me|aqu. estoy yo|glowing dot|punto que brilla|third stand|tercer atril|b.scame/gi) || [];
  rec('P3-04a', 'No personal references in app (juanjo, that\u2019s me, glowing dot, third stand, B\u00fascame...)', 'static', '-', '-', bad.length === 0, bad.length + ' hit(s): ' + bad.join(', '));
  rec('P3-04b', 'No .me dot marker or pulse keyframes in source', 'static', '-', '-', !/class="me"|\.me[\s{.]|@keyframes pulse/.test(src), 'checked class="me", .me CSS, @keyframes pulse');
  const sum = DUR.reduce((a, b) => a + b, 0);
  rec('P3-04c', 'TL data: start 19:25, step 1 = 5 min, window 111 min', 'static', '-', '-', /start: "19:25"/.test(src) && /durMin: 5,\s+cues: \[\] \},\s+\/\/ 1 Settle in/.test(src) && sum === 111, 'sum DUR = ' + sum);
  for (const [env, base] of BASES) for (const lang of ['en', 'es']) {
    const { ctx, page } = await open(base, { lang });
    const o = await page.evaluate(() => ({ me: !!document.querySelector('.me'), note: !!document.getElementById('note'), old: !!document.getElementById('juanjo'), nav: !!document.querySelector('a[href="#note"]'), sig: document.querySelector('[data-t="sig"]')?.textContent, h: document.querySelector('[data-t="jH"]')?.textContent, spd: [...document.querySelectorAll('[data-spd]')].map(b => b.dataset.spd + ':' + b.getAttribute('aria-pressed')).join(' ') }));
    await goView(page, 'stage');
    const dot = await page.evaluate(() => !!document.querySelector('.me'));
    const exp = lang === 'en' ? { sig: '\u2014 The orchestra team', h: 'A note from the orchestra team' } : { sig: '\u2014 El equipo de la orquesta', h: 'Una nota del equipo de la orquesta' };
    rec('P3-04d', 'Stage has no dot; #note section with orchestra-team heading + signature; demo default 30x', env, lang.toUpperCase(), 390, !o.me && !dot && o.note && !o.old && o.nav && o.sig === exp.sig && o.h === exp.h && /(^| )30:true/.test(o.spd) && !/(^| )(1|60):true/.test(o.spd), JSON.stringify(o));
    await ctx.close();
  }
}

// ---------- C28 / C29: secrets, external requests (static + runtime) ----------
{
  const src = fs.readFileSync(APP, 'utf8');
  const hits = src.match(/api[_-]?key|token|secret|password|ghp_|sk-/gi) || [];
  const ctxHits = hits.map(h => { const i = src.toLowerCase().indexOf(h.toLowerCase()); return `${h} → "…${src.slice(Math.max(0, i - 40), i + 30).replace(/\s+/g, ' ')}…"`; });
  const real = hits.filter(h => !/secret/i.test(h)); // "secreto" checked below
  const secretoOnly = ctxHits.every(c => /secreto/i.test(c));
  rec(28, 'No secrets (grep api key|token|secret|password|ghp_|sk-)', 'static', '-', '-', hits.length === 0 || secretoOnly, `${hits.length} hit(s): ${ctxHits.join('; ')}${secretoOnly && hits.length ? ' — Spanish word "secreto" (hidden parody) in the concert content, not a secret' : ''}`);
  const urls = [...new Set((src.match(/https?:\/\/[^"'\s)]+/g) || []))];
  for (const [env, base] of BASES) {
    const { ctx, page, reqs } = await open(base, {});
    const ext = [...new Set(reqs.filter(u => /^https?:/.test(u) && !u.startsWith('http://127.0.0.1')))];
    const ok = ext.every(u => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u));
    rec(29, 'No new external requests (only Google Fonts)', env, '-', '-', ok, `static URLs: ${urls.join(', ')}; runtime external: ${ext.join(', ')}`);
    await ctx.close();
  }
}

// ---------- A12: reduced motion ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, { query: '?start=19:25', time: at(OFF[4]) - 2000, reducedMotion: 'reduce' });
  await goView(page, 'stage');
  const pulse = await page.evaluate(() => { const r = document.querySelector('.me .ring'); if (!r) return { name: 'none', dur: 'n/a (dot removed)' }; const cs = getComputedStyle(r); return { name: cs.animationName, dur: cs.animationDuration }; });
  const side = await page.evaluate(() => getComputedStyle(document.getElementById('side')).transitionDuration);
  await goView(page, 'now');
  await page.clock.runFor(3000); // cross boundary, triggers crossfade attempt
  const xf = await page.evaluate(() => ({ layers: document.querySelectorAll('#card .lay').length, xf: document.getElementById('card').classList.contains('xf'), trans: [...document.querySelectorAll('#card .lay')].map(l => getComputedStyle(l).transitionDuration).join(','), shown: +(document.querySelector('#dots button.cur')?.textContent || 0) }));
  const ok = (pulse.name === 'none') && /^0s(, 0s)*$/.test(side) && !xf.xf && xf.layers === 1 && /^0s(, ?0s)*$/.test(xf.trans);
  rec(12, 'Reduced motion: no pulse, no slide, no crossfade', env, 'EN', 390, ok, `pulse animation=${pulse.name}; sidebar transition=${side}; after step change: card layers=${xf.layers}, xf class=${xf.xf}, layer transition=${xf.trans}, shown=${xf.shown}`);
  await ctx.close();
}
{ // normal motion: crossfade happens
  const { ctx, page } = await open(FILE, { query: '?start=19:25', time: at(OFF[4]) - 2000 });
  await page.clock.runFor(3000);
  const xf = await page.evaluate(() => ({ layers: document.querySelectorAll('#card .lay').length, xf: document.getElementById('card').classList.contains('xf'), shown: +(document.querySelector('#dots button.cur')?.textContent || 0) }));
  notes.push(`Normal motion, live step change: card layers=${xf.layers}, xf class=${xf.xf}, shown=${xf.shown}`);
  await ctx.close();
}

// ---------- extra: page open before start, concert starts ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, { query: '?start=19:25', time: T(19, 24) });
  const s0 = await S(page);
  await page.clock.runFor(2 * 60000);
  const s1 = await S(page);
  rec('X1', 'Extra: page opened before start stays open past start → Live, step 1', env, 'EN', 390, isLive(s1) && s1.shown === 1, `before: "${s0.strip}" shown=${s0.shown}; after start: "${s1.strip}" shown=${s1.shown}`);
  await ctx.close();
}
{ // debug panel buttons
  const { ctx, page } = await open(FILE, { query: '?debug=1', time: T(12, 0) });
  const out = [];
  for (const k of ['-60', '300', 'next', 'end', 'real']) { await page.click(`#dbg [data-dbg="${k}"]`); await page.waitForTimeout(100); const s = await S(page); out.push(`${k}: "${s.strip}" shown=${s.shown}`); }
  notes.push('Debug panel (?debug=1): ' + out.join('; '));
  await ctx.close();
}

// ---------- extra: DST change inside the window (US: Sun 1 Nov 2026, 02:00 → 01:00) ----------
for (const [env, base] of BASES) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Los_Angeles' });
  const page = await ctx.newPage();
  await page.clock.install({ time: new Date(2026, 10, 1, 1, 50, 0) });
  await page.goto(base + '?start=01:30'); await page.waitForTimeout(200);
  const s0 = await S(page);
  await page.clock.runFor(20 * 60000); const s1 = await S(page);
  await page.clock.runFor(30 * 60000); const s2 = await S(page);
  rec('X3', 'Extra: DST fall-back (1 Nov 2026) inside the window: elapsed time stays correct', env, 'EN', 390, s0.shown === 5 && s1.shown === 7 && s2.shown === 9, `start 01:30 PDT; at 01:50 PDT: "${s0.strip}" shown=${s0.shown} (want 5, 20 min elapsed); +20 min = 01:10 PST: "${s1.strip}" shown=${s1.shown} (want 7, 40 min elapsed); +30 min = 01:40 PST: "${s2.strip}" shown=${s2.shown} (want 9, 70 min elapsed)`);
  await ctx.close();
}

// ---------- desktop sidebar offset vs header ----------
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, { width: 1280, height: 900 });
  await page.click('#dots [data-st="11"]');
  await page.evaluate(() => document.querySelector('#langSeg [data-lang=es]').click());
  const r = await page.evaluate(() => ({ bar: +document.querySelector('.bar').getBoundingClientRect().bottom.toFixed(1), side: +document.getElementById('side').getBoundingClientRect().top.toFixed(1), hdr: getComputedStyle(document.documentElement).getPropertyValue('--hdr') }));
  rec('X2', 'Extra: desktop sidebar starts below the sticky header (strip wrapped, ES)', env, 'ES', 1280, Math.abs(r.bar - r.side) <= 1, `header bottom=${r.bar}, sidebar top=${r.side}, --hdr=${r.hdr}`);
  await ctx.close();
}


// ---------- P4-01: Play Concert Demo button in the Offline strip ----------
const PD = { en: 'Play Concert Demo', es: 'Reproducir demo' };
const pdInfo = page => page.evaluate(() => {
  const b = document.querySelector('#strip [data-pdemo]');
  const r = b?.getBoundingClientRect();
  return { has: !!b, text: b?.textContent.trim() || '', h: r ? +r.height.toFixed(1) : 0, right: r ? +r.right.toFixed(1) : 0, left: r ? +r.left.toFixed(1) : 0, sw: document.documentElement.scrollWidth, iw: window.innerWidth, stripH: +document.getElementById('strip').getBoundingClientRect().height.toFixed(1), vis: b ? getComputedStyle(b).visibility !== 'hidden' && r.width > 0 : false };
});
for (const [env, base] of BASES) for (const lang of ['en', 'es']) for (const width of [360, 390, 768, 1280]) {
  const { ctx, page, errs } = await open(base, { width, lang });
  const i = await pdInfo(page);
  let sh = '';
  if (env === 'file' && lang === 'en' && width === 390) sh = await shot(page, 'strip-390-en-offline-demo-btn.png', '#strip');
  rec('P4-1', 'P4-01: Offline strip shows "Play Concert Demo" button: visible, ≥44 px high, inside viewport, zero horizontal overflow', env, lang.toUpperCase(), width, i.has && i.vis && i.text === PD[lang] && i.h >= 44 && i.right <= i.iw && i.left >= 0 && i.sw <= i.iw && errs.length === 0, `text="${i.text}", height=${i.h}, left=${i.left}, right=${i.right}, scrollWidth=${i.sw}, innerWidth=${i.iw}, strip height=${i.stripH}, errors=${errs.length}`, sh);
  await ctx.close();
}
// button also shown on other screens while offline (any view), no overflow
for (const [env, base] of BASES) for (const width of [360, 390]) for (const v of ['stage', 'program', 'etiquette', 'note']) {
  const { ctx, page } = await open(base, { width });
  await page.evaluate(v => { location.hash = '#' + v; }, v); await page.waitForTimeout(150);
  const i = await pdInfo(page);
  rec('P4-2', 'P4-01: Offline strip button also on other screens, no overflow', env, 'EN', width, i.has && i.h >= 44 && i.right <= i.iw && i.sw <= i.iw, `view=${v}, height=${i.h}, right=${i.right}, scrollWidth=${i.sw}/${i.iw}`);
  await ctx.close();
}
// click starts Demo at 30x, from any screen
for (const [env, base] of BASES) for (const lang of ['en', 'es']) for (const view of ['now', 'stage']) {
  const { ctx, page, errs } = await open(base, { lang });
  if (view !== 'now') { await page.evaluate(v => { location.hash = '#' + v; }, view); await page.waitForTimeout(150); }
  await page.click('#strip [data-pdemo]'); await page.waitForTimeout(150);
  const s0 = await S(page);
  const hash = await page.evaluate(() => location.hash || '#now');
  await page.evaluate(() => document.getElementById('demo').open = true);
  const ctl = await page.evaluate(() => ({ spd: document.querySelector('[data-spd][aria-pressed="true"]')?.dataset.spd, play: document.getElementById('dPlay')?.getAttribute('aria-pressed'), clk: document.getElementById('dclk')?.innerText || '' }));
  await page.clock.runFor(15000); // 15 s real = 7.5 min at 30x → past step 1 (5 min) and step 2 (2 min)
  const s1 = await S(page); const p1 = await pdInfo(page);
  rec('P4-3', 'P4-01: Click on strip button starts Demo at 30×: strip = Demo, button hides, step 1 first, goes to Now, demo advances', env, lang.toUpperCase(), 390, isDemo(s0) && s0.liveMark === 1 && s0.shown === 1 && hash === '#now' && ctl.spd === '30' && ctl.play === 'true' && !p1.has && s1.liveMark >= 3 && isDemo(s1) && errs.length === 0, `from=${view}, strip="${s0.strip}", step=${s0.shown}, hash=${hash}, speed pressed=${ctl.spd}, playing=${ctl.play}, clock="${ctl.clk}"; after 15 s: "${s1.strip}" step=${s1.liveMark}, button=${p1.has}, errors=${errs.length}`);
  await ctx.close();
}
// not shown in Live; Manual keeps only Back to live
for (const [env, base] of BASES) {
  const { ctx, page } = await open(base, { query: '?start=19:25', time: at(2) });
  const s = await S(page); const i = await pdInfo(page);
  await page.click('#nx'); await page.waitForTimeout(150);
  const m = await S(page); const im = await pdInfo(page);
  rec('P4-4', 'P4-01: No "Play Concert Demo" button in Live; Manual shows only Back to live', env, 'EN', 390, isLive(s) && !i.has && m.b2l && !im.has, `live strip="${s.strip}", button=${i.has}; manual strip="${m.strip}", b2l=${m.b2l}, button=${im.has}`);
  await ctx.close();
}


// ---------- P4-02: ?lang=en|es and /en/ /es/ redirect links ----------
const lgInfo = page => page.evaluate(() => ({
  html: document.documentElement.lang,
  btn: document.querySelector('#strip [data-pdemo]')?.textContent.trim() || '',
  strip: document.getElementById('strip')?.innerText.replace(/\s+/g, ' ').trim() || '',
  stored: (() => { try { return localStorage.getItem('cc_lang'); } catch (e) { return 'ERR'; } })(),
  seg: document.querySelector('#langSeg button[aria-pressed="true"]')?.dataset.lang || '',
}));
const isLang = (i, l) => i.html === l && i.btn === PD[l] && i.seg === l && (l === 'es' ? /sin conexión/i.test(i.strip) : /offline/i.test(i.strip));
const L42 = [
  ['?lang=es', 'en', 'es'], ['?lang=en', 'es', 'en'],
  ['?lang=ES', 'en', 'es'], ['?lang=EN', 'es', 'en'],
  ['?lang=fr', 'es', 'es'], ['?lang=fr', 'en', 'en'], ['?lang=fr', null, 'en'], ['?lang=', 'es', 'es'],
  ['', 'es', 'es'], ['', null, 'en'],
  ['?lang=es&start=19:25', 'en', 'es'], ['?lang=en&debug=1', 'es', 'en'],
];
for (const [env, base] of BASES) for (const [q, saved, want] of L42) {
  const { ctx, page, errs } = await open(base, { query: q, lang: saved });
  const i = await lgInfo(page);
  rec('P4-5', 'P4-02: ?lang=en|es sets the initial language and wins over saved cc_lang; invalid/missing falls back to saved/default', env, 'saved=' + (saved ?? 'none'), 390, isLang(i, want) && errs.length === 0, 'query="' + q + '", want=' + want + ', html.lang=' + i.html + ', button="' + i.btn + '", strip="' + i.strip + '", seg=' + i.seg + ', cc_lang=' + i.stored + ', errors=' + errs.length);
  await ctx.close();
}
// toggle after ?lang= still works and persists
for (const [env, base] of BASES) {
  const { ctx, page, errs } = await open(base, { query: '?lang=es', lang: 'en' });
  await page.click('#langSeg button[data-lang="en"]'); await page.waitForTimeout(150);
  const t = await lgInfo(page);
  await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(300);
  const r = await lgInfo(page);
  rec('P4-6', 'P4-02: After ?lang=es, EN/ES toggle still switches language and the choice persists on plain reload', env, 'ES→EN', 390, isLang(t, 'en') && t.stored === 'en' && isLang(r, 'en') && errs.length === 0, 'after toggle: html.lang=' + t.html + ', cc_lang=' + t.stored + '; plain reload: html.lang=' + r.html + ', button="' + r.btn + '", errors=' + errs.length);
  await ctx.close();
}
// redirect pages /en/ and /es/ (site root served by a second local server)
const rootServer = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(d); } });
});
await new Promise(r => rootServer.listen(0, '127.0.0.1', r));
const SITE = 'http://127.0.0.1:' + rootServer.address().port;
const RB = [['file', 'file://' + ROOT], ['http', SITE]];
for (const [env, root] of RB.filter(([e]) => e === 'http')) for (const l of ['en', 'es']) for (const extra of ['', '?start=19:25#now']) { // file:// cannot serve directory index; http only
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon\.ico/.test(m.location()?.url || '')) errs.push(m.text() + ' @ ' + (m.location()?.url || '')); });
  page.on('response', r => { if (r.status() >= 400 && !/favicon\.ico/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
  await page.addInitScript(o => { try { if (!sessionStorage.getItem('qa_init')) { localStorage.clear(); localStorage.setItem('cc_lang', o); sessionStorage.setItem('qa_init', '1'); } } catch (e) {} }, l === 'en' ? 'es' : 'en');
  let status = 'file';
  const resp = await page.goto(root + '/' + l + '/' + (env === 'file' ? 'index.html' : '') + extra, { waitUntil: 'load' }); if (resp) status = resp.status();
  await page.waitForURL(/\/app\/\?lang=/, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(400);
  const url = page.url(); const i = await lgInfo(page);
  const okUrl = url.includes('/app/?lang=' + l) && (!extra || (url.includes('start=19:25') && url.endsWith('#now')));
  rec('P4-7', 'P4-02: /' + l + '/ redirects to /app/?lang=' + l + ', keeps extra query + hash, opens in ' + l.toUpperCase(), env, l.toUpperCase(), 390, okUrl && isLang(i, l) && errs.length === 0 && status !== 404, 'from=/' + l + '/' + extra + ', status=' + status + ', final=' + url.replace(root, '') + ', html.lang=' + i.html + ', button="' + i.btn + '", errors=' + errs.length);
  await ctx.close();
}
rootServer.close();

await browser.close();
server.close();


// ---------- report ----------
const order = n => typeof n === 'number' ? n : 100 + n.charCodeAt(1);
results.sort((a, b) => order(a.n) - order(b.n));
const cnt = r => results.filter(x => x.res === r).length;
const byCheck = {};
for (const r of results) { const k = r.n; byCheck[k] ??= { pass: 0, fail: 0, blocked: 0, name: r.name }; byCheck[k][r.res.toLowerCase()]++; }
let md = `# QA report: MVP app (P3-02 automated)\n\nApp: app/index.html (${fs.statSync(APP).size} bytes). Script: /workspace/cc-qa/mvp/qa-mvp.mjs. Run: ${new Date().toString()}.\nEnvironments: file:// and local http server. Clock: Playwright page.clock, local time zone PT.\n\n`;
md += `Totals (rows): PASS ${cnt('PASS')}, FAIL ${cnt('FAIL')}, BLOCKED ${cnt('BLOCKED')}.\n\n| Check | Rows pass | Rows fail |\n|---|---|---|\n`;
for (const [k, v] of Object.entries(byCheck)) md += `| ${k} | ${v.pass} | ${v.fail} |\n`;
md += `\n## All rows\n\n| # | Check | Env | Lang | Width | Result | Measured | Screenshot |\n|---|---|---|---|---|---|---|---|\n`;
for (const r of results) md += `| ${r.n} | ${r.name} | ${r.env} | ${r.lang} | ${r.width} | ${r.res} | ${r.measured.replace(/\|/g, '/')} | ${r.shot} |\n`;
md += `\n## Notes\n\n` + notes.map(n => '- ' + n).join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'docs/qa-mvp-01.raw.md'), md);
fs.writeFileSync(path.join('/workspace/cc-qa/mvp', 'results.json'), JSON.stringify({ results, notes, stripRows, boundaryRows }, null, 1));
console.log(`rows PASS ${cnt('PASS')} FAIL ${cnt('FAIL')} BLOCKED ${cnt('BLOCKED')}`);
for (const r of results.filter(x => x.res !== 'PASS')) console.log(`FAIL ${r.n} [${r.env} ${r.lang} ${r.width}] ${r.name} :: ${r.measured}`);
