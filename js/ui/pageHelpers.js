/* Page helpers: finding elements by id, making text safe inside HTML, and the icons several parts
   of the interface draw (the cart, Edit, the close ×, Paste, Delete). */
// @ts-check

/** The element with this id (every id the code asks for is on the page). @param {string} id */
export const $ = id => /** @type {HTMLElement} */ (document.getElementById(id));
/** The input with this id. @param {string} id */
export const inputWithId = id => /** @type {HTMLInputElement} */ (document.getElementById(id));

/** Text made safe to put in HTML, attributes too. @param {any} text */
export const escapeHtml = text =>
  String(text ?? '').replace(
    /[&<>"']/g,
    c =>
      /** @type {Record<string, string>} */ ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[c]
  );

/** The cart icon, with a mark in its corner: 'plus' (Add to Cart), 'check' (in the Cart) or ''
    (none). @param {'plus' | 'check' | ''} mark */
const cartIcon = mark =>
  `<svg class="cartsvg" viewBox="0 0 26 24" width="25" height="23" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 4.5h2.3l2.3 10c.1.5.5.8 1 .8h8.6c.5 0 .9-.3 1-.8l1.4-6.3"/><path d="M4.6 8h9"/><circle cx="8" cy="19.6" r="1.4"/><circle cx="15.6" cy="19.6" r="1.4"/>${mark ? `<circle cx="20" cy="6" r="5.2" fill="currentColor" stroke="none"/>` + (mark === 'plus' ? '<path class="bm" d="M20 3.6v4.8M17.6 6h4.8" stroke-width="1.8"/>' : '<path class="bm" d="M17.7 6.1l1.6 1.6 3-3.2" stroke-width="1.8"/>') : ''}</svg>`;
export const ADD_TO_CART_ICON = cartIcon('plus'),
  IN_CART_ICON = cartIcon('check'),
  CART_ICON = cartIcon('');

export const EDIT_ICON =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';
/** The small Edit icon of the list menu's rows. */
export const SMALL_EDIT_ICON =
  '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';
/** The small × that deletes a chip. */
export const SMALL_DELETE_ICON =
  '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>';
export const CLOSE_ICON =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
export const PASTE_ICON =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="3" width="8" height="4" rx="1"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/></svg>';
export const TRASH_ICON =
  '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>';

/** Puts text where the cursor is in a box, replacing what is selected. @param {HTMLInputElement | HTMLTextAreaElement} box @param {string} text */
export function insertText(box, text) {
  const start = box.selectionStart ?? box.value.length,
    end = box.selectionEnd ?? box.value.length;
  box.setRangeText(text, start, end, 'end');
}

/** The app's font, for the modules (which take their fonts as inputs). */
export const APP_FONT = 'Archivo, system-ui, sans-serif';
