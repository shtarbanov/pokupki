/* The core (js/core) loaded in Node, with no browser, as the ES modules it is: each loadCore()
   imports a fresh copy of every core module, linked by its own imports. Node's module hooks give a
   core's files an address of their own (pokupki-core://3/js/core/shelf.js, read from the folder),
   and the files they import get the same core's, so each core has its own modules and state. The
   core has no screen code, so it runs as it is; a test of the shelf, its edits or the backups runs
   here in milliseconds. */
const fs = require('node:fs');
const path = require('node:path');
const { registerHooks } = require('node:module');

const ROOT = path.resolve(__dirname, '..');
// a core's file: pokupki-core://<tag>/js/…, read from the folder
const SCHEME = 'pokupki-core:';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(SCHEME))
      return { url: specifier, format: 'module', shortCircuit: true };
    // a file a core's file imports belongs to the same core
    if (context.parentURL?.startsWith(SCHEME) && /^\.{1,2}\//.test(specifier))
      return {
        url: new URL(specifier, context.parentURL).href,
        format: 'module',
        shortCircuit: true
      };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (!url.startsWith(SCHEME)) return nextLoad(url, context);
    const file = path.join(ROOT, new URL(url).pathname);
    return { format: 'module', source: fs.readFileSync(file, 'utf8'), shortCircuit: true };
  }
});

/* The core's modules, in the order js/internalsForTests.js imports them. */
const coreScripts = () =>
  [
    ...fs
      .readFileSync(path.join(ROOT, 'js/internalsForTests.js'), 'utf8')
      .matchAll(/from '\.\/(core\/[^']+)'/g)
  ].map(match => 'js/' + match[1]);

let coresMade = 0;

/* A promise of a fresh core: an object whose properties are the names the core's modules export
   (core.products(), core.connectShelf(…)), each read from its module when used. A name no core
   module exports throws, naming what is missing; so does one two modules export, naming both. */
async function loadCore() {
  const tag = ++coresMade;
  const load = file => import(SCHEME + '//' + tag + '/' + file);
  const exporters = new Map();
  for (const file of coreScripts()) {
    const names = await load(file);
    for (const name of Object.keys(names))
      exporters.set(name, [...(exporters.get(name) || []), { file, names }]);
  }
  const read = name => {
    const found = exporters.get(name);
    if (!found) throw new ReferenceError(name + ' is not in the core');
    if (found.length > 1)
      throw new ReferenceError(
        name + ' is exported by ' + found.map(({ file }) => file).join(' and ') + ': ask its module'
      );
    return found[0].names[name];
  };
  // (a core is not a promise: awaiting it asks for a then, which it has none of)
  const get = (target, name) =>
    typeof name === 'symbol' || name === 'then' ? undefined : read(name);
  return new Proxy({}, { get });
}

/* A browser's storage, in memory, for a core's deviceStore. */
function memoryStorage(initial = {}) {
  const items = new Map(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]));
  return {
    getItem: key => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: key => items.delete(key),
    key: i => [...items.keys()][i] ?? null,
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    read: key => JSON.parse(items.get(key) ?? 'null')
  };
}

/* A fresh core with its shelf connected to a storage in memory holding `initial`. Returns
   { core, storage }. */
async function coreWithShelf(initial = {}) {
  const core = await loadCore();
  const storage = memoryStorage(initial);
  core.connectShelf(core.deviceStore(storage), () => {});
  return { core, storage };
}

module.exports = { loadCore, coreScripts, memoryStorage, coreWithShelf };
