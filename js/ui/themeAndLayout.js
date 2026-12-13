/* Theme and layout, chosen in Settings and kept in the browser: the theme (Auto follows the
   device; Light or Dark sets data-ut on <html>, which css/theme.css reads) and the layout (the
   products as a grid of cards, or a list). */
// @ts-check
import { $ } from './pageHelpers.js';
import { savedValue } from './browserStorage.js';

/** The themes and their titles. */
export const THEMES = { auto: 'Auto', light: 'Light', dark: 'Dark' };

export const { theme, setTheme, layout, setLayout } = (() => {
  let chosenTheme = 'auto',
    chosenLayout = 'grid';
  return {
    theme: () => chosenTheme,
    /** @param {string} value */
    setTheme: value => {
      chosenTheme = value;
    },
    layout: () => chosenLayout,
    /** @param {string} value */
    setLayout: value => {
      chosenLayout = value;
    }
  };
})();

/** Shows the theme chosen. */
export function applyTheme() {
  const root = document.documentElement;
  if (theme() === 'auto') root.removeAttribute('data-ut');
  else root.setAttribute('data-ut', theme());
}

/** Shows the layout chosen. */
export function applyLayout() {
  $('productGrid').classList.toggle('listv', layout() === 'list');
}

/** Reads the saved theme and layout and shows them. main.js calls it once. */
export function startThemeAndLayout() {
  const saved = savedValue('theme');
  if (saved && saved in THEMES) setTheme(saved);
  if (savedValue('layout') === 'list') setLayout('list');
  applyTheme();
  applyLayout();
}
