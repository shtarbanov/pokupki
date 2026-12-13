/* Product window: Add product and Edit product (the dialog #productWindow in index.html). Its
   list, order links (a pasted shop link fills in the name), image link or photo (taken, chosen,
   pasted or dropped, made small enough to keep), name, notes, category (or a new one) and
   subcategory, and under More: rebuy every … days or Already bought, the Cart, more links and
   Delete. */
// @ts-check
import {
  $,
  ADD_TO_CART_ICON,
  IN_CART_ICON,
  PASTE_ICON,
  escapeHtml,
  insertText,
  inputWithId
} from './pageHelpers.js';
import { category, isOneOffListView, listIdOfView, subcategory } from './interfaceState.js';
import {
  categoryNames,
  frequentListName,
  lists,
  newProductId,
  removeProduct,
  subcategoriesOf
} from '../core/shelf.js';
import { FREQUENT_LIST, listIdOf } from '../core/lists.js';
import { addCategory } from '../core/categoryEdits.js';
import { isoDate, today } from '../core/dates.js';
import { isImageLink, linkInText, readSharedText, safeLink } from '../core/links.js';
import { saveProductAndSay, toast } from './toast.js';
/** @import { Product } from '../core/shelf.js' */

/** The category pill that starts a new category. */
const NEW_CATEGORY = '__new';

const productWindow = () => /** @type {HTMLDialogElement} */ ($('productWindow'));
const notesBox = () => /** @type {HTMLTextAreaElement} */ ($('productNotes'));

const { editing, setEditing, photo, setPhoto } = (() => {
  /** the product being edited, null when adding one @type {Product | null} */
  let product = null;
  /** its photo (a data: URL) or image link @type {string | null} */
  let shownPhoto = null;
  return {
    editing: () => product,
    /** @param {Product | null} value */
    setEditing: value => {
      product = value;
    },
    photo: () => shownPhoto,
    /** @param {string | null} value */
    setPhoto: value => {
      shownPhoto = value;
    }
  };
})();

/** A pill of a row of choices. @param {string} attribute @param {string} value @param {string} label @param {boolean} on */
const pill = (attribute, value, label, on) =>
  `<button type="button" class="chip" role="radio" ${attribute}="${escapeHtml(value)}" aria-checked="${on}" aria-pressed="${on}">${label}</button>`;

const chosenList = () => inputWithId('productList').value || FREQUENT_LIST;

/** Shows the chosen category's subcategories, `chosen` picked if it is one. @param {string} chosen */
function showSubcategories(chosen) {
  const categoryName = inputWithId('productCategory').value;
  const subcategories =
    categoryName && categoryName !== NEW_CATEGORY
      ? subcategoriesOf(chosenList(), categoryName)
      : [];
  const value = subcategories.includes(chosen) ? chosen : '';
  inputWithId('productSubcategory').value = value;
  $('productSubcategoryChoices').hidden = !subcategories.length;
  $('productSubcategoryChoices').innerHTML = subcategories
    .map(s => pill('data-sub', s, escapeHtml(s), s === value))
    .join('');
}

/** Shows a list's categories, `chosen` picked if it is one (or New). @param {string} listId @param {string} chosen */
function showCategories(listId, chosen) {
  const categories = categoryNames(listId);
  const value = chosen === NEW_CATEGORY ? NEW_CATEGORY : categories.includes(chosen) ? chosen : '';
  inputWithId('productCategory').value = value;
  $('productCategoryChoices').innerHTML =
    categories.map(c => pill('data-cat', c, escapeHtml(c), c === value)).join('') +
    pill('data-cat', NEW_CATEGORY, '＋ New', value === NEW_CATEGORY);
  $('productNewCategory').hidden = value !== NEW_CATEGORY;
  const product = editing();
  showSubcategories(
    product && product.cat === chosen
      ? product.sub || ''
      : chosen === category()
        ? subcategory()
        : ''
  );
}

/** Puts the product on a list: its pills, and its categories (keeping the one chosen if the list
    has it). @param {string} listId @param {string} [chosen] */
function chooseList(listId, chosen) {
  $('productForm').classList.toggle('isMove', isOneOffListView(listId));
  inputWithId('productList').value = listId;
  $('productListChoices').innerHTML = [{ id: FREQUENT_LIST, name: frequentListName() }, ...lists()]
    .map(
      list =>
        `<button type="button" class="chip" role="radio" data-kind="${escapeHtml(list.id)}" aria-checked="${list.id === listId}" aria-pressed="${list.id === listId}">${escapeHtml(list.name)}</button>`
    )
    .join('');
  const current = inputWithId('productCategory').value;
  showCategories(listId, chosen ?? (current === NEW_CATEGORY ? '' : current));
}

/** Shows whether the product is in the Cart on its button and hint. */
function showCart() {
  const on = inputWithId('productInCart').checked;
  $('productCartButton').setAttribute('aria-pressed', String(on));
  $('productCartButton').innerHTML = on ? IN_CART_ICON : ADD_TO_CART_ICON;
  $('productCartButton').setAttribute('aria-label', on ? 'In Cart, tap to remove' : 'Add to Cart');
  $('productCartHint').textContent = on
    ? 'In your Cart: it shows on your shopping list (the yellow Cart button). Tap to take it out.'
    : 'Not in your Cart. Tap to add it to your shopping list (the yellow Cart button).';
}

/** Makes the notes box as tall as its text, up to 160 pixels. */
function growNotes() {
  const box = notesBox();
  box.style.height = '46px';
  if (box.scrollHeight > box.clientHeight + 1)
    box.style.height = Math.min(box.scrollHeight + 2, 160) + 'px';
  box.style.overflowY = box.scrollHeight > 160 ? 'auto' : 'hidden';
}

/** Keeps only the link of a link box's shared text, and fills in the name from it when the name
    is empty. @param {HTMLInputElement} box */
function readLinkBox(box) {
  const text = box.value;
  const shared = readSharedText(text);
  if (!shared) return;
  if (text.trim() !== shared.link) box.value = shared.link;
  if (shared.name && !inputWithId('productName').value.trim()) {
    inputWithId('productName').value = shared.name;
    $('productNameNote').textContent =
      'Name filled in from the link. Check it, then add a photo if you like.';
    $('productNameNote').hidden = false;
  }
}

/** Puts the clipboard's text in a box (replacing it), then calls after().
    @param {HTMLInputElement} box @param {() => void} after */
async function pasteInto(box, after) {
  try {
    const text = (await navigator.clipboard.readText()).trim();
    if (!text) {
      toast('Clipboard is empty');
      return;
    }
    box.value = text;
    after();
  } catch {
    box.focus();
    toast('Long-press the box and choose Paste');
  }
}

/** Puts the clipboard's text where the cursor is in a box, then calls after().
    @param {HTMLInputElement | HTMLTextAreaElement} box @param {() => void} [after] */
async function pasteText(box, after) {
  try {
    const text = (await navigator.clipboard.readText()).trim();
    if (!text) {
      toast('Clipboard is empty');
      return;
    }
    insertText(box, text);
    box.focus();
    after && after();
  } catch {
    box.focus();
    toast('Long-press the box and choose Paste');
  }
}

/** An order link's row: its box, Paste and ×. @param {string} [link] */
function linkRow(link = '') {
  const row = document.createElement('div');
  row.className = 'linkRow';
  row.innerHTML = `<input type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Product link" value="${escapeHtml(link)}" aria-label="Order link"><button type="button" class="pst" aria-label="Paste">${PASTE_ICON}Paste</button><button type="button" class="x" aria-label="Remove link">×</button>`;
  /** @type {HTMLElement} */ (row.querySelector('.x')).onclick = () => {
    row.remove();
    if (!$('productLinks').children.length) $('productLinks').append(linkRow());
  };
  const box = /** @type {HTMLInputElement} */ (row.querySelector('input'));
  /** @type {HTMLElement} */ (row.querySelector('.pst')).onclick = () =>
    pasteInto(box, () => readLinkBox(box));
  box.addEventListener('paste', () => setTimeout(() => readLinkBox(box), 0));
  box.addEventListener('change', () => readLinkBox(box));
  return row;
}

/** Shows the photo in its tile, or the tile's prompt; an image link that does not load says it
    is saved. */
function showPhoto() {
  const shown = photo();
  $('productPhoto').innerHTML = shown
    ? `<img src="${escapeHtml(shown)}" alt="Product photo" referrerpolicy="no-referrer">`
    : '📷<span>Photo</span><small>or paste</small>';
  $('removeProductPhoto').hidden = !shown;
  const image = $('productPhoto').querySelector('img');
  if (image && isImageLink(shown))
    image.addEventListener(
      'error',
      () => {
        $('productPhoto').innerHTML = '🔗<span>Image link</span><small>saved</small>';
      },
      { once: true }
    );
}

/** Takes the image link's box: a link becomes the photo; emptied, an image link photo goes. */
function readImageLink() {
  const box = inputWithId('productImageLink');
  const inText = linkInText(box.value);
  const link = inText ? safeLink(inText.link) : '';
  if (link) {
    box.value = link;
    setPhoto(link);
    showPhoto();
  } else if (isImageLink(photo())) {
    setPhoto(null);
    showPhoto();
  }
}

/** A photo made small enough to keep (under 170 kB as a JPEG data: URL), trying smaller sizes and
    qualities in turn. @param {Blob} file */
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    for (const [largest, quality] of [
      [900, 0.8],
      [700, 0.72],
      [520, 0.65],
      [400, 0.55]
    ]) {
      const scale = Math.min(1, largest / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d')).drawImage(
        image,
        0,
        0,
        canvas.width,
        canvas.height
      );
      const data = canvas.toDataURL('image/jpeg', quality);
      if (data.length < 170000) return data;
    }
    throw new Error('too big');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Makes an image file the photo (pasted or dropped); false when it is not an image.
    @param {File | null} file */
async function usePhotoFile(file) {
  if (!file || !/^image\//.test(file.type)) return false;
  $('productPhoto').innerHTML = '<span>…</span>';
  try {
    setPhoto(await shrink(file));
    inputWithId('productImageLink').value = '';
    toast('Photo added');
  } catch {
    toast('Couldn’t read that image. Try another one.');
  }
  showPhoto();
  return true;
}

/** Opens the window to edit a product, or to add one (null), on the list shown.
    @param {Product | null} product */
export function openProductWindow(product) {
  setEditing(product || null);
  setPhoto(product?.photo || null);
  inputWithId('productImageLink').value = isImageLink(photo())
    ? /** @type {string} */ (photo())
    : '';
  $('productWindowTitle').textContent = product ? 'Edit product' : 'Add product';
  const chosen = product?.cat || '';
  inputWithId('productNewCategory').value = '';
  inputWithId('productName').value = product?.name || '';
  inputWithId('productRebuyDays').value = product?.every ? String(product.every) : '';
  notesBox().value = product?.notes || '';
  inputWithId('productInCart').checked = !!product?.low;
  showCart();
  inputWithId('productBought').checked = !!product?.done;
  chooseList(product ? listIdOf(product) : listIdOfView(), chosen);
  $('productLinks').innerHTML = '';
  (product?.links?.length ? product.links : [{ u: '' }]).forEach(link =>
    $('productLinks').append(linkRow(link.u))
  );
  /** @type {HTMLDetailsElement} */ ($('productMore')).open = !!(
    product &&
    (product.every || product.low || (product.links || []).length > 1)
  );
  $('deleteProduct').hidden = !product;
  /** @type {HTMLButtonElement} */ ($('saveProduct')).disabled = false;
  showPhoto();
  $('productNameNote').hidden = true;
  productWindow().showModal();
  growNotes();
  if (!product)
    setTimeout(
      () => /** @type {HTMLElement} */ ($('productLinks').querySelector('input')).focus(),
      50
    );
}

/** Saves the product as the window shows it (adding its new category to its list), then closes. */
async function save() {
  const name = inputWithId('productName').value.trim();
  if (!name) {
    inputWithId('productName').focus();
    return;
  }
  const product = editing();
  const links = [...$('productLinks').querySelectorAll('input')]
    .map(box => safeLink(box.value))
    .filter(Boolean)
    .map(u => ({ u }));
  const every = parseInt(inputWithId('productRebuyDays').value, 10);
  const listId = chosenList();
  let categoryName = inputWithId('productCategory').value;
  if (categoryName === NEW_CATEGORY) {
    categoryName = inputWithId('productNewCategory').value.trim();
    if (categoryName && !categoryNames(listId).includes(categoryName)) {
      try {
        await addCategory(listId, categoryName);
      } catch {}
    }
  }
  /** @type {Omit<Product, 'id'>} */
  const saved = {
    ...(typeof product?.order === 'number' ? { order: product.order } : {}),
    name,
    kind: listId,
    cat: categoryName,
    sub:
      categoryName && !$('productSubcategoryChoices').hidden
        ? inputWithId('productSubcategory').value
        : '',
    notes: notesBox().value.trim(),
    links,
    photo: photo() || null,
    created: product?.created || Date.now()
  };
  const bought = inputWithId('productBought').checked,
    inCart = inputWithId('productInCart').checked;
  if (isOneOffListView(listId))
    Object.assign(saved, {
      done: bought,
      every: null,
      low: inCart && !bought,
      last: bought ? product?.last || isoDate(today()) : null
    });
  else
    Object.assign(saved, {
      every: every > 0 ? every : null,
      last: product?.last || null,
      start: product?.start || (every > 0 ? isoDate(today()) : null),
      low: inCart
    });
  /** @type {HTMLButtonElement} */ ($('saveProduct')).disabled = true;
  const id = product ? product.id : newProductId();
  await saveProductAndSay(id, saved, product ? 'Saved' : `Added “${name}”`);
  productWindow().close();
}

/** Makes the window's controls work. main.js calls it once. */
export function startProductWindow() {
  $('productCategoryChoices').addEventListener('click', event => {
    const button = /** @type {HTMLElement | null} */ (
      /** @type {HTMLElement} */ (event.target).closest('[data-cat]')
    );
    if (!button) return;
    const clicked = /** @type {string} */ (button.dataset.cat);
    const next = inputWithId('productCategory').value === clicked ? '' : clicked;
    showCategories(chosenList(), next);
    showSubcategories('');
    if (next === NEW_CATEGORY) inputWithId('productNewCategory').focus();
  });
  $('productSubcategoryChoices').addEventListener('click', event => {
    const button = /** @type {HTMLElement | null} */ (
      /** @type {HTMLElement} */ (event.target).closest('[data-sub]')
    );
    if (!button) return;
    const clicked = /** @type {string} */ (button.dataset.sub);
    showSubcategories(inputWithId('productSubcategory').value === clicked ? '' : clicked);
  });
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let hintTimer;
  $('productCartButton').addEventListener('click', () => {
    inputWithId('productInCart').checked = !inputWithId('productInCart').checked;
    showCart();
    const holder = /** @type {HTMLElement} */ ($('productCartButton').parentElement);
    holder.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => holder.classList.remove('show'), 3000);
  });
  notesBox().addEventListener('input', growNotes);
  $('productListChoices').addEventListener('click', event => {
    const button = /** @type {HTMLElement | null} */ (
      /** @type {HTMLElement} */ (event.target).closest('[data-kind]')
    );
    if (button && button.dataset.kind !== inputWithId('productList').value)
      chooseList(/** @type {string} */ (button.dataset.kind));
  });
  $('addProductLink').addEventListener('click', () => $('productLinks').append(linkRow()));
  $('productWindowClose').addEventListener('click', () => productWindow().close());
  $('removeProductPhoto').addEventListener('click', () => {
    setPhoto(null);
    inputWithId('productImageLink').value = '';
    showPhoto();
  });
  $('pasteProductName').addEventListener('click', () => pasteText(inputWithId('productName')));
  $('pasteProductNotes').addEventListener('click', () => pasteText(notesBox(), growNotes));
  const imageLink = inputWithId('productImageLink');
  imageLink.addEventListener('paste', () => setTimeout(readImageLink, 0));
  /** @type {HTMLElement} */ (document.querySelector('.imgRow .pst')).addEventListener(
    'click',
    () => pasteInto(imageLink, readImageLink)
  );
  imageLink.addEventListener('change', readImageLink);
  imageLink.addEventListener('input', () => {
    if (!imageLink.value.trim()) readImageLink();
  });
  $('productPhotoFile').addEventListener('change', async event => {
    const box = /** @type {HTMLInputElement} */ (event.target);
    const file = box.files && box.files[0];
    box.value = '';
    if (!file) return;
    $('productPhoto').innerHTML = '<span>…</span>';
    try {
      setPhoto(await shrink(file));
      imageLink.value = '';
    } catch {
      toast('Couldn’t read that image. Try another photo.');
    }
    showPhoto();
  });
  productWindow().addEventListener('paste', async event => {
    const item = [...(event.clipboardData?.items || [])].find(
      i => i.kind === 'file' && i.type.startsWith('image/')
    );
    if (!item) return;
    event.preventDefault();
    await usePhotoFile(item.getAsFile());
  });
  const tile = $('productPhoto');
  for (const name of ['dragenter', 'dragover'])
    tile.addEventListener(name, event => {
      event.preventDefault();
      tile.classList.add('drop');
    });
  for (const name of ['dragleave', 'drop'])
    tile.addEventListener(name, () => tile.classList.remove('drop'));
  tile.addEventListener('drop', async event => {
    event.preventDefault();
    const files = /** @type {DragEvent} */ (event).dataTransfer?.files || [];
    const file = [...files].find(f => f.type.startsWith('image/'));
    if (file) await usePhotoFile(file);
  });
  $('productForm').addEventListener('submit', event => {
    event.preventDefault();
    save();
  });
  $('deleteProduct').addEventListener('click', async () => {
    const product = editing();
    if (!product) return;
    productWindow().close();
    try {
      await removeProduct(product.id);
      toast(`Deleted “${product.name}”`, product);
    } catch {
      toast('Couldn’t delete. Try again.');
    }
  });
}
