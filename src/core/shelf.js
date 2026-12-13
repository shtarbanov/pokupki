/* The shelf: everything the person keeps (products, one-off lists, categories, the Frequent list's
   name), its one owner. It reads and writes through a store (stores.js), given once by
   connectShelf(), and announces each change (coreEvents.js: "products", "lists", "categories").
   The fields of a product are kept as they were first saved (in the shared database too), so
   some names are short: see Product. */
// @ts-check
import { emitCoreEvent } from './coreEvents.js';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_LISTS,
  FREQUENT_LIST,
  categoriesForSaving,
  categoryEntry,
  listIdOf
} from './lists.js';
/** @import { Store } from './stores.js' */
/** @import { CategoryEntry, ListDefinition } from './lists.js' */

/** A product, as it is kept.
    @typedef {{
      id: string,
      name: string,
      kind?: string,
      cat?: string,
      sub?: string,
      notes?: string,
      links?: { u: string }[],
      photo?: string | null,
      created?: number,
      order?: number,
      every?: number | null,
      last?: string | null,
      start?: string | null,
      low?: boolean,
      done?: boolean
    }} Product
    kind: its list's id ('regular' for the Frequent list); cat, sub: its category and
    subcategory; links: its order links; photo: a photo (a data: URL) or an image link; created:
    when it was added (ms); order: its place when the person has arranged them; every: days
    between buys (Frequent list); last: when it was last bought (2026-12-13); start: when its
    rebuy time was first set; low: in the Cart; done: bought (one-off lists). */

export const {
  connectShelf,
  isShelfOnThisDevice,
  products,
  lists,
  frequentListName,
  listIds,
  listName,
  categoryEntries,
  categoryNames,
  subcategoriesOf,
  saveProduct,
  removeProduct,
  saveCategories,
  saveLists,
  saveFrequentListName,
  newProductId
} = (() => {
  /** @type {Store | null} */
  let store = null;
  /** @type {Product[]} */
  let all = [];
  /** the categories each list keeps (null: its defaults) @type {Record<string, any[] | null>} */
  const keptCategories = {};
  /** @type {ListDefinition[] | null} */
  let listDefinitions = null;
  let frequentName = 'Frequent';
  const subscribed = new Set();
  const theStore = () => /** @type {Store} (connectShelf runs first) */ (store);

  /** @param {string} id */
  const subscribeToCategories = id => {
    if (subscribed.has(id)) return;
    subscribed.add(id);
    theStore().subscribeCategories(id, list => {
      keptCategories[id] = list;
      emitCoreEvent('categories', id);
    });
  };
  /** The one-off lists. @returns {ListDefinition[]} */
  const oneOffLists = () => listDefinitions || DEFAULT_LISTS;

  /** A list's categories, with any a product of it has that the list does not (and their
      subcategories). @param {string} listId @returns {CategoryEntry[]} */
  function entriesOf(listId) {
    const entries = (keptCategories[listId] || DEFAULT_CATEGORIES[listId] || [])
      .map(categoryEntry)
      .filter(entry => entry.name);
    for (const product of all.filter(p => listIdOf(p) === listId)) {
      if (!product.cat) continue;
      let entry = entries.find(e => e.name === product.cat);
      if (!entry) {
        entry = { name: product.cat, subs: [] };
        entries.push(entry);
      }
      if (product.sub && !entry.subs.includes(product.sub))
        entry.subs = [...entry.subs, product.sub];
    }
    return entries;
  }

  return {
    /** Starts reading the shelf from a store; each change is announced.
        @param {Store} newStore @param {(error: any) => void} onError the shared database
        stopped answering */
    connectShelf(newStore, onError) {
      store = newStore;
      store.subscribe((list, metadata) => {
        all = list;
        emitCoreEvent('products', metadata);
      }, onError);
      subscribeToCategories(FREQUENT_LIST);
      store.subscribeCategories('__rec', list => {
        frequentName = Array.isArray(list) && list[0] ? String(list[0]) : 'Frequent';
        emitCoreEvent('lists');
      });
      store.subscribeCategories('__lists', list => {
        listDefinitions = list;
        for (const definition of oneOffLists()) subscribeToCategories(definition.id);
        emitCoreEvent('lists');
      });
    },
    /** Whether the shelf is kept in this browser only (not the shared database). */
    isShelfOnThisDevice: () => !store || store.isOnThisDevice,
    products: () => all,
    lists: oneOffLists,
    frequentListName: () => frequentName,
    /** Every list's id, the Frequent list first. */
    listIds: () => [FREQUENT_LIST, ...oneOffLists().map(list => list.id)],
    /** @param {string} id */
    listName: id =>
      id === FREQUENT_LIST ? frequentName : oneOffLists().find(list => list.id === id)?.name || id,
    categoryEntries: entriesOf,
    /** @param {string} listId */
    categoryNames: listId => entriesOf(listId).map(entry => entry.name),
    /** @param {string} listId @param {string} category */
    subcategoriesOf: (listId, category) =>
      (entriesOf(listId).find(entry => entry.name === category) || { subs: [] }).subs,
    /** @param {string} id @param {Omit<Product, 'id'>} product */
    saveProduct: (id, product) => theStore().save(id, product),
    /** @param {string} id */
    removeProduct: id => theStore().remove(id),
    /** @param {string} listId @param {CategoryEntry[]} entries */
    saveCategories: (listId, entries) =>
      theStore().saveCategories(listId, categoriesForSaving(entries)),
    /** @param {ListDefinition[]} definitions */
    saveLists: definitions => theStore().saveCategories('__lists', definitions),
    /** @param {string} name */
    saveFrequentListName: name => theStore().saveCategories('__rec', [name]),
    newProductId: () => theStore().newId()
  };
})();

/** A product without its id, as a store saves it. @param {Product} product */
export const withoutId = product => {
  /** @type {Partial<Product>} */
  const copy = { ...product };
  delete copy.id;
  return /** @type {Omit<Product, 'id'>} */ (copy);
};
