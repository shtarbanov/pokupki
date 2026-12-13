/* Floating buttons: the yellow Cart button (shows the Cart, or the Frequent list again), the Cart's
   heading with its close button, and the Add product button. */
// @ts-check
import { $, CART_ICON } from './pageHelpers.js';
import { CART_VIEW, FREQUENT_VIEW, view } from './interfaceState.js';
import { showView } from './productGrid.js';
import { openProductWindow } from './productWindow.js';

/** Draws the cart icons and makes the buttons work. main.js calls it once. */
export function startFloatingButtons() {
  $('cartButtonIcon').innerHTML = CART_ICON;
  $('cartHeadingIcon').innerHTML = CART_ICON;
  $('cartButton').addEventListener('click', () =>
    showView(view() === CART_VIEW ? FREQUENT_VIEW : CART_VIEW)
  );
  $('closeCart').addEventListener('click', () => showView(FREQUENT_VIEW));
  $('addProduct').addEventListener('click', () => openProductWindow(null));
}
