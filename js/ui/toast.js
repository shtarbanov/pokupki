/* Toast: the short message at the bottom of the page. After a delete or Got it it has Undo, which
   saves the product as it was. (Not the toastMessage module: that one has no buttons.) */
// @ts-check
import { $ } from './pageHelpers.js';
import { saveProduct, withoutId } from '../core/shelf.js';
/** @import { Product } from '../core/shelf.js' */

export const { toast, startToast } = (() => {
  /** the product Undo puts back @type {Product | null} */
  let undoProduct = null;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let hideTimer;
  /** Shows a message: 6 seconds with Undo when given the product as it was, else 2.5.
      @param {string} text @param {Product | null} [productBefore] */
  function showToast(text, productBefore = null) {
    $('toastText').textContent = text;
    $('toastUndo').hidden = !productBefore;
    $('toast').hidden = false;
    if (productBefore) undoProduct = productBefore;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(
      () => {
        $('toast').hidden = true;
        if (productBefore) undoProduct = null;
      },
      productBefore ? 6000 : 2500
    );
  }
  return {
    toast: showToast,
    /** Makes Undo work. main.js calls it once. */
    startToast() {
      $('toastUndo').addEventListener('click', async () => {
        if (!undoProduct) return;
        const product = undoProduct;
        undoProduct = null;
        $('toast').hidden = true;
        await saveProductAndSay(product.id, withoutId(product), 'Undone');
      });
    }
  };
})();

/** Saves a product, then says `done` (if given); says why when it could not.
    @param {string} id @param {Omit<Product, 'id'>} product @param {string} [done] */
export async function saveProductAndSay(id, product, done) {
  try {
    await saveProduct(id, product);
    if (done) toast(done);
  } catch (error) {
    toast(
      error && /** @type {any} */ (error).code === 'quota_exceeded'
        ? 'Storage is full: remove some items or photos.'
        : 'Couldn’t save. Check your connection and try again.'
    );
  }
}
