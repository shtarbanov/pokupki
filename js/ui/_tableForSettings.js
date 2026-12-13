/* The settings, written once: each a row of the Settings window's form (js/ui/fieldForm/, a
   module), in order. Every row has the fieldForm module's fields (name, kind, title, and by kind
   place, choices, look, hint) and:
     section       its section's heading, or null for none: a new section starts where it changes
     sectionStart  true to start a new section here (with a line above it) though the heading
                   does not change
     read()        its value now (not for buttons)
     change(value) what a change to it does
     press()       what pressing it does (buttons) */
// @ts-check
import {
  THEMES,
  applyLayout,
  applyTheme,
  layout,
  setLayout,
  setTheme,
  theme
} from './themeAndLayout.js';
import { askToClearSavedData } from './clearSavedData.js';
import { chooseImportFile, exportBackup } from './exportImport.js';
import { saveValue } from './browserStorage.js';

/** @typedef {{ name: string, kind: 'button' | 'choice', title: string, section: string | null,
      sectionStart?: boolean, look?: string, hint?: string, place?: string,
      choices?: { value: string, title: string, icon: null, hint?: string }[],
      read?: () => string, change?: (value: any) => void, press?: () => void }} Setting */

/** @type {Setting[]} */
export const SETTINGS = [
  {
    name: 'exportData',
    kind: 'button',
    title: 'Export',
    look: 'plain',
    section: 'Your data',
    hint: 'Save all your products and lists in a file',
    press: () => exportBackup()
  },
  {
    name: 'importData',
    kind: 'button',
    title: 'Import',
    look: 'plain',
    section: 'Your data',
    hint: 'Add products and lists from a file',
    press: () => chooseImportFile()
  },
  {
    name: 'layout',
    kind: 'choice',
    title: 'View',
    place: 'below',
    section: null,
    choices: [
      { value: 'grid', title: 'Grid', icon: null },
      { value: 'list', title: 'List', icon: null }
    ],
    read: () => layout(),
    change: value => {
      setLayout(value);
      saveValue('layout', value);
      applyLayout();
    }
  },
  {
    name: 'theme',
    kind: 'choice',
    title: 'Theme',
    place: 'below',
    section: null,
    choices: Object.entries(THEMES).map(([value, title]) => ({
      value,
      title,
      icon: null,
      hint: value === 'auto' ? 'Follows your device' : ''
    })),
    read: () => theme(),
    change: value => {
      setTheme(value);
      saveValue('theme', value);
      applyTheme();
    }
  },
  {
    name: 'clearSaved',
    kind: 'button',
    title: 'Clear saved data…',
    look: 'danger',
    section: null,
    sectionStart: true,
    hint: 'Delete what this app keeps in this browser, and start afresh',
    press: () => askToClearSavedData()
  }
];
