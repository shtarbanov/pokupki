/* List window: New list and Edit list: the list's name and its categories as chips (tap one to
   rename it and edit its subcategories, × to delete it, drag to reorder, ＋ New to add one), Save,
   and Delete list for a one-off list with no products. App draws it while it is open. */
// @ts-check
import { useEffect, useRef, useState } from 'react';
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
import { moved, useSortable } from './dragToReorder.js';
import { toast } from './Toast.jsx';
import { CloseIcon, SmallDeleteIcon } from './icons.jsx';

/** @typedef {{ key: number, was: string, name: string }} SubcategoryRow
    @typedef {{ key: number, was: string, name: string, subs: SubcategoryRow[],
      editing?: boolean }} CategoryRow
    a category or subcategory as the window edits it: `was` its name before ('' for a new one) */

let rowsMade = 0;
/** @param {string} name @param {string} was @param {string[]} [subs] @returns {CategoryRow} */
const categoryRow = (name, was, subs = []) => ({
  key: ++rowsMade,
  was,
  name,
  subs: subs.map(s => ({ key: ++rowsMade, was: s, name: s }))
});

/** The subcategories of the open category: each a name box and ×, then ＋ New.
    @param {{ row: CategoryRow, onChange: (subs: SubcategoryRow[]) => void }} props */
function Subcategories({ row, onChange }) {
  const [focused, setFocused] = useState(/** @type {number | null} */ (null));
  const list = useRef(/** @type {HTMLDivElement | null} */ (null));
  useEffect(() => {
    if (focused === null) return;
    /** @type {HTMLInputElement | null | undefined} */ (
      list.current?.querySelector(`[data-key="${focused}"] input`)
    )?.focus();
  }, [focused]);
  const addOne = () => {
    const sub = { key: ++rowsMade, was: '', name: '' };
    onChange([...row.subs, sub]);
    setFocused(sub.key);
  };
  return (
    <div className="subBox">
      <div className="subHead">Subcategories</div>
      <div className="subList" ref={list}>
        {row.subs.map(sub => (
          <span className="subChip" key={sub.key} data-key={sub.key}>
            <input
              className="sn"
              value={sub.name}
              aria-label="Subcategory name"
              placeholder={sub.was ? undefined : 'Name'}
              size={Math.max(2, sub.name.length || 4)}
              onChange={event =>
                onChange(
                  row.subs.map(s => (s.key === sub.key ? { ...s, name: event.target.value } : s))
                )
              }
              onBlur={() => {
                if (!sub.was && !sub.name.trim()) onChange(row.subs.filter(s => s.key !== sub.key));
              }}
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  if (sub.name.trim()) addOne();
                }
              }}
            />
            <button
              type="button"
              className="sx"
              aria-label="Delete subcategory"
              onClick={() => onChange(row.subs.filter(s => s.key !== sub.key))}
            >
              <SmallDeleteIcon />
            </button>
          </span>
        ))}
        <button type="button" className="chip subNew" onClick={addOne}>
          ＋ New
        </button>
      </div>
    </div>
  );
}

/** @param {{ id: string | null, onClose: () => void, onCreated: (id: string) => void,
      onDeleted: (id: string) => void,
      onCategoriesSaved: (listId: string, edits: Awaited<ReturnType<typeof saveCategoryEdits>>) => void }} props
    id: 'regular' for the Frequent list, a one-off list's id, or null for a new list */
export function ListWindow({ id, onClose, onCreated, onDeleted, onCategoriesSaved }) {
  const dialog = useRef(/** @type {HTMLDialogElement | null} */ (null));
  const nameBox = useRef(/** @type {HTMLInputElement | null} */ (null));
  const chipsHolder = useRef(/** @type {HTMLDivElement | null} */ (null));
  const isNew = id === null,
    isFrequent = id === FREQUENT_LIST;
  const [name, setName] = useState(
    isNew ? '' : isFrequent ? frequentListName() : lists().find(list => list.id === id)?.name || ''
  );
  const [rows, setRows] = useState(() =>
    (isNew ? [] : categoryEntries(/** @type {string} */ (id))).map(entry =>
      categoryRow(entry.name, entry.name, entry.subs)
    )
  );
  const [openKey, setOpenKey] = useState(/** @type {number | null} */ (null));
  const [saving, setSaving] = useState(false);
  const count = !isNew && !isFrequent ? products().filter(p => p.kind === id).length : 0;

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    const timer = setTimeout(() => {
      nameBox.current?.focus();
      nameBox.current?.select();
    }, 50);
    return () => clearTimeout(timer);
  }, []);
  // a new category's name box takes the cursor
  const editingKey = rows.find(row => row.editing)?.key;
  useEffect(() => {
    if (editingKey !== undefined)
      /** @type {HTMLInputElement | null | undefined} */ (
        chipsHolder.current?.querySelector('.pinIn')
      )?.focus();
  }, [editingKey]);
  useSortable(
    chipsHolder,
    { draggable: '.pex', filter: '.pdel', delay: 250, on: true },
    (from, to) =>
      setRows(all => {
        const shown = all.filter(row => !row.editing);
        return [...moved(shown, from, to), ...all.filter(row => row.editing)];
      })
  );

  const close = () => dialog.current?.close();
  /** @param {number} key @param {Partial<CategoryRow>} change */
  const changeRow = (key, change) =>
    setRows(all => all.map(row => (row.key === key ? { ...row, ...change } : row)));
  /** Adds a category as a name box among the chips. */
  const addCategory = () => {
    setOpenKey(null);
    setRows(all => [
      ...all.filter(row => row.was || row.name.trim()),
      { ...categoryRow('', ''), editing: true }
    ]);
  };
  /** Ends a new category's name box: kept with a name, else dropped; Enter starts another.
      @param {CategoryRow} row @param {'keep' | 'drop' | 'another'} how */
  const finishNew = (row, how) => {
    const kept = how !== 'drop' && !!row.name.trim();
    setRows(all =>
      all.flatMap(r =>
        r.key !== row.key ? [r] : kept ? [{ ...r, name: r.name.trim(), editing: false }] : []
      )
    );
    if (kept && how === 'another') setTimeout(addCategory, 0);
  };

  /** Saves the list: its name, its categories; a new list is shown once made. */
  async function save() {
    const trimmed = name.trim();
    if (!trimmed) {
      nameBox.current?.focus();
      return;
    }
    setSaving(true);
    const edits = rows
      .filter(row => !row.editing || row.name.trim())
      .map(row => ({
        was: row.was,
        name: row.name.trim(),
        subs: [...new Set(row.subs.map(s => s.name.trim()).filter(Boolean))],
        subRenames: new Map(row.subs.filter(s => s.was).map(s => [s.was, s.name.trim()]))
      }));
    try {
      let listId = /** @type {string} */ (id);
      if (isFrequent) await saveFrequentListName(trimmed);
      else if (isNew) {
        listId = newListId();
        await saveLists([...lists(), { id: listId, name: trimmed }]);
      } else
        await saveLists(lists().map(list => (list.id === id ? { ...list, name: trimmed } : list)));
      onCategoriesSaved(listId, await saveCategoryEdits(listId, edits));
      close();
      if (isNew) onCreated(listId);
      toast(isNew ? `Created “${trimmed}”` : 'Saved');
    } catch {
      toast('Couldn’t save. Try again.');
      setSaving(false);
    }
  }

  async function deleteList() {
    if (!id || isFrequent || products().some(p => p.kind === id)) return;
    const listName = lists().find(list => list.id === id)?.name || 'List';
    try {
      await saveLists(lists().filter(list => list.id !== id));
      onDeleted(id);
      close();
      toast(`Deleted “${listName}”`);
    } catch {
      toast('Couldn’t delete. Try again.');
    }
  }

  const openRow = rows.find(row => row.key === openKey && !row.editing);
  return (
    <dialog ref={dialog} id="listWindow" onClose={onClose}>
      <form
        className="f"
        id="listForm"
        method="dialog"
        onSubmit={event => {
          event.preventDefault();
          save();
        }}
      >
        <div className="dhead">
          <h2 id="listWindowTitle">{isNew ? 'New list' : 'Edit list'}</h2>
          <button
            type="button"
            className="dx"
            id="listWindowClose"
            aria-label="Cancel"
            title="Cancel"
            onClick={close}
          >
            <CloseIcon />
          </button>
        </div>
        <label>
          List name
          <input
            ref={nameBox}
            id="listWindowName"
            required
            autoComplete="off"
            placeholder="e.g. Baby, Office"
            value={name}
            onChange={event => setName(event.target.value)}
          />
        </label>
        {count > 0 && (
          <p className="note" id="listWindowNote" style={{ margin: 0 }}>
            This list has {count} product{count > 1 ? 's' : ''}. Move or delete them to be able to
            delete the list.
          </p>
        )}
        <div className="secHead">Categories</div>
        <div className="kindPills" id="listCategoryChips" ref={chipsHolder}>
          {rows.map((row, i) =>
            row.editing ? (
              <span className="subChip pin" key={row.key}>
                <input
                  className="sn pinIn"
                  value={row.name}
                  placeholder="Name"
                  size={Math.max(6, row.name.length)}
                  aria-label="New category name"
                  onChange={event => changeRow(row.key, { name: event.target.value })}
                  onKeyDown={event => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      finishNew(row, 'another');
                    } else if (event.key === 'Escape') {
                      event.preventDefault();
                      finishNew(row, 'drop');
                    }
                  }}
                  onBlur={() => finishNew(row, 'keep')}
                />
              </span>
            ) : (
              <span className="pex" key={row.key}>
                <button
                  type="button"
                  className={'chip' + (row.name.trim() ? '' : ' blank')}
                  data-ci={i}
                  aria-pressed={row.key === openKey}
                  onClick={() => {
                    setRows(all => all.filter(r => r.key === row.key || r.was || r.name.trim()));
                    setOpenKey(row.key === openKey ? null : row.key);
                  }}
                >
                  {row.name.trim() || ' '}
                </button>
                <button
                  type="button"
                  className="pdel"
                  aria-label={'Delete ' + row.name.trim()}
                  title="Delete category"
                  onClick={() => setRows(all => all.filter(r => r.key !== row.key))}
                >
                  <SmallDeleteIcon />
                </button>
              </span>
            )
          )}
          <button type="button" className="chip" data-ci="new" onClick={addCategory}>
            ＋ New
          </button>
        </div>
        <div id="listCategoryRows">
          {openRow && (
            <div className="catRow open">
              <div className="fl">Category name</div>
              <div className="catLine">
                <input
                  className="cn"
                  value={openRow.name}
                  aria-label="Category name"
                  placeholder="e.g. Car"
                  onChange={event => changeRow(openRow.key, { name: event.target.value })}
                />
              </div>
              <Subcategories row={openRow} onChange={subs => changeRow(openRow.key, { subs })} />
            </div>
          )}
        </div>
        <div className="fbar">
          {!isNew && !isFrequent && (
            <button
              type="button"
              className="btn danger"
              id="deleteList"
              disabled={count > 0}
              onClick={deleteList}
            >
              Delete list
            </button>
          )}
          <div className="right">
            <button type="submit" className="btn pri" id="saveList" disabled={saving}>
              {isNew ? 'Create' : 'Save'}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
