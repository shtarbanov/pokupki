# Pokupki

A list of the things you buy regularly (the Frequent list), with one-off lists (Travel, Moving…)
and a Cart. React 19, built with Vite; plain JavaScript (JSX) with JSDoc types. The layout of the
files is in `README.txt`.

## Git workflow
- Always commit and push directly to the `main` branch. Do not use feature branches or open pull requests unless asked.
- A push to `main` publishes the site (`.github/workflows/deploy.yml`, GitHub Pages).

**Read only what the change needs.** Every file's first comment says what it holds.

## Rules

- **Core has no screen code:** `src/core/` never touches the DOM or React. It announces changes
  with `emitCoreEvent` (`core/coreEvents.js`); `ui/shelfConnection.js` turns them into
  `shelfVersion`, which `App` reads, so the page is drawn again.
- **State has one owner:** products, lists and categories in `core/shelf.js` (read with its
  functions, changed with its save functions, never copied into React state); what is shown and
  which window is open in `App.jsx`'s state; values non-component code also changes (the toast,
  the message window, theme, layout, the status line) in a small store (`ui/smallStore.js`), read
  in components with `.use()`.
- **Components:** one per file in `src/ui/`, named like the file (`ProductWindow.jsx`). A window
  is drawn only while open, so its state starts afresh each time; a `<dialog>` opens with
  `showModal()` in an effect and tells its owner with `onClose`.
- **Saved data keeps its names:** the stored keys and fields (`restock-items`, `__lists`, `__rec`,
  `kind`, `cat`, `sub`, `low`, `every`…) are read by people's saved shelves and backups: rename
  one only together with a conversion of the saved data.
- **Messages** are toasts (`toast(text)`), no `alert`/`confirm`; `openMessageWindow()` only for
  real dialogs (confirming an import or clearing saved data).
- **Written once, read everywhere:** the settings in `ui/settings.js`; the Settings window is
  made from it.
- **Dragging** goes through `useSortable()` (`ui/dragToReorder.js`): Sortable's move is undone and
  the new order saved, so React stays the one drawing the page.
- **Names say what things are,** in American English, with no cryptic names; `event` for handler
  parameters, `error` in catch. A thing to buy is a `product`; the Frequent list's id is
  `FREQUENT_LIST` ('regular'); the Cart holds the products marked to buy.
- **Element ids** stay as they are: the tests find things by them.
- **Types:** JSDoc checked by TypeScript (`// @ts-check` after each file's description).
  Values that may be missing are handled, or cast with a note saying why.
- **localStorage** only through `ui/browserStorage.js` (the interface's own items in `SAVED`)
  and `core/stores.js` (the shelf on this device).
- **Stylesheets:** one `src/css/` file per piece of the interface; theme colors are variables in
  `css/theme.css`; `main.jsx` imports them in order.
- **Formatting:** Prettier (100 columns, single quotes).
- **File descriptions:** every file starts with a comment saying what it holds (HTML just after
  `<!DOCTYPE html>`). Keep it true, and keep `README.txt`'s list of files up to date.
- **From other servers:** only the Archivo font (Google Fonts); add no more. Libraries come from
  npm and are built into the app.

## Checks and commits

- **Commit messages:** a title of at most 72 characters saying what changed, as a user would put
  it; a blank line; then a few short lines on why, anything not obvious, and what was checked.
- `npm run check` formats-checks, lints (0 errors, 0 warnings), checks the types, builds and runs
  every test (`npm run format` fixes the formatting).
- New behavior gets a test. Behavior of the core alone goes in `tests/core/` with
  `await loadCore()` (no browser); the interface's in `tests/interface/` with `openApp()`
  (`tests/helpers.js`: the built app, a sample shelf on this device, the date fixed at
  2026-12-13). Wait for a condition rather than a fixed time.
- To try it in a browser: `npm run dev`.
