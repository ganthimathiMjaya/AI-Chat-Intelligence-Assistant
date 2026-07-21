const { GoogleGenAI } = require("@google/genai");
const { withRetry } = require("./retry");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });


const EMBEDDING_MODEL = "gemini-embedding-001";


const OUTPUT_DIMENSIONALITY = 768;

async function embedText(text, taskType = "RETRIEVAL_QUERY") {
  const response = await withRetry(() =>
    ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: text,
      config: { taskType, outputDimensionality: OUTPUT_DIMENSIONALITY },
    })
  );
  return response.embeddings[0].values;
}


const MAX_BATCH_SIZE = 100;
const PAUSE_BETWEEN_BATCHES_MS = 4000;

async function embedBatch(texts, taskType = "RETRIEVAL_DOCUMENT") {
  const allEmbeddings = [];

  for (let i = 0; i < texts.length; i += MAX_BATCH_SIZE) {
    const batch = texts.slice(i, i + MAX_BATCH_SIZE);

    const response = await withRetry(() =>
      ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: batch,
        config: { taskType, outputDimensionality: OUTPUT_DIMENSIONALITY },
      })
    );
    allEmbeddings.push(...response.embeddings.map((e) => e.values));

    const isLastBatch = i + MAX_BATCH_SIZE >= texts.length;
    if (!isLastBatch) {
      await new Promise((resolve) => setTimeout(resolve, PAUSE_BETWEEN_BATCHES_MS));
    }
  }

  return allEmbeddings;
}

module.exports = { embedText, embedBatch, EMBEDDING_MODEL };
