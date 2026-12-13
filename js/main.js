/* Starts the app: each part of the interface's start function, once, in order (what each makes on
   the page and the listeners it adds), then the first drawing, the view saved last time, and the
   shelf's connection. index.html loads it. */
// @ts-check
import { startToast } from './ui/toast.js';
import { startThemeAndLayout } from './ui/themeAndLayout.js';
import { startTopBar, renderListMenu } from './ui/topBar.js';
import { render, showView, startProductGrid } from './ui/productGrid.js';
import { startFloatingButtons } from './ui/floatingButtons.js';
import { startProductWindow } from './ui/productWindow.js';
import { startListWindow } from './ui/listWindow.js';
import { startMessageWindow } from './ui/_contentForMessageWindowModal.js';
import { startSettingsWindow } from './ui/_contentForSettingsWindowBeside.js';
import { startExportImport } from './ui/exportImport.js';
import { startDragToReorder } from './ui/dragToReorder.js';
import { startShelf } from './ui/shelfConnection.js';
import { savedValue } from './ui/browserStorage.js';

startToast();
startTopBar();
startProductGrid();
startFloatingButtons();
startProductWindow();
startListWindow();
startMessageWindow();
startSettingsWindow();
startExportImport();
startThemeAndLayout();
startDragToReorder();
renderListMenu();
render();
startShelf();
// the list shown last time, once the shelf has its lists
const savedView = savedValue('view');
if (savedView) setTimeout(() => showView(savedView), 0);
