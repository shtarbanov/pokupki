/* Export and import, from Settings: Export saves the shelf as a backup file (in Claude through its
   downloads; elsewhere it is copied to the clipboard), Import reads a backup or a spreadsheet the
   person chooses (the hidden #importFile box in the top bar) and imports it once they confirm in
   the message window. */
// @ts-check
import { buildBackup, importPlan, readImportFile } from '../core/backup.js';
import { isoDate, today } from '../core/dates.js';
import { closeMessageWindow, openMessageWindow, showButtonBusy } from './MessageWindow.jsx';
import { toast } from './Toast.jsx';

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
export function chooseImportFile() {
  const box = /** @type {HTMLInputElement} */ (document.getElementById('importFile'));
  box.value = '';
  box.click();
}

/** Reads the file chosen and asks to import it. @param {File | undefined} file */
export async function readChosenFile(file) {
  if (!file) return;
  let text;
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
  openMessageWindow({
    title: 'Import',
    paragraphs: [
      { text: plan.summary },
      {
        text: 'Imported products are added to your lists. Nothing you already have is deleted. Products that are already here (same backup) are updated.',
        note: true
      }
    ],
    buttons: [
      {
        name: 'import',
        label: 'Import',
        kind: 'primary',
        onClick: async () => {
          showButtonBusy('import', 'Importing…');
          const { imported, failed } = await importPlan(chosen);
          toast(
            !failed
              ? `Imported ${imported} product${imported === 1 ? '' : 's'}`
              : imported
                ? `Imported ${imported}, then something went wrong. Try again for the rest.`
                : 'Import failed. Try again.'
          );
          closeMessageWindow();
        }
      }
    ]
  });
}
