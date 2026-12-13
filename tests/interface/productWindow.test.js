/* The product window: adding a product (in a new category, with a rebuy time), editing one, and
   deleting one then Undo. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp, OPEN_TIME_LIMIT, savedProducts, cardOf } = require('../helpers');

const app = {};
test.before(async () => Object.assign(app, await openApp()), { timeout: OPEN_TIME_LIMIT });
test.after(async () => {
  await app.close();
  assert.deepStrictEqual(app.errors, []);
});

test('Add product: a new category and a rebuy time', async () => {
  const { page } = app;
  await page.click('#addProduct');
  await page.waitForFunction(() => document.activeElement?.closest('#productLinks'));
  await page.fill('#productName', 'Bananas');
  await page.click('#productCategoryChoices [data-cat="__new"]');
  await page.fill('#productNewCategory', 'Fruit');
  await page.click('#productMore summary');
  await page.fill('#productRebuyDays', '5');
  await page.click('#saveProduct');
  await cardOf(page, 'Bananas').waitFor();
  const bananas = (await savedProducts(page)).Bananas;
  assert.deepStrictEqual(
    [bananas.kind, bananas.cat, bananas.every, bananas.start, bananas.low],
    ['regular', 'Fruit', 5, '2026-12-13', false]
  );
  assert.ok(await page.locator('#categoryChips .chip:text-is("Fruit")').count());
  assert.strictEqual(await page.textContent('#toastText'), 'Added “Bananas”');
});

test('Edit product: its name and subcategory', async () => {
  const { page } = app;
  await cardOf(page, 'Shampoo').locator('.ov-edit').click();
  assert.strictEqual(await page.textContent('#productWindowTitle'), 'Edit product');
  assert.strictEqual(await page.inputValue('#productName'), 'Shampoo');
  await page.fill('#productName', 'Shampoo XL');
  await page.click('#productSubcategoryChoices [data-sub="Skin"]');
  await page.click('#saveProduct');
  await cardOf(page, 'Shampoo XL').waitFor();
  const saved = (await savedProducts(page))['Shampoo XL'];
  assert.deepStrictEqual([saved.id, saved.cat, saved.sub], ['p2', 'Personal care', 'Skin']);
});

test('a pasted shop link fills in the name', async () => {
  const { page } = app;
  await page.click('#addProduct');
  const box = page.locator('#productLinks input').first();
  await box.fill('Check out this product! Brand Tea 20 bags https://shop.example.com/p/9');
  await box.dispatchEvent('change');
  assert.strictEqual(await box.inputValue(), 'https://shop.example.com/p/9');
  assert.strictEqual(await page.inputValue('#productName'), 'Brand Tea 20 bags');
  assert.ok(await page.isVisible('#productNameNote'));
  await page.click('#productWindowClose');
});

test('Delete product, then Undo puts it back', async () => {
  const { page } = app;
  await cardOf(page, 'Dish soap').locator('.ov-edit').click();
  await page.click('#productMore summary');
  await page.click('#deleteProduct');
  await cardOf(page, 'Dish soap').waitFor({ state: 'detached' });
  assert.strictEqual((await savedProducts(page))['Dish soap'], undefined);
  await page.click('#toastUndo');
  await cardOf(page, 'Dish soap').waitFor();
  assert.strictEqual((await savedProducts(page))['Dish soap'].id, 'p3');
});
