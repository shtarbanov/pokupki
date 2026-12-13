/* What the interface calls the views: the Frequent list's ('all'), the Cart's ('buy'), or a
   one-off list's id. */
// @ts-check
import { FREQUENT_LIST } from '../core/lists.js';

/** The Frequent list's view, and the Cart's. */
export const FREQUENT_VIEW = 'all',
  CART_VIEW = 'buy';

/** Whether a view is a one-off list (its id). @param {string} view */
export const isOneOffListView = view =>
  !!view && view !== FREQUENT_VIEW && view !== FREQUENT_LIST && view !== CART_VIEW;

/** The list a view shows (the Frequent list for the Cart too). @param {string} view */
export const listIdOfView = view => (isOneOffListView(view) ? view : FREQUENT_LIST);
