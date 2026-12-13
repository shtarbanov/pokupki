/* Shelf connection: at start, connects the shelf (core/shelf.js) to the shared database when the
   page runs in Claude (window.claude gives one), else to this browser's storage, and keeps the
   status line under the chips saying where the list is kept, and when it cannot be reached. Also
   finds whether the person may change the shelf (in Claude, one shared to them to view only may
   not). */
// @ts-check
import { $ } from './pageHelpers.js';
import {
  FREQUENT_VIEW,
  canChange,
  isOneOffListView,
  setCanChange,
  setView,
  view
} from './interfaceState.js';
import { connectShelf, lists } from '../core/shelf.js';
import { databaseStore, deviceStore } from '../core/stores.js';
import { onCoreEvent } from '../core/coreEvents.js';
import { deviceStorage } from './browserStorage.js';
import { render } from './productGrid.js';
import { renderListMenu } from './topBar.js';

/** Shows a status line (a warning in red), or none. @param {string} text @param {boolean} [warning] */
function showStatus(text, warning) {
  const status = $('shelfStatus');
  status.textContent = text || '';
  status.className = 'note' + (warning ? ' warn' : '');
  status.hidden = !text;
}

/** Connects the shelf and draws it as it comes, each change again. main.js calls it once, last. */
export async function startShelf() {
  onCoreEvent('categories', () => render());
  onCoreEvent('lists', () => {
    if (isOneOffListView(view()) && !lists().some(list => list.id === view()))
      setView(FREQUENT_VIEW);
    renderListMenu();
    render();
  });
  let database = null;
  try {
    database = window.claude ? await window.claude.use('db') : null;
  } catch {
    database = null;
  }
  if (database) {
    try {
      const user = await /** @type {NonNullable<Window['claude']>} */ (window.claude).use('user');
      if (user && user.can) {
        const allowed = await user.can('data.write');
        if (allowed === false) setCanChange(false);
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
        showStatus(canChange() ? '' : 'You can view this list but not change it.');
      }
      render();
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
    showStatus('Saving on this device only, so items won’t appear on your other devices.', false);
    onCoreEvent('products', () => render());
    connectShelf(deviceStore(deviceStorage()), () => {});
  }
  if (!canChange()) $('addProduct').hidden = true;
}
