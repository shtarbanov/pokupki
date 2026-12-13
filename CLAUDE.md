# Pokupki

A list of the things you buy regularly (the Frequent list), with one-off lists (Travel, Moving…)
and a Cart. Plain HTML, CSS and JavaScript: no build step or framework. Every script is an ES
module but `js/fromDiskNotice.js`; the page needs a web server (it shows a notice from `file://`).
It is built like PneumaticStudio (`../PneumaticStudio`, for reference only: never changed from
here).

## Git workflow
- Always commit and push directly to the `main` branch. Do not use feature branches or open pull requests unless asked.

**Read only what the change needs.** Every file's first comment says what it holds; the layout
is in `README.txt`.

## Layout

- `js/core/`: the shelf with no screen code: products, lists and categories (`shelf.js`, which
  owns them), where they are stored (`stores.js`: the shared database inside Claude, else this
  device's localStorage), dates, links, pictures, order, backups.
- `js/ui/`: the interface: one file per piece of the screen, the settings table, and the modules
  (`windowBeside/`, `fieldForm/`, `windowModal/`).
- `js/main.js` starts it; `js/internalsForTests.js` puts every file's names on
  `window.PokupkiInternals` for the tests only.
- `css/`: one stylesheet per piece of the interface, named like its script; theme colors are
  variables in `css/theme.css`. Keep `index.html`'s order.

## Rules

- **ES modules:** every file imports what it uses and exports what others use (types with
  `/** @import { Product } from '../core/shelf.js' */`). A new file is imported by the files that
  use it and by `js/internalsForTests.js`, and goes in `README.txt`'s layout. The lint catches a
  value read at load time across an import cycle, and the app using the tests' object.
- **Interface files only define things:** what one puts on the screen and the listeners it adds
  go in its one start function (`startProductWindow()`), which `main.js` calls once.
- **Core has no screen code:** `js/core` never touches the DOM. It announces changes with
  `emitCoreEvent` (`core/coreEvents.js`); the interface listens with `onCoreEvent`.
- **State has one owner,** in a closure, reached through functions: products, lists and
  categories in `core/shelf.js`; the view, category and filters in `ui/interfaceState.js`; theme
  and layout in `ui/themeAndLayout.js`.
- **Saved data keeps its names:** the stored keys and fields (`restock-items`, `__lists`, `__rec`,
  `kind`, `cat`, `sub`, `low`, `every`…) are read by every copy of the app and by people's saved
  shelves and backups: rename one only together with a conversion of the saved data.
- **Messages** are toasts (`toast(text)`), no `alert`/`confirm`; `openMessageWindow()` only for
  real dialogs (confirming an import or clearing saved data).
- **Written once, read everywhere:** the settings in `ui/_tableForSettings.js`; the Settings
  window is made from it.
- **Files that fill a module** start with `_`: `_contentFor<Window><Module>`
  (`_contentForSettingsWindowBeside.js`), else what goes in and where (`_tableForSettings.js`,
  `_colorsForModules.js`). Never remove the empty `.nojekyll`: without it GitHub Pages drops every
  file starting with `_`.
- **Names say what things are,** in American English, with no cryptic names; `event` for handler
  parameters, `error` in catch. A thing to buy is a `product`; the Frequent list's id is
  `FREQUENT_LIST` ('regular'); the Cart holds the products marked to buy.
- **Modules** (the folders in `js/ui/` holding their own stylesheet) are made in the modules repo
  (`../PneumaticStudio_MODULES`) and never edited here: copy them with
  `node developerScripts/copyModules.mjs` (a new one goes in its `MODULES` and in
  `internalsForTests.js`); their colors come from `ui/_colorsForModules.js`.
  `tests/modules/` checks the copies when that repo is beside this one.
- **File fingerprints** (`js/main.js?v=3f9a1c2e`, and the page's import map) are written by
  `npm run check`; a new file is added without one.
- **Types:** JSDoc checked by TypeScript in every app file but the modules and
  `fromDiskNotice.js` (`// @ts-check` after the file's description). Values that may be missing
  are handled, or cast with a note saying why; elements found by id are cast to their kind;
  `window` additions are declared in `js/browserGlobals.d.ts`.
- **localStorage** only through `ui/browserStorage.js` (the interface's own items in `SAVED`)
  and `core/stores.js` (the shelf on this device).
- **Formatting:** Prettier (100 columns, single quotes).
- **File descriptions:** every file starts with a comment saying what it holds (HTML just after
  `<!DOCTYPE html>`). Keep it true.
- **From other servers:** only SortableJS (cdnjs) and the Archivo font (Google Fonts); add no more.

## Checks and commits

- **Commit messages:** a title of at most 72 characters saying what changed, as a user would put
  it; a blank line; then a few short lines on why, anything not obvious, and what was checked.
- `npm run check -- <test folders>` formats the changed files, lints (0 errors, 0 warnings),
  checks the types and runs the tests in the folders named (`core`, `interface`, `modules`);
  `npm run check -- --all` runs every test.
- New behavior gets a test. Behavior of the core alone goes in `tests/core/` with
  `await loadCore()` (no browser); the interface's in `tests/interface/` with `openApp()`
  (`tests/helpers.js`: a sample shelf on this device, the date fixed at 2026-12-13). Each test has
  5 seconds, opening the app 8 (`test.before(fn, { timeout: OPEN_TIME_LIMIT })`); wait for a
  condition rather than a fixed time.
- To try it in a browser, serve the folder (`python3 -m http.server`).
