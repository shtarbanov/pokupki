/* Drag to reorder (with SortableJS, loaded by index.html from cdnjs as window.Sortable; nothing
   is draggable without it): the cards (a long press on a phone), the category chips, and the
   category chips of the List window. Each drag saves the new order. */
// @ts-check
import { $ } from './pageHelpers.js';
import { listIdOfView } from './interfaceState.js';
import {
  categoryEntries,
  products,
  saveCategories,
  saveProduct,
  withoutId
} from '../core/shelf.js';
import { categoriesAfterDrag, orderAfterDrag } from '../core/productOrder.js';
import { render, shownProducts } from './productGrid.js';
import { reorderCategoryRows } from './listWindow.js';
import { toast } from './toast.js';

/** What every drag shares: a long press on a touch screen, a little movement before it starts. */
const DRAGGING = {
  animation: 150,
  delayOnTouchOnly: true,
  touchStartThreshold: 6,
  forceFallback: true,
  fallbackTolerance: 4,
  ghostClass: 'drag-ghost',
  chosenClass: 'drag-chosen',
  preventOnFilter: false
};

/** Saves the cards' order as the drag left it. */
async function saveProductOrder() {
  const ids = [...$('productGrid').querySelectorAll('.card')].map(
    card => /** @type {string} */ (/** @type {HTMLElement} */ (card).dataset.id)
  );
  for (const [product, order] of orderAfterDrag(shownProducts(), ids, products())) {
    try {
      await saveProduct(product.id, { ...withoutId(product), order });
    } catch {
      toast('Couldn’t save the new order. Try again.');
      break;
    }
  }
}

/** Saves the categories' order as the drag left it. */
async function saveCategoryOrder() {
  const listId = listIdOfView();
  const names = [...$('categoryChips').querySelectorAll('.dc')].map(
    chip => /** @type {string} */ (/** @type {HTMLElement} */ (chip).dataset.cat)
  );
  try {
    await saveCategories(listId, categoriesAfterDrag(categoryEntries(listId), names));
  } catch {
    toast('Couldn’t save the new order. Try again.');
  }
  render();
}

/** Makes the cards and chips draggable. main.js calls it once. */
export function startDragToReorder() {
  const Sortable = window.Sortable;
  if (!Sortable) return;
  /** @param {{ oldIndex: number, newIndex: number }} event */
  const moved = event => event.oldIndex !== event.newIndex;
  Sortable.create($('productGrid'), {
    ...DRAGGING,
    delay: 280,
    filter: '.ov,.links a,.acts button',
    draggable: '.card',
    onEnd: /** @param {any} event */ event => {
      if (moved(event)) saveProductOrder();
    }
  });
  Sortable.create($('categoryChips'), {
    ...DRAGGING,
    delay: 280,
    filter: '',
    draggable: '.dc',
    onEnd: /** @param {any} event */ event => {
      if (moved(event)) saveCategoryOrder();
    }
  });
  Sortable.create($('listCategoryChips'), {
    ...DRAGGING,
    delay: 250,
    filter: '.pdel',
    draggable: '.pex',
    onEnd: /** @param {any} event */ event => {
      if (moved(event)) reorderCategoryRows();
    }
  });
}
