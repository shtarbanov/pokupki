/* List window: New list and Edit list (the dialog #listWindow in index.html): the list's name and
   its categories as chips (tap one to rename it and edit its subcategories, × to delete it, drag
   to reorder, ＋ New to add one), Save, and Delete list for a one-off list with no products. Each
   category is a hidden row in #listCategoryRows; the chips are drawn from the rows. */
// @ts-check
import { $, SMALL_DELETE_ICON, escapeHtml, inputWithId } from './pageHelpers.js';
import {
  FREQUENT_VIEW,
  category,
  listIdOfView,
  setCategory,
  setSubcategory,
  subcategory,
  view
} from './interfaceState.js';
import {
  categoryEntries,
  frequentListName,
  lists,
  products,
  saveFrequentListName,
  saveLists
} from '../core/shelf.js';
import { FREQUENT_LIST, newListId } from '../core/lists.js';
import { saveCategoryEdits } from '../core/categoryEdits.js';
import { render, showView } from './productGrid.js';
import { toast } from './toast.js';
/** @import { CategoryEdit } from '../core/categoryEdits.js' */

const listWindow = () => /** @type {HTMLDialogElement} */ ($('listWindow'));
const categoryRows = () => /** @type {HTMLElement[]} */ ([...$('listCategoryRows').children]);
const nameOfRow = /** @param {Element} row */ row =>
  /** @type {HTMLInputElement} */ (row.querySelector('.cn')).value.trim();

const { editedList, setEditedList } = (() => {
  /** the list edited: its id, 'regular' for the Frequent list, null for a new one @type {string | null} */
  let id = null;
  return {
    editedList: () => id,
    /** @param {string | null} value */
    setEditedList: value => {
      id = value;
    }
  };
})();

/** A subcategory's chip: its name box and ×. @param {string} name @param {string} was its name before ('' for a new one) */
function subcategoryChip(name, was) {
  const chip = document.createElement('span');
  chip.className = 'subChip';
  chip.dataset.orig = was ?? '';
  chip.innerHTML = `<input class="sn" value="${escapeHtml(name)}" aria-label="Subcategory name" size="${Math.max(2, name.length || 4)}"><button type="button" class="sx" aria-label="Delete subcategory">${SMALL_DELETE_ICON}</button>`;
  const box = /** @type {HTMLInputElement} */ (chip.querySelector('.sn'));
  box.addEventListener('input', () => (box.size = Math.max(2, box.value.length || 4)));
  /** @type {HTMLElement} */ (chip.querySelector('.sx')).onclick = () => chip.remove();
  return chip;
}

/** A category's row: its name and its subcategories' chips with ＋ New.
    @param {string} name @param {string} was its name before ('' for a new one) @param {string[]} [subcategories] */
function categoryRow(name, was, subcategories = []) {
  const row = document.createElement('div');
  row.className = 'catRow';
  row.dataset.orig = was ?? '';
  row.innerHTML = `<div class="fl">Category name</div><div class="catLine"><input class="cn" value="${escapeHtml(name)}" aria-label="Category name" placeholder="e.g. Car"></div>
  <div class="subBox" hidden><div class="subHead">Subcategories</div><div class="subList"><button type="button" class="chip subNew">＋ New</button></div></div>`;
  const list = /** @type {HTMLElement} */ (row.querySelector('.subList'));
  const newButton = /** @type {HTMLElement} */ (list.querySelector('.subNew'));
  subcategories.forEach(s => list.insertBefore(subcategoryChip(s, s), newButton));
  newButton.onclick = () => {
    const chip = subcategoryChip('', '');
    list.insertBefore(chip, newButton);
    const box = /** @type {HTMLInputElement} */ (chip.querySelector('.sn'));
    box.placeholder = 'Name';
    box.focus();
    box.addEventListener(
      'blur',
      () => {
        if (!box.value.trim()) chip.remove();
      },
      { once: true }
    );
    box.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (box.value.trim()) newButton.click();
      }
    });
  };
  return row;
}

/** Draws the category chips from the rows: the open one pressed, a new one as a name box. */
function renderCategoryChips() {
  $('listCategoryChips').innerHTML =
    categoryRows()
      .map((row, i) => {
        const name = nameOfRow(row);
        const open = row.classList.contains('open');
        if (row.dataset.editing)
          return `<span class="subChip pin"><input class="sn pinIn" data-pi="${i}" value="${escapeHtml(name)}" placeholder="Name" size="6" aria-label="New category name"></span>`;
        return `<span class="pex"><button type="button" class="chip${name ? '' : ' blank'}" data-ci="${i}" aria-pressed="${open}">${name ? escapeHtml(name) : '&nbsp;'}</button><button type="button" class="pdel" data-del="${i}" aria-label="Delete ${escapeHtml(name)}" title="Delete category">${SMALL_DELETE_ICON}</button></span>`;
      })
      .join('') + `<button type="button" class="chip" data-ci="new">＋ New</button>`;
}

/** Adds a category as a name box among the chips: Enter keeps it and starts another, Escape or
    leaving it empty drops it. */
function addCategoryChip() {
  categoryRows().forEach(row => row.classList.remove('open'));
  const row = categoryRow('', '');
  row.dataset.editing = '1';
  $('listCategoryRows').append(row);
  renderCategoryChips();
  const box = /** @type {HTMLInputElement | null} */ (
    $('listCategoryChips').querySelector('.pinIn')
  );
  if (!box) return;
  box.focus();
  const finish = () => {
    const name = box.value.trim();
    if (!name) row.remove();
    else {
      /** @type {HTMLInputElement} */ (row.querySelector('.cn')).value = name;
      delete row.dataset.editing;
    }
    renderCategoryChips();
    return name;
  };
  box.addEventListener('input', () => {
    box.size = Math.max(6, box.value.length);
    /** @type {HTMLInputElement} */ (row.querySelector('.cn')).value = box.value;
  });
  box.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      box.dataset.done = '1';
      if (finish()) addCategoryChip();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      box.value = '';
      box.dataset.done = '1';
      finish();
    }
  });
  box.addEventListener('blur', () => {
    if (!box.dataset.done) {
      box.dataset.done = '1';
      finish();
    }
  });
}

/** Opens the window for a list: 'regular' the Frequent list, a one-off list's id, or null for a
    new list. @param {string | null} id */
export function openListWindow(id) {
  setEditedList(id);
  const isNew = id === null,
    isFrequent = id === FREQUENT_LIST;
  $('listWindowTitle').textContent = isNew ? 'New list' : 'Edit list';
  inputWithId('listWindowName').value = isNew
    ? ''
    : isFrequent
      ? frequentListName()
      : lists().find(list => list.id === id)?.name || '';
  const count = !isNew && !isFrequent ? products().filter(p => p.kind === id).length : 0;
  $('deleteList').hidden = isNew || isFrequent;
  /** @type {HTMLButtonElement} */ ($('deleteList')).disabled = count > 0;
  $('listWindowNote').hidden = !(count > 0);
  $('listWindowNote').textContent = count
    ? `This list has ${count} product${count > 1 ? 's' : ''}. Move or delete them to be able to delete the list.`
    : '';
  $('saveList').textContent = isNew ? 'Create' : 'Save';
  $('listCategoryRows').innerHTML = '';
  (isNew ? [] : categoryEntries(/** @type {string} */ (id))).forEach(entry =>
    $('listCategoryRows').append(categoryRow(entry.name, entry.name, entry.subs))
  );
  renderCategoryChips();
  listWindow().showModal();
  setTimeout(() => {
    inputWithId('listWindowName').focus();
    inputWithId('listWindowName').select();
  }, 50);
}

/** Saves the list's categories as the rows leave them, keeping the category and subcategory shown
    when they were renamed. @param {string} listId */
async function saveCategoriesOf(listId) {
  /** @type {CategoryEdit[]} */
  const rows = categoryRows().map(row => {
    const chips = [...row.querySelectorAll('.subChip')].map(chip => ({
      was: /** @type {HTMLElement} */ (chip).dataset.orig || '',
      name: /** @type {HTMLInputElement} */ (chip.querySelector('.sn')).value.trim()
    }));
    return {
      was: row.dataset.orig || '',
      name: nameOfRow(row),
      subs: [...new Set(chips.map(chip => chip.name).filter(Boolean))],
      subRenames: new Map(chips.filter(chip => chip.was).map(chip => [chip.was, chip.name]))
    };
  });
  const { renames, subRenamesOf } = await saveCategoryEdits(listId, rows);
  if (listIdOfView() === listId) {
    if (renames.has(category())) setCategory(/** @type {string} */ (renames.get(category())));
    if (subcategory()) {
      const subRenames = subRenamesOf.get(category());
      if (subRenames && subRenames.has(subcategory()))
        setSubcategory(/** @type {string} */ (subRenames.get(subcategory())));
    }
  }
  render();
}

/** Saves the list: its name, its categories; a new list is shown once made. */
async function save() {
  const name = inputWithId('listWindowName').value.trim();
  if (!name) {
    inputWithId('listWindowName').focus();
    return;
  }
  const id = editedList();
  const saveButton = /** @type {HTMLButtonElement} */ ($('saveList'));
  saveButton.disabled = true;
  try {
    if (id === FREQUENT_LIST) {
      await saveFrequentListName(name);
      await saveCategoriesOf(FREQUENT_LIST);
    } else if (id === null) {
      const newId = newListId();
      await saveLists([...lists(), { id: newId, name }]);
      await saveCategoriesOf(newId);
      listWindow().close();
      setTimeout(() => showView(newId), 50);
    } else {
      await saveLists(lists().map(list => (list.id === id ? { ...list, name } : list)));
      await saveCategoriesOf(id);
    }
    listWindow().close();
    toast(id === null ? `Created “${name}”` : 'Saved');
  } catch {
    toast('Couldn’t save. Try again.');
  }
  saveButton.disabled = false;
}

/** Makes the window's controls work. main.js calls it once. */
export function startListWindow() {
  $('listCategoryChips').addEventListener('click', event => {
    const target = /** @type {HTMLElement} */ (event.target);
    const deleteButton = /** @type {HTMLElement | null} */ (target.closest('[data-del]'));
    if (deleteButton) {
      const row = categoryRows()[Number(deleteButton.dataset.del)];
      if (row) row.remove();
      renderCategoryChips();
      return;
    }
    const chip = /** @type {HTMLElement | null} */ (target.closest('[data-ci]'));
    if (!chip) return;
    const rows = categoryRows();
    rows.forEach(row => {
      if (!nameOfRow(row) && !row.dataset.orig && chip.dataset.ci !== 'new') row.remove();
    });
    if (chip.dataset.ci === 'new') {
      addCategoryChip();
      return;
    }
    const row = rows[Number(chip.dataset.ci)];
    const wasOpen = row && row.classList.contains('open');
    categoryRows().forEach(r => r.classList.remove('open'));
    if (row && !wasOpen) row.classList.add('open');
    renderCategoryChips();
  });
  $('listCategoryRows').addEventListener('input', event => {
    if (/** @type {HTMLElement} */ (event.target).classList.contains('cn')) renderCategoryChips();
  });
  $('listWindowClose').addEventListener('click', () => listWindow().close());
  $('listForm').addEventListener('submit', event => {
    event.preventDefault();
    save();
  });
  $('deleteList').addEventListener('click', async () => {
    const id = editedList();
    if (!id || id === FREQUENT_LIST || products().some(p => p.kind === id)) return;
    const name = lists().find(list => list.id === id)?.name || 'List';
    try {
      await saveLists(lists().filter(list => list.id !== id));
      if (view() === id) showView(FREQUENT_VIEW);
      listWindow().close();
      toast(`Deleted “${name}”`);
    } catch {
      toast('Couldn’t delete. Try again.');
    }
  });
}

/** Moves a category's row after a drag among the chips, then draws the chips again. main.js's
    dragging (dragToReorder.js) calls it. */
export function reorderCategoryRows() {
  const rows = categoryRows();
  const order = [...$('listCategoryChips').querySelectorAll('.pex [data-ci]')].map(
    chip => rows[Number(/** @type {HTMLElement} */ (chip).dataset.ci)]
  );
  order.forEach(row => row && $('listCategoryRows').append(row));
  renderCategoryChips();
}
