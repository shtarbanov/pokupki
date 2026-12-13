/* Export and import, from Settings: Export saves the shelf as a backup file (in Claude through its
   downloads; elsewhere it is copied to the clipboard), Import reads a backup or a spreadsheet the
   person chooses (#importFile) and imports it once they confirm in the message window. */
// @ts-check
import { $, escapeHtml, inputWithId } from './pageHelpers.js';
import { buildBackup, importPlan, readImportFile } from '../core/backup.js';
import { isoDate, today } from '../core/dates.js';
import { messageWindow, openMessageWindow } from './_contentForMessageWindowModal.js';
import { render } from './productGrid.js';
import { toast } from './toast.js';

/** Offers a file to download: through Claude's downloads where there are some, else copies its
    text to the clipboard. @param {string} fileName @param {string} data */
async function offerFile(fileName, data) {
  /** @type {any} */
  let downloads = null;
  try {
    downloads = await /** @type {NonNullable<Window['claude']>} */ (window.claude).use('downloads');
  } catch {}
  if (downloads) {
    try {
      await downloads.save({ filename: fileName, data });
      return;
    } catch (error) {
      if (error && /** @type {any} */ (error).code === 'declined') return;
    }
  }
  try {
    await navigator.clipboard.writeText(data);
    toast('Download isn’t available here, so the data was copied to your clipboard.');
  } catch {
    toast('Couldn’t export here. Try in the Claude app or browser.');
  }
}

/** Offers the whole shelf as a backup file, named with today's date. */
export const exportBackup = () =>
  offerFile(`pokupki-backup-${isoDate(today())}.json`, JSON.stringify(buildBackup(), null, 1));

/** Asks the person for a backup or spreadsheet to import. */
export const chooseImportFile = () => {
  inputWithId('importFile').value = '';
  $('importFile').click();
};

/** Reads the file chosen and asks to import it. */
async function readChosenFile() {
  const file = /** @type {FileList} */ (inputWithId('importFile').files)[0];
  if (!file) return;
  let text = '';
  try {
    text = await file.text();
  } catch {
    toast('Couldn’t read that file.');
    return;
  }
  let plan;
  try {
    plan = readImportFile(file.name, text);
  } catch {
    toast('That file doesn’t look like a Pokupki backup or spreadsheet.');
    return;
  }
  const chosen = plan;
  openMessageWindow(
    'Import',
    `<p class="messageParagraph">${escapeHtml(plan.summary)}</p><p class="messageParagraph note">Imported products are added to your lists. Nothing you already have is deleted. Products that are already here (same backup) are updated.</p>`,
    [
      {
        name: 'import',
        label: 'Import',
        kind: 'primary',
        onClick: async () => {
          const button = /** @type {HTMLButtonElement} */ (messageWindow.button('import'));
          button.disabled = true;
          button.textContent = 'Importing…';
          const { imported, failed } = await importPlan(chosen);
          toast(
            !failed
              ? `Imported ${imported} product${imported === 1 ? '' : 's'}`
              : imported
                ? `Imported ${imported}, then something went wrong. Try again for the rest.`
                : 'Import failed. Try again.'
          );
          button.disabled = false;
          button.textContent = 'Import';
          messageWindow.close();
          render();
        }
      }
    ]
  );
}

/** Makes the import file box work. main.js calls it once. */
export function startExportImport() {
  $('importFile').addEventListener('change', readChosenFile);
}
