/* Product grid: what the page shows under the top bar for the view (the Frequent list, the Cart or
   a one-off list): the category and subcategory chips, a one-off list's progress bar with Hide
   bought, the status line, and the products as cards (a grid, or a list in the List layout),
   filtered by category and search, in order; or a message when there are none. Cards and
   category chips can be dragged to reorder them. */
// @ts-check
import { useRef } from 'react';
import {
  categoryEntries,
  categoryNames,
  lists,
  products,
  saveCategories,
  saveProduct,
  subcategoriesOf,
  withoutId
} from '../core/shelf.js';
import { isOneOffProduct, listTexts } from '../core/lists.js';
import { categoriesAfterDrag, orderAfterDrag, sortForShowing } from '../core/productOrder.js';
import { CART_VIEW, isOneOffListView, listIdOfView } from './interfaceState.js';
import { moved, useSortable } from './dragToReorder.js';
import { ProductCard } from './ProductCard.jsx';
import { toast } from './Toast.jsx';
/** @import { Product } from '../core/shelf.js' */

/** Whether a product is in the Cart (and not bought). @param {Product} product */
export const isInCart = product => !!product.low && !product.done;

/** Whether a product has the search's words in its name, category, notes or links.
    @param {Product} product @param {string} search */
const matches = (product, search) =>
  !search ||
  [product.name, product.cat, product.sub, product.notes, ...(product.links || []).map(l => l.u)]
    .join(' ')
    .toLowerCase()
    .includes(search);

/** Saves the products' order after a drag. @param {Product[]} shown @param {number} from @param {number} to */
async function saveProductOrder(shown, from, to) {
  const ids = moved(shown, from, to).map(p => p.id);
  for (const [product, order] of orderAfterDrag(shown, ids, products())) {
    try {
      await saveProduct(product.id, { ...withoutId(product), order });
    } catch {
      toast('Couldn’t save the new order. Try again.');
      break;
    }
  }
}

/** Saves a list's categories' order after a drag.
    @param {string} listId @param {string[]} names @param {number} from @param {number} to */
async function saveCategoryOrder(listId, names, from, to) {
  try {
    await saveCategories(
      listId,
      categoriesAfterDrag(categoryEntries(listId), moved(names, from, to))
    );
  } catch {
    toast('Couldn’t save the new order. Try again.');
  }
}

/** @param {{ title: string, message: string }} props */
function Empty({ title, message }) {
  return (
    <div className="empty" style={{ gridColumn: '1/-1' }}>
      <strong>{title}</strong>
      {message}
    </div>
  );
}

/** @param {{ view: string, category: string, subcategory: string, search: string,
      hideBought: boolean, layout: string, canChange: boolean,
      status: { text: string, warning: boolean },
      onCategory: (category: string) => void, onSubcategory: (subcategory: string) => void,
      onHideBought: (hide: boolean) => void, onEdit: (product: Product) => void }} props */
export function ProductGrid(props) {
  const { view, search, hideBought, layout, canChange, status } = props;
  const grid = useRef(/** @type {HTMLDivElement | null} */ (null));
  const chips = useRef(/** @type {HTMLDivElement | null} */ (null));
  const all = products();
  const inCartView = view === CART_VIEW;
  const oneOff = isOneOffListView(view);
  const listId = listIdOfView(view);
  const inCart = all.filter(isInCart);
  const onList = oneOff ? all.filter(p => p.kind === view) : [];
  const categories = inCartView
    ? [...new Set(inCart.map(p => p.cat).filter(c => !!c))].sort((a, b) =>
        /** @type {string} */ (a).localeCompare(/** @type {string} */ (b))
      )
    : categoryNames(listId);
  const category = categories.includes(props.category) ? props.category : '';
  const subcategories = category && !inCartView ? subcategoriesOf(listId, category) : [];
  const subcategory = subcategories.includes(props.subcategory) ? props.subcategory : '';
  const pool = oneOff ? onList : inCartView ? inCart : all.filter(p => !isOneOffProduct(p));
  const words = search.trim().toLowerCase();
  const shown = pool
    .filter(p => !(oneOff && hideBought && p.done))
    .filter(p => !category || p.cat === category)
    .filter(p => !subcategory || p.sub === subcategory)
    .filter(p => matches(p, words));
  sortForShowing(shown, oneOff);
  useSortable(
    grid,
    { draggable: '.card', filter: '.ov,.links a,.acts button', delay: 280, on: canChange },
    (from, to) => saveProductOrder(shown, from, to)
  );
  useSortable(chips, { draggable: '.dc', filter: '', delay: 280, on: canChange }, (from, to) =>
    saveCategoryOrder(listId, /** @type {string[]} */ (categories), from, to)
  );
  const bought = onList.filter(p => p.done).length;
  const texts = oneOff ? listTexts(lists(), view) : null;
  /** @type {React.ReactNode} */
  let empty = null;
  if (!shown.length) {
    if (words) empty = <Empty title="No matches" message="Try another search or category." />;
    else if (texts)
      empty = (
        <Empty
          title={
            category
              ? `No ${category} items on the ${texts.name.toLowerCase()} list`
              : texts.emptyTitle
          }
          message={texts.emptyMessage}
        />
      );
    else if (inCartView)
      empty = (
        <Empty
          title="Your cart is empty"
          message="Tap “Add to cart” on any product in your lists. When you’ve bought it, tap “✓ Got it” here."
        />
      );
    else
      empty = (
        <Empty
          title={category ? `Nothing in ${category} yet` : 'Your shelf is empty'}
          message={
            category
              ? 'Tap “+ Add product” to add one here.'
              : 'Tap “+ Add product” to snap or type the first thing you buy regularly.'
          }
        />
      );
  }
  return (
    <>
      <div className="chips" id="categoryChips" ref={chips}>
        {['', ...categories].map(c => (
          <button
            key={c || ' all'}
            className={'chip' + (c && !inCartView ? ' dc' : '')}
            data-cat={c}
            aria-pressed={c === category}
            onClick={() => {
              props.onCategory(/** @type {string} */ (c));
              props.onSubcategory('');
            }}
          >
            {c || 'All'}{' '}
          </button>
        ))}
      </div>
      {subcategories.length > 0 && (
        <div className="subchips" id="subcategoryChips">
          {['', ...subcategories].map(s => (
            <button
              key={s || ' all'}
              className="chip sub"
              data-sub={s}
              aria-pressed={s === subcategory}
              onClick={() => props.onSubcategory(s)}
            >
              {s || 'All ' + category}
            </button>
          ))}
        </div>
      )}
      {oneOff && onList.length > 0 && texts && (
        <div className="progress" id="listProgress">
          <div className="row2">
            <strong>
              {bought} of {onList.length} {texts.bought}
            </strong>
            <label>
              <input
                type="checkbox"
                id="hideBought"
                checked={hideBought}
                onChange={event => props.onHideBought(event.target.checked)}
              />{' '}
              Hide bought
            </label>
          </div>
          <div className="bar">
            <i style={{ width: Math.round((bought / onList.length) * 100) + '%' }} />
          </div>
        </div>
      )}
      {status.text && (
        <p className={'note' + (status.warning ? ' warn' : '')} id="shelfStatus">
          {status.text}
        </p>
      )}
      <div className={'grid' + (layout === 'list' ? ' listv' : '')} id="productGrid" ref={grid}>
        {empty ||
          shown.map(product => (
            <ProductCard
              key={product.id}
              product={product}
              inCartView={inCartView}
              canChange={canChange}
              onEdit={props.onEdit}
            />
          ))}
      </div>
    </>
  );
}
