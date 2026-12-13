/* File fingerprints: the page (index.html) loads its scripts and stylesheets
   with a fingerprint of their contents (js/main.js?v=3f9a1c2e), so a browser fetches a file again
   as soon as it changes and keeps using its copy while it does not. GitHub Pages lets browsers
   keep every file for 10 minutes, so without it a refresh mixed a new page with old scripts.
   The check (check.mjs) brings the fingerprints up to date before the lint and the tests;
     node developerScripts/fileFingerprints.mjs   does it alone.
   A fingerprint is the first 8 hex digits of the file's SHA-1, line ends counted as \n, so it is
   the same on every computer.
   ES modules import one another by plain paths ('./shelf.js'), so a page's import map
   (<script type="importmap">, before its first module) gives each module it loads, found by
   following the imports from the page's module scripts, its fingerprinted address. */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* The pages whose scripts and stylesheets carry fingerprints. */
export const FINGERPRINTED_PAGES = ['index.html'];

/* A script or stylesheet of this site in a src or href, with or without its fingerprint. */
const LOADED_FILE = /\b(src|href)="([^"?#:]+\.(?:js|css))(?:\?v=[0-9a-f]*)?"/g;

export function fingerprintOf(file) {
  const text = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  return createHash('sha1').update(text).digest('hex').slice(0, 8);
}

/* A module script of a page, and a module's import of another, by a relative path. */
const MODULE_SCRIPT = /<script src="([^"?#:]+\.js)(?:\?v=[0-9a-f]*)?" type="module">/g;
const MODULE_IMPORT =
  /^\s*(?:import|export)\b[^'"]*?\bfrom\s*'(\.\.?\/[^']+)'|^\s*import\s*'(\.\.?\/[^']+)'/gm;
const IMPORT_MAP = /<script type="importmap">[\s\S]*?<\/script>/;

/* Every module a page's module scripts import, directly or not (full paths), the scripts aside. */
function importedModules(page, folder) {
  const found = new Set();
  const follow = file => {
    for (const match of readFileSync(file, 'utf8').matchAll(MODULE_IMPORT)) {
      const imported = path.resolve(path.dirname(file), match[1] || match[2]);
      if (!existsSync(imported)) throw new Error(`${file} imports ${imported}, which is missing`);
      if (!found.has(imported)) {
        found.add(imported);
        follow(imported);
      }
    }
  };
  const text = readFileSync(path.join(root, page), 'utf8');
  for (const match of text.matchAll(MODULE_SCRIPT)) follow(path.join(folder, match[1]));
  return [...found].sort();
}

/* A page's text with every loaded file's fingerprint up to date (`page` from the root). */
export function fingerprintedPage(page) {
  const folder = path.dirname(path.join(root, page));
  const text = readFileSync(path.join(root, page), 'utf8').replace(
    LOADED_FILE,
    (tag, attribute, file) => {
      const full = path.join(folder, file);
      if (!existsSync(full)) throw new Error(`${page} loads ${file}, which is missing`);
      return `${attribute}="${file}?v=${fingerprintOf(full)}"`;
    }
  );
  if (!IMPORT_MAP.test(text)) return text;
  const address = full => {
    const relative = path.relative(folder, full).replaceAll('\\', '/');
    return relative.startsWith('.') ? relative : './' + relative;
  };
  const imports = importedModules(page, folder).map(
    full => `"${address(full)}":"${address(full)}?v=${fingerprintOf(full)}"`
  );
  return text.replace(
    IMPORT_MAP,
    () => `<script type="importmap">{"imports":{${imports.join(',')}}}</script>`
  );
}

/* Brings every page's fingerprints up to date; returns the pages it changed. */
export function updateFingerprints() {
  const changed = [];
  for (const page of FINGERPRINTED_PAGES) {
    const text = fingerprintedPage(page);
    if (text !== readFileSync(path.join(root, page), 'utf8')) {
      writeFileSync(path.join(root, page), text);
      changed.push(page);
    }
  }
  return changed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const changed = updateFingerprints();
  console.log(changed.length ? 'updated: ' + changed.join(', ') : 'fingerprints ok');
}
