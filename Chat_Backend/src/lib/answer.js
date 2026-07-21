const { GoogleGenAI } = require("@google/genai");
const { withRetry } = require("./retry");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const CHAT_MODEL = "gemini-3.5-flash";

const SYSTEM_PROMPT = `You are a documentation assistant. Answer the user's question using ONLY the context provided below.

Rules:
- If the answer is not contained in the context, say "I don't have information about that in the uploaded documents." Do not guess or use outside knowledge.
- Keep answers concise and directly grounded in the context.
- Do NOT mention source names, file names, or chunk numbers in your answer text — sources are displayed separately in the UI. Just answer the question directly.`;


async function generateAnswer(question, retrievedChunks) {
  if (retrievedChunks.length === 0) {
    return {
      answer: "I don't have information about that in the uploaded documents.",
      sources: [],
    };
  }

  const contextBlock = retrievedChunks
    .map(
      (c, i) =>
        `[Source ${i + 1}: ${c.metadata.source}, chunk ${c.metadata.chunkIndex}]\n${c.text}`
    )
    .join("\n\n---\n\n");

  const start = Date.now();

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: CHAT_MODEL,
      contents: `Context:\n${contextBlock}\n\nQuestion: ${question}`,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.2, // low temperature: favor grounded, consistent answers over creativity
      },
    })
  );

  const latencyMs = Date.now() - start;
  const answer = response.text;



  return {
    answer,
    sources: retrievedChunks.map((c) => ({
      source: c.metadata.source,
      chunkIndex: c.metadata.chunkIndex,
      score: Number(c.score.toFixed(3)),
      excerpt: c.text.slice(0, 200) + (c.text.length > 200 ? "…" : ""),
    })),
  };
}

module.exports = { generateAnswer };
