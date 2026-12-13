/* What the Settings window shows: a window below the Settings button (⋯) (js/ui/windowBeside/, a
   module) holding a form (js/ui/fieldForm/, a module) of the settings in _tableForSettings.js:
   Export, Import, View, Theme and Clear saved data. Pressing a button closes the window first. */
// @ts-check
import { windowBeside } from './windowBeside/windowBeside.js';
import { fieldForm } from './fieldForm/fieldForm.js';
import { $, APP_FONT } from './pageHelpers.js';
import { MODULE_COLORS } from './_colorsForModules.js';
import { SETTINGS } from './_tableForSettings.js';
/** @import { Setting } from './_tableForSettings.js' */

/** The setting with this name. @param {string} name */
const settingNamed = name => /** @type {Setting} */ (SETTINGS.find(s => s.name === name));

/** The form's sections: a new one where the heading changes or a setting starts one (with a line
    above it); each setting a row with its value now. */
export function settingsSections() {
  /** @type {{ heading: string | null, line: boolean, rows: any[] }[]} */
  const sections = [];
  /** @type {string | null | undefined} */
  let heading;
  for (const setting of SETTINGS) {
    if (!sections.length || setting.sectionStart || setting.section !== heading)
      sections.push({ heading: setting.section, line: sections.length > 0, rows: [] });
    heading = setting.section;
    sections[sections.length - 1].rows.push(
      setting.read ? { ...setting, value: setting.read() } : setting
    );
  }
  return sections;
}

/** Shows every setting's value as it is now. */
export function showSettingValues() {
  if (!settingsWindow.isOpen()) return;
  for (const setting of SETTINGS)
    if (setting.read && settingsForm.shownValue(setting.name) !== setting.read())
      settingsForm.setValue(setting.name, setting.read());
}

/** Opens the window below the Settings button, showing each setting as it is now, or closes it. */
export function toggleSettingsWindow() {
  if (settingsWindow.isOpen()) return settingsWindow.close();
  settingsForm.show(settingsSections());
  settingsWindow.open(() => $('settingsButton'));
  $('settingsButton').setAttribute('aria-expanded', 'true');
}

/** Made by startSettingsWindow(). @type {ReturnType<typeof windowBeside.create>} */
export let settingsWindow;
/** @type {ReturnType<typeof fieldForm.create>} */
export let settingsForm;
/** Makes the Settings window and its form. main.js calls it once. */
export function startSettingsWindow() {
  settingsWindow = windowBeside.create({
    id: 'settingsWindow',
    parent: document.body,
    placement: 'below',
    title: 'Settings',
    showTitle: false,
    buttons: [],
    hintAttribute: 'title',
    resizeLabel: 'Resize the window',
    resizeHint: 'Drag to resize. Double-click: original size',
    size: { width: 'content', bodyHeight: 'content' },
    minSize: { width: 'content', bodyHeight: 80 },
    colors: MODULE_COLORS.windowBeside,
    titleFont: `600 14px ${APP_FONT}`,
    onResize: () => {},
    onClose: () => $('settingsButton').setAttribute('aria-expanded', 'false'),
    staysOpenFor: () => false
  });
  settingsForm = fieldForm.create({
    id: 'settingsForm',
    parent: settingsWindow.body,
    hintAttribute: 'title',
    colors: MODULE_COLORS.fieldForm,
    font: `13px/1.45 ${APP_FONT}`,
    titleFont: `14px/1.45 ${APP_FONT}`,
    headingFont: `600 12px ${APP_FONT}`,
    choiceFont: `500 13px/1.25 ${APP_FONT}`,
    buttonFont: `500 14px ${APP_FONT}`,
    rowGap: 8,
    sectionGap: 16,
    alignedTitleWidth: 56,
    onChange: (name, value) => {
      /** @type {(value: any) => void} */ (settingNamed(name).change)(value);
      showSettingValues();
    },
    onPress: name => {
      settingsWindow.close();
      /** @type {() => void} */ (settingNamed(name).press)();
    },
    onHelp: () => {}
  });
  $('settingsButton').addEventListener('click', event => {
    event.stopPropagation();
    toggleSettingsWindow();
  });
}
