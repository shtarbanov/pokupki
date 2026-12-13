/* Shelf connection: at start, connects the shelf (core/shelf.js) to the shared database when the
   page runs in Claude (window.claude gives one), else to this browser's storage; says where the
   list is kept and when it cannot be reached (the status line under the chips), and whether the
   person may change the shelf (in Claude, one shared to them to view only may not). Every change
   to the shelf adds one to shelfVersion, which App reads, so the page is drawn again. */
// @ts-check
import { connectShelf } from '../core/shelf.js';
import { databaseStore, deviceStore } from '../core/stores.js';
import { onCoreEvent } from '../core/coreEvents.js';
import { deviceStorage } from './browserStorage.js';
import { smallStore } from './smallStore.js';

/** How many times the shelf has changed (components read it with shelfVersion.use()). */
export const shelfVersion = smallStore(0);
/** The status line: its text ('' for none), and whether it is a warning. */
export const shelfStatus = smallStore({ text: 'Loading your list…', warning: false });
/** Whether the person may change the shelf. */
export const mayChange = smallStore(true);

/** @param {string} text @param {boolean} [warning] */
const showStatus = (text, warning = false) => shelfStatus.set({ text, warning });
const changed = () => shelfVersion.set(shelfVersion.get() + 1);

/** Connects the shelf, and has the page drawn again at each change. App calls it once. */
export async function startShelf() {
  onCoreEvent('categories', changed);
  onCoreEvent('lists', changed);
  let database = null;
  try {
    database = window.claude ? await window.claude.use('db') : null;
  } catch {}
  if (database) {
    try {
      const user = await /** @type {NonNullable<Window['claude']>} */ (window.claude).use('user');
      if (user && user.can) {
        const allowed = await user.can('data.write');
        if (allowed === false) mayChange.set(false);
      }
    } catch {}
    const notYet = setTimeout(
      () =>
        showStatus(
          'Can’t reach your saved list yet. Check your connection; it will update by itself.',
          true
        ),
      10000
    );
    onCoreEvent('products', metadata => {
      if (!metadata || !metadata.fromCache) {
        clearTimeout(notYet);
        showStatus(mayChange.get() ? '' : 'You can view this list but not change it.');
      }
      changed();
    });
    connectShelf(databaseStore(database), error => {
      clearTimeout(notYet);
      showStatus(
        error && error.code === 'revoked'
          ? 'This list is no longer available here.'
          : 'Lost the connection to your saved list. Reload the page to try again.',
        true
      );
    });
  } else {
    showStatus('Saving on this device only, so items won’t appear on your other devices.');
    onCoreEvent('products', changed);
    connectShelf(deviceStore(deviceStorage()), () => {});
  }
}
