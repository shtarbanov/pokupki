/* Check: everything to run before a commit, with one short line per step and
   details only for what fails; test files run a few at a time (FILES_AT_ONCE), each shown when it
   ends, every test with its result; a test file where nothing finishes for 10 s (STUCK_TIME) is
   stopped and counted as failed, so the check never hangs. Tests held back because the app was slow to
   open (a busy machine) are counted apart from failing ones, and still fail the check.
     npm run check                     format the changed files, update the file fingerprints
                                       (fileFingerprints.mjs), lint and check the types
     npm run check -- core interface   also run the tests in those folders of tests/
     npm run check -- --all            also run every test (changes across several areas)
   Formatting covers the files changed since the last commit (all files when git is
   not available). The lint must have 0 errors and 0 warnings. */
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { run } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { chromium } from 'playwright';
import { updateFingerprints } from './fileFingerprints.mjs';
import helpers from '../tests/helpers.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
let failed = false;
const report = (step, text) => console.log(step.padEnd(9) + text);
const indent = text => '         ' + text;

/* The files Prettier keeps formatted (as in package.json's format script). */
const isFormatted = file =>
  (file.startsWith('js/') && file.endsWith('.js')) ||
  (file.startsWith('tests/') && file.endsWith('.js')) ||
  (file.startsWith('developerScripts/') && file.endsWith('.mjs'));

const allFiles = folder =>
  readdirSync(path.join(root, folder), { recursive: true })
    .map(file => (folder + '/' + file).replaceAll('\\', '/'))
    .filter(file => !file.includes('node_modules'));

/* Changed and new files since the last commit; every file when git is not available. */
function changedFiles() {
  try {
    const status = execSync('git status --porcelain --untracked-files=all', {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    });
    return status
      .split('\n')
      .filter(Boolean)
      .map(line => line.slice(3).split(' -> ').pop().replace(/^"|"$/g, ''));
  } catch {
    return ['js', 'tests', 'developerScripts'].flatMap(allFiles);
  }
}

/* Each page loads its scripts and stylesheets with their fingerprints (fileFingerprints.mjs). */
function fingerprints() {
  const changed = updateFingerprints();
  report('versions', changed.length ? 'updated: ' + changed.join(', ') : 'ok');
}
async function format() {
  const files = changedFiles().filter(
    file => isFormatted(file) && existsSync(path.join(root, file))
  );
  const reformatted = [];
  for (const file of files) {
    const full = path.join(root, file);
    const text = readFileSync(full, 'utf8');
    const options = await prettier.resolveConfig(full);
    const formatted = await prettier.format(text, { ...options, filepath: full });
    if (formatted !== text) {
      writeFileSync(full, formatted);
      reformatted.push(file);
    }
  }
  const count = `${files.length} file${files.length === 1 ? '' : 's'}`;
  report(
    'format',
    reformatted.length ? `${count}, reformatted: ${reformatted.join(', ')}` : `ok (${count})`
  );
}

function lint() {
  let output;
  try {
    output = execFileSync(process.execPath, [path.join(root, 'developerScripts/lint.mjs')], {
      cwd: root,
      encoding: 'utf8'
    });
  } catch (error) {
    output = error.stdout || String(error);
  }
  const lines = output.trim().split('\n');
  const summary = lines.pop();
  const clean = / 0 errors, 0 warnings/.test(summary);
  if (!clean) failed = true;
  report('lint', clean ? `ok (${summary})` : summary);
  for (const line of lines) console.log(indent(line));
}

/* The JSDoc types (jsconfig.json), checked by TypeScript in the files marked // @ts-check: 0
   errors required, with strictNullChecks: a value that may be missing (a component not found, an
   optional field) is handled, or its type says why it is there. Every file of the app is marked but the modules (js/ui/<module>/, made in the
   modules repo) and fromDiskNotice.js (a classic script); those are read only for what they
   declare. */
function types() {
  const files = readdirSync(path.join(root, 'js'), { recursive: true })
      .map(file => file.split(path.sep).join('/'))
      .filter(file => file.endsWith('.js')),
    marked = file => /^\/\/ @ts-check/m.test(readFileSync(path.join(root, 'js', file), 'utf8')),
    checked = files.filter(marked).length,
    unmarked = files.filter(
      file => !/^ui\/[^/]+\//.test(file) && file !== 'fromDiskNotice.js' && !marked(file)
    );
  if (unmarked.length) {
    failed = true;
    report('types', `not marked // @ts-check: ${unmarked.map(file => 'js/' + file).join(', ')}`);
    return;
  }
  try {
    execFileSync(
      process.execPath,
      [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', 'jsconfig.json'],
      {
        cwd: root,
        encoding: 'utf8'
      }
    );
    report('types', `ok (${checked} files checked)`);
  } catch (error) {
    failed = true;
    const lines = String(error.stdout || error)
      .trim()
      .split('\n');
    const errors = lines.filter(line => /error TS/.test(line)).length;
    report('types', `${errors} error${errors === 1 ? '' : 's'}`);
    for (const line of lines) console.log(indent(line));
  }
}

/* The test files to run: every one with --all, else those in the folders named. */
function testFiles() {
  const folders = readdirSync(path.join(root, 'tests'), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);
  const named = args.filter(arg => !arg.startsWith('--'));
  const unknown = named.filter(name => !folders.includes(name));
  if (unknown.length) {
    failed = true;
    report('tests', `no test folder ${unknown.join(', ')} (folders: ${folders.join(', ')})`);
    return null;
  }
  const chosen = args.includes('--all') ? folders : named;
  return {
    what: args.includes('--all') ? 'all' : chosen.join(', '),
    files: chosen.flatMap(folder =>
      allFiles('tests/' + folder)
        .filter(file => file.endsWith('.test.js'))
        .map(file => path.join(root, file))
    )
  };
}

/* The longest a test may take, in milliseconds (opening the app, each file's before hook,
   counts in its first test): one that takes longer fails. */
const TEST_TIME_LIMIT = 5000;
/* The longest a test file may go with nothing finishing, in milliseconds: then it is stuck (a
   hook that never ends, or something keeping it open after its tests), so it is stopped and
   counted as failed, naming what was running, and the check goes on with the next file. */
const STUCK_TIME = 10000;

/* The summary lines node:test adds at the end; other diagnostics are shown. */
const SUMMARY = /^(tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) /;

/* How many test files run at once: each has its own server, browser and temporary folders, so they
   do not meet. Half the machine's processors (at least 1, at most 4), or POKUPKI_TEST_FILES
   at once; 1 runs them one after another. */
const FILES_AT_ONCE =
  Number(process.env.POKUPKI_TEST_FILES) ||
  Math.max(1, Math.min(4, Math.floor(os.availableParallelism() / 2)));

/* Runs one test file, its tests one after another: its lines (each test and its result), what
   passed, failed and was skipped, and its notes. A file where nothing finishes for STUCK_TIME is
   stopped and counted as failed. */
async function runTestFile(file, name) {
  const result = { lines: [indent(name)], passed: 0, failures: [], skipped: [], notes: [] };
  const stopper = new AbortController();
  // what is running now and since when, to stop a file that is stuck
  let running = name + ' (starting)',
    runningSince = Date.now(),
    open = '';
  const startRunning = what => {
    running = what;
    runningSince = Date.now();
  };
  const endLine = text => {
    if (open) result.lines.push(open + text);
    open = '';
  };
  const stuckWatch = setInterval(() => {
    const waited = Date.now() - runningSince;
    if (waited < STUCK_TIME || stopper.signal.aborted) return;
    endLine('');
    result.lines.push(
      indent(`  STUCK: nothing finished for ${Math.round(waited / 1000)} s, stopped`)
    );
    result.failures.push({
      name: 'stuck: ' + running,
      file,
      details: { error: new Error(`nothing finished for ${Math.round(waited / 1000)} s`) }
    });
    stopper.abort();
  }, 250);
  try {
    for await (const event of run({
      files: [file],
      concurrency: 1,
      timeout: TEST_TIME_LIMIT,
      // the file ends once its tests have, even if something (a browser) still holds it open
      forceExit: true,
      signal: stopper.signal
    })) {
      const data = event.data;
      if (event.type === 'test:diagnostic' && !SUMMARY.test(data.message))
        result.notes.push(data.message);
      // one of its tests starts (the whole file is a test too, named by its path)
      if (event.type === 'test:dequeue' && data.name !== data.file) {
        endLine('');
        startRunning(data.name);
        open = indent('  ' + data.name + ' ');
      }
      if (event.type !== 'test:pass' && event.type !== 'test:fail') continue;
      // a stopped file's own failure ("aborted") is the stuck one already counted
      if (stopper.signal.aborted) continue;
      // between tests: a hook after the last one, or the file closing
      startRunning('what follows ' + (data.name === data.file ? name : data.name));
      const seconds = (data.details.duration_ms / 1000).toFixed(1) + ' s';
      endLine((event.type === 'test:fail' ? 'FAILED ' : data.skip ? 'skipped ' : 'ok ') + seconds);
      if (data.details.type === 'suite') continue;
      if (event.type === 'test:fail') result.failures.push(data);
      else if (data.skip) result.skipped.push(`${data.name}: ${data.skip}`);
      else result.passed++;
    }
  } catch (error) {
    if (!stopper.signal.aborted) throw error;
  } finally {
    clearInterval(stuckWatch);
    endLine('');
  }
  return result;
}

async function tests() {
  const chosen = testFiles();
  if (!chosen) return;
  if (!chosen.files.length) {
    report('tests', 'none run (name test folders, or --all)');
    return;
  }
  let passed = 0;
  const failures = [],
    skipped = [],
    notes = [];
  report(
    'tests',
    `${chosen.what} (${chosen.files.length} files, ${FILES_AT_ONCE} at a time), each shown when it ends:`
  );
  const fileName = file => path.relative(path.join(root, 'tests'), file).split(path.sep).join('/');
  // FILES_AT_ONCE files run together, each taking the next file when it ends; a file's lines are
  // shown together when it ends, so they do not mix with another's
  const waiting = [...chosen.files];
  const worker = async () => {
    while (waiting.length) {
      const file = /** @type {string} */ (waiting.shift());
      const result = await runTestFile(file, fileName(file));
      console.log(result.lines.join('\n'));
      passed += result.passed;
      failures.push(...result.failures);
      skipped.push(...result.skipped);
      notes.push(...result.notes);
    }
  };
  // one browser for every file, each opening its own context in it: lighter than a browser each
  const browserServer = await chromium.launchServer();
  process.env.POKUPKI_BROWSER = browserServer.wsEndpoint();
  try {
    await Promise.all(Array.from({ length: FILES_AT_ONCE }, worker));
  } finally {
    await browserServer.close();
  }
  if (failures.length) failed = true;
  // what a failure says (its cause's, for a test held back by a hook that failed)
  const messageOf = failure => {
    const error = failure.details.error,
      cause = (error && error.cause) || error;
    return String((cause && cause.message) || cause);
  };
  const fileOf = failure => path.relative(root, failure.file || '').replaceAll('\\', '/');
  const slow = failures.filter(failure => messageOf(failure).startsWith(helpers.SLOW_OPEN)),
    slowFiles = new Set(slow.map(fileOf)),
    // A file's own failure (its after hook, closing an app that never opened) follows from it.
    failing = failures.filter(
      failure =>
        !slow.includes(failure) &&
        !(failure.name === failure.file && slowFiles.has(fileOf(failure)))
    );
  const counts =
    `${passed} passed` +
    (skipped.length ? `, ${skipped.length} skipped` : '') +
    (failing.length ? `, ${failing.length} failed` : '') +
    (slow.length ? `, ${slow.length} not run (the app was slow to open)` : '');
  report('tests', failures.length ? `${chosen.what}: ${counts}` : `ok (${chosen.what}: ${counts})`);
  if (slow.length) {
    console.log(
      indent(
        'Slow to open, a busy machine rather than the code; run these alone once it is quieter:'
      )
    );
    for (const file of slowFiles) {
      const first = slow.find(failure => fileOf(failure) === file);
      console.log(indent(`  ${file}: ${messageOf(first).slice(helpers.SLOW_OPEN.length).trim()}`));
    }
  }
  for (const failure of failing) {
    const message = messageOf(failure)
      .split('\n')
      .filter(line => line.trim())
      .slice(0, 6);
    const file = fileOf(failure);
    // A file that fails outside any test is named by its path alone.
    const name = failure.name === failure.file ? file : `${failure.name} (${file})`;
    console.log(indent(name));
    for (const line of message) console.log(indent('  ' + line));
  }
  for (const line of skipped) console.log(indent('skipped: ' + line));
  for (const note of notes) for (const line of note.split('\n')) console.log(indent(line));
}

await format();
fingerprints();
lint();
types();
await tests();
process.exitCode = failed ? 1 : 0;
