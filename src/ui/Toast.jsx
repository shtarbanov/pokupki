/* Toast: the short message at the bottom of the page, shown with toast(text) from anywhere. After a
   delete or Got it it has Undo, which saves the product as it was. saveProductAndSay() saves a
   product and says so, or says why it could not. */
// @ts-check
import { saveProduct, withoutId } from '../core/shelf.js';
import { smallStore } from './smallStore.js';
/** @import { Product } from '../core/shelf.js' */

/** @typedef {{ text: string, productBefore: Product | null, shown: number }} ToastMessage */

/** The message shown, or null. @type {ReturnType<typeof smallStore<ToastMessage | null>>} */
const shownToast = smallStore(/** @type {ToastMessage | null} */ (null));
/** @type {ReturnType<typeof setTimeout> | undefined} */
let hideTimer;

/** Shows a message: 6 seconds with Undo when given the product as it was, else 2.5.
    @param {string} text @param {Product | null} [productBefore] */
export function toast(text, productBefore = null) {
  shownToast.set({ text, productBefore, shown: Date.now() });
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => shownToast.set(null), productBefore ? 6000 : 2500);
}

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

export function Toast() {
  const message = shownToast.use();
  if (!message) return null;
  const undo = async () => {
    const product = message.productBefore;
    if (!product) return;
    clearTimeout(hideTimer);
    shownToast.set(null);
    await saveProductAndSay(product.id, withoutId(product), 'Undone');
  };
  return (
    <div className="toast" id="toast">
      <span id="toastText">{message.text}</span>
      {message.productBefore && (
        <button id="toastUndo" onClick={undo}>
          Undo
        </button>
      )}
    </div>
  );
}
