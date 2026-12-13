/* The Cart (adding a product, Got it, Undo), the list menu and a one-off list's progress, and
   the List window (a new list; renaming the Frequent list and a category). */
import test from 'node:test';
import assert from 'node:assert';
import { openApp, OPEN_TIME_LIMIT, savedProducts, cardOf } from '../helpers.js';

const app = {};
test.before(async () => Object.assign(app, await openApp()), { timeout: OPEN_TIME_LIMIT });
test.after(async () => {
  await app.close();
  assert.deepStrictEqual(app.errors, []);
});

test('Add to Cart, then Got it in the Cart, then Undo', async () => {
  const { page } = app;
  assert.strictEqual(await page.textContent('#cartCount'), '1');
  await cardOf(page, 'Milk').locator('.ov-cart').click();
  await page.waitForFunction(() => document.getElementById('cartCount').textContent === '2');
  assert.strictEqual((await savedProducts(page)).Milk.low, true);
  await page.click('#cartButton');
  assert.ok(await page.isVisible('#cartHeading'));
  assert.strictEqual(await page.textContent('#listButtonName'), 'Cart');
  await cardOf(page, 'Milk').locator('.got').click();
  await cardOf(page, 'Milk').waitFor({ state: 'detached' });
  const milk = (await savedProducts(page)).Milk;
  assert.deepStrictEqual([milk.low, milk.last], [false, '2026-12-13']);
  await page.click('#toastUndo');
  await cardOf(page, 'Milk').waitFor();
  assert.deepStrictEqual((await savedProducts(page)).Milk.last, '2026-12-01');
  await page.click('#closeCart');
  assert.ok(await page.isHidden('#cartHeading'));
});

test('a one-off list: its progress, and Hide bought', async () => {
  const { page } = app;
  await page.click('#listButton');
  await page.click('#oneOffListItems [data-list="travel"]');
  assert.strictEqual(await page.textContent('#listButtonName'), 'Travel');
  assert.match(await page.textContent('#listProgress'), /1 of 2 bought for the trip/);
  assert.ok(await cardOf(page, 'Passport cover').isVisible());
  await page.check('#hideBought');
  await cardOf(page, 'Passport cover').waitFor({ state: 'detached' });
});

test('New list: made, then shown', async () => {
  const { page } = app;
  await page.click('#listButton');
  await page.click('#newListItem');
  await page.waitForFunction(() => document.activeElement?.id === 'listWindowName');
  await page.fill('#listWindowName', 'Office');
  await page.click('#saveList');
  await page.waitForFunction(
    () => document.getElementById('listButtonName').textContent === 'Office'
  );
  assert.deepStrictEqual(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('restock-cats-__lists')).map(list => list.name)
    ),
    ['Travel', 'Moving', 'Office']
  );
  assert.strictEqual(await page.textContent('#toastText'), 'Created “Office”');
});

test('Edit list: renaming the Frequent list and a category moves its products along', async () => {
  const { page } = app;
  await page.click('#listButton');
  await page.click('.medit[data-edit="regular"]');
  await page.waitForFunction(() => document.activeElement?.id === 'listWindowName');
  await page.fill('#listWindowName', 'Weekly');
  await page.click('#listCategoryChips [data-ci="1"]');
  await page.fill('#listCategoryRows .catRow.open input.cn', 'Cleaning stuff');
  await page.click('#saveList');
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem('restock-cats-__rec') || '[]')[0] === 'Weekly'
  );
  assert.strictEqual((await savedProducts(page))['Dish soap'].cat, 'Cleaning stuff');
  await page.click('#listButton');
  await page.click('#frequentListItem');
  assert.strictEqual(await page.textContent('#listButtonName'), 'Weekly');
  assert.ok(await page.locator('#categoryChips .chip:text-is("Cleaning stuff")').count());
});
