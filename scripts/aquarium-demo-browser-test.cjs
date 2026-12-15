const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { session, names } = require('./shell-browser-helpers.cjs');
const base = process.env.BASE_URL || 'http://localhost:8082';
const ranges = [[2, 4], [2, 5], [3, 5], [3, 6], [4, 6]];
const record = page => page.evaluate(() => localStorage.getItem('nua.learning.v1'));

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
  try {
    for (const mobile of [false, true]) {
      const s = await session(browser, mobile);
      const { page, press, button } = s;
      const serverPlays = [];
      await page.route('**/plays', async route => {
        if (route.request().method() === 'POST') serverPlays.push(route.request().postDataJSON());
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      });
      try {
        await page.goto(base + '/games/fruitstore');
        const toggle = page.getByTestId('aquarium-demo-toggle');
        await toggle.waitFor();
        assert.equal(await toggle.getAttribute('aria-checked'), 'false');
        assert(await page.getByTestId('aquarium-stage-5').isDisabled());
        // Preserve a real, partially filled order before entering presentation mode.
        await s.chooseForCustomer(['shell']);
        const realOrder = await s.readOrder();
        await s.take('shell', 1);
        const realBag = await s.basket().getAttribute('aria-label');
        await press(button('수족관 홈으로 돌아가기'));
        await toggle.waitFor();
        await page.waitForTimeout(400);
        const before = await record(page);
        assert(before, 'real learning record exists');
        await press(toggle);
        assert.equal(await toggle.getAttribute('aria-checked'), 'true');
        for (let stage = 1; stage <= 5; stage++) assert(!await page.getByTestId(`aquarium-stage-${stage}`).isDisabled());
        await page.screenshot({ path: `/private/tmp/nua-demo-home-${mobile ? 'mobile' : 'web'}.png` });

        for (const stage of mobile ? [5] : [1, 2, 3, 4, 5]) {
          await press(page.getByTestId(`aquarium-stage-${stage}`));
          await s.waitSelection();
          const kinds = Object.keys(names).slice(0, stage);
          for (const [i, kind] of Object.keys(names).entries()) {
            assert.equal(await page.getByTestId(`choose-item-${kind}`).isDisabled(), i >= stage, `stage ${stage} item unlock`);
          }
          await s.chooseForCustomer(kinds);
          const order = await s.readOrder();
          assert.deepEqual(Object.keys(order), kinds);
          const [min, max] = ranges[stage - 1];
          for (const kind of kinds) {
            assert(order[kind] >= min && order[kind] <= max, `stage ${stage} quantity range`);
            const labels = await s.stock(kind).evaluateAll(items => items.map(item => item.getAttribute('aria-label')));
            const sizes = labels.map(label => Number(label.match(/, (\d+)개/)[1]));
            assert(sizes.every(size => size >= 1 && size <= 6 && size !== order[kind]));
            assert(sizes.reduce((sum, n) => sum + n, 0) >= order[kind], 'order is solvable');
          }
          assert.equal(await record(page), before, 'demo selection, order and help never change learning records');
          if (stage === 5) {
            for (const kind of kinds) await s.take(kind, order[kind]);
            await s.deliver();
            await page.getByTestId('fruitstore-screen-24').waitFor();
            assert.equal(await page.getByTestId('shellstore-coins').innerText(), '3', 'demo reward is visible');
            assert.equal(await record(page), before, 'demo success does not earn real coins or create a report task');
          }
          await press(button('수족관 홈으로 돌아가기'));
          await toggle.waitFor();
          console.log(`PASS ${mobile ? 'touch' : 'mouse'} demo stage ${stage}: ${JSON.stringify(order)}, correct unlocks and non-matching solvable stock`);
        }

        await press(toggle);
        assert.equal(await toggle.getAttribute('aria-checked'), 'false');
        assert.equal(serverPlays.length, 0, 'demo never sends play records to the server');
        for (let stage = 2; stage <= 5; stage++) assert(await page.getByTestId(`aquarium-stage-${stage}`).isDisabled(), 'demo never unlocks real stages');
        assert.equal(await record(page), before);
        await press(page.getByTestId('aquarium-stage-1'));
        await s.basket().waitFor();
        assert.equal(await s.basket().getAttribute('aria-label'), realBag, 'real bag survives demonstration');
        assert.deepEqual(await s.readOrder(), realOrder, 'real order survives demonstration');
        await s.take('shell', realOrder.shell - 1);
        await s.deliver();
        await page.waitForFunction(() => JSON.parse(localStorage.getItem('nua.learning.v1')).lots.length === 1);
        const saved = JSON.parse(await record(page));
        assert.equal(saved.lots[0].earned, 3);
        assert.equal(saved.tasks.length, 1, 'only the real order is recorded');
        await press(button('수족관 홈으로 돌아가기'));
        await press(toggle);
        await press(page.getByTestId('aquarium-stage-5'));
        await s.waitSelection();
        // Toggling off discarded the earlier demo, including its completed guest.
        await press(button('수족관 홈으로 돌아가기'));
        assert.match(await page.getByTestId('aquarium-stage-5').getAttribute('aria-label'), /손님 0\/3/);
        await page.reload();
        await toggle.waitFor();
        assert.equal(await toggle.getAttribute('aria-checked'), 'false', 'admin mode is session-only');
        assert(await page.getByTestId('aquarium-stage-5').isDisabled());
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), mobile ? 390 : 1440);
        assert.deepEqual(s.errors, []);
        console.log(`PASS ${mobile ? 'touch' : 'mouse'}: toggle off restores locks and real order, demo reward isolated, real reward works, demo resets on toggle/reload`);
      } catch (error) {
        await page.screenshot({ path: `/private/tmp/nua-demo-failed-${mobile ? 'mobile' : 'web'}.png` });
        throw error;
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
