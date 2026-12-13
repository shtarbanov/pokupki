/* The app: what is shown (the view: the Frequent list, the Cart or a one-off list; the category
   and subcategory chosen; the search; whether bought products are hidden) and which window is
   open, and the page made of them: the Cart's heading, the top bar, the product grid, the
   floating Cart and Add product buttons, the product and list windows, the message window and
   the toast. The shelf itself is core/shelf.js's; each change to it draws the page again. */
// @ts-check
import { useEffect, useState } from 'react';
import { lists } from '../core/shelf.js';
import { CART_VIEW, FREQUENT_VIEW, isOneOffListView, listIdOfView } from './interfaceState.js';
import { mayChange, shelfStatus, shelfVersion, startShelf } from './shelfConnection.js';
import { savedValue, saveValue } from './browserStorage.js';
import { applyTheme, chosenLayout } from './themeAndLayout.js';
import { TopBar } from './TopBar.jsx';
import { ProductGrid } from './ProductGrid.jsx';
import { ProductWindow } from './ProductWindow.jsx';
import { ListWindow } from './ListWindow.jsx';
import { MessageWindow } from './MessageWindow.jsx';
import { Toast } from './Toast.jsx';
import { CartIcon } from './icons.jsx';
import { products } from '../core/shelf.js';
import { isInCart } from './ProductGrid.jsx';
/** @import { Product } from '../core/shelf.js' */

let started = false;

export function App() {
  shelfVersion.use();
  const canChange = mayChange.use();
  const status = shelfStatus.use();
  const layout = chosenLayout.use();
  const [chosenView, setChosenView] = useState(() => savedValue('view') || FREQUENT_VIEW);
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [hideBought, setHideBought] = useState(false);
  const [search, setSearch] = useState('');
  /** the product window: closed (undefined), adding (null) or editing a product */
  const [editedProduct, setEditedProduct] = useState(
    /** @type {Product | null | undefined} */ (undefined)
  );
  /** the list window: closed (undefined), a new list (null) or a list's id */
  const [editedList, setEditedList] = useState(
    /** @type {string | null | undefined} */ (undefined)
  );

  useEffect(() => {
    if (started) return;
    started = true;
    applyTheme();
    startShelf();
  }, []);

  // a list that is gone (or not yet loaded) shows the Frequent list
  const view =
    !isOneOffListView(chosenView) || lists().some(list => list.id === chosenView)
      ? chosenView
      : FREQUENT_VIEW;

  /** Shows a view from its first category, at the top. @param {string} next */
  function showView(next) {
    setChosenView(next);
    setCategory('');
    setSubcategory('');
    saveValue('view', next);
    window.scrollTo(0, 0);
  }

  const inCart = products().filter(isInCart).length;
  return (
    <>
      <main>
        {view === CART_VIEW && (
          <div className="buyhead" id="cartHeading">
            <strong>
              <span id="cartHeadingIcon">
                <CartIcon />
              </span>
              Cart
            </strong>
            <button
              className="x bx"
              id="closeCart"
              aria-label="Close cart"
              onClick={() => showView(FREQUENT_VIEW)}
            >
              ×
            </button>
          </div>
        )}
        <TopBar
          view={view}
          canChange={canChange}
          search={search}
          onSearch={setSearch}
          onShowView={showView}
          onEditList={setEditedList}
        />
        <ProductGrid
          view={view}
          category={category}
          subcategory={subcategory}
          search={search}
          hideBought={hideBought}
          layout={layout}
          canChange={canChange}
          status={status}
          onCategory={setCategory}
          onSubcategory={setSubcategory}
          onHideBought={setHideBought}
          onEdit={setEditedProduct}
        />
      </main>
      <button
        className="buyfab"
        id="cartButton"
        aria-pressed={view === CART_VIEW}
        onClick={() => showView(view === CART_VIEW ? FREQUENT_VIEW : CART_VIEW)}
      >
        <span id="cartButtonIcon">
          <CartIcon />
        </span>
        Cart
        {inCart > 0 && <b id="cartCount">{inCart}</b>}
      </button>
      {canChange && (
        <button className="fab" id="addProduct" onClick={() => setEditedProduct(null)}>
          + Add product
        </button>
      )}
      {editedProduct !== undefined && (
        <ProductWindow
          product={editedProduct}
          listId={listIdOfView(view)}
          onClose={() => setEditedProduct(undefined)}
        />
      )}
      {editedList !== undefined && (
        <ListWindow
          id={editedList}
          onClose={() => setEditedList(undefined)}
          onCreated={id => setTimeout(() => showView(id), 50)}
          onDeleted={id => view === id && showView(FREQUENT_VIEW)}
          onCategoriesSaved={(listId, { renames, subRenamesOf }) => {
            if (listIdOfView(view) !== listId) return;
            const renamed = renames.get(category);
            if (renamed !== undefined) setCategory(renamed);
            const subRenamed = subRenamesOf.get(category)?.get(subcategory);
            if (subRenamed !== undefined) setSubcategory(subRenamed);
          }}
        />
      )}
      <MessageWindow />
      <Toast />
    </>
  );
}
