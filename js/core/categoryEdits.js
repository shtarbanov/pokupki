/* Category edits: saving a list's categories as the List window leaves them (some renamed, some
   new, some deleted, subcategories too), and moving the list's products along: a product in a
   renamed category or subcategory follows it, one in a deleted one is left with none. */
// @ts-check
import { categoryEntries, products, saveCategories, saveProduct, withoutId } from './shelf.js';
import { listIdOf } from './lists.js';
/** @import { CategoryEntry } from './lists.js' */

/** A category as the List window leaves it: the name it had ('' for a new one), its name now
    ('' to delete it), its subcategories now and, for each it had, its name now ('' deleted).
    @typedef {{ was: string, name: string, subs: string[], subRenames: Map<string, string> }} CategoryEdit */

/** Saves a list's categories from the List window's rows, in their order (rows with the same name
    are joined), then moves the list's products along. Returns the renames, for the interface to
    keep the category and subcategory shown: categories (old name to new) and each old category's
    subcategories.
    @param {string} listId @param {CategoryEdit[]} rows */
export async function saveCategoryEdits(listId, rows) {
  const subRenamesOf = new Map(rows.filter(row => row.was).map(row => [row.was, row.subRenames]));
  /** @type {CategoryEntry[]} */
  const entries = [];
  for (const row of rows) {
    if (!row.name) continue;
    const entry = entries.find(e => e.name === row.name);
    if (entry) entry.subs = [...new Set([...entry.subs, ...row.subs])];
    else entries.push({ name: row.name, subs: row.subs });
  }
  const names = entries.map(entry => entry.name);
  const renames = new Map(
    rows.filter(row => row.was && row.name && row.name !== row.was).map(row => [row.was, row.name])
  );
  const kept = new Set(rows.filter(row => row.was && row.name).map(row => row.was));
  await saveCategories(listId, entries);
  for (const product of products()) {
    if (!product.cat || listIdOf(product) !== listId) continue;
    const category = renames.has(product.cat)
      ? /** @type {string} */ (renames.get(product.cat))
      : kept.has(product.cat) || names.includes(product.cat)
        ? product.cat
        : '';
    const entry = entries.find(e => e.name === category);
    const subRenames = subRenamesOf.get(product.cat);
    const renamedSub =
      product.sub && subRenames && subRenames.has(product.sub)
        ? subRenames.get(product.sub)
        : product.sub;
    const subcategory = renamedSub && entry && entry.subs.includes(renamedSub) ? renamedSub : '';
    if (category !== product.cat || subcategory !== (product.sub || ''))
      await saveProduct(product.id, { ...withoutId(product), cat: category, sub: subcategory });
  }
  return { renames, subRenamesOf };
}

/** Adds a category to a list (when a product is saved in a new one). Nothing when it has it.
    @param {string} listId @param {string} name */
export async function addCategory(listId, name) {
  const entries = categoryEntries(listId);
  if (entries.some(entry => entry.name === name)) return;
  await saveCategories(listId, [...entries, { name, subs: [] }]);
}
