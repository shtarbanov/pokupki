/* The modules (js/ui/<module>/) are copies of the modules repository's (copyModules.mjs): none is
   edited here. Skipped when that repository is not beside this one. */
const test = require('node:test');
const assert = require('node:assert');

test('the modules are the modules repository’s, unchanged', async t => {
  const { moduleDifferences } = await import('../../developerScripts/copyModules.mjs');
  const differences = moduleDifferences();
  if (!differences) return t.skip('the modules repository is not beside this one');
  assert.deepStrictEqual(differences, { changed: [], extra: [] });
});
