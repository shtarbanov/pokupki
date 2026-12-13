/* Copy the modules: every module is made in the modules repository
   (github.com/shtarbanov/PneumaticStudio_MODULES, shared with
   PneumaticStudio), each in a folder of its own with its scripts
   and stylesheet, and only copied here, so none is edited in this repository. Copies each
   module's folder to js/ui/<module>/ and removes files there that it no longer has. The modules
   repository is looked for beside this folder (../PneumaticStudio_MODULES), or in the folder
   MODULES_REPO names.
     node developerScripts/copyModules.mjs           copy, listing what changed
     node developerScripts/copyModules.mjs --check   only list what differs (exit 1 if any)
   A new module goes in MODULES, its main script in js/internalsForTests.js (for the tests) and its stylesheet in
   index.html; its other scripts are found through its imports. */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const moduleRoot = path.resolve(
  root,
  process.env.MODULES_REPO || path.join('..', 'PneumaticStudio_MODULES')
);

/* The modules, each a folder of the modules repository copied to js/ui/<the same name>/. */
export const MODULES = ['windowBeside', 'windowModal', 'fieldForm'];

// line ends differ between checkouts (git may turn them into CRLF), so they are not compared
const read = file =>
  existsSync(file) ? readFileSync(file, 'utf8').replaceAll('\r\n', '\n') : null;
const filesIn = folder => (existsSync(folder) ? readdirSync(folder) : []);

/* What differs between the modules repository's modules and the copies here: changed (or new) files
   and files here a module no longer has, as paths from this folder; null when the modules
   repository is not found. */
export function moduleDifferences() {
  if (!existsSync(moduleRoot)) return null;
  const changed = [],
    extra = [];
  for (const name of MODULES) {
    const source = path.join(moduleRoot, name),
      files = filesIn(source);
    for (const file of files)
      if (read(path.join(source, file)) !== read(path.join(root, 'js/ui', name, file)))
        changed.push(`js/ui/${name}/${file}`);
    for (const file of filesIn(path.join(root, 'js/ui', name)))
      if (!files.includes(file)) extra.push(`js/ui/${name}/${file}`);
  }
  return { changed, extra };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const differences = moduleDifferences();
  if (!differences) {
    console.log('The modules repository was not found at ' + moduleRoot);
    process.exit(1);
  }
  const { changed, extra } = differences;
  if (process.argv.includes('--check')) {
    for (const file of changed) console.log('differs: ' + file);
    for (const file of extra) console.log('not in the modules repository: ' + file);
    if (!changed.length && !extra.length) console.log('The modules match the modules repository.');
    process.exit(changed.length || extra.length ? 1 : 0);
  }
  for (const file of changed) {
    const [, , name, base] = file.split('/');
    mkdirSync(path.join(root, 'js/ui', name), { recursive: true });
    writeFileSync(path.join(root, file), read(path.join(moduleRoot, name, base)));
    console.log('copied:  ' + file);
  }
  for (const file of extra) {
    rmSync(path.join(root, file));
    console.log('removed: ' + file);
  }
  if (!changed.length && !extra.length) console.log('The modules were already up to date.');
}
