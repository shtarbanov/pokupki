/* Rename: replaces a name with another everywhere it is written, and lists every line
   it changed.
     node developerScripts/rename.mjs oldName newName              the whole project
     node developerScripts/rename.mjs oldName newName js css       only these files or folders
     node developerScripts/rename.mjs oldName newName --dry-run    list the lines, change nothing
     node developerScripts/rename.mjs "old text" "new text" --text  any text, not just whole words
   By default only whole words change: renaming `curve` leaves `curveLine` and `pqCurve` alone.
   It looks in the app (index.html, css, js), tests, developerScripts and the
   Markdown files, never in node_modules or .git. Files keep their encoding and line endings.
   It does not rename files: use git mv for that. */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEXT_FILES = /\.(js|mjs|html|css|json|md)$/;
/* Never renamed in. */
const SKIPPED = new Set(['node_modules', '.git']);
const DEFAULT_PLACES = [
  'index.html',
  'css',
  'js',
  'tests',
  'developerScripts',
  'README.txt',
  'CLAUDE.md'
];

/* Every text file under `place` (a file or a folder), as paths relative to `root`. */
function textFiles(root, place) {
  const full = path.join(root, place);
  if (!existsSync(full)) return [];
  if (statSync(full).isFile()) return TEXT_FILES.test(place) ? [place] : [];
  return readdirSync(full).flatMap(name =>
    SKIPPED.has(name) ? [] : textFiles(root, path.join(place, name))
  );
}

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* Renames `oldName` to `newName` in the files under `places` (all the usual ones when empty).
   Returns the changed lines: { file, line, text }, text being the line after the change. */
export function rename(
  oldName,
  newName,
  { places = [], root = scriptRoot, wholeWords = true, dryRun = false } = {}
) {
  const pattern = new RegExp(
    wholeWords
      ? `(?<![A-Za-z0-9_$])${escapeRegExp(oldName)}(?![A-Za-z0-9_$])`
      : escapeRegExp(oldName),
    'g'
  );
  const files = [
    ...new Set((places.length ? places : DEFAULT_PLACES).flatMap(place => textFiles(root, place)))
  ];
  const changed = [];
  for (const file of files) {
    const full = path.join(root, file);
    const before = readFileSync(full, 'utf8');
    if (!pattern.test(before)) continue;
    pattern.lastIndex = 0;
    const after = before.replace(pattern, () => newName);
    before.split('\n').forEach((line, index) => {
      const replaced = line.replace(pattern, () => newName);
      if (replaced !== line)
        changed.push({ file: file.replaceAll('\\', '/'), line: index + 1, text: replaced.trim() });
    });
    if (!dryRun) writeFileSync(full, after);
  }
  return changed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const options = args.filter(arg => arg.startsWith('--')),
    words = args.filter(arg => !arg.startsWith('--'));
  const [oldName, newName, ...places] = words;
  if (!oldName || newName === undefined || oldName === newName) {
    console.log(
      'Usage: node developerScripts/rename.mjs oldName newName [files or folders] [--dry-run] [--text]'
    );
    process.exit(1);
  }
  const missing = places.filter(place => !existsSync(path.join(scriptRoot, place)));
  if (missing.length) {
    console.log('Not found: ' + missing.join(', '));
    process.exit(1);
  }
  const dryRun = options.includes('--dry-run');
  const changed = rename(oldName, newName, {
    places,
    wholeWords: !options.includes('--text'),
    dryRun
  });
  for (const { file, line, text } of changed)
    console.log(`${file}:${line}  ${text.length > 140 ? text.slice(0, 140) + '…' : text}`);
  const fileCount = new Set(changed.map(change => change.file)).size;
  console.log(
    changed.length
      ? `${dryRun ? 'Would change' : 'Changed'} ${changed.length} line${changed.length === 1 ? '' : 's'} in ${fileCount} file${fileCount === 1 ? '' : 's'}.`
      : `No ${options.includes('--text') ? '' : 'whole-word '}"${oldName}" found.`
  );
}
