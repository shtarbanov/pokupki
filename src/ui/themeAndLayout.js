/* Theme and layout, chosen in Settings and kept in the browser: the theme (Auto follows the
   device; Light or Dark sets data-ut on <html>, which css/theme.css reads) and the layout (the
   products as a grid of cards, or a list). Each is a small store: components read it with
   chosenTheme.use() and chosenLayout.use(). */
// @ts-check
import { savedValue, saveValue } from './browserStorage.js';
import { smallStore } from './smallStore.js';

/** The themes and their titles. */
export const THEMES = { auto: 'Auto', light: 'Light', dark: 'Dark' };

const savedTheme = savedValue('theme');
export const chosenTheme = smallStore(savedTheme && savedTheme in THEMES ? savedTheme : 'auto');
export const chosenLayout = smallStore(savedValue('layout') === 'list' ? 'list' : 'grid');

/** Shows the theme chosen. */
export function applyTheme() {
  const root = document.documentElement;
  if (chosenTheme.get() === 'auto') root.removeAttribute('data-ut');
  else root.setAttribute('data-ut', chosenTheme.get());
}

/** Chooses a theme, keeps it and shows it. @param {string} value */
export function chooseTheme(value) {
  chosenTheme.set(value);
  saveValue('theme', value);
  applyTheme();
}

/** Chooses a layout and keeps it. @param {string} value */
export function chooseLayout(value) {
  chosenLayout.set(value);
  saveValue('layout', value);
}
