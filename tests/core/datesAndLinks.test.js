/* Dates (when a product is due, how long ago), links (made safe, their site) and reading a link
   and name out of text shared from a shop's app. */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { loadCore } from '../coreInNode.js';

let core;
test.before(async () => {
  core = await loadCore();
});

test('a date as text and back', () => {
  assert.strictEqual(core.isoDate(new Date(2026, 0, 5)), '2026-01-05');
  assert.strictEqual(core.dateFromIso('2026-01-05').getTime(), new Date(2026, 0, 5).getTime());
  assert.strictEqual(core.dateFromIso(''), null);
});

test('days until a product is due: from its last buy, else from when its rebuy time was set', () => {
  const inDays = days => core.isoDate(new Date(core.today().getTime() + days * 864e5));
  assert.strictEqual(core.daysUntilRebuy({ name: 'x', every: 7, last: inDays(-3) }), 4);
  assert.strictEqual(core.daysUntilRebuy({ name: 'x', every: 7, start: inDays(-7) }), 0);
  assert.strictEqual(core.daysUntilRebuy({ name: 'x', every: 7, last: inDays(-10) }), -3);
  assert.strictEqual(core.daysUntilRebuy({ name: 'x', every: null, last: inDays(-10) }), null);
  assert.strictEqual(core.daysUntilRebuy({ name: 'x', every: 7 }), null);
});

test('how long ago', () => {
  const ago = days => core.timeAgo(core.isoDate(new Date(core.today().getTime() - days * 864e5)));
  assert.deepStrictEqual(
    [ago(0), ago(1), ago(12), ago(60), ago(800)],
    ['today', 'yesterday', '12 days ago', '2 mo ago', '2 yr ago']
  );
});

test('links are made safe, and named by their site', () => {
  assert.strictEqual(core.safeLink('example.com/a'), 'https://example.com/a');
  assert.strictEqual(core.safeLink(' http://x.org '), 'http://x.org/');
  assert.strictEqual(core.safeLink('javascript:alert(1)'), '');
  assert.strictEqual(core.safeLink(''), '');
  assert.strictEqual(core.siteOf('https://www.coupang.com/vp/1'), 'coupang.com');
  assert.strictEqual(core.siteOf('nonsense'), 'link');
  assert.strictEqual(core.isImageLink('https://x.org/a.jpg'), true);
  assert.strictEqual(core.isImageLink('data:image/jpeg;base64,AA'), false);
});

test('shared text: its link, and a name from the text around it', () => {
  assert.deepStrictEqual(
    core.readSharedText(
      'Check out this product! Brand Shampoo 500ml https://shop.example.com/p/1.'
    ),
    { link: 'https://shop.example.com/p/1', name: 'Brand Shampoo 500ml' }
  );
  assert.deepStrictEqual(core.readSharedText('[쿠팡] 우유 1L https://link.coupang.com/a/b'), {
    link: 'https://link.coupang.com/a/b',
    name: '우유 1L'
  });
  assert.strictEqual(core.readSharedText('no link here'), null);
});

test('shared link alone: a name from its path', () => {
  assert.deepStrictEqual(core.readSharedText('https://shop.example.com/organic-green-tea-bags'), {
    link: 'https://shop.example.com/organic-green-tea-bags',
    name: 'Organic Green Tea Bags'
  });
  assert.strictEqual(core.nameFromLink('https://shop.example.com/p/12345'), '');
});

test('generic pictures: by name, else by category; else the first letter', () => {
  assert.deepStrictEqual(core.pictureFor({ name: 'Oat milk' }), { file: 'Milk', group: 'food' });
  assert.deepStrictEqual(core.pictureFor({ name: '치약' }), { file: 'Smile', group: 'personal' });
  assert.deepStrictEqual(core.pictureFor({ name: 'Thing', cat: 'Kitchen' }), {
    file: 'CookingPot',
    group: 'home'
  });
  assert.strictEqual(core.pictureFor({ name: 'Zebra widget' }), null);
  assert.strictEqual(core.initialOf({ name: ' zebra' }), 'Z');
  // every picture named is a file in public/img/
  for (const [, file] of [...core.PICTURES_BY_NAME, ...core.PICTURES_BY_CATEGORY])
    assert.ok(
      fs.existsSync(path.join(import.meta.dirname, '../../public/img', file + '.webp')),
      file
    );
});
