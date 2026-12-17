'use strict';
const env = require('../../config/env');
const ollama = require('./ollama');

const GEMINI_BATCH = 20;

function normalize(vector) {
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map(value => value / norm);
}

/**
 * Gemini embeddings, truncated to the 768 dimensions the pgvector schema is fixed at.
 * Truncated Matryoshka vectors are not unit length, so they are L2-normalised for cosine search.
 */
async function geminiEmbedMany(texts, taskType) {
  if (!env.GEMINI_API_KEY) throw new Error('EMBEDDING_PROVIDER=gemini but GEMINI_API_KEY is not configured');
  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const output = [];
  for (let offset = 0; offset < texts.length; offset += GEMINI_BATCH) {
    const batch = texts.slice(offset, offset + GEMINI_BATCH);
    let response;
    try {
      response = await ai.models.embedContent({
        model: env.GEMINI_EMBEDDING_MODEL,
        contents: batch,
        config: { outputDimensionality: env.EMBEDDING_DIMENSIONS, taskType, abortSignal: AbortSignal.timeout(env.AI_TIMEOUT_MS) },
      });
    } catch (error) {
      throw new Error(`Gemini embedding request failed (${env.GEMINI_EMBEDDING_MODEL}): ${error.message}`);
    }
    const vectors = (response.embeddings || []).map(item => item.values);
    if (vectors.length !== batch.length) throw new Error(`Gemini returned ${vectors.length} embeddings for ${batch.length} inputs`);
    output.push(...vectors.map(vector => ollama.validateEmbedding(normalize(vector))));
  }
  return output;
}

/**
 * Single entry point for all embedding work (indexing AND query time).
 * `purpose` only matters for Gemini, which embeds documents and queries differently.
 * NOTE: documents and queries must use the same provider/model — changing EMBEDDING_PROVIDER
 * requires re-indexing every repository.
 */
async function embedMany(texts, { purpose = 'document' } = {}) {
  if (!Array.isArray(texts) || texts.length === 0) return [];
  if (env.EMBEDDING_PROVIDER === 'gemini') {
    return geminiEmbedMany(texts, purpose === 'query' ? 'CODE_RETRIEVAL_QUERY' : 'RETRIEVAL_DOCUMENT');
  }
  return ollama.embedMany(texts);
}

/** Cheap startup probe so a misconfigured provider is reported clearly instead of as endless retries. */
async function checkEmbeddings() {
  try {
    await embedMany(['ping']);
    return { ok: true, provider: env.EMBEDDING_PROVIDER };
  } catch (error) {
    return { ok: false, provider: env.EMBEDDING_PROVIDER, error: error.message };
  }
}

module.exports = { embedMany, checkEmbeddings };
