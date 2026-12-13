/* Product grid: what the page shows under the top bar for the view (the Frequent list, the Cart or
   a one-off list): the category and subcategory chips, a one-off list's progress bar, and the
   products as cards (a grid, or a list in the List layout), filtered by category and search.
   Each card's Edit, Add to Cart and Got it buttons. showView() changes the view. */
// @ts-check
import {
  $,
  ADD_TO_CART_ICON,
  EDIT_ICON,
  IN_CART_ICON,
  escapeHtml,
  inputWithId
} from './pageHelpers.js';
import {
  CART_VIEW,
  FREQUENT_VIEW,
  canChange,
  category,
  hideBought,
  isOneOffListView,
  listIdOfView,
  setCategory,
  setHideBought,
  setSubcategory,
  setView,
  subcategory,
  view
} from './interfaceState.js';
import {
  categoryNames,
  frequentListName,
  lists,
  products,
  saveProduct,
  subcategoriesOf,
  withoutId
} from '../core/shelf.js';
import { isOneOffProduct, listTexts } from '../core/lists.js';
import { daysUntilRebuy, isoDate, timeAgo, today } from '../core/dates.js';
import { isImageLink, siteOf } from '../core/links.js';
import { initialOf, pictureFor } from '../core/productPictures.js';
import { sortForShowing } from '../core/productOrder.js';
import { saveProductAndSay, toast } from './toast.js';
import { renderListMenu } from './topBar.js';
import { openProductWindow } from './productWindow.js';
import { saveValue } from './browserStorage.js';
/** @import { Product } from '../core/shelf.js' */

/** Whether a product is in the Cart (and not bought). @param {Product} product */
export const isInCart = product => !!product.low && !product.done;

export const { shownProducts, render } = (() => {
  /** the products shown, in order (for dragging) @type {Product[]} */
  let shown = [];
  return {
    shownProducts: () => shown,
    /** Draws what the view shows. */
    render() {
      const search = inputWithId('search').value.trim().toLowerCase();
      const all = products();
      const inCart = all.filter(isInCart),
        frequent = all.filter(p => !isOneOffProduct(p));
      /** @param {string} id */
      const leftOn = id => all.filter(p => p.kind === id && !p.done).length;
      const oneOff = isOneOffListView(view());
      const onList = oneOff ? all.filter(p => p.kind === view()) : [],
        leftOnList = onList.filter(p => !p.done);
      {
        const left = oneOff ? all.filter(p => p.kind === view() && !p.done).length : 0;
        $('listButtonCount').textContent = String(left);
        $('listButtonCount').hidden = !left;
      }
      $('cartCount').textContent = String(inCart.length);
      $('cartCount').hidden = !inCart.length;
      $('cartHeading').hidden = view() !== CART_VIEW;
      for (const badge of /** @type {NodeListOf<HTMLElement>} */ (
        document.querySelectorAll('[data-n]')
      )) {
        const left = leftOn(/** @type {string} */ (badge.dataset.n));
        badge.textContent = String(left);
        badge.hidden = !left;
      }
      const categories =
        view() === CART_VIEW
          ? [...new Set(inCart.map(p => p.cat).filter(Boolean))].sort((a, b) =>
              /** @type {string} */ (a).localeCompare(/** @type {string} */ (b))
            )
          : categoryNames(listIdOfView());
      if (category() && !categories.includes(category())) setCategory('');
      const subcategories =
        category() && view() !== CART_VIEW ? subcategoriesOf(listIdOfView(), category()) : [];
      if (subcategory() && !subcategories.includes(subcategory())) setSubcategory('');
      const pool = oneOff ? onList : view() === CART_VIEW ? inCart : frequent;
      $('listProgress').hidden = !oneOff || !onList.length;
      if (oneOff && onList.length) {
        const bought = onList.length - leftOnList.length;
        $('listProgress').innerHTML =
          `<div class="row2"><strong>${bought} of ${onList.length} ${listTexts(lists(), view()).bought}</strong><label><input type="checkbox" id="hideBought" ${hideBought() ? 'checked' : ''}> Hide bought</label></div><div class="bar"><i style="width:${Math.round((bought / onList.length) * 100)}%"></i></div>`;
      }
      $('categoryChips').innerHTML = ['', ...categories]
        .map(
          c =>
            `<button class="chip${c && view() !== CART_VIEW ? ' dc' : ''}" data-cat="${escapeHtml(c)}" aria-pressed="${c === category()}">${c ? escapeHtml(c) : 'All'} </button>`
        )
        .join('');
      $('subcategoryChips').hidden = !subcategories.length;
      $('subcategoryChips').innerHTML = subcategories.length
        ? ['', ...subcategories]
            .map(
              s =>
                `<button class="chip sub" data-sub="${escapeHtml(s)}" aria-pressed="${s === subcategory()}">${s ? escapeHtml(s) : 'All ' + escapeHtml(category())}</button>`
            )
            .join('')
        : '';
      const list = pool
        .filter(p => !(oneOff && hideBought() && p.done))
        .filter(p => !category() || p.cat === category())
        .filter(p => !subcategory() || p.sub === subcategory())
        .filter(
          p =>
            !search ||
            [p.name, p.cat, p.sub, p.notes, ...(p.links || []).map(link => link.u)]
              .join(' ')
              .toLowerCase()
              .includes(search)
        );
      sortForShowing(list, oneOff);
      shown = list;
      /** @param {string} title @param {string} message */
      const empty = (title, message) => {
        $('productGrid').innerHTML =
          `<div class="empty" style="grid-column:1/-1"><strong>${title}</strong>${message}</div>`;
      };
      if (!list.length) {
        if (search) return empty('No matches', 'Try another search or category.');
        if (oneOff) {
          const texts = listTexts(lists(), view());
          return empty(
            category()
              ? `No ${escapeHtml(category())} items on the ${texts.name.toLowerCase()} list`
              : texts.emptyTitle,
            texts.emptyMessage
          );
        }
        if (view() === CART_VIEW)
          return empty(
            'Your cart is empty',
            'Tap “Add to cart” on any product in your lists. When you’ve bought it, tap “✓ Got it” here.'
          );
        return empty(
          category() ? `Nothing in ${escapeHtml(category())} yet` : 'Your shelf is empty',
          category()
            ? 'Tap “+ Add product” to add one here.'
            : 'Tap “+ Add product” to snap or type the first thing you buy regularly.'
        );
      }
      $('productGrid').innerHTML = list.map(card).join('');
    }
  };
})();

/** A card's Edit button, and its Add to Cart button (not in the Cart, nor once bought).
    @param {Product} product */
function cardButtons(product) {
  const edit = `<button class="ov ov-edit" data-act="edit" aria-label="Edit" title="Edit">${EDIT_ICON}</button>`;
  if (view() === CART_VIEW || product.done) return edit;
  return (
    edit +
    `<button class="ov ov-cart" data-act="low" aria-pressed="${!!product.low}" aria-label="${product.low ? 'In Cart, tap to remove' : 'Add to Cart'}" title="${product.low ? 'In your Cart. Tap to remove' : 'Add to Cart'}">${product.low ? IN_CART_ICON : ADD_TO_CART_ICON}</button>`
  );
}
/** In the Cart, a card's Got it button. */
const cartActions = () =>
  view() === CART_VIEW
    ? `<div class="acts"><button class="btn pri got" data-act="got">✓ Got it</button></div>`
    : '';
/** In the Cart, the list a product is from. @param {Product} product */
const fromList = product =>
  view() === CART_VIEW
    ? `<div class="from">${escapeHtml(isOneOffProduct(product) ? listTexts(lists(), /** @type {string} */ (product.kind)).name : frequentListName())}</div>`
    : '';

/** A product's card: its photo (or generic picture, or first letter), tags (due, bought),
    buttons, category, name, when it was bought and its order links. @param {Product} product */
function card(product) {
  const oneOff = isOneOffProduct(product);
  const daysLeft = oneOff ? null : daysUntilRebuy(product);
  const due = daysLeft !== null && daysLeft <= 0;
  const tags = oneOff
    ? product.done
      ? '<span class="pill ok">✓ Bought</span>'
      : ''
    : due
      ? `<span class="pill due">${daysLeft === 0 ? 'Due today' : 'Overdue'}</span>`
      : '';
  const meta = oneOff
    ? ''
    : [
        due ? `<span class="duet">${daysLeft === 0 ? 'Due today' : 'Overdue'}</span>` : '',
        product.last ? 'Bought ' + timeAgo(product.last) : '',
        daysLeft !== null && daysLeft > 0 ? `next in ${daysLeft} day${daysLeft > 1 ? 's' : ''}` : ''
      ]
        .filter(Boolean)
        .join(' · ');
  const links = (product.links || [])
    .map(
      link =>
        `<a href="${escapeHtml(link.u)}" target="_blank" rel="noopener noreferrer">Order at ${escapeHtml(siteOf(link.u))} ↗</a>`
    )
    .join('');
  const picture = pictureFor(product);
  const fallback = picture
    ? `<img src="img/${picture.file}.webp" alt="" loading="lazy" draggable="false">`
    : escapeHtml(initialOf(product));
  const photo = product.photo;
  const linked = isImageLink(photo);
  return `<article class="card${oneOff && product.done ? ' done' : ''}" data-id="${escapeHtml(product.id)}">
    <div class="phwrap">
    <button class="ph${photo && !linked ? '' : ' g-' + (picture ? picture.group : 'none')}" data-act="edit" aria-label="Edit ${escapeHtml(product.name)}">${photo ? `<img src="${escapeHtml(photo)}" alt="" loading="lazy"${linked ? ' class="rem" referrerpolicy="no-referrer"' : ''}>` : ''}${!photo || linked ? `<span class="${picture ? 'emo' : ''} fb">${fallback}</span>` : ''}</button>
    <div class="tagline">${tags}</div>
    ${canChange() ? cardButtons(product) : ''}</div>
    <div class="body">${fromList(product)}${product.cat ? `<div class="cat">${escapeHtml(product.cat)}${product.sub ? ' · ' + escapeHtml(product.sub) : ''}</div>` : ''}<div class="name">${escapeHtml(product.name)}</div>
      ${meta ? `<div class="meta">${meta}</div>` : ''}${links && !(oneOff && product.done) ? `<div class="links">${links}</div>` : ''}</div>
    ${canChange() ? cartActions() : ''}
  </article>`;
}

/** Shows a view: the Frequent list ('all'), the Cart ('buy') or a one-off list (its id; a list
    that is gone shows the Frequent list), from its first category, at the top. @param {string} next */
export function showView(next) {
  if (next !== FREQUENT_VIEW && next !== CART_VIEW && !lists().some(list => list.id === next))
    next = FREQUENT_VIEW;
  setView(next);
  setCategory('');
  renderListMenu();
  saveValue('view', next);
  render();
  window.scrollTo(0, 0);
}

/** Makes the cards' buttons, the chips and Hide bought work. main.js calls it once. */
export function startProductGrid() {
  $('productGrid').addEventListener('click', event => {
    const button = /** @type {HTMLElement | null} */ (
      /** @type {HTMLElement} */ (event.target).closest('[data-act]')
    );
    if (!button) return;
    const cardElement = /** @type {HTMLElement} */ (button.closest('.card'));
    const product = products().find(p => p.id === cardElement.dataset.id);
    if (!product) return;
    const action = button.dataset.act;
    if (action === 'edit') {
      if (canChange()) openProductWindow(product);
      return;
    }
    if (action === 'got') {
      const before = { ...product };
      const after = { ...withoutId(product), low: false, last: isoDate(today()) };
      if (isOneOffProduct(product)) after.done = true;
      saveProduct(product.id, after)
        .then(() => toast(`Got “${product.name}” ✓`, before))
        .catch(() => toast('Couldn’t save. Try again.'));
    }
    if (action === 'low')
      saveProductAndSay(
        product.id,
        { ...withoutId(product), low: !product.low },
        product.low ? `Removed “${product.name}” from Cart` : `Added “${product.name}” to Cart`
      );
  });
  $('categoryChips').addEventListener('click', event => {
    const chip = /** @type {HTMLElement | null} */ (
      /** @type {HTMLElement} */ (event.target).closest('.chip')
    );
    if (!chip) return;
    if ('sub' in chip.dataset) setSubcategory(/** @type {string} */ (chip.dataset.sub));
    else {
      setCategory(/** @type {string} */ (chip.dataset.cat));
      setSubcategory('');
    }
    render();
  });
  $('subcategoryChips').addEventListener('click', event => {
    const chip = /** @type {HTMLElement | null} */ (
      /** @type {HTMLElement} */ (event.target).closest('.chip')
    );
    if (chip && 'sub' in chip.dataset) {
      setSubcategory(/** @type {string} */ (chip.dataset.sub));
      render();
    }
  });
  $('listProgress').addEventListener('change', event => {
    const box = /** @type {HTMLInputElement} */ (event.target);
    if (box.id === 'hideBought') {
      setHideBought(box.checked);
      render();
    }
  });
  // an image link that does not load leaves the generic picture under it
  document.addEventListener(
    'error',
    event => {
      const image = /** @type {HTMLElement} */ (event.target);
      if (image.tagName === 'IMG' && image.classList.contains('rem')) image.remove();
    },
    true
  );
}
