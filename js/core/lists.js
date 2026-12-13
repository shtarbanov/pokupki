/* Lists: the Frequent list (things bought again and again, its id FREQUENT_LIST) and the one-off
   lists (Travel, Moving and the person's own: things bought once and checked off), their default
   categories, and the texts each list shows. A product's list is its `kind`. Categories are kept
   as names, or { name, subs } for one with subcategories; the code works on CategoryEntry. */
// @ts-check
/** @import { Product } from './shelf.js' */

/** @typedef {{ id: string, name: string }} ListDefinition */
/** @typedef {{ name: string, subs: string[] }} CategoryEntry */
/** A category as it is kept: its name, or its name and subcategories.
    @typedef {string | { name: string, subs: string[] }} StoredCategory */

/** The Frequent list's id (the `kind` of its products). */
export const FREQUENT_LIST = 'regular';

/** @type {Record<string, StoredCategory[]>} */
export const DEFAULT_CATEGORIES = {
  regular: [
    'Food & drinks',
    'Cleaning',
    { name: 'Personal care', subs: ['Hair', 'Mouth', 'Skin', 'Body'] },
    'Health',
    'Kitchen',
    'Bathroom'
  ],
  move: ['Furniture', 'Bedroom', 'Kitchen', 'Bathroom', 'Electronics', 'Cleaning', 'Decor'],
  travel: ['Clothing', 'Toiletries', 'Electronics', 'Documents', 'Health', 'Gear']
};

/** The one-off lists before the person changes them. @type {ListDefinition[]} */
export const DEFAULT_LISTS = [
  { id: 'travel', name: 'Travel' },
  { id: 'move', name: 'Moving' }
];

/** The texts of the built-in one-off lists that differ from any other list's. */
const BUILT_IN_LIST_TEXTS = {
  move: {
    bought: 'bought for the move',
    emptyMessage:
      'Tap “+ Add product” to add things you’ll need for the new place: furniture, kitchen basics, curtains, cleaning supplies…'
  },
  travel: {
    bought: 'bought for the trip',
    emptyMessage:
      'Tap “+ Add product” to add things to buy before a trip: adapters, toiletries, a power bank, luggage…'
  }
};

/** The texts a one-off list shows: its name, what its products are once bought ("1 of 2 bought
    for the trip"), and its empty heading and message.
    @param {ListDefinition[]} lists @param {string} id */
export function listTexts(lists, id) {
  const definition = lists.find(list => list.id === id) || { id, name: 'List' };
  const builtIn = BUILT_IN_LIST_TEXTS[/** @type {'move'|'travel'} */ (id)] || {};
  return {
    name: definition.name,
    bought: builtIn.bought || 'bought',
    emptyTitle: `Nothing in ${definition.name} yet`,
    emptyMessage: builtIn.emptyMessage || 'Tap “+ Add product” to add things to buy for this list.'
  };
}

/** Whether a product is on a one-off list. @param {Product} product */
export const isOneOffProduct = product => !!product.kind && product.kind !== FREQUENT_LIST;

/** The id of a product's list. @param {Product} product */
export const listIdOf = product =>
  isOneOffProduct(product) ? /** @type {string} */ (product.kind) : FREQUENT_LIST;

/** A new list's id. */
export const newListId = () =>
  'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/** A category as the code works on it, from how it is kept. @param {any} kept @returns {CategoryEntry} */
export const categoryEntry = kept =>
  typeof kept === 'string'
    ? { name: kept, subs: [] }
    : {
        name: String(kept?.name || ''),
        subs: Array.isArray(kept?.subs) ? kept.subs.map(String) : []
      };

/** Categories as they are kept: a name alone for one without subcategories.
    @param {CategoryEntry[]} entries @returns {StoredCategory[]} */
export const categoriesForSaving = entries =>
  entries.map(entry => (entry.subs.length ? { name: entry.name, subs: entry.subs } : entry.name));
