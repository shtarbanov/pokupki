/* PokupkiInternals: every name of the app's modules, on one object, for the tests (and for looking
   around in the browser console). Nothing of the app uses it, and the lint fails if anything but
   the tests does. The tests' helper (tests/helpers.js) puts its names on window as the page
   starts, so a test reaches the app by them (products(), render()). Each name is read when used,
   so a value made at start-up (settingsWindow) is the one the page has. It imports the core
   (js/core, in the order they depend on one another: the Node tests load the core in this order),
   the interface's modules (js/ui/<module>/) and the rest of the interface (js/ui/*.js); a new file
   goes here too. index.html loads it before main.js. */
// @ts-check
import * as coreEvents from './core/coreEvents.js';
import * as dates from './core/dates.js';
import * as links from './core/links.js';
import * as lists from './core/lists.js';
import * as productPictures from './core/productPictures.js';
import * as stores from './core/stores.js';
import * as shelf from './core/shelf.js';
import * as categoryEdits from './core/categoryEdits.js';
import * as productOrder from './core/productOrder.js';
import * as backup from './core/backup.js';
import * as windowBeside from './ui/windowBeside/windowBeside.js';
import * as fieldForm from './ui/fieldForm/fieldForm.js';
import * as windowModal from './ui/windowModal/windowModal.js';
import * as pageHelpers from './ui/pageHelpers.js';
import * as browserStorage from './ui/browserStorage.js';
import * as interfaceState from './ui/interfaceState.js';
import * as colorsForModules from './ui/_colorsForModules.js';
import * as toast from './ui/toast.js';
import * as themeAndLayout from './ui/themeAndLayout.js';
import * as productGrid from './ui/productGrid.js';
import * as topBar from './ui/topBar.js';
import * as floatingButtons from './ui/floatingButtons.js';
import * as productWindow from './ui/productWindow.js';
import * as listWindow from './ui/listWindow.js';
import * as contentForMessageWindowModal from './ui/_contentForMessageWindowModal.js';
import * as clearSavedData from './ui/clearSavedData.js';
import * as exportImport from './ui/exportImport.js';
import * as tableForSettings from './ui/_tableForSettings.js';
import * as contentForSettingsWindowBeside from './ui/_contentForSettingsWindowBeside.js';
import * as dragToReorder from './ui/dragToReorder.js';
import * as shelfConnection from './ui/shelfConnection.js';

const files = [
  coreEvents,
  dates,
  links,
  lists,
  productPictures,
  stores,
  shelf,
  categoryEdits,
  productOrder,
  backup,
  windowBeside,
  fieldForm,
  windowModal,
  pageHelpers,
  browserStorage,
  interfaceState,
  colorsForModules,
  toast,
  themeAndLayout,
  productGrid,
  topBar,
  floatingButtons,
  productWindow,
  listWindow,
  contentForMessageWindowModal,
  clearSavedData,
  exportImport,
  tableForSettings,
  contentForSettingsWindowBeside,
  dragToReorder,
  shelfConnection
];
/** @type {Record<string, any>} */
const internals = {};
for (const file of files)
  for (const name of Object.keys(file))
    Object.defineProperty(internals, name, {
      enumerable: true,
      get: () => /** @type {Record<string, any>} */ (file)[name]
    });
window.PokupkiInternals = internals;
