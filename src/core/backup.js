/* Backups: the shelf as a backup file (JSON, everything) or a spreadsheet (CSV, one row a product),
   reading either back as a plan of what to import, and importing it. Importing only adds and
   updates: nothing already on the shelf is deleted. */
// @ts-check
import {
  categoryEntries,
  frequentListName,
  listIds,
  listName,
  lists,
  newProductId,
  products,
  saveCategories,
  saveLists,
  saveProduct
} from './shelf.js';
import {
  FREQUENT_LIST,
  categoriesForSaving,
  categoryEntry,
  isOneOffProduct,
  listIdOf,
  newListId
} from './lists.js';
import { isoDate, today } from './dates.js';
import { safeLink } from './links.js';
/** @import { Product } from './shelf.js' */
/** @import { CategoryEntry, ListDefinition } from './lists.js' */

/** A row of a spreadsheet to import.
    @typedef {{ list: string, cat: string, sub: string, name: string, notes: string, links: string[],
      low: boolean, every: number | null, last: string | null, done: boolean }} SpreadsheetRow */
/** What a file holds, to import: a backup, or a spreadsheet's rows; summary says what for the
    person to confirm.
    @typedef {{ type: 'backup', data: any, summary: string } |
      { type: 'spreadsheet', data: SpreadsheetRow[], summary: string }} ImportPlan */

/** The whole shelf, as a backup file keeps it. */
export function buildBackup() {
  /** @type {Record<string, any[]>} */
  const categories = {};
  for (const id of listIds()) categories[id] = categoriesForSaving(categoryEntries(id));
  return {
    app: 'pokupki',
    version: 1,
    exported: new Date().toISOString(),
    recName: frequentListName(),
    lists: lists(),
    categories,
    items: products().map(product => ({ ...product }))
  };
}

/** The spreadsheet's columns, in order. */
export const SPREADSHEET_COLUMNS = [
  'List',
  'Category',
  'Subcategory',
  'Name',
  'Notes',
  'Order links',
  'In cart',
  'Rebuy every (days)',
  'Last bought',
  'Bought (one-off lists)'
];

/** A spreadsheet cell, quoted when it needs to be. @param {any} value */
const spreadsheetCell = value => {
  const text = value == null ? '' : String(value);
  return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
};

/** The shelf as a spreadsheet (CSV, with a byte order mark so Excel reads it as UTF-8): one row
    a product, by list, category and name. */
export function buildSpreadsheet() {
  /** @type {(string | number)[][]} */
  const rows = [SPREADSHEET_COLUMNS];
  const ids = listIds();
  const sorted = [...products()].sort(
    (a, b) =>
      ids.indexOf(listIdOf(a)) - ids.indexOf(listIdOf(b)) ||
      (a.cat || '~').localeCompare(b.cat || '~') ||
      a.name.localeCompare(b.name)
  );
  for (const p of sorted)
    rows.push([
      listName(listIdOf(p)),
      p.cat || '',
      p.sub || '',
      p.name,
      p.notes || '',
      (p.links || []).map(link => link.u).join(' '),
      p.low ? 'yes' : '',
      p.every || '',
      p.last || '',
      isOneOffProduct(p) ? (p.done ? 'yes' : '') : ''
    ]);
  return '﻿' + rows.map(row => row.map(spreadsheetCell).join(',')).join('\r\n');
}

/** A spreadsheet's rows of cells (empty rows left out). @param {string} text */
export function parseSpreadsheet(text) {
  text = text.replace(/^\uFEFF/, '');
  const rows = [];
  /** @type {string[]} */
  let row = [];
  let cell = '',
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter(r => r.some(c => c.trim()));
}

const YES = /^(y|yes|true|1|o|예)$/i;

/** What a file holds, to import: a backup (JSON) or a spreadsheet (CSV, its columns found by
    their headings, the name in the first column when none is headed Name). Throws when it is
    neither, or holds no products.
    @param {string} fileName @param {string} text @returns {ImportPlan} */
export function readImportFile(fileName, text) {
  if (/\.json$/i.test(fileName) || text.trim().startsWith('{')) {
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.items)) throw new Error('not a backup');
    const count = data.items.length;
    return {
      type: 'backup',
      data,
      summary: `${count} product${count === 1 ? '' : 's'}, ${(data.lists || []).length + 1} lists and their categories from a Pokupki backup.`
    };
  }
  const rows = parseSpreadsheet(text);
  if (rows.length < 2) throw new Error('no rows');
  const headings = rows[0].map(heading => heading.trim().toLowerCase());
  /** @param {string} name */
  const column = name => headings.findIndex(heading => heading === name.toLowerCase());
  const nameColumn = column('Name') >= 0 ? column('Name') : 0;
  /** @param {string[]} row @param {string} name */
  const cell = (row, name) => (row[column(name)] || '').trim();
  const records = rows
    .slice(1)
    .map(row => ({
      list: cell(row, 'List'),
      cat: cell(row, 'Category'),
      sub: cell(row, 'Subcategory'),
      name: (row[nameColumn] || '').trim(),
      notes: cell(row, 'Notes'),
      links: (row[column('Order links')] || '').split(/\s+/).map(safeLink).filter(Boolean),
      low: YES.test(cell(row, 'In cart')),
      every: parseInt(row[column('Rebuy every (days)')] || '', 10) || null,
      last: /^\d{4}-\d{2}-\d{2}$/.test(cell(row, 'Last bought')) ? cell(row, 'Last bought') : null,
      done: YES.test(cell(row, 'Bought (one-off lists)'))
    }))
    .filter(record => record.name);
  if (!records.length) throw new Error('no products');
  return {
    type: 'spreadsheet',
    data: records,
    summary: `${records.length} product${records.length === 1 ? '' : 's'} from a spreadsheet.`
  };
}

/** Imports what a file holds: its lists and categories added to the shelf's, its products added
    (or, from a backup, updated when the shelf has one with the same id). Returns how many
    products it imported and whether it stopped on an error.
    @param {ImportPlan} plan */
export async function importPlan(plan) {
  let imported = 0;
  try {
    if (plan.type === 'backup') {
      const data = plan.data;
      const have = lists();
      const merged = [...have];
      for (const list of data.lists || [])
        if (list && list.id && !merged.some(x => x.id === list.id))
          merged.push({ id: String(list.id), name: String(list.name || 'List') });
      if (merged.length !== have.length) await saveLists(merged);
      for (const [listId, kept] of Object.entries(data.categories || {})) {
        if (!Array.isArray(kept)) continue;
        const current = categoryEntries(listId);
        const incoming = kept.map(categoryEntry);
        const added = incoming.filter(e => e.name && !current.some(c => c.name === e.name));
        const updated = current.map(c => {
          const match = incoming.find(e => e.name === c.name);
          return match ? { name: c.name, subs: [...new Set([...c.subs, ...match.subs])] } : c;
        });
        if (added.length || JSON.stringify(updated) !== JSON.stringify(current))
          await saveCategories(listId, [...updated, ...added]);
      }
      for (const product of data.items) {
        if (!product || !product.name) continue;
        const id = /^[\w.~:@+-]{1,150}$/.test(product.id || '') ? product.id : newProductId();
        const copy = { ...product };
        delete copy.id;
        await saveProduct(id, copy);
        imported++;
      }
    } else {
      /** @type {ListDefinition[]} */
      let all = lists();
      /** @param {string} name */
      const listFor = name => {
        if (
          !name ||
          name.toLowerCase() === frequentListName().toLowerCase() ||
          /^(frequent|recurring)/i.test(name)
        )
          return FREQUENT_LIST;
        let list = all.find(x => x.name.toLowerCase() === name.toLowerCase());
        if (!list) {
          list = { id: newListId(), name };
          all = [...all, list];
        }
        return list.id;
      };
      const records = plan.data.map(record => ({ ...record, kind: listFor(record.list) }));
      if (all.length !== lists().length) await saveLists(all);
      /** @type {Record<string, Map<string, Set<string>>>} */
      const byList = {};
      for (const record of records) {
        if (!record.cat) continue;
        const categories = (byList[record.kind] ??= new Map());
        if (!categories.has(record.cat)) categories.set(record.cat, new Set());
        if (record.sub) /** @type {Set<string>} */ (categories.get(record.cat)).add(record.sub);
      }
      for (const [listId, categories] of Object.entries(byList)) {
        /** @type {CategoryEntry[]} */
        const current = categoryEntries(listId);
        let changed = false;
        for (const [name, subs] of categories) {
          let entry = current.find(x => x.name === name);
          if (!entry) {
            entry = { name, subs: [] };
            current.push(entry);
            changed = true;
          }
          for (const sub of subs)
            if (!entry.subs.includes(sub)) {
              entry.subs = [...entry.subs, sub];
              changed = true;
            }
        }
        if (changed) await saveCategories(listId, current);
      }
      for (const record of records) {
        /** @type {Omit<Product, 'id'>} */
        const product = {
          name: record.name,
          kind: record.kind,
          cat: record.cat,
          sub: record.sub,
          notes: record.notes,
          links: record.links.map(u => ({ u })),
          photo: null,
          created: Date.now() + imported,
          low: record.low && !record.done
        };
        if (record.kind === FREQUENT_LIST)
          Object.assign(product, {
            every: record.every,
            last: record.last,
            start: record.every && !record.last ? isoDate(today()) : null
          });
        else
          Object.assign(product, {
            done: record.done,
            every: null,
            last: record.done ? record.last || isoDate(today()) : null
          });
        await saveProduct(newProductId(), product);
        imported++;
      }
    }
    return { imported, failed: false };
  } catch {
    return { imported, failed: true };
  }
}
