/* Clear saved data, from Settings: after asking in the message window, deletes everything this app
   keeps in this browser (clearSaved() in browserStorage.js) and starts afresh. On this device that
   is the products too; in Claude the shared database keeps them, and only this browser's settings
   go. Files exported are not touched. */
// @ts-check
import { clearSaved } from './browserStorage.js';
import { isShelfOnThisDevice } from '../core/shelf.js';
import { openMessageWindow } from './_contentForMessageWindowModal.js';

/** Deletes the saved data and starts afresh. */
export function clearSavedData() {
  clearSaved();
  location.reload();
}

/** Asks first, saying what is deleted and what is kept. */
export function askToClearSavedData() {
  const onThisDevice = isShelfOnThisDevice();
  openMessageWindow(
    'Clear saved data',
    onThisDevice
      ? '<p class="messageParagraph">Delete your products, lists, categories and settings kept in this browser?</p><p class="messageParagraph note">This cannot be undone. To keep your products, Export them first. Files you exported are not affected.</p>'
      : '<p class="messageParagraph">Delete the settings kept in this browser (view, layout and theme)?</p><p class="messageParagraph note">Your products and lists are saved in the shared database and are kept.</p>',
    [{ name: 'clear', label: 'Clear and start afresh', kind: 'danger', onClick: clearSavedData }]
  );
}
