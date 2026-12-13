/* Interface state: what is shown (the view: the Frequent list, the Cart or a one-off list; the
   category and subcategory chosen; whether bought products are hidden) and whether the person may
   change the shelf, its one owner. */
// @ts-check
import { FREQUENT_LIST } from '../core/lists.js';

/** The Frequent list's view, and the Cart's. */
export const FREQUENT_VIEW = 'all',
  CART_VIEW = 'buy';

/** Whether a view is a one-off list (its id). @param {string} view */
export const isOneOffListView = view =>
  !!view && view !== FREQUENT_VIEW && view !== FREQUENT_LIST && view !== CART_VIEW;

export const {
  view,
  setView,
  category,
  setCategory,
  subcategory,
  setSubcategory,
  hideBought,
  setHideBought,
  canChange,
  setCanChange
} = (() => {
  let shownView = FREQUENT_VIEW,
    shownCategory = '',
    shownSubcategory = '',
    boughtHidden = false,
    mayChange = true;
  return {
    view: () => shownView,
    /** @param {string} value */
    setView: value => {
      shownView = value;
    },
    category: () => shownCategory,
    /** @param {string} value */
    setCategory: value => {
      shownCategory = value;
    },
    subcategory: () => shownSubcategory,
    /** @param {string} value */
    setSubcategory: value => {
      shownSubcategory = value;
    },
    hideBought: () => boughtHidden,
    /** @param {boolean} value */
    setHideBought: value => {
      boughtHidden = value;
    },
    canChange: () => mayChange,
    /** @param {boolean} value */
    setCanChange: value => {
      mayChange = value;
    }
  };
})();

/** The list the view shows (the Frequent list for the Cart too). */
export const listIdOfView = () => (isOneOffListView(view()) ? view() : FREQUENT_LIST);
