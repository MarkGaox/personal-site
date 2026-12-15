// Browser checks for the 《从预测到行动》 article and its English edition (labs, boundaries, player timeline, a11y basics).
// The page language is read from the article root, and text needles switch with tx(zh, en); numbers are shared.
// Needs Playwright (not a site dependency) and a running build:
//   npx astro build && npx astro preview --port 4321 &
//   node scripts/e2e-action-models.cjs [http://localhost:4321/blog/from-prediction-to-action/]
//   node scripts/e2e-action-models.cjs http://localhost:4321/blog/from-prediction-to-action-en/
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:4321/blog/from-prediction-to-action/';

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); };
const has = (txt, s) => txt.includes(s);
let isEn = false;
const tx = (zh, en) => (isEn ? en : zh);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL, { waitUntil: 'networkidle' });
  isEn = (await page.locator('.kb.am').getAttribute('lang')) === 'en';
  console.log(`page language: ${isEn ? 'en' : 'zh'}`);
  const out = (id) => page.locator(`#${id} .lab-panel`).first().innerText();
  const click = (sel) => page.locator(sel).first().click();
  const slide = (sel, v) => page.locator(sel).first().evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, v);

  // ---------- structure ----------
  for (const id of ['s1', 's2', 's3', 's4', 's5', 's6', 'c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08', 'c09'])
    ok(`section #${id} exists`, await page.locator('#' + id).count() === 1);
  const rungs = await page.locator('.rung').allInnerTexts();
  ok('five Rungs labelled', [1, 2, 3, 4, 5].every((n) => rungs.some((r) => r.includes(`Rung ${n}`))));
  for (let i = 1; i <= 18; i++) ok(`source S${String(i).padStart(2, '0')} listed with a link`, await page.locator(`#S${String(i).padStart(2, '0')} a`).count() >= 1);
  ok('10 animations', await page.locator('figure.anim[data-anim]').count() === 10);
  ok('10 quizzes', await page.locator('.quiz').count() === 10);
  for (let i = 0; i <= 9; i++) {
    const n = await page.locator(`#A0${i} svg.stage *`).count();
    ok(`A0${i} draws real SVG content`, n > 30, `${n} nodes`);
  }

  await click('#s1 a.term');
  ok('glossary opens from a term link', await page.locator('#g-vlm').isVisible());
  await click('#g-vlm .term-back');
  ok('glossary returns focus to the link', await page.locator('#s1 a.term').evaluate(el => el === document.activeElement));
  await click('#s2 summary');

  // ---------- concept map ----------
  const edges = await page.$$eval('#cmap .cm-edge', (es) => es.map((e) => `${e.dataset.from}>${e.dataset.to}:${e.dataset.kind}`));
  const wantPre = ['C01>C02', 'C01>C03', 'C03>C04', 'C01>C05', 'C03>C05', 'C05>C06', 'C01>C07', 'C02>C08', 'C04>C08', 'C05>C08', 'C01>C09', 'C04>C09'];
  ok('12 prerequisite edges exactly', wantPre.every((e) => edges.includes(e + ':pre')) && edges.filter((e) => e.endsWith(':pre')).length === 12);
  ok('C06→C07 is comparison, C08→C09 optional', edges.includes('C06>C07:cmp') && edges.includes('C08>C09:opt'));
  await page.locator('#cmap .cm-node[data-id="C08"]').focus();
  await page.keyboard.press('Enter');
  const cm = await page.locator('#cmap .cmap-panel').innerText();
  ok('keyboard: Enter on C08 shows its prerequisites', has(cm, 'C02') && has(cm, 'C04') && has(cm, 'C05') && !(isEn ? /Prerequisites[^\n]*C07/ : /必要前置[^\n]*C07/).test(cm));
  await page.locator('#cmap .cmap-go').click();
  ok('jump link goes to #c08', (await page.evaluate(() => location.hash)) === '#c08');

  // ---------- I01 ----------
  let t = await out('I01');
  ok('I01 default ŷ=1, L=4', has(t, tx('预测 ŷ\n1', 'Prediction ŷ\n1')) && has(t, tx('损失 L\n4', 'Loss L\n4')));
  await click('#I01 .i01-step');
  t = await out('I01');
  ok('I01 one step 1→2, loss 4→1', has(t, tx('2（由 1 更新而来）', '2 (updated from 1)')) && has(t, tx('1（更新前 4）', '1 (before: 4)')));
  await click('#I01 .i01-src button[data-v="self"]');
  const t2 = await out('I01');
  ok('I01 source switch keeps numbers', has(t2, tx('2（由 1 更新而来）', '2 (updated from 1)')) && has(t2, tx('自监督', 'self-supervised')));
  await click('#I01 .i01-task button[data-v="cls"]');
  t = await out('I01');
  ok('I01 classification default p=0.8, L=0.22314355', has(t, '0.8') && has(t, '0.22314355'), t.split('\n').slice(0, 6).join(' | '));
  ok('I01 mode badge shows exploring', has(await page.locator('#I01 .lab-mode').innerText(), tx('探索中', 'Exploring')));
  await click('#I01 .i01-reset');
  ok('I01 reset restores default badge', (await page.locator('#I01 .lab-mode').innerText()) === tx('当前为默认值', 'Default values'));

  // ---------- I02 ----------
  t = await out('I02');
  ok('I02 φ=0 output 2.68941421', has(t, '2.68941421'));
  await click('#I02 .i02-preset button[data-v="q"]');
  ok('I02 φ=π/4 output 5', (isEn ? /Output\n10·w2 = 5\b/ : /输出\n10·w2 = 5\b/).test(await out('I02')));
  await click('#I02 .i02-preset button[data-v="0"]');
  await page.locator('#I02 .i02-mask').check();
  t = await out('I02');
  ok('I02 mask second → weights [1,0], output 0', has(t, '[1, 0]') && /10·w2 = 0[：:]/.test(t));
  await click('#I02 .i02-src button[data-v="cross"]');
  ok('I02 cross switch keeps the numbers', /10·w2 = 0[：:]/.test(await out('I02')));
  await click('#I02 .i02-reset');

  // ---------- I03 ----------
  t = await out('I03');
  ok('I03 default a*=0, L=4, hits section', has(t, 'a* = 2 − 4p = 0') && has(t, '= 4') && has(t, tx('落在障碍截面内', 'inside the box slice')));
  await click('#I03 .i03-preset button[data-v="0.75"]');
  t = await out('I03');
  ok('I03 p=0.75 → a*=−1, L=3, not in section', has(t, '= −1') && has(t, 'L(a*) = 3') && has(t, tx('不在障碍截面内', 'outside the box slice')));
  await click('#I03 .i03-reset');

  // ---------- I04 ----------
  t = await out('I04');
  ok('I04 default Euler (0.85355339, 0.35355339)', has(t, '0.85355339') && has(t, '0.35355339'));
  ok('I04 default exact (0.63661977, 0.63661977)', has(t, '0.63661977'));
  await click('#I04 .i04-preset button[data-v="w0"]');
  t = await out('I04');
  ok('I04 ω=0 straight line, zero error', has(t, '(1, 0)') && has(t, 'ω=0') && (isEn ? /End-point error\n0 m/ : /端点误差\n0 m/).test(t));
  await click('#I04 .i04-reset');
  await click('#I04 .i04-preset button[data-v="v0"]');
  t = await out('I04');
  ok('I04 v=0 rotates in place', has(t, '(0, 0)') && has(t, tx('原地转动', 'turns on the spot')));
  await click('#I04 .i04-reset');
  await click('#I04 .i04-play');
  await page.waitForTimeout(1200);
  const mid = await page.locator('#I04 .i04-viz').innerHTML();
  const mTime = mid.match((isEn ? /physical time t = ([\d.]+) s/ : /物理时间 t = ([\d.]+) s/));
  ok('I04 playback shows physical time separately from playhead', mTime && +mTime[1] > 0 && +mTime[1] < 1 && (isEn ? /playback \d+%/ : /播放进度 \d+%/).test(mid), mTime && mTime[1]);
  await page.waitForTimeout(2600);

  // ---------- I05 ----------
  t = await out('I05');
  ok('I05 default z=−1, N=8 → −2.080879402', has(t, '−2.080879402'));
  ok('I05 256 reference −2.232533839 labelled as reference', has(t, '−2.232533839') && has(t, tx('不是精确真解', 'not the exact solution')));
  const svgTxt = await page.locator('#I05 .i05-viz').innerHTML();
  ok('I05 all step counts listed: 0, −1.928886, −2.197361', has(svgTxt, '>0<') && has(svgTxt, '−1.928886') && has(svgTxt, '−2.197361'));
  await click('#I05 .i05-n button[data-v="1"]');
  t = await out('I05');
  ok('I05 N=1 → 0, not a distilled model', (isEn ? /N=1 end\n0\b/ : /N=1 终点\n0\b/).test(t) && has(t, tx('不是一步蒸馏', 'not what a one-step distilled model')));
  await click('#I05 .i05-z button[data-v="0"]');
  await click('#I05 .i05-n button[data-v="32"]');
  t = await out('I05');
  ok('I05 z=0 stays 0 (symmetric case)', (isEn ? /N=32 end\n0\b/ : /N=32 终点\n0\b/).test(t) && has(t, tx('对称特例', 'symmetric special case')));
  await click('#I05 .i05-mode button[data-v="train"]');
  t = await out('I05');
  ok('I05 training τ=0.5 → x=0.5, u=3', has(t, '= 0.5') && has(t, 'u = a − z = 3'));
  await click('#I05 .i05-reset');

  // ---------- I06 ----------
  t = await out('I06');
  for (const v of ['0.595108067', '1.272965676', '1.581212771', '0.633434562']) ok(`I06 table shows ${v}`, has(t, v));
  ok('I06 negative term kept', has(t, '−0.064378') && has(t, tx('未裁剪', 'not clipped')));
  ok('I06 only A/B: Forward→qA, Reverse→qB', has(t, tx('Forward 选 qA', 'Forward picks qA')) && has(t, tx('Reverse 选 qB', 'Reverse picks qB')));
  await click('#I06 .i06-allow button[data-v="ABC"]');
  await click('#I06 .i06-q button[data-v="C"]');
  t = await out('I06');
  ok('I06 p=q gives 0 and both pick qC', /= 0 nats/.test(t) && has(t, tx('都选 qC', 'both directions pick qC')));
  await click('#I06 .i06-reset');

  // ---------- I07 ----------
  t = await out('I07');
  ok('I07 default A=[−1,−1,1,1]', has(t, '[−1, −1, 1, 1]'));
  await slide('#I07 .i07-rho', '1.5');
  ok('I07 A=1, ρ=1.5 → 1.2', /s = min\(…\) = 1\.2/.test(await out('I07')));
  await click('#I07 .i07-preset button[data-v="neg"]');
  ok('I07 A=−1, ρ=1.5 → −1.5 (not clipped)', /s = min\(…\) = −1\.5/.test(await out('I07')));
  await click('#I07 .i07-preset button[data-v="same"]');
  t = await out('I07');
  ok('I07 identical rewards → A all 0, no relative signal', has(t, '[0, 0, 0, 0]') && has(t, tx('没有相对优势信号', 'no relative signal')));
  ok('I07 never shows a fake success rate', !(await page.locator('#I07').innerText()).match((isEn ? /success rate\s*\d/i : /成功率\s*\d/)));
  await click('#I07 .i07-reset');

  // ---------- I08 ----------
  const order = await page.locator('#s4 .kb-sub').evaluateAll(nodes => nodes.map(n => n.id).join(','));
  ok('follow the action model before the optional topics', order === 'c01,c03,c04,c02,c05,c08,c06,c07,c09');
  const result = () => page.locator('#I08 .chunk-result').innerText();
  ok('I08 upper route', has(await result(), '1.571 rad/s'));
  await slide('#I08 .chunk-step', '2');
  ok('I08 partial draft, no commands yet', has(await result(), '(0,0)') && has(await page.locator('#I08 tbody').innerText(), '−0.079'));
  await page.selectOption('#I08 .chunk-count', '1');
  ok('one update cancels all turn noise', has(await result(), tx('经过箱子', 'hits the box')));
  await page.selectOption('#I08 .chunk-count', '4');
  await page.selectOption('#I08 .chunk-noise', '-1');
  ok('reversing noise changes the route', has(await result(), '−1.571 rad/s'));
  await page.selectOption('#I08 .chunk-noise', '0');
  ok('balanced draft stays on the centre line', has(await result(), '0 rad/s'));
  await click('#c08 details:has(#cache-lab) summary');
  t = await out('cache-lab');
  ok('I08 default 32 vs 14', has(t, '= 32') && has(t, '= 14'));
  await click('#cache-lab .i08-n button[data-v="1"]');
  t = await out('cache-lab');
  ok('I08 N=1 → 8 vs 8', has(t, '= 8') && /6 \+ 1×2 = 8/.test(t));
  await click('#cache-lab .i08-n button[data-v="4"]');
  await page.locator('#cache-lab .i08-leak').check();
  t = await out('cache-lab');
  ok('I08 prefix reads action → cache not applicable, 32/32', has(t, tx('不适用', 'Does not apply')) && has(t, tx('计数回到 32', 'goes back to 32')));
  await page.locator('#cache-lab .i08-leak').uncheck();
  await click('#cache-lab .i08-obs');
  ok('I08 new observation invalidates cache', has(await out('cache-lab'), tx('失效', 'Invalid')));
  await click('#cache-lab .i08-rebuild');
  ok('I08 rebuild restores valid cache', has(await out('cache-lab'), tx('重建完成', 'Rebuilt')));
  await click('#cache-lab .i08-reset');

  // ---------- I09 ----------
  t = await out('I09');
  ok('I09 A full right×2 hits at step 2', has(t, tx('第 2 步', 'at step 2')));
  await click('#I09 .i09-scene button[data-v="B"]');
  ok('I09 B full right×2 no hit', has(await out('I09'), tx('都 > 0.25', 'is > 0.25')));
  await click('#I09 .i09-rep button[data-v="pos"]');
  t = await out('I09');
  ok('I09 position rep: position computed, collision unknown', has(t, '(2, 0)') && has(t, tx('信息不足', 'Not enough information')));
  ok('I09 truth hidden until revealed', has(await page.locator('#I09 .i09-viz').innerHTML(), tx('已遮住', 'hidden')));
  await page.locator('#I09 .i09-reveal').check();
  const v9 = await page.locator('#I09 .i09-viz').innerHTML();
  ok('I09 reveal shows truth separately; predictor still unknown', has(v9, tx('真实结果', 'Real outcome')) && has(await out('I09'), tx('信息不足', 'Not enough information')));
  ok('I09 element counts 4/2 and 12,288', has(t, '12,288'));
  await click('#I09 .i09-reset');

  // ---------- quizzes ----------
  const quizzes = page.locator('.quiz');
  for (let i = 0; i < 10; i++) {
    const q = quizzes.nth(i);
    await q.locator('.quiz-opts button:not([data-correct])').first().click();
    const fb = await q.locator('.quiz-fb').innerText();
    const retryVisible = await q.locator('.quiz-retry').isVisible();
    await q.locator('.quiz-retry').click();
    await q.locator('.quiz-opts button[data-correct]').click();
    const fb2 = await q.locator('.quiz-fb').innerText();
    ok(`quiz ${i + 1} wrong → reason + retry; right → answer`, has(fb, tx('还差一点', 'Not quite')) && retryVisible && has(fb2, tx('答对了', 'Correct')));
  }
  await page.locator('#final input[value="C01"]').check();
  for (const c of ['C02', 'C03', 'C04', 'C05', 'C08']) await page.locator(`#final input[value="${c}"]`).check();
  await click('#final .final-go');
  ok('closing exercise accepts the minimal set', has(await page.locator('#final .final-out').innerText(), tx('正好是最小集合', 'Exactly the minimal set')));

  ok('no console errors (labs)', errors.length === 0, errors.join(' | '));

  // ---------- player timeline (fresh page, so nothing has autoplayed yet) ----------
  await page.goto(URL, { waitUntil: 'networkidle' });
  const P = (id, fn) => page.evaluate(([id, fn]) => { const p = window.__kb.players.find((x) => x.fig.id === id); return new Function('p', fn)(p); }, [id, fn]);
  await page.locator('#A02').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  ok('A02 autoplays when it enters the viewport', await P('A02', 'return p.playing'));
  await page.locator('#A02 .ac-play').click();
  const tPaused = await P('A02', 'return p.t');
  await page.waitForTimeout(500);
  ok('pause holds the frame', Math.abs((await P('A02', 'return p.t')) - tPaused) < 1e-9);
  // scrub to 80% = 12.8 s: mask has started applying, weights move toward [1,0]
  await page.locator('#A02 .ac-range input').evaluate((el) => { el.value = 12.8; el.dispatchEvent(new Event('input', { bubbles: true })); });
  const f80 = await page.locator('#A02 svg').innerHTML();
  ok('scrub to 80% renders that state (mask on)', has(f80, '−∞') || has(f80, 'mask'), '');
  await page.locator('#A02 .ac-range input').evaluate((el) => { el.value = 16; el.dispatchEvent(new Event('input', { bubbles: true })); });
  const outEnd = await page.locator('#A02 svg .lbl-xl').textContent();
  ok('scrub to end: masked output is exactly 0', outEnd.trim() === '0', outEnd);
  await page.locator('#A02 .ac-range input').evaluate((el) => { el.value = 8; el.dispatchEvent(new Event('input', { bubbles: true })); });
  const outMid = await page.locator('#A02 svg .lbl-xl').textContent();
  await page.locator('#A02 .ac-range input').evaluate((el) => { el.value = 12; el.dispatchEvent(new Event('input', { bubbles: true })); });
  ok('at 12 s (before mask) output is 2.6894', (await page.locator('#A02 svg .lbl-xl').textContent()).trim() === '2.6894', outMid);
  // speed
  await page.locator('#A02 .ac-speed select').selectOption('2');
  await page.locator('#A02 .ac-replay').click();
  await page.waitForTimeout(1000);
  const t2x = await P('A02', 'return p.t');
  ok('2× speed advances ≈2 s per second', t2x > 1.4 && t2x < 2.6, t2x.toFixed(2));
  await page.locator('#A02 .ac-speed select').selectOption('0.5');
  const a0 = await P('A02', 'return p.t'); await page.waitForTimeout(1000); const a1 = await P('A02', 'return p.t');
  ok('0.5× speed advances ≈0.5 s per second', a1 - a0 > 0.3 && a1 - a0 < 0.75, (a1 - a0).toFixed(2));
  // leave viewport → pause; come back → resume (it was playing, not user-paused)
  await page.locator('#s6').scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
  ok('leaving the viewport pauses', !(await P('A02', 'return p.playing')));
  await page.locator('#A02').scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
  ok('returning resumes an animation that was auto-paused', await P('A02', 'return p.playing'));
  // user pause then scroll away and back → stays paused
  await page.locator('#A02 .ac-play').click();
  await page.locator('#s6').scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
  await page.locator('#A02').scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
  ok('user-paused animation does not restart on re-entry', !(await P('A02', 'return p.playing')));
  // only one animation runs
  await page.locator('#A03 .ac-play').click();
  await page.locator('#A02 .ac-play').click();
  ok('only one animation plays at a time', (await page.evaluate(() => window.__kb.players.filter((p) => p.playing).length)) === 1);
  // manual lab change pauses the matching animation and keeps the lab value
  await page.locator('#A03').scrollIntoViewIfNeeded();
  await page.locator('#A03 .ac-replay').click(); await page.waitForTimeout(300);
  await page.locator('#I03').scrollIntoViewIfNeeded();
  await slide('#I03 .i03-p', '0.3');
  await page.locator('#I03 .i03-p').dispatchEvent('pointerdown');
  await page.waitForTimeout(300);
  ok('editing I03 pauses A03', !(await P('A03', 'return p.playing')));
  await page.waitForTimeout(600);
  ok('lab keeps the reader value (p=0.3)', has(await out('I03'), '0.8'));
  // keyboard on player
  await page.locator('#A01 .ac-next').focus(); await page.keyboard.press('Enter');
  ok('keyboard step › moves to a keyframe', (await page.locator('#A01 .ac-step').innerText()).startsWith('1/4'));

  ok('no console errors (desktop)', errors.length === 0, errors.join(' | '));

  // ---------- reduced motion ----------
  const rm = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const pr = await rm.newPage();
  await pr.goto(URL, { waitUntil: 'networkidle' });
  await pr.locator('#A05').scrollIntoViewIfNeeded(); await pr.waitForTimeout(800);
  const rmState = await pr.evaluate(() => { const p = window.__kb.players.find((x) => x.fig.id === 'A05'); return { playing: p.playing, t: p.t, d: p.duration, mode: p.modeEl.textContent }; });
  ok('reduced motion: no autoplay, final keyframe shown, step mode explained', !rmState.playing && rmState.t === rmState.d && rmState.mode.includes(tx('逐步', 'step')));
  await rm.close();

  // ---------- narrow ----------
  const nc = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const pn = await nc.newPage();
  const nerr = [];
  pn.on('pageerror', (e) => nerr.push(e.message));
  await pn.goto(URL, { waitUntil: 'networkidle' });
  const ov = await pn.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  ok('narrow: page has no horizontal overflow', ov.sw <= ov.iw, JSON.stringify(ov));
  const vb = await pn.$$eval('figure.anim svg.stage', (ss) => ss.map((s) => s.getAttribute('viewBox')));
  ok('narrow: animations switch to stacked portrait layout', vb.every((v) => +v.split(' ')[2] <= 330 && +v.split(' ')[3] > +v.split(' ')[2]), vb.slice(0, 3).join(' / '));
  const scale = await pn.$eval('#A05 svg.stage', (s) => s.getBoundingClientRect().width / +s.getAttribute('viewBox').split(' ')[2]);
  ok('narrow: SVG text is not shrunk (scale ≥ 1)', scale >= 1, scale.toFixed(2));
  ok('no page errors (narrow)', nerr.length === 0, nerr.join(' | '));
  await nc.close();

  await browser.close();
  console.log(`\n${pass}/${pass + fail} browser checks passed`);
  process.exit(fail ? 1 : 0);
})();
