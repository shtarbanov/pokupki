/* The Settings window (made from the windowBeside and fieldForm modules): its rows, View and Theme,
   Import (a spreadsheet, confirmed in the message window), Export (copied to the clipboard outside
   Claude) and Clear saved data. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp, OPEN_TIME_LIMIT, savedProducts, cardOf } = require('../helpers');

const app = {};
test.before(
  async () => {
    Object.assign(app, await openApp());
    await app.page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  },
  { timeout: OPEN_TIME_LIMIT }
);
test.after(async () => {
  await app.close();
  assert.deepStrictEqual(app.errors, []);
});

const openSettings = async page => {
  await page.click('#settingsButton');
  await page.locator('#settingsWindow').waitFor();
};

test('the window opens below its button with every setting', async () => {
  const { page } = app;
  await openSettings(page);
  assert.strictEqual(await page.getAttribute('#settingsButton', 'aria-expanded'), 'true');
  const text = await page.textContent('#settingsWindow');
  for (const words of [
    'Your data',
    'Export',
    'Import',
    'View',
    'Grid',
    'List',
    'Theme',
    'Dark',
    'Clear saved data…'
  ])
    assert.ok(text.includes(words), words);
  await page.keyboard.press('Escape');
  await page.locator('#settingsWindow').waitFor({ state: 'hidden' });
});

test('View and Theme change at once and are kept', async () => {
  const { page } = app;
  await openSettings(page);
  await page.locator('#settingsWindow').getByRole('button', { name: 'List' }).click();
  assert.ok(
    await page.evaluate(() => document.getElementById('productGrid').classList.contains('listv'))
  );
  await page.locator('#settingsWindow').getByRole('button', { name: 'Dark' }).click();
  assert.strictEqual(await page.getAttribute('html', 'data-ut'), 'dark');
  assert.deepStrictEqual(
    await page.evaluate(() => [
      localStorage.getItem('restock-layout'),
      localStorage.getItem('restock-theme')
    ]),
    ['list', 'dark']
  );
  await page.locator('#settingsWindow').getByRole('button', { name: 'Grid' }).click();
  await page.locator('#settingsWindow').getByRole('button', { name: 'Auto' }).click();
  assert.strictEqual(await page.getAttribute('html', 'data-ut'), null);
  await page.keyboard.press('Escape');
});

test('Import: a spreadsheet, after confirming', async () => {
  const { page } = app;
  await openSettings(page);
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.locator('#settingsWindow').getByRole('button', { name: 'Import' }).click()
  ]);
  await chooser.setFiles({
    name: 'shelf.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Name,List,Category\nEggs,Frequent,Food & drinks\nTent,Camping,Gear\n')
  });
  await page.locator('#messageWindow').waitFor();
  assert.match(await page.textContent('#messageWindow'), /2 products from a spreadsheet/);
  await page.locator('#messageWindow').getByRole('button', { name: 'Import' }).click();
  await cardOf(page, 'Eggs').waitFor();
  assert.strictEqual(await page.textContent('#toastText'), 'Imported 2 products');
  assert.ok((await savedProducts(page)).Tent);
});

test('Export: outside Claude, the backup is copied to the clipboard', async () => {
  const { page } = app;
  await openSettings(page);
  await page.locator('#settingsWindow').getByRole('button', { name: 'Export' }).click();
  await page.waitForFunction(() =>
    /clipboard/.test(document.getElementById('toastText').textContent)
  );
  const backup = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  assert.strictEqual(backup.app, 'pokupki');
  assert.ok(backup.items.some(p => p.name === 'Eggs'));
});

test('Clear saved data: asks, then deletes what the app keeps here and starts afresh', async () => {
  const { page } = app;
  await page.evaluate(() => localStorage.setItem('someone-else', 'kept'));
  await openSettings(page);
  await page.locator('#settingsWindow').getByRole('button', { name: 'Clear saved data…' }).click();
  await page.locator('#messageWindow').waitFor();
  assert.match(await page.textContent('#messageWindow'), /Export them first/);
  await Promise.all([
    page.waitForEvent('load'),
    page.locator('#messageWindow').getByRole('button', { name: 'Clear and start afresh' }).click()
  ]);
  await page.waitForFunction(
    () => window.PokupkiInternals && !document.getElementById('shelfStatus').hidden
  );
  assert.deepStrictEqual(await page.evaluate(() => Object.keys(localStorage)), ['someone-else']);
  assert.match(await page.textContent('#productGrid'), /Your shelf is empty/);
});
