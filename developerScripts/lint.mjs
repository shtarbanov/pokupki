/* Lint: checks the app's scripts for likely mistakes (names used but never defined, names declared
   twice, names that hide an outer one, names defined or imported but never used): the ES modules (index.html's module scripts and
   everything they import) and the classic scripts (only fromDiskNotice.js), each on its own. Three
   more checks: the interface's own files (js/ui/*.js) only define things (loading one makes
   nothing and listens to nothing: that is its start function's job, which main.js calls), and no
   module reads a value while loading from a module that may not have loaded yet (through a cycle of
   imports); and only the tests use PokupkiInternals. Run with: npm run lint */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ESLint } from 'eslint';
import globals from 'globals';
import * as espree from 'espree';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="([^"?]+\.js)(?:\?v=[0-9a-f]+)?" defer>/g)].map(
  m => m[1]
);
const parsed = file =>
  espree.parse(readFileSync(path.join(root, file), 'utf8'), {
    ecmaVersion: 2023,
    sourceType: 'module'
  });
/* The ES modules: index.html's module scripts and every module they import. */
const modules = [];
const follow = file => {
  if (modules.includes(file)) return;
  modules.push(file);
  for (const node of parsed(file).body)
    if (node.type === 'ImportDeclaration' && node.source.value.startsWith('.'))
      follow(path.posix.join(path.posix.dirname(file), node.source.value));
};
for (const [, script] of html.matchAll(
  /<script src="([^"?]+\.js)(?:\?v=[0-9a-f]+)?" type="module">/g
))
  follow(script);

const RULES = {
  'no-undef': 'error',
  'no-redeclare': 'error',
  'no-shadow': ['warn', { builtinGlobals: false }],
  'no-unused-vars': ['warn', { vars: 'all', args: 'none', caughtErrors: 'none' }]
};
const linter = (sourceType, extraGlobals) =>
  new ESLint({
    overrideConfigFile: true,
    overrideConfig: {
      languageOptions: {
        ecmaVersion: 2023,
        sourceType,
        globals: { ...globals.browser, ...extraGlobals }
      },
      rules: RULES
    }
  });
let errors = 0,
  warnings = 0;
const report = (result, place) => {
  for (const m of result.messages)
    console.log(`${m.severity === 2 ? 'error' : 'warning'}  ${place(m.line)}  ${m.message}`);
  errors += result.errorCount;
  warnings += result.warningCount;
};
const moduleLinter = linter('module', {});
for (const f of modules) {
  const [result] = await moduleLinter.lintText(readFileSync(path.join(root, f), 'utf8'), {
    filePath: f
  });
  report(result, n => `${f}:${n}`);
}
for (const f of files) {
  const [result] = await linter('script', {}).lintText(readFileSync(path.join(root, f), 'utf8'), {
    filePath: f
  });
  report(result, n => `${f}:${n}`);
}
/* Interface files only define things: no statements at the top, and no value that makes something
   on the page or adds a listener while the file loads (in a function run right away too). */
const MAKES =
  /(\.create|addEventListener|\.on|createElement|insertAdjacentHTML|\.observe|setTimeout|setInterval|requestAnimationFrame|\.use)$/;
const runsWhileLoading = (node, source, found) => {
  if (!node || typeof node.type !== 'string' || /Function/.test(node.type)) return;
  if (node.type === 'CallExpression' && /Function/.test(node.callee.type)) {
    const body = node.callee.body;
    (body.type === 'BlockStatement' ? body.body : [body]).forEach(n =>
      runsWhileLoading(n, source, found)
    );
    node.arguments.forEach(n => runsWhileLoading(n, source, found));
    return;
  }
  if (node.type === 'CallExpression' || node.type === 'NewExpression') {
    const callee = source.slice(node.callee.range[0], node.callee.range[1]);
    if (MAKES.test(callee) || (node.type === 'NewExpression' && /Observer$/.test(callee)))
      found.push(node);
  }
  for (const key of Object.keys(node)) {
    const value = node[key];
    if (Array.isArray(value)) value.forEach(n => runsWhileLoading(n, source, found));
    else if (value && typeof value.type === 'string') runsWhileLoading(value, source, found);
  }
};
for (const f of [...files, ...modules].filter(f => /^js\/ui\/[^/]+\.js$/.test(f))) {
  const source = readFileSync(path.join(root, f), 'utf8');
  const program = espree.parse(source, {
    ecmaVersion: 'latest',
    sourceType: 'module',
    range: true,
    loc: true
  });
  for (const node of program.body) {
    const declaration = /Export/.test(node.type) ? node.declaration || node : node;
    const found = [];
    if (/Declaration$/.test(declaration.type) || declaration.type === 'ExportAllDeclaration')
      runsWhileLoading(declaration, source, found);
    else if (node.type !== 'ImportDeclaration') found.push(node);
    for (const n of found) {
      console.log(
        `error  ${f}:${n.loc.start.line}  runs while the file loads: put it in the file's start function`
      );
      errors++;
    }
  }
}
/* A module runs after the modules it imports, except one it reaches back to through a cycle,
   which may run after it: whichever is imported first decides. So a value read while a module
   loads (not in a function called later) comes from a module that has loaded, from whichever
   module the browser starts (every module here): else it is read too early. */
const loaded = {};
const loadModule = file => {
  if (loaded[file]) return loaded[file];
  const source = readFileSync(path.join(root, file), 'utf8');
  const program = espree.parse(source, {
    ecmaVersion: 'latest',
    sourceType: 'module',
    range: true,
    loc: true
  });
  const module = (loaded[file] = { imports: [], importedFrom: {}, functions: {}, program });
  for (const node of program.body) {
    if (node.type === 'ImportDeclaration' && node.source.value.startsWith('.')) {
      const from = path.posix.normalize(
        path.posix.join(path.posix.dirname(file), node.source.value)
      );
      module.imports.push(from);
      for (const s of node.specifiers) module.importedFrom[s.local.name] = from;
    }
    const d = node.type === 'ExportNamedDeclaration' ? node.declaration : node;
    if (d?.type === 'FunctionDeclaration') module.functions[d.id.name] = d.body;
    if (d?.type === 'VariableDeclaration')
      for (const x of d.declarations)
        if (x.id.type === 'Identifier' && /Function/.test(x.init?.type || ''))
          module.functions[x.id.name] = x.init.body;
  }
  module.imports.forEach(loadModule);
  return module;
};
/* The names read while `node` runs: functions run right away, or called by name, included. */
const readWhileLoading = (module, node, found, called) => {
  if (!node || typeof node.type !== 'string' || /Function/.test(node.type)) return;
  if (node.type === 'CallExpression') {
    if (/Function/.test(node.callee.type)) {
      readWhileLoading(module, node.callee.body, found, called);
      node.arguments.forEach(n => readWhileLoading(module, n, found, called));
      return;
    }
    const name = node.callee.type === 'Identifier' && node.callee.name;
    if (name && module.functions[name] && !called.has(name)) {
      called.add(name);
      readWhileLoading(module, module.functions[name], found, called);
    }
  }
  if (node.type === 'Identifier') found.push(node);
  for (const key of Object.keys(node)) {
    if ((key === 'property' || key === 'key') && !node.computed) continue;
    const value = node[key];
    if (Array.isArray(value)) value.forEach(n => readWhileLoading(module, n, found, called));
    else if (value && typeof value.type === 'string')
      readWhileLoading(module, value, found, called);
  }
};
modules.forEach(loadModule);
const readTooEarly = new Map();
for (const first of Object.keys(loaded)) {
  const order = [],
    seen = new Set();
  const visit = file => {
    if (seen.has(file)) return;
    seen.add(file);
    loaded[file].imports.forEach(visit);
    order.push(file);
  };
  visit(first);
  for (const file of order) {
    const module = loaded[file];
    for (const node of module.program.body) {
      if (
        node.type === 'ImportDeclaration' ||
        (node.declaration || node).type === 'FunctionDeclaration'
      )
        continue;
      const found = [];
      readWhileLoading(module, node, found, new Set());
      for (const id of found) {
        const from = module.importedFrom[id.name];
        if (from && order.indexOf(from) > order.indexOf(file)) {
          const place = `${file}:${id.loc.start.line} ${id.name}`;
          if (!readTooEarly.has(place))
            readTooEarly.set(
              place,
              `error  ${file}:${id.loc.start.line}  reads ${id.name} while loading, before ${from} may have loaded (when ${first} is loaded first): read it in a function`
            );
        }
      }
    }
  }
}
for (const message of readTooEarly.values()) console.log(message);
errors += readTooEarly.size;
/* PokupkiInternals (js/internalsForTests.js) is for the tests only: no other script of the app
   names it. */
const appFiles = folder =>
  readdirSync(path.join(root, folder), { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory()
      ? appFiles(path.posix.join(folder, entry.name))
      : /\.js$/.test(entry.name)
        ? [path.posix.join(folder, entry.name)]
        : []
  );
for (const f of appFiles('js')) {
  if (f === 'js/internalsForTests.js') continue;
  readFileSync(path.join(root, f), 'utf8')
    .split('\n')
    .forEach((text, i) => {
      if (!text.includes('PokupkiInternals')) return;
      console.log(`error  ${f}:${i + 1}  uses PokupkiInternals, which is for the tests only`);
      errors++;
    });
}
console.log(`${files.length + modules.length} files: ${errors} errors, ${warnings} warnings`);
process.exitCode = errors ? 1 : 0;
