const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

function load({ provider, calls }) {
  const base = path.join(__dirname, '../src');
  const envPath = require.resolve(path.join(base, 'config/env'), { paths: [base] });
  const ollamaPath = path.join(base, 'services/ai/ollama.js');
  const target = path.join(base, 'services/ai/embeddings.js');
  for (const p of [target, ollamaPath]) delete require.cache[p];
  require.cache[envPath] = { id: envPath, filename: envPath, loaded: true, exports: { EMBEDDING_PROVIDER: provider, EMBEDDING_DIMENSIONS: 768, GEMINI_API_KEY: '', GEMINI_EMBEDDING_MODEL: 'gemini-embedding-001', AI_TIMEOUT_MS: 1000 } };
  require.cache[ollamaPath] = { id: ollamaPath, filename: ollamaPath, loaded: true, exports: { embedMany: async texts => { calls.push(texts); return texts.map(() => new Array(768).fill(0.1)); }, validateEmbedding: v => v } };
  return require(target);
}

test('ollama provider delegates to Ollama', async () => {
  const calls = [];
  const { embedMany } = load({ provider: 'ollama', calls });
  const out = await embedMany(['a', 'b']);
  assert.equal(out.length, 2);
  assert.deepEqual(calls, [['a', 'b']]);
});

test('empty input returns no vectors without calling a provider', async () => {
  const calls = [];
  const { embedMany } = load({ provider: 'ollama', calls });
  assert.deepEqual(await embedMany([]), []);
  assert.equal(calls.length, 0);
});

test('gemini provider fails clearly when the API key is missing', async () => {
  const { embedMany } = load({ provider: 'gemini', calls: [] });
  await assert.rejects(() => embedMany(['x']), /GEMINI_API_KEY is not configured/);
});

test('checkEmbeddings reports failure instead of throwing', async () => {
  const { checkEmbeddings } = load({ provider: 'gemini', calls: [] });
  const result = await checkEmbeddings();
  assert.equal(result.ok, false);
  assert.equal(result.provider, 'gemini');
});
