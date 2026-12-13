/* Browser storage: the interface's own saved choices (SAVED: the list shown, the layout, the
   theme), read with savedValue() and written with saveValue(); the storage the shelf uses when it
   is kept on this device (deviceStorage(), for core/stores.js); and clearSaved(), which deletes
   every key the app keeps. Every key starts with STORAGE_PREFIX. */
// @ts-check
import { STORAGE_PREFIX } from '../core/stores.js';

/** The interface's saved values and their keys. */
export const SAVED = {
  view: STORAGE_PREFIX + 'view',
  layout: STORAGE_PREFIX + 'layout',
  theme: STORAGE_PREFIX + 'theme'
};

/** The browser's storage, where the shelf is kept when it is on this device. */
export const deviceStorage = () => localStorage;

/** A saved value, or null. @param {keyof typeof SAVED} name */
export function savedValue(name) {
  try {
    return localStorage.getItem(SAVED[name]);
  } catch {
    return null;
  }
}

/** Saves a value (nothing when the browser keeps none). @param {keyof typeof SAVED} name @param {string} value */
export function saveValue(name, value) {
  try {
    localStorage.setItem(SAVED[name], value);
  } catch {}
}

/** Deletes everything the app keeps in this browser: every key starting with STORAGE_PREFIX. */
export function clearSaved() {
  try {
    for (const key of Object.keys(localStorage))
      if (key.startsWith(STORAGE_PREFIX)) localStorage.removeItem(key);
  } catch {}
}
