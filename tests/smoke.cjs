// Endless Horizon automated test suite.
// Run:  node tests/smoke.cjs        (after ./build.sh)
// Exit code 0 = every test passed. Uses Playwright with Chromium.
const { chromium, devices } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const INDEX = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const results = [];
const QUICK = process.argv.includes('--quick');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- local servers: the game, and a fake Supabase REST API ----------
function serveGame(lbUrl) {
  // Point the online leaderboard at the fake database, or switch it off, so tests never touch the real one.
  const LB_RE = /const LB=\{url:'[^']*',key:'[^']*'\};/;
  if (!LB_RE.test(INDEX)) throw new Error('could not find the LB config line in index.html');
  const withLB = INDEX.replace(LB_RE, lbUrl ? `const LB={url:'${lbUrl}',key:'sb_publishable_test'};` : "const LB={url:'',key:''};");
  return listen((req, res) => {
    const u = req.url.split('?')[0];
    if (u === '/' || u === '/index.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(withLB); return; }
    const f = path.join(ROOT, path.normalize(u).replace(/^([/\\])+/, ''));
    if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile()) { res.writeHead(200); res.end(fs.readFileSync(f)); return; }
    res.writeHead(404); res.end();
  });
}
function fakeSupabase() {
  const players = { 'seed-1': 'TurboFalcon', 'seed-2': 'NeonViper' }, scores = [];
  const day = new Date(); const key = day.getFullYear() + '-' + String(day.getMonth() + 1).padStart(2, '0') + '-' + String(day.getDate()).padStart(2, '0');
  scores.push({ player_id: 'seed-1', mode: 'daily', day: key, score: 18000, km: 4.2, car: 'Vela GT', cleared: true });
  const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  scores.push({ player_id: 'seed-2', mode: 'daily', day: ago(1), score: 9000, km: 3.9, car: 'Kestrel R', cleared: true }, { player_id: 'seed-1', mode: 'daily', day: ago(1), score: 15000, km: 2.5, car: 'Vela GT', cleared: false });
  scores.push({ player_id: 'seed-1', mode: 'daily', day: ago(2), score: 7000, km: 3.1, car: 'Vela GT', cleared: true }, { player_id: 'seed-2', mode: 'daily', day: ago(40), score: 99, km: 9, car: 'Vela GT', cleared: true });
  scores.push({ player_id: 'seed-2', mode: 'endless', day: null, score: 30000, km: 6.1, car: 'Kestrel R', diff: 'extreme', cleared: false });
  scores.push({ player_id: 'seed-1', mode: 'endless', day: null, score: 12000, km: 3.0, car: 'Vela GT', diff: 'easy', cleared: false });
  const srv = listen((req, res) => {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, prefer', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Expose-Headers': 'Content-Range' };
    const send = (code, body) => { res.writeHead(code, Object.assign({ 'Content-Type': 'application/json' }, cors)); res.end(body === undefined ? '' : JSON.stringify(body)); };
    if (req.method === 'OPTIONS') return send(204);
    // publishable keys must arrive in the apikey header only (a non-JWT Bearer token is rejected by Supabase)
    if (req.headers.apikey !== 'sb_publishable_test' || req.headers.authorization) return send(401, { message: 'bad key' });
    const u = new URL(req.url, 'http://x');
    if (req.method === 'POST') {
      let b = ''; req.on('data', d => b += d); req.on('end', () => {
        const j = JSON.parse(b || '{}');
        if (u.pathname === '/rest/v1/players') {
          if (players[j.id] || Object.values(players).some(n => n.toLowerCase() === String(j.name).toLowerCase())) return send(409, { code: '23505' });
          players[j.id] = j.name; return send(201);
        }
        if (u.pathname === '/rest/v1/scores') { if (!players[j.player_id]) return send(409, {}); scores.push(j); srv.posted.push(j); return send(201); }
        send(404, {});
      }); return;
    }
    const view = u.pathname.split('/').pop(), best = {};
    if (view === 'daily_best') {
      const dq = u.searchParams.getAll('day'), okDay = day => dq.every(q => q.startsWith('eq.') ? day === q.slice(3) : q.startsWith('gte.') ? day >= q.slice(4) : q.startsWith('lt.') ? day < q.slice(3) : true);
      for (const s of scores) if (s.mode === 'daily' && okDay(s.day)) { const b = best[s.player_id + s.day]; if (!b || s.km > b.km || (s.km === b.km && s.score > b.score)) best[s.player_id + s.day] = s; }
      return send(200, Object.values(best).sort((a, b) => (b.day > a.day) - (b.day < a.day) || b.km - a.km || b.score - a.score).map(s => ({ day: s.day, name: players[s.player_id], km: s.km, score: s.score, car: s.car, cleared: !!s.cleared })));
    }
    if (view === 'endless_best') {
      for (const s of scores) if (s.mode === 'endless') { const b = best[s.player_id]; if (!b || s.score > b.score) best[s.player_id] = s; }
      const gt = +((u.searchParams.get('score') || 'gt.-1').replace('gt.', '')), lim = +(u.searchParams.get('limit') || 1e9);
      const all = Object.values(best).filter(s => s.score > gt).sort((a, b) => b.score - a.score);
      if (req.headers.prefer === 'count=exact') res.setHeader('Content-Range', '0-0/' + all.length);
      return send(200, all.slice(0, lim).map(s => ({ name: players[s.player_id], score: s.score, km: s.km, car: s.car, diff: s.diff })));
    }
    if (view === 'scores') { // filtered scores with embedded driver name, like PostgREST select=...,players(name)
      const mode = (u.searchParams.get('mode') || '').replace('eq.', ''), diff = (u.searchParams.get('diff') || '').replace('eq.', ''), pid = (u.searchParams.get('player_id') || '').replace('eq.', '');
      const rows = scores.filter(s => (!mode || s.mode === mode) && (!diff || s.diff === diff) && (!pid || s.player_id === pid)).sort((a, b) => b.score - a.score);
      return send(200, rows.map(s => ({ score: s.score, km: s.km, car: s.car, diff: s.diff, players: { name: players[s.player_id] } })));
    }
    send(404, {});
  });
  srv.posted = []; srv.scores = scores; srv.players = players; return srv;
}
function listen(handler) { const s = http.createServer(handler); s.listen(0, '127.0.0.1'); return s; }
const urlOf = s => 'http://127.0.0.1:' + s.address().port;

// ---------- helpers ----------
let browser;
async function page(opts = {}, ctx) {
  const c = ctx || await browser.newContext(Object.assign({ viewport: { width: 1280, height: 760 } }, opts));
  const p = await c.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/409|Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text()); });
  return p;
}
const gameURL = (q = '') => 'file://' + ROOT + '/index.html?debug=1' + q;
async function alive(p) {
  const sig = () => p.evaluate(() => { const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4097) h = (h * 31 + d[i]) | 0; return h; });
  const a = await sig(); await sleep(450); const b = await sig();
  // after a crash the scene behind the results panel can settle and stop moving; that is not a freeze
  if (a === b && !(await p.evaluate(() => window.__eh && window.__eh.mode === 'over' && !document.getElementById('over').hidden))) throw new Error('game froze (canvas stopped changing)');
}
const eh = (p, expr) => p.evaluate(expr);
function noErrors(p) { if (p.errs.length) throw new Error(p.errs.slice(0, 3).join(' | ')); }
function ok(cond, msg) { if (!cond) throw new Error(msg); }
async function test(name, fn) {
  const t = Date.now();
  try { await fn(); results.push({ name, pass: true, ms: Date.now() - t }); console.log('PASS', name); }
  catch (e) { results.push({ name, pass: false, ms: Date.now() - t, err: e.message }); console.log('FAIL', name, '\n     ', e.message); }
}
const named = p => p.evaluate(() => { window.__eh.cfg.nameOK = true; window.__eh.cfg.tutSeen = true; });
async function startRace(p) { await named(p); await p.click('#bStart'); await sleep(4300); }
async function quitToMenu(p) { await p.click('#bPause'); await p.click('#bQuit'); await sleep(300); }

// ---------- tests ----------
(async () => {
  browser = await chromium.launch();

  await test('menu loads, shows version, keeps animating', async () => {
    const p = await page(); await p.goto(gameURL()); await sleep(1200);
    await alive(p); ok(/v\d/.test(await p.textContent('#bNews')), 'version label missing');
    ok((await p.textContent('#pName')).length >= 3, 'driver name missing'); noErrors(p); await p.close();
  });

  await test('laptop screens fit without scrolling', async () => {
    for (const [w, h] of [[1280, 720], [1366, 768], [1440, 900]]) {
      const p = await page({ viewport: { width: w, height: h } }); await p.goto(gameURL()); await sleep(900);
      const r = await p.evaluate(() => ({ foot: document.querySelector('.mfoot').getBoundingClientRect().bottom, vh: innerHeight }));
      ok(r.foot <= r.vh, `${w}x${h}: start button is below the screen (${Math.round(r.foot)} > ${r.vh})`); noErrors(p); await p.close();
    }
  });

  await test('cameras, switching, restart and quit never freeze', async () => {
    const p = await page(); await p.goto(gameURL()); await sleep(800); await named(p);
    for (const v of ['0', '1', '2']) {
      await p.click(`.segc[data-o=view] button[data-v="${v}"]`); await p.click('#bStart'); await sleep(600); await alive(p);
      await p.click('#bCam'); await sleep(300); await alive(p); await p.click('#bCam'); await sleep(300); await alive(p);
      await p.click('#bPause'); await p.click('#bRestart'); await sleep(600); await alive(p);
      await quitToMenu(p); await alive(p);
    }
    noErrors(p); await p.close();
  });

  for (const diff of QUICK ? ['normal'] : ['easy', 'normal', 'extreme']) {
    await test(`self-driving run on ${diff}`, async () => {
      const p = await page(); await p.goto(gameURL('&autopilot=1')); await sleep(800);
      await p.click(`.segc[data-o=diff] button[data-v="${diff}"]`); await startRace(p);
      for (let i = 0; i < (QUICK ? 4 : 10); i++) { await sleep(2500); await alive(p); }
      const st = await eh(p, () => ({ km: (window.__eh.S.pos - 3000) * .005 / 1000, mode: window.__eh.mode, hp: window.__eh.S.hp }));
      ok(st.km > 0.3, 'car barely moved: ' + st.km.toFixed(2) + ' km'); noErrors(p); await p.close();
    });
  }

  await test('daily challenge starts and tracks progress', async () => {
    const p = await page(); await p.goto(gameURL('&autopilot=1')); await sleep(800);
    await p.click('#bDaily'); await sleep(400);
    ok(await p.isVisible('#nameGate'), 'daily started without asking for a driver name');
    await p.fill('#gateIn', 'x'); await p.click('#gateGo'); await sleep(300);
    ok(await p.isVisible('#nameGate') && /3 to 16/.test(await p.textContent('#gateMsg')), 'bad name accepted');
    await p.press('#gateIn', 'Escape'); await sleep(200);
    ok(await p.isHidden('#nameGate') && await p.isVisible('#menu'), 'Escape did not close the name screen');
    await p.click('#bDaily'); await sleep(400);
    await p.fill('#gateIn', 'Gate Tester'); await p.click('#gateGo'); await sleep(8000); await alive(p);
    ok((await p.textContent('#pName')) === 'Gate Tester', 'gate name not saved');
    ok(await eh(p, () => window.__eh.S.daily), 'not in daily mode');
    ok(/Daily: \d/.test(await p.textContent('#dailyHud')), 'daily progress not shown'); noErrors(p); await p.close();
  });

  await test('every car can race', async () => {
    const p = await page(); await p.goto(gameURL('&autopilot=1')); await p.evaluate(() => localStorage.setItem('eh_best', '999999')); await p.reload(); await sleep(800);
    const n = await eh(p, () => window.__eh.CARS.length);
    for (let i = 0; i < n; i++) {
      await p.evaluate(i => { window.__eh.cfg.car = i; window.__eh.cfg.nameOK = true; window.__eh.cfg.tutSeen = true; }, i); await p.click('#bStart'); await sleep(QUICK ? 900 : 1600); await alive(p); await quitToMenu(p);
    }
    noErrors(p); await p.close();
  });

  await test('tutorial: play, step through, skip and finish', async () => {
    const p = await page(); await p.goto(gameURL()); await sleep(800);
    await p.evaluate(() => { window.__eh.cfg.nameOK = true; });
    await p.click('#bStart'); await sleep(300); ok(await p.isVisible('#tutAsk'), 'tutorial not offered');
    await p.keyboard.press('Escape'); await sleep(200); ok(await p.isHidden('#tutAsk') && await p.isVisible('#menu'), 'Escape did not close the tutorial question');
    await p.click('#bStart'); await sleep(300); ok(await p.isVisible('#tutAsk'), 'tutorial not offered again after Escape');
    await p.click('#tutYes'); await sleep(4500); await alive(p);
    ok(await eh(p, () => window.__eh.mode === 'play' && window.__eh.TUT && window.__eh.TUT.i === 0), 'tutorial did not start');
    ok(/steer/i.test(await p.textContent('#coach')), 'coach text missing');
    ok(await p.isHidden('#time'), 'race clock shown during the tutorial');
    await p.keyboard.down('ArrowLeft'); await sleep(600); await p.keyboard.up('ArrowLeft'); await p.keyboard.down('ArrowRight'); await sleep(600); await p.keyboard.up('ArrowRight'); await sleep(900);
    ok(await eh(p, () => window.__eh.TUT.i === 1), 'steering step did not complete');
    await p.keyboard.down('ArrowDown'); await sleep(2500); await p.keyboard.up('ArrowDown'); await sleep(900); // brake to a near stop: nitro must still work next
    ok(await eh(p, () => window.__eh.TUT.i === 2), 'brake step did not complete');
    await p.keyboard.down('Space'); await sleep(1200); await p.keyboard.up('Space'); await sleep(900);
    ok(await eh(p, () => window.__eh.TUT.i === 3), 'nitro step did not complete');
    ok(await eh(p, () => window.__eh.S.time >= 29), 'tutorial clock is counting down');
    await p.evaluate(() => window.__eh.tutStep(6)); await sleep(6000);
    ok(await p.isVisible('#tutEnd') && await eh(p, () => window.__eh.mode === 'demo'), 'tutorial did not finish');
    await p.click('#tutRace'); await sleep(800); ok(await eh(p, () => window.__eh.mode === 'play' && !window.__eh.TUT), 'race after tutorial did not start'); ok(await p.isVisible('#time'), 'race clock hidden in a normal race');
    await quitToMenu(p); await p.click('#bStart'); await sleep(300); ok(await p.isHidden('#tutAsk'), 'tutorial offered again after it was played');
    await quitToMenu(p);
    // replay from How to play, then skip from the coach box
    await p.click('.tabs button[data-t=tHelp]'); await p.click('#bTut'); await sleep(1000);
    ok(await eh(p, () => !!window.__eh.TUT), 'replay from How to play failed');
    await p.click('#coachSkip'); await sleep(500); ok(await eh(p, () => window.__eh.mode === 'demo' && !window.__eh.TUT) && await p.isHidden('#coach'), 'skip did not leave the tutorial');
    noErrors(p); await p.close();
  });

  await test('daily rules: new rules, spec car and bonus goal all run', async () => {
    const p = await page(); await p.goto(gameURL('&autopilot=1')); await sleep(800); await named(p);
    const n = await eh(p, () => window.__eh.dayInfo().n);
    ok(n < 20807 || (await eh(p, () => window.__eh.dayInfo().bonus)), 'dailies from 20 Dec have no bonus goal');
    for (const mods of [['fog', 'moon'], ['gold', 'tank'], ['storm', 'monsoon'], ['nobrake', 'surge']]) {
      await p.evaluate(m => window.__eh.startRace({ daily: true, seed: 77, region: 2, mods: m, km: 3, key: 'test', n: 1, car: 20, bonus: ['coins', 3, 'Collect 3 coins'] }), mods);
      await sleep(7000); await alive(p);
      const st = await eh(p, () => ({ car: window.__eh.S && window.__eh.mode, hud: document.getElementById('dailyHud').textContent }));
      ok(/Bonus/.test(st.hud), mods.join('+') + ': bonus goal not shown: ' + st.hud);
      ok(await eh(p, () => window.__eh.CARS[20] && document.getElementById('hud') && true), 'spec car missing');
      await quitToMenu(p);
    }
    noErrors(p); await p.close();
  });

  await test('fps counter and frame cap', async () => {
    const p = await page(); await p.goto(gameURL()); await sleep(600);
    await p.click('.segc[data-o=fpsc] button[data-v=on]'); await p.click('.segc[data-o=cap] button[data-v="30"]'); await sleep(1500);
    const txt = await p.textContent('#fpsc'); const v = +(txt.match(/(\d+) FPS/) || [])[1];
    ok(await p.isVisible('#fpsc') && v > 0 && v <= 33, 'fps counter wrong with a 30 cap: ' + txt);
    await p.click('.segc[data-o=cap] button[data-v=max]'); await p.click('.segc[data-o=fpsc] button[data-v=off]'); await sleep(800);
    ok(await p.isHidden('#fpsc'), 'fps counter did not hide'); await alive(p); noErrors(p); await p.close();
  });

  await test('every power-up works', async () => {
    const p = await page(); await p.goto(gameURL('&autopilot=1')); await sleep(800); await startRace(p);
    const timed = { shield: 'shield', magnet: 'magnet', x2: 'x2', ghost: 'ghost', freeze: 'freeze', turbo: 'turbo' };
    for (const t of ['nitro', 'shield', 'magnet', 'x2', 'repair', 'time', 'ghost', 'freeze', 'emp', 'turbo']) {
      await p.evaluate(t => window.__eh.give(t), t); await sleep(150);
      if (timed[t]) ok(await p.evaluate(k => window.__eh.S[k] > 0, timed[t]), t + ' did not start');
      await sleep(400); await alive(p);
    }
    const hp0 = await eh(p, () => window.__eh.S.hp); await sleep(2500); const hp1 = await eh(p, () => window.__eh.S.hp);
    ok(hp1 >= hp0, 'took damage during Turbo Rush'); noErrors(p); await p.close();
  });

  await test('game over, rank, share text and leaderboard', async () => {
    const p = await page(); await p.goto(gameURL('&autopilot=1')); await sleep(800); await startRace(p); await sleep(3000);
    await p.evaluate(() => window.__eh.gameOver()); await sleep(1500);
    ok(!(await p.isHidden('#over')), 'game over screen not shown');
    ok(/#\d+ on your leaderboard/.test(await p.textContent('#oRank')), 'rank missing');
    await p.click('#bShare'); await sleep(300);
    const shared = (await p.textContent('#bShare')) + ' ' + (await p.inputValue('#shareBox'));
    ok(/Copied|beat me|Copy/.test(shared), 'share did nothing');
    await p.click('#bMenu'); await sleep(300); await p.click('.tabs button[data-t=tRec]'); await sleep(300);
    ok((await p.$$('#lbDailyList li')).length > 0, 'daily board empty');
    await p.click('.lbtabs button[data-lb=me]'); await sleep(200);
    ok((await p.$$('#runs tr')).length >= 1, 'my runs table empty'); noErrors(p); await p.close();
  });

  await test('phone layout: no sideways scroll, touch controls shown', async () => {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const p = await page({}, ctx);
    await p.goto(gameURL()); await sleep(900);
    const w = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
    ok(w.sw <= w.iw + 1, 'page wider than the phone screen');
    await p.tap('#bStart'); await sleep(400); ok(await p.isVisible('#nameGate'), 'race started without a driver name');
    await p.tap('#gateRand'); await p.tap('#gateGo'); await sleep(400);
    ok(await p.isVisible('#tutAsk'), 'new player was not offered the tutorial'); await p.tap('#tutNo'); await sleep(1500); ok(!(await p.isHidden('#touch')), 'touch controls hidden'); await alive(p);
    ok(await eh(p, () => window.__eh.cfg.nameOK && window.__eh.mode === 'play'), 'race did not start after picking a name');
    noErrors(p); await ctx.close();
  });

  // Multiplayer uses BroadcastChannel in local test mode (?mp=local), which needs an http origin.
  const game = serveGame(); await sleep(200); const base = urlOf(game) + '/index.html?debug=1&mp=local&autopilot=1';

  await test('private room: create, join, race, results', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 680 } });
    const A = await page({}, ctx), B = await page({}, ctx);
    await A.goto(base); await B.goto(base); await sleep(900);
    for (const P of [A, B]) await P.evaluate(() => { window.__eh.cfg.nameOK = true; });
    await A.click('.tabs button[data-t=tMP]'); await A.click('#bHost'); await sleep(400);
    const code = ((await A.textContent('#mpStatus')).match(/Room code: (\w{5})/) || [])[1]; ok(code, 'no room code');
    await B.click('.tabs button[data-t=tMP]'); await B.fill('#mpCode', code); await B.click('#bJoin'); await sleep(1000);
    ok((await A.$$('#mpList li')).length === 2, 'host does not see the guest');
    await A.click('.segc[data-o=mpmode] button[data-v="sprint"]'); await A.click('.segc[data-o=mpdist] button[data-v="2"]'); await sleep(400);
    ok(/Sprint to 2 km/.test(await B.textContent('#mpInfo')), 'guest does not see the host settings');
    await B.click('#mpChat button'); await sleep(300); ok(/GG/.test(await A.textContent('#feed') + await A.textContent('#mpStatus')), 'quick chat not received');
    await A.click('#bMPStart'); await sleep(7000);
    ok(await eh(B, () => window.__eh.MP.active), 'guest did not start');
    ok(/2\. /.test(await A.textContent('#mpHud')) && /\(you\)/.test(await A.textContent('#mpHud')), 'live standings missing');
    ok(/Sprint: .* \/ 2 km/.test(await A.textContent('#dailyHud')), 'sprint progress missing');
    // B crosses the 2 km line first (jump it near the line), then A wrecks
    // both players are tabs in one window and browsers pause background tabs, so bring each to the front when it acts
    await B.bringToFront(); await B.evaluate(() => { const S = window.__eh.S; S.pos = 3000 + (1.99 * 1000 / 0.005); }); await sleep(1500);
    ok((await B.textContent('#oTitle')) === 'Finished!', 'guest did not finish the sprint');
    await A.bringToFront(); await A.evaluate(() => window.__eh.gameOver()); await sleep(1800);
    const res = await A.$$eval('#mpRes li', l => l.map(x => x.textContent));
    ok(res.length === 2 && /^1\. .*\d:\d\d\.\d/.test(res[0]) && /did not finish/.test(res[1]), 'sprint results wrong: ' + res.join(' / '));
    ok((await A.textContent('#bAgain')) === 'Rematch', 'host has no Rematch button');
    await A.click('#bAgain'); await sleep(1500);
    ok(await eh(A, () => window.__eh.mode === 'play') && await eh(B, () => window.__eh.mode === 'play'), 'rematch did not start for both');
    noErrors(A); noErrors(B); await ctx.close();
  });

  await test('quick match pairs two players and starts', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 680 } });
    const A = await page({}, ctx), B = await page({}, ctx);
    await A.goto(base); await B.goto(base); await sleep(900);
    await A.click('.tabs button[data-t=tMP]'); await A.click('#bQuick'); await sleep(300);
    ok(await A.isVisible('#nameGate'), 'quick match started without a driver name'); await A.click('#gateGo'); await sleep(300);
    for (const P of [A, B]) await P.evaluate(() => { window.__eh.cfg.nameOK = true; }); await sleep(1500);
    ok(await eh(A, () => window.__eh.MP.host && window.__eh.MP.quick), 'first player did not open a quick match');
    await B.click('.tabs button[data-t=tMP]'); await B.click('#bQuick'); await sleep(1500);
    ok(await eh(B, () => !!window.__eh.MP.code && !window.__eh.MP.host), 'second player was not matched');
    await sleep(13500);
    ok(await eh(A, () => window.__eh.MP.active) && await eh(B, () => window.__eh.MP.active), 'quick match race did not start');
    noErrors(A); noErrors(B); await ctx.close();
  });
  game.close();

  await test('online leaderboard: unique names, submit, boards', async () => {
    const sb = fakeSupabase(); await sleep(150); const g = serveGame(urlOf(sb)); await sleep(150);
    const p = await page(); await p.goto(urlOf(g) + '/index.html?debug=1&autopilot=1'); await sleep(1200);
    await p.click('#bEditName'); await p.fill('#nameIn', 'turbofalcon'); await p.press('#nameIn', 'Enter'); await sleep(400);
    ok(/taken/.test(await p.textContent('#nameMsg')), 'taken name was accepted');
    await p.fill('#nameIn', 'Tester One'); await p.press('#nameIn', 'Enter'); await sleep(400);
    ok((await p.textContent('#pName')) === 'Tester One', 'name not saved');
    await p.click('#bDaily'); await sleep(6000); await p.evaluate(() => window.__eh.gameOver()); await sleep(1500);
    ok(sb.posted.length === 1 && sb.posted[0].mode === 'daily', 'daily score not submitted');
    await p.click('#bMenu'); await sleep(300); await p.click('.tabs button[data-t=tRec]'); await sleep(700);
    const rows = await p.$$eval('#lbDailyList li', l => l.map(x => x.textContent));
    ok(rows.some(r => /Tester One/.test(r)) && rows.some(r => /TurboFalcon/.test(r)), 'daily board missing players: ' + rows.join(' / '));
    const past = await p.$$eval('#lbPastList li', l => l.map(x => x.textContent));
    ok(past.length === 2 && /NeonViper.*3\.90 km.*beat 1 driver/.test(past[0]) && /TurboFalcon.*3\.10 km/.test(past[1]), 'past winners wrong: ' + past.join(' / '));
    await p.click('.tabs button[data-t=tRace]'); await sleep(600); ok(/yesterday's winner NeonViper/.test(await p.textContent('#dStat')), 'yesterday winner missing on daily card');
    await p.click('.tabs button[data-t=tRec]'); await sleep(500);
    await p.click('.lbtabs button[data-lb=top]'); await sleep(500);
    const all = await p.$$eval('#lbTopList li', l => l.map(x => x.textContent));
    ok(all.some(r => /NeonViper.*Extreme/.test(r)), 'top board missing name or difficulty: ' + all.join(' / '));
    for (let i = 0; i < 55; i++) { sb.players['bot-' + i] = 'Bot' + i; sb.scores.push({ player_id: 'bot-' + i, mode: 'endless', score: 50000 + i, km: 9, car: 'Vela GT', diff: 'normal' }); }
    const pid = await eh(p, () => window.__eh.cfg.pid); sb.scores.push({ player_id: pid, mode: 'endless', score: 1000, km: 1, car: 'Vela GT', diff: 'easy' });
    await p.click('#lbRefresh'); await sleep(800);
    const pinned = await p.$$eval('#lbTopList li', l => l.map(x => x.textContent)), pnote = await p.textContent('#lbTopNote');
    ok(pinned.length === 52 && /Tester One/.test(pinned[51]) && /#58/.test(pnote), 'own rank not pinned: ' + pinned.slice(-2).join(' / ') + ' | ' + pnote);
    await p.click('#lbRange button[data-r=week]'); await sleep(500); ok((await p.$$('#lbTopList li')).length > 0, 'this week board empty');
    await p.click('#lbRange button[data-r=all]'); await sleep(300);
    await p.click('#lbDiffs button[data-d=easy]'); await sleep(500);
    const easy = await p.$$eval('#lbTopList li', l => l.map(x => x.textContent));
    ok(easy.length === 2 && /TurboFalcon.*Easy/.test(easy[0]), 'easy filter wrong: ' + easy.join(' / '));
    await p.click('.tabs button[data-t=tRace]'); await sleep(500);
    ok((await p.$$eval('#miniList li', l => l.map(x => x.textContent))).some(r => /NeonViper/.test(r)), 'mini high-score board beside the daily is empty');
    noErrors(p); await p.close(); g.close(); sb.close();
  });

  await browser.close();
  const failed = results.filter(r => !r.pass);
  const summary = `${results.length - failed.length}/${results.length} tests passed`;
  console.log('\n' + summary);
  fs.writeFileSync(path.join(__dirname, 'last-run.json'), JSON.stringify({ when: new Date().toISOString(), summary, results }, null, 2));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
