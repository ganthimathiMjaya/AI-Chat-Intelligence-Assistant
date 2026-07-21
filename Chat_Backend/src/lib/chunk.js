
function chunkText(text, { chunkSizeTokens = 500, overlapTokens = 75 } = {}) {
  const wordsPerChunk = Math.round(chunkSizeTokens * 0.75);
  const overlapWords = Math.round(overlapTokens * 0.75);

  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];

  let start = 0;
  while (start < words.length) {
    const end = Math.min(start + wordsPerChunk, words.length);
    const chunkWords = words.slice(start, end);
    chunks.push(chunkWords.join(" "));

    if (end === words.length) break;
    start = end - overlapWords; // step forward, but re-include the overlap
  }

  return chunks;
}

module.exports = { chunkText };
