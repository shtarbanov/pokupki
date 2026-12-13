/* Top bar: the list menu (the button naming the list shown; its menu with the Frequent list, the
   one-off lists with how many are left to buy, each with Edit, and New list), and the search box.
   The Settings button is _contentForSettingsWindowBeside.js's. */
// @ts-check
import { $, SMALL_EDIT_ICON, escapeHtml } from './pageHelpers.js';
import { CART_VIEW, FREQUENT_VIEW, canChange, isOneOffListView, view } from './interfaceState.js';
import { frequentListName, lists } from '../core/shelf.js';
import { listTexts } from '../core/lists.js';
import { render, showView } from './productGrid.js';
import { openListWindow } from './listWindow.js';

/** Draws the list menu and its button for the view. */
export function renderListMenu() {
  $('frequentListItem').setAttribute('aria-selected', String(view() === FREQUENT_VIEW));
  $('cartButton').setAttribute('aria-pressed', String(view() === CART_VIEW));
  $('oneOffListItems').innerHTML = lists()
    .map(
      list =>
        `<div class="mrow"><button class="mi" role="menuitemradio" data-list="${escapeHtml(list.id)}" aria-selected="${view() === list.id}">${escapeHtml(list.name)}<b data-n="${escapeHtml(list.id)}" hidden></b></button><button class="medit" type="button" data-edit="${escapeHtml(list.id)}" aria-label="Edit list" title="Edit">${SMALL_EDIT_ICON}</button></div>`
    )
    .join('');
  $('frequentListName').textContent = frequentListName();
  $('listButtonName').textContent =
    view() === CART_VIEW
      ? 'Cart'
      : isOneOffListView(view())
        ? listTexts(lists(), view()).name
        : frequentListName();
  $('newListItem').hidden = !canChange();
}

const closeListMenu = () => {
  $('listMenu').hidden = true;
  $('listButton').setAttribute('aria-expanded', 'false');
};

/** Makes the list menu and the search box work. main.js calls it once. */
export function startTopBar() {
  $('listButton').addEventListener('click', event => {
    event.stopPropagation();
    const open = $('listMenu').hidden;
    $('listMenu').hidden = !open;
    $('listButton').setAttribute('aria-expanded', String(open));
  });
  $('listMenu').addEventListener('click', event => {
    const target = /** @type {HTMLElement} */ (event.target);
    const edit = /** @type {HTMLElement | null} */ (target.closest('.medit'));
    if (edit) {
      event.stopPropagation();
      closeListMenu();
      openListWindow(/** @type {string} */ (edit.dataset.edit));
      return;
    }
    if (target.closest('.mi')) closeListMenu();
  });
  document.addEventListener('click', event => {
    if (!(/** @type {HTMLElement} */ (event.target).closest('.lmWrap'))) closeListMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeListMenu();
  });
  $('frequentListItem').addEventListener('click', () => showView(FREQUENT_VIEW));
  $('oneOffListItems').addEventListener('click', event => {
    const item = /** @type {HTMLElement | null} */ (
      /** @type {HTMLElement} */ (event.target).closest('[data-list]')
    );
    if (item) showView(/** @type {string} */ (item.dataset.list));
  });
  $('newListItem').addEventListener('click', () => {
    closeListMenu();
    openListWindow(null);
  });
  $('search').addEventListener('input', render);
}
