/* Browser storage: everything this app keeps in the browser goes through here. The interface's
   own values (SAVED: the list shown, the layout, the theme) are read and written with savedValue()
   and saveValue(); the shelf, when it is kept on this device, is given the storage itself
   (deviceStorage(), for core/stores.js). clearSaved() deletes every key the app keeps. Every key
   starts with STORAGE_PREFIX. */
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
