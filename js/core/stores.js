/* Stores: where the shelf (shelf.js) keeps its products, lists and categories. In Claude, the
   shared database (databaseStore: every device sees the same list, live); elsewhere this browser
   (deviceStore: each device its own). Both have the same functions; deviceStore is given the
   browser's storage (ui/browserStorage.js), so the core never reaches for it itself.
   What a store keeps under a "categories" key besides categories: '__lists' (the one-off lists)
   and '__rec' (the Frequent list's name, alone in a list). */
// @ts-check
/** @import { Product } from './shelf.js' */

/** @typedef {{
      isOnThisDevice: boolean,
      subscribeCategories(key: string, fn: (list: any[] | null) => void): void,
      saveCategories(key: string, list: any[]): Promise<void>,
      subscribe(fn: (products: Product[], metadata?: { fromCache: boolean }) => void, onError?: (error: any) => void): void,
      save(id: string, product: Omit<Product, 'id'>): Promise<void>,
      remove(id: string): Promise<void>,
      newId(): string
    }} Store */

/** What starts every key this app keeps in the browser: clearing saved data removes them all. */
export const STORAGE_PREFIX = 'restock-';
const PRODUCTS_KEY = STORAGE_PREFIX + 'items',
  CATEGORIES_KEY = STORAGE_PREFIX + 'cats';

/** Keeps everything in this browser's storage. @param {Storage} storage @returns {Store} */
export function deviceStore(storage) {
  /** @returns {Product[]} */
  const read = () => {
    try {
      return JSON.parse(storage.getItem(PRODUCTS_KEY) || '[]');
    } catch {
      return [];
    }
  };
  /** @param {Product[]} products */
  const write = products => {
    try {
      storage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    } catch {
      throw { code: 'quota_exceeded', message: 'This browser has no room left.' };
    }
  };
  /** @type {((products: Product[]) => void) | null} */
  let onProducts = null;
  /** @type {Record<string, (list: any[] | null) => void>} */
  const onCategories = {};
  return {
    isOnThisDevice: true,
    subscribeCategories(key, fn) {
      onCategories[key] = fn;
      try {
        const value = JSON.parse(storage.getItem(CATEGORIES_KEY + '-' + key) || 'null');
        fn(Array.isArray(value) ? value : null);
      } catch {
        fn(null);
      }
    },
    async saveCategories(key, list) {
      try {
        storage.setItem(CATEGORIES_KEY + '-' + key, JSON.stringify(list));
      } catch {}
      onCategories[key] && onCategories[key](list);
    },
    subscribe(fn) {
      onProducts = fn;
      fn(read());
    },
    async save(id, product) {
      const products = read().filter(p => p.id !== id);
      products.push({ ...product, id });
      write(products);
      onProducts && onProducts(read());
    },
    async remove(id) {
      write(read().filter(p => p.id !== id));
      onProducts && onProducts(read());
    },
    newId: () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
  };
}

/** Keeps everything in the shared database Claude gives (window.claude.use('db')): products in
    its collection 'items', categories and the rest in documents under 'settings/'.
    @param {any} database @returns {Store} */
export function databaseStore(database) {
  const products = database.collection('items');
  /** @param {string} key */
  const documentFor = key =>
    database.doc(
      key === 'regular'
        ? 'settings/categories'
        : key === '__lists'
          ? 'settings/lists'
          : key === '__rec'
            ? 'settings/recName'
            : 'settings/' + key + 'Categories'
    );
  return {
    isOnThisDevice: false,
    subscribeCategories(key, fn) {
      return documentFor(key).onSnapshot(
        /** @param {any} snapshot */ snapshot => {
          const value = snapshot.exists ? snapshot.data().list : null;
          fn(Array.isArray(value) ? value : null);
        },
        () => {}
      );
    },
    saveCategories: (key, list) => documentFor(key).set({ list }),
    subscribe(fn, onError) {
      return products.onSnapshot(
        /** @param {any} snapshot */ snapshot =>
          fn(
            snapshot.docs.map(/** @param {any} d */ d => ({ ...d.data(), id: d.id })),
            snapshot.metadata
          ),
        onError
      );
    },
    save: (id, product) => products.doc(id).set(product),
    remove: id => products.doc(id).delete(),
    newId: () => products.doc().id
  };
}
