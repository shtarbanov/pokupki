/* Dates: today, dates as text (2026-12-13, as products keep them), when a product is due to be
   bought again, and how long ago something was. */
// @ts-check
/** @import { Product } from './shelf.js' */

/** Today at midnight, local time. */
export const today = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/** A date as text: 2026-12-13. @param {Date} date */
export const isoDate = date =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** The date a text such as 2026-12-13 names, at midnight; null for none.
    @param {string | null | undefined} text */
export const dateFromIso = text => {
  if (!text) return null;
  const [year, month, day] = text.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/** Days until a product of the Frequent list is due to be bought again (0 today, below 0
    overdue), or null when it has no rebuy time. @param {Product} product */
export function daysUntilRebuy(product) {
  const from = product.last || product.start;
  if (!product.every || !from) return null;
  const next = /** @type {Date} (from is a date) */ (dateFromIso(from));
  next.setDate(next.getDate() + Number(product.every));
  return Math.round((next.getTime() - today().getTime()) / 864e5);
}

/** How long ago a date was: 'today', 'yesterday', '12 days ago', '2 mo ago', '1 yr ago'.
    @param {string} text */
export function timeAgo(text) {
  const days = Math.round(
    (today().getTime() - /** @type {Date} */ (dateFromIso(text)).getTime()) / 864e5
  );
  return days <= 0
    ? 'today'
    : days === 1
      ? 'yesterday'
      : days < 31
        ? days + ' days ago'
        : days < 365
          ? Math.round(days / 30) + ' mo ago'
          : Math.round(days / 365) + ' yr ago';
}
