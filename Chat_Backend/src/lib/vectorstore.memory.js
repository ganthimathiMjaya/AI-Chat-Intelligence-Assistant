

let store = []; // [{ id, text, embedding, metadata }]

function cosineSimilarity(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function addChunks(chunks) {
  chunks.forEach((c) => {
    store.push({ id: store.length, ...c });
  });
}

function search(queryEmbedding, { topK = 4, threshold = 0.72 } = {}) {
  const scored = store.map((item) => ({
    ...item,
    score: cosineSimilarity(queryEmbedding, item.embedding),
  }));

  scored.sort((a, b) => b.score - a.score);

  const results = scored.slice(0, topK).filter((r) => r.score >= threshold);
  return results;
}

function clear() {
  store = [];
}

function stats() {
  return {
    totalChunks: store.length,
    sources: [...new Set(store.map((s) => s.metadata.source))],
  };
}

module.exports = { addChunks, search, clear, stats };
