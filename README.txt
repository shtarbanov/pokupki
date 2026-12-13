Pokupki - your list of things you buy regularly

What's in this folder
  index.html                the page: its markup, stylesheets and scripts
  css/                      one stylesheet per piece of the interface (theme.css: colors)
  js/main.js                starts the app
  js/core/                  the shelf with no screen code:
    shelf.js                  products, lists and categories (it owns them)
    stores.js                 where they are kept: Claude's shared database, else this device
    coreEvents.js             changes announced to the interface
    lists.js                  the lists, their texts and default categories
    categoryEdits.js          renaming, joining and deleting categories
    productOrder.js           the order products are shown in, and after a drag
    dates.js, links.js        dates and rebuy times; shop links and shared text
    productPictures.js        which generic picture a product gets
    backup.js                 export and import (backup files and spreadsheets)
  js/ui/                    the interface, one file per piece of the screen:
    topBar.js                 the list menu and search
    productGrid.js            category chips, progress and the product cards
    floatingButtons.js        Cart and Add
    productWindow.js          adding and editing a product
    listWindow.js             a list's name and categories
    _tableForSettings.js      the settings, and _contentForSettingsWindowBeside.js their window
    exportImport.js, clearSavedData.js, themeAndLayout.js   what the settings do
    _contentForMessageWindowModal.js   the message window (confirmations)
    toast.js                  short messages, with Undo
    dragToReorder.js          dragging products and categories
    shelfConnection.js        connecting to where the shelf is kept
    interfaceState.js         what is shown (view, category, filters)
    browserStorage.js         the interface's own saved choices
    pageHelpers.js            icons and small helpers
    _colorsForModules.js      the modules' colors
    windowBeside/, fieldForm/, windowModal/   modules, copied from PneumaticStudio_MODULES
  js/fromDiskNotice.js      the notice shown when the page is opened as a file
  js/internalsForTests.js   every file's names, for the tests
  img/                      generic product pictures, used when a product has no photo
  tests/, developerScripts/, package.json   development tools only (see below)
  THIRD-PARTY-NOTICES.txt   licences for the parts not written for this app

Running it
  The page needs a web server (browsers don't load its scripts from a file): upload the
  folder to any static host (GitHub Pages, Firebase Hosting, Netlify...), or on a computer run
  "python3 -m http.server" in this folder and open http://localhost:8000.
  Keep .nojekyll: without it GitHub Pages leaves out the files whose names start with "_".

Saving and sync
  Outside Claude, the app saves in the browser of each device only
  ("Saving on this device only"). Nothing syncs between phone and computer
  until it's connected to Firebase.
  To move data: settings (...) > Export on one device, then Import on the other.
  To start afresh: settings (...) > Clear saved data. It deletes what the app keeps
  in this browser (products too, when saving on this device only).

Internet needed for
  Drag-to-reorder (SortableJS loads from cdnjs.cloudflare.com).
  The Archivo font (from Google Fonts; without it the system font is used).
  Image links (pictures load from the shop's server).

Development (Node.js; the app itself needs none of it)
  npm install                           once
  npm run check -- core interface       format, lint, check types, run those tests
  npm run check -- --all                every test
  node developerScripts/copyModules.mjs copy the modules from ../PneumaticStudio_MODULES
  Rules for changes are in CLAUDE.md.
