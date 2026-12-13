/* Clear saved data, from Settings: after asking in the message window, deletes everything this app
   keeps in this browser (clearSaved() in browserStorage.js) and starts afresh. On this device that
   is the products too; in Claude the shared database keeps them, and only this browser's settings
   go. Files exported are not touched. */
// @ts-check
import { clearSaved } from './browserStorage.js';
import { isShelfOnThisDevice } from '../core/shelf.js';
import { openMessageWindow } from './MessageWindow.jsx';

/** Deletes the saved data and starts afresh. */
export function clearSavedData() {
  clearSaved();
  location.reload();
}

/** Asks first, saying what is deleted and what is kept. */
export function askToClearSavedData() {
  openMessageWindow({
    title: 'Clear saved data',
    paragraphs: isShelfOnThisDevice()
      ? [
          {
            text: 'Delete your products, lists, categories and settings kept in this browser?'
          },
          {
            text: 'This cannot be undone. To keep your products, Export them first. Files you exported are not affected.',
            note: true
          }
        ]
      : [
          { text: 'Delete the settings kept in this browser (view, layout and theme)?' },
          {
            text: 'Your products and lists are saved in the shared database and are kept.',
            note: true
          }
        ],
    buttons: [
      { name: 'clear', label: 'Clear and start afresh', kind: 'danger', onClick: clearSavedData }
    ]
  });
}
