/* The shelf kept on this device: what it reads, what it saves and announces, lists and their
   categories, category edits and product order. */
const test = require('node:test');
const assert = require('node:assert');
const { coreWithShelf } = require('../coreInNode');

const PRODUCTS = [
  { id: 'a', name: 'Milk', kind: 'regular', cat: 'Food & drinks', sub: '' },
  { id: 'b', name: 'Shampoo', kind: 'regular', cat: 'Personal care', sub: 'Hair' },
  { id: 'c', name: 'Car wax', kind: 'regular', cat: 'Car', sub: 'Outside' },
  { id: 'd', name: 'Adapter', kind: 'travel', cat: 'Electronics', done: false }
];

test('reads the products, and the default lists and categories', async () => {
  const { core } = await coreWithShelf({ 'restock-items': PRODUCTS });
  assert.deepStrictEqual(
    core.products().map(p => p.name),
    ['Milk', 'Shampoo', 'Car wax', 'Adapter']
  );
  assert.deepStrictEqual(core.listIds(), ['regular', 'travel', 'move']);
  assert.strictEqual(core.frequentListName(), 'Frequent');
  assert.strictEqual(core.listName('travel'), 'Travel');
  // a product's category the list does not have is added, with its subcategory
  assert.deepStrictEqual(core.categoryNames('regular'), [
    'Food & drinks',
    'Cleaning',
    'Personal care',
    'Health',
    'Kitchen',
    'Bathroom',
    'Car'
  ]);
  assert.deepStrictEqual(core.subcategoriesOf('regular', 'Car'), ['Outside']);
  assert.strictEqual(core.isShelfOnThisDevice(), true);
  assert.strictEqual(core.listIdOf(PRODUCTS[3]), 'travel');
  assert.strictEqual(core.isOneOffProduct(PRODUCTS[0]), false);
});

test('saves and removes products, announcing each change', async () => {
  const { core, storage } = await coreWithShelf({ 'restock-items': PRODUCTS });
  let announced = 0;
  core.onCoreEvent('products', () => announced++);
  await core.saveProduct('e', { name: 'Eggs', kind: 'regular' });
  await core.removeProduct('a');
  assert.strictEqual(announced, 2);
  assert.deepStrictEqual(
    storage.read('restock-items').map(p => p.id),
    ['b', 'c', 'd', 'e']
  );
  assert.ok(/^i[0-9a-z]+$/.test(core.newProductId()));
  assert.deepStrictEqual(core.withoutId({ id: 'x', name: 'n' }), { name: 'n' });
});

test('lists, their names and categories are kept as they were', async () => {
  const { core, storage } = await coreWithShelf();
  await core.saveLists([{ id: 'office', name: 'Office' }]);
  await core.saveFrequentListName('Weekly');
  await core.saveCategories('office', [
    { name: 'Paper', subs: ['A4'] },
    { name: 'Pens', subs: [] }
  ]);
  assert.deepStrictEqual(storage.read('restock-cats-__lists'), [{ id: 'office', name: 'Office' }]);
  assert.deepStrictEqual(storage.read('restock-cats-__rec'), ['Weekly']);
  assert.deepStrictEqual(storage.read('restock-cats-office'), [
    { name: 'Paper', subs: ['A4'] },
    'Pens'
  ]);
  assert.strictEqual(core.frequentListName(), 'Weekly');
  assert.deepStrictEqual(core.listIds(), ['regular', 'office']);
  assert.deepStrictEqual(core.categoryNames('office'), ['Paper', 'Pens']);
  assert.strictEqual(core.listTexts(core.lists(), 'office').emptyTitle, 'Nothing in Office yet');
  assert.strictEqual(core.listTexts(core.lists(), 'office').bought, 'bought');
  assert.strictEqual(core.listTexts(core.lists(), 'travel').bought, 'bought for the trip');
});

test('category edits: renamed, joined and deleted categories move their products along', async () => {
  const { core, storage } = await coreWithShelf({ 'restock-items': PRODUCTS });
  const { renames, subRenamesOf } = await core.saveCategoryEdits('regular', [
    { was: 'Food & drinks', name: 'Food', subs: [], subRenames: new Map() },
    {
      was: 'Personal care',
      name: 'Care',
      subs: ['Hair care', 'Skin'],
      subRenames: new Map([['Hair', 'Hair care']])
    },
    { was: 'Car', name: '', subs: [], subRenames: new Map() },
    { was: '', name: 'Garden', subs: [], subRenames: new Map() }
  ]);
  assert.strictEqual(renames.get('Food & drinks'), 'Food');
  assert.strictEqual(subRenamesOf.get('Personal care').get('Hair'), 'Hair care');
  assert.deepStrictEqual(storage.read('restock-cats-regular'), [
    'Food',
    { name: 'Care', subs: ['Hair care', 'Skin'] },
    'Garden'
  ]);
  const byId = Object.fromEntries(storage.read('restock-items').map(p => [p.id, p]));
  assert.deepStrictEqual([byId.a.cat, byId.a.sub], ['Food', '']);
  assert.deepStrictEqual([byId.b.cat, byId.b.sub], ['Care', 'Hair care']);
  assert.deepStrictEqual([byId.c.cat, byId.c.sub], ['', '']);
  // another list's products are left alone
  assert.strictEqual(byId.d.cat, 'Electronics');
  await core.addCategory('travel', 'Snacks');
  await core.addCategory('travel', 'Snacks');
  assert.deepStrictEqual(core.categoryNames('travel').slice(-2), ['Gear', 'Snacks']);
});

test('order: the person’s first, then by name; on a one-off list, bought ones last', async () => {
  const { core } = await coreWithShelf();
  const named = list => list.map(p => p.name);
  assert.deepStrictEqual(
    named(
      core.sortForShowing(
        [{ name: 'b' }, { name: 'a' }, { name: 'z', order: 1 }, { name: 'y', order: 0 }],
        false
      )
    ),
    ['y', 'z', 'a', 'b']
  );
  assert.deepStrictEqual(
    named(core.sortForShowing([{ name: 'a', done: true }, { name: 'b' }], true)),
    ['b', 'a']
  );
});

test('a drag gives out the order values again, in the new order', async () => {
  const { core } = await coreWithShelf();
  const shown = [
    { id: 'a', name: 'a', order: 5 },
    { id: 'b', name: 'b' },
    { id: 'c', name: 'c', order: 2 }
  ];
  // a keeps 5; b follows it as 6; c's 2 is too low after 6, so 7
  const changes = core.orderAfterDrag(shown, ['c', 'a', 'b'], shown);
  assert.deepStrictEqual(
    changes.map(([p, order]) => [p.id, order]),
    [
      ['c', 5],
      ['a', 6],
      ['b', 7]
    ]
  );
  assert.deepStrictEqual(
    core
      .categoriesAfterDrag(
        [
          { name: 'A', subs: [] },
          { name: 'B', subs: ['x'] },
          { name: 'C', subs: [] }
        ],
        ['B', 'A']
      )
      .map(e => e.name),
    ['B', 'A', 'C']
  );
});
