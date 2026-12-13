/* The settings, written once: each a row of the Settings window (SettingsWindow.jsx), in order.
   Every row has:
     name          what the code calls it
     kind          'button' or 'choice'
     title         its words
     section       its section's heading, or null for none: a new section starts where it changes
     sectionStart  true to start a new section here (with a line above it) though the heading
                   does not change
     look          a button's: 'plain' or 'danger'
     hint          what it does, shown when pointed at
     choices       a choice's: each { value, title, hint }
     store         a choice's value (a small store, read with use())
     change(value) what choosing a value does
     press()       what pressing a button does */
// @ts-check
import { THEMES, chooseLayout, chooseTheme, chosenLayout, chosenTheme } from './themeAndLayout.js';
import { askToClearSavedData } from './clearSavedData.js';
import { chooseImportFile, exportBackup } from './exportImport.js';

/** @typedef {{ name: string, kind: 'button' | 'choice', title: string, section: string | null,
      sectionStart?: boolean, look?: 'plain' | 'danger', hint?: string,
      choices?: { value: string, title: string, hint?: string }[],
      store?: { use: () => string }, change?: (value: string) => void,
      press?: () => void }} Setting */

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
    section: null,
    choices: [
      { value: 'grid', title: 'Grid' },
      { value: 'list', title: 'List' }
    ],
    store: chosenLayout,
    change: chooseLayout
  },
  {
    name: 'theme',
    kind: 'choice',
    title: 'Theme',
    section: null,
    choices: Object.entries(THEMES).map(([value, title]) => ({
      value,
      title,
      hint: value === 'auto' ? 'Follows your device' : ''
    })),
    store: chosenTheme,
    change: chooseTheme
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

/** The settings in sections: a new one where the heading changes or a setting starts one. */
export function settingsSections() {
  /** @type {{ heading: string | null, rows: Setting[] }[]} */
  const sections = [];
  /** @type {string | null | undefined} */
  let heading;
  for (const setting of SETTINGS) {
    if (!sections.length || setting.sectionStart || setting.section !== heading)
      sections.push({ heading: setting.section, rows: [] });
    heading = setting.section;
    sections[sections.length - 1].rows.push(setting);
  }
  return sections;
}
