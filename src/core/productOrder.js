/* Product order: the order products are shown in (the person's own, once they have dragged some,
   else by name; on a one-off list, bought ones last), and the order values a drag leaves, given
   so that products hidden by a filter keep their places. Categories are reordered the same way. */
// @ts-check
/** @import { Product } from './shelf.js' */
/** @import { CategoryEntry } from './lists.js' */

/** By the person's order (products with one first), then by name. @param {Product} a @param {Product} b */
export const byOrder = (a, b) => {
  const aHas = typeof a.order === 'number',
    bHas = typeof b.order === 'number';
  return aHas && bHas
    ? /** @type {number} */ (a.order) - /** @type {number} */ (b.order)
    : aHas
      ? -1
      : bHas
        ? 1
        : a.name.localeCompare(b.name);
};

/** Sorts products as they are shown: on a one-off list, bought ones last.
    @param {Product[]} list @param {boolean} oneOffList */
export const sortForShowing = (list, oneOffList) =>
  oneOffList
    ? list.sort((a, b) => Number(!!a.done) - Number(!!b.done) || byOrder(a, b))
    : list.sort(byOrder);

/** The order values to save after a drag: `shown` the products as they were shown before it,
    `ids` their ids in the order the drag left. The values they had (missing ones made up to
    follow the one before) are given out again in the new order, so the products not shown keep
    their places. Returns only the products whose order changes, each with its new order.
    @param {Product[]} shown @param {string[]} ids @param {Product[]} all
    @returns {[Product, number][]} */
export function orderAfterDrag(shown, ids, all) {
  const byId = new Map(all.map(p => [p.id, p]));
  const values = [];
  let previous = -Infinity;
  for (const product of shown) {
    const kept = byId.get(product.id)?.order;
    let value = typeof kept === 'number' ? kept : previous === -Infinity ? 0 : previous + 1;
    if (value <= previous) value = previous + 1;
    values.push(value);
    previous = value;
  }
  values.sort((a, b) => a - b);
  /** @type {[Product, number][]} */
  const changes = [];
  ids.forEach((id, i) => {
    const product = byId.get(id);
    if (product && product.order !== values[i]) changes.push([product, values[i]]);
  });
  return changes;
}

/** A list's categories after a drag: those dragged in their new order (`names`), then the rest.
    @param {CategoryEntry[]} entries @param {string[]} names */
export function categoriesAfterDrag(entries, names) {
  const byName = new Map(entries.map(entry => [entry.name, entry]));
  return [
    .../** @type {CategoryEntry[]} */ (names.map(name => byName.get(name)).filter(Boolean)),
    ...entries.filter(entry => !names.includes(entry.name))
  ];
}
