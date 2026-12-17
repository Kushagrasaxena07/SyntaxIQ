const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Regression: Postgres rejects a parameter used both as a varchar column value and in a text comparison
// ("inconsistent types deduced for parameter $1"). That crashed the failure/retry path of the indexing worker.
test('worker failure SQL uses one consistent type for the status parameter', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/services/indexing/worker.js'), 'utf8');
  assert.doesNotMatch(src, /WHEN \$1\s*=/, 'bare $1 comparison reintroduces the type conflict');
  assert.match(src, /status=\$1::varchar/);
  assert.match(src, /WHEN \$1::varchar='queued'/);
});

test('lock files and minified bundles are not indexed', () => {
  const { selectIndexableFiles } = require('../src/services/indexing/candidate-files');
  const files = ['package-lock.json', 'web/package-lock.json', 'pnpm-lock.yaml', 'app.min.js', 'src/index.ts', 'package.json'].map(p => ({ path: p, type: 'blob', size: 10 }));
  assert.deepEqual(selectIndexableFiles(files).map(f => f.path).sort(), ['package.json', 'src/index.ts']);
});
