/* Backups and spreadsheets: what Export writes, what Import reads, and importing either onto a
   shelf (adding, never deleting). */
const test = require('node:test');
const assert = require('node:assert');
const { coreWithShelf } = require('../coreInNode');

const PRODUCTS = [
  {
    id: 'a',
    name: 'Milk',
    kind: 'regular',
    cat: 'Food & drinks',
    every: 7,
    last: '2026-12-01',
    low: true,
    links: [{ u: 'https://x.org/m' }]
  },
  { id: 'b', name: 'Tent, "big"', kind: 'travel', cat: 'Gear', done: true, notes: 'two\nlines' }
];

test('a backup holds everything', async () => {
  const { core } = await coreWithShelf({ 'restock-items': PRODUCTS });
  const backup = core.buildBackup();
  assert.strictEqual(backup.app, 'pokupki');
  assert.strictEqual(backup.version, 1);
  assert.strictEqual(backup.recName, 'Frequent');
  assert.deepStrictEqual(backup.lists, core.DEFAULT_LISTS);
  assert.deepStrictEqual(Object.keys(backup.categories), ['regular', 'travel', 'move']);
  assert.deepStrictEqual(backup.items, PRODUCTS);
});

test('a spreadsheet: one row a product, quoted where needed, read back the same', async () => {
  const { core } = await coreWithShelf({ 'restock-items': PRODUCTS });
  const text = core.buildSpreadsheet();
  assert.ok(text.startsWith('﻿List,Category,'));
  const rows = core.parseSpreadsheet(text);
  assert.deepStrictEqual(rows[0], core.SPREADSHEET_COLUMNS);
  assert.deepStrictEqual(rows[1], [
    'Frequent',
    'Food & drinks',
    '',
    'Milk',
    '',
    'https://x.org/m',
    'yes',
    '7',
    '2026-12-01',
    ''
  ]);
  assert.deepStrictEqual(rows[2].slice(0, 5), ['Travel', 'Gear', '', 'Tent, "big"', 'two\nlines']);
  assert.strictEqual(rows[2][9], 'yes');
  const plan = core.readImportFile('shelf.csv', text);
  assert.strictEqual(plan.type, 'spreadsheet');
  assert.strictEqual(plan.summary, '2 products from a spreadsheet.');
  assert.deepStrictEqual(plan.data[0], {
    list: 'Frequent',
    cat: 'Food & drinks',
    sub: '',
    name: 'Milk',
    notes: '',
    links: ['https://x.org/m'],
    low: true,
    every: 7,
    last: '2026-12-01',
    done: false
  });
});

test('files that are neither are refused', async () => {
  const { core } = await coreWithShelf();
  assert.throws(() => core.readImportFile('a.json', '{"nothing":1}'));
  assert.throws(() => core.readImportFile('a.json', 'not json'));
  assert.throws(() => core.readImportFile('a.csv', 'Name\n'));
  const plan = core.readImportFile('backup.json', JSON.stringify({ items: [{}, {}], lists: [] }));
  assert.strictEqual(
    plan.summary,
    '2 products, 1 lists and their categories from a Pokupki backup.'
  );
});

test('importing a backup adds its lists and categories and keeps the products’ ids', async () => {
  const { core, storage } = await coreWithShelf({
    'restock-items': [{ id: 'a', name: 'Old milk', kind: 'regular' }]
  });
  const backup = {
    items: [
      { id: 'a', name: 'Milk', kind: 'regular', cat: 'Dairy' },
      { id: 'not an id!', name: 'Desk', kind: 'office' },
      { name: '' }
    ],
    lists: [{ id: 'office', name: 'Office' }],
    categories: { regular: ['Dairy', { name: 'Cleaning', subs: ['Floor'] }], office: ['Desks'] }
  };
  const result = await core.importPlan(core.readImportFile('b.json', JSON.stringify(backup)));
  assert.deepStrictEqual(result, { imported: 2, failed: false });
  const saved = storage.read('restock-items');
  assert.deepStrictEqual(
    saved.map(p => [p.id === 'a' ? 'a' : 'new', p.name]),
    [
      ['a', 'Milk'],
      ['new', 'Desk']
    ]
  );
  assert.deepStrictEqual(
    core.lists().map(l => l.name),
    ['Travel', 'Moving', 'Office']
  );
  assert.deepStrictEqual(core.subcategoriesOf('regular', 'Cleaning'), ['Floor']);
  assert.ok(core.categoryNames('regular').includes('Dairy'));
  assert.deepStrictEqual(core.categoryNames('office'), ['Desks']);
});

test('importing a spreadsheet makes the lists it names and adds every row as a product', async () => {
  const { core, storage } = await coreWithShelf();
  const text =
    'Name,List,Category,Subcategory,In cart,Rebuy every (days),Last bought,Bought (one-off lists)\n' +
    'Eggs,Frequent,Food & drinks,,yes,10,,\n' +
    'Tent,Camping,Gear,Big,,,2026-01-02,yes\n';
  const result = await core.importPlan(core.readImportFile('s.csv', text));
  assert.deepStrictEqual(result, { imported: 2, failed: false });
  const [eggs, tent] = storage.read('restock-items');
  assert.deepStrictEqual(
    [eggs.kind, eggs.low, eggs.every, eggs.last, eggs.start],
    ['regular', true, 10, null, core.isoDate(core.today())]
  );
  const camping = core.lists().find(l => l.name === 'Camping');
  assert.ok(camping);
  assert.deepStrictEqual(
    [tent.kind, tent.done, tent.low, tent.every, tent.last],
    [camping.id, true, false, null, '2026-01-02']
  );
  assert.deepStrictEqual(core.subcategoriesOf(camping.id, 'Gear'), ['Big']);
});
