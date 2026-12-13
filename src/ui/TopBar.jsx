/* Top bar: the logo; the list menu (its button names the list shown; the menu holds the Frequent
   list, the one-off lists with how many are left to buy, each with Edit, and New list); the search
   box; and the Settings button (⋯) with its window and the hidden file box Import uses. */
// @ts-check
import { useEffect, useRef, useState } from 'react';
import { frequentListName, lists, products } from '../core/shelf.js';
import { FREQUENT_LIST, listTexts } from '../core/lists.js';
import { CART_VIEW, FREQUENT_VIEW, isOneOffListView } from './interfaceState.js';
import { DownArrowIcon, EditIcon, MoreIcon } from './icons.jsx';
import { SettingsWindow } from './SettingsWindow.jsx';
import { readChosenFile } from './exportImport.js';
import logo from './logo.svg';

/** @param {{ view: string, canChange: boolean, search: string, onSearch: (text: string) => void,
      onShowView: (view: string) => void, onEditList: (id: string | null) => void }} props */
export function TopBar({ view, canChange, search, onSearch, onShowView, onEditList }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsButton = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const menuHolder = useRef(/** @type {HTMLDivElement | null} */ (null));
  useEffect(() => {
    if (!menuOpen) return;
    /** @param {MouseEvent} event */
    const onClick = event => {
      if (!menuHolder.current?.contains(/** @type {Node} */ (event.target))) setMenuOpen(false);
    };
    /** @param {KeyboardEvent} event */
    const onKey = event => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);
  const all = products();
  /** @param {string} id */
  const leftOn = id => all.filter(p => p.kind === id && !p.done).length;
  const leftOnShown = isOneOffListView(view) ? leftOn(view) : 0;
  const shownName =
    view === CART_VIEW
      ? 'Cart'
      : isOneOffListView(view)
        ? listTexts(lists(), view).name
        : frequentListName();
  /** @param {string} next */
  const show = next => {
    setMenuOpen(false);
    onShowView(next);
  };
  /** @param {string | null} id */
  const edit = id => {
    setMenuOpen(false);
    onEditList(id);
  };
  return (
    <div className="tools" id="tools">
      <img className="logo" src={logo} alt="Pokupki" width="42" height="42" />
      <div className="lmWrap" ref={menuHolder}>
        <button
          className="listBtn"
          id="listButton"
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span id="listButtonName">{shownName}</span>
          {leftOnShown > 0 && <b id="listButtonCount">{leftOnShown}</b>}
          <DownArrowIcon />
        </button>
        {menuOpen && (
          <div className="listMenu" id="listMenu" role="menu">
            <div className="mrow">
              <button
                className="mi"
                role="menuitemradio"
                id="frequentListItem"
                aria-selected={view === FREQUENT_VIEW}
                onClick={() => show(FREQUENT_VIEW)}
              >
                <span id="frequentListName">{frequentListName()}</span>
              </button>
              <button
                className="medit"
                type="button"
                data-edit={FREQUENT_LIST}
                aria-label="Edit list"
                title="Edit"
                onClick={() => edit(FREQUENT_LIST)}
              >
                <EditIcon small />
              </button>
            </div>
            <span id="oneOffListItems" style={{ display: 'contents' }}>
              {lists().map(list => (
                <div className="mrow" key={list.id}>
                  <button
                    className="mi"
                    role="menuitemradio"
                    data-list={list.id}
                    aria-selected={view === list.id}
                    onClick={() => show(list.id)}
                  >
                    {list.name}
                    {leftOn(list.id) > 0 && <b data-n={list.id}>{leftOn(list.id)}</b>}
                  </button>
                  <button
                    className="medit"
                    type="button"
                    data-edit={list.id}
                    aria-label="Edit list"
                    title="Edit"
                    onClick={() => edit(list.id)}
                  >
                    <EditIcon small />
                  </button>
                </div>
              ))}
            </span>
            {canChange && (
              <button
                className="mi plus"
                id="newListItem"
                role="menuitem"
                onClick={() => edit(null)}
              >
                ＋ New list
              </button>
            )}
          </div>
        )}
      </div>
      <input
        className="search topSearch"
        id="search"
        type="search"
        placeholder="Search"
        aria-label="Search products"
        value={search}
        onChange={event => onSearch(event.target.value)}
      />
      <div className="omWrap">
        <button
          ref={settingsButton}
          className="themeBtn"
          id="settingsButton"
          type="button"
          aria-haspopup="dialog"
          aria-expanded={settingsOpen}
          aria-label="Settings"
          title="Settings"
          onClick={() => setSettingsOpen(!settingsOpen)}
        >
          <MoreIcon />
        </button>
        <input
          type="file"
          id="importFile"
          accept=".json,.csv,application/json,text/csv"
          hidden
          onChange={event => readChosenFile(event.target.files?.[0])}
        />
      </div>
      {settingsOpen && (
        <SettingsWindow anchor={settingsButton} onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
}
