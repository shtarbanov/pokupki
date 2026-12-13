/* What the message window shows: openMessageWindow(title, html, buttons) opens a modal window
   (js/ui/windowModal/, a module) with a title, a short message and buttons (the module's:
   { name, label, kind, onClick }) after its Close, and it stays until it is closed. Used to confirm
   an import and Clear saved data. MODAL_WINDOW_LOOK is the theme's colors and fonts and the close
   button. Its look: css/_contentForMessageWindowModal.css. */
// @ts-check
import { windowModal } from './windowModal/windowModal.js';
import { APP_FONT, CLOSE_ICON } from './pageHelpers.js';
import { MODULE_COLORS } from './_colorsForModules.js';

export const MODAL_WINDOW_LOOK = {
  closeLabel: 'Close',
  closeIcon: CLOSE_ICON,
  hintAttribute: 'title',
  colors: MODULE_COLORS.windowModal,
  titleFont: `800 20px ${APP_FONT}`,
  buttonFont: `600 15px ${APP_FONT}`,
  noteFont: `13px ${APP_FONT}`
};

/** Opens the message window. html is the app's own (the message's paragraphs), never the person's
    text unescaped.
    @param {string} title @param {string} html
    @param {{ name: string, label: string, kind: 'primary' | 'danger' | 'plain', onClick: () => void }[]} buttons */
export function openMessageWindow(title, html, buttons) {
  messageWindow.setTitle(title);
  /** @type {HTMLElement} (the module always makes it) */ (messageWindow.body).innerHTML = html;
  messageWindow.setNote('');
  messageWindow.setButtons([
    { name: 'close', label: 'Close', kind: 'plain', onClick: () => messageWindow.close() },
    ...buttons
  ]);
  messageWindow.open();
}

/** Made by startMessageWindow(). @type {ReturnType<typeof windowModal.create>} */
export let messageWindow;
/** Makes the message window. main.js calls it once. */
export function startMessageWindow() {
  messageWindow = windowModal.create({
    ...MODAL_WINDOW_LOOK,
    parent: document.body,
    id: 'messageWindow',
    title: '',
    width: 460,
    onClose: () => {}
  });
}
