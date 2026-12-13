/* Drag to reorder: a card dragged to another place stays there, and the new order is saved. */
import test from 'node:test';
import assert from 'node:assert';
import { openApp, OPEN_TIME_LIMIT, savedProducts } from '../helpers.js';

const app = {};
test.before(async () => Object.assign(app, await openApp()), { timeout: OPEN_TIME_LIMIT });
test.after(async () => {
  await app.close();
  assert.deepStrictEqual(app.errors, []);
});

const shownNames = page =>
  page.$$eval('#productGrid .card .name', names => names.map(n => n.textContent));

test('a card dragged after the last one is shown and saved last', async () => {
  const { page } = app;
  const before = await shownNames(page);
  const first = await page.locator('.card').first().boundingBox();
  const last = await page.locator('.card').last().boundingBox();
  const y = first.y + 40;
  await page.mouse.move(first.x + first.width / 2, y);
  await page.mouse.down();
  for (let i = 1; i <= 20; i++)
    await page.mouse.move(
      first.x +
        first.width / 2 +
        ((last.x + last.width * 0.8 - first.x - first.width / 2) * i) / 20,
      last.y + 40
    );
  await page.mouse.up();
  const after = [...before.slice(1), before[0]];
  await page.waitForFunction(
    names =>
      [...document.querySelectorAll('#productGrid .card .name')].map(n => n.textContent).join() ===
      names.join(),
    after
  );
  const saved = await savedProducts(page);
  assert.deepStrictEqual(
    after.map(name => saved[name].order),
    after.map((name, i) => i)
  );
});
