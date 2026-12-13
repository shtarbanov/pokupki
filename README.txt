Pokupki - your list of things you buy regularly

A React app, built with Vite. The site people open is the built folder (dist/), which GitHub
Pages publishes at each push to main (.github/workflows/deploy.yml).

What's in this folder
  index.html                the page: its icons; React draws the app in it
  src/main.jsx              starts the app, with its stylesheets in order
  src/core/                 the shelf, with no screen code (no React):
    shelf.js                  products, lists and categories (it owns them)
    stores.js                 where they are kept: Claude's shared database, else this device
    coreEvents.js             changes announced to the interface
    lists.js                  the lists, their texts and default categories
    categoryEdits.js          renaming, joining and deleting categories
    productOrder.js           the order products are shown in, and after a drag
    dates.js, links.js        dates and rebuy times; shop links and shared text
    productPictures.js        which generic picture a product gets
    backup.js                 export and import (backup files and spreadsheets)
  src/ui/                   the interface, in React:
    App.jsx                   what is shown and which window is open; the page
    TopBar.jsx                the list menu, search and the Settings button
    ProductGrid.jsx           category chips, progress and the product cards
    ProductCard.jsx           one product's card
    ProductWindow.jsx         adding and editing a product
    ListWindow.jsx            a list's name and categories
    SettingsWindow.jsx        the Settings window, made from settings.js
    MessageWindow.jsx         the message window (confirmations)
    Toast.jsx                 short messages, with Undo
    exportImport.js, clearSavedData.js, themeAndLayout.js   what the settings do
    shelfConnection.js        connecting to where the shelf is kept
    dragToReorder.js          dragging products and categories (SortableJS)
    interfaceState.js         the names of the views
    browserStorage.js         the interface's own saved choices
    smallStore.js             values any code can change and components follow
    photos.js                 making photos small enough to keep
    icons.jsx, logo.svg       icons
  src/css/                  one stylesheet per piece of the interface (theme.css: colors)
  public/                   copied as it is into the site: img/ (generic product pictures)
                            and CNAME (the site's domain)
  tests/                    core/ (no browser) and interface/ (the built app in a browser)
  THIRD-PARTY-NOTICES.txt   licences for the parts not written for this app

Working on it (Node.js 22)
  npm install        once
  npm run dev        the app at http://localhost:5173, updated as you save
  npm run check      formatting, lint, types, build and every test: run before a commit
  npm run build      the site in dist/ (npm run preview serves it)
  Rules for changes are in CLAUDE.md.

Publishing
  On GitHub: Settings > Pages > Source: "GitHub Actions" (once). Then each push to main
  builds and publishes the site; the Actions tab shows each run.
  As a Claude artifact: publish the files of dist/ after npm run build.
  The built site needs a web server (browsers don't load its scripts from a file).

Saving and sync
  Outside Claude, the app saves in the browser of each device only
  ("Saving on this device only"). Nothing syncs between phone and computer
  until it's connected to Firebase.
  To move data: settings (...) > Export on one device, then Import on the other.
  To start afresh: settings (...) > Clear saved data. It deletes what the app keeps
  in this browser (products too, when saving on this device only).

Internet needed for
  The Archivo font (from Google Fonts; without it the system font is used).
  Image links (pictures load from the shop's server).
