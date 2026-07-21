const express = require("express");
const { embedText } = require("../lib/embeddings");
const vectorstore = require("../lib/vectorstore");
const { generateAnswer } = require("../lib/answer");

const router = express.Router();

const TOP_K = Number(process.env.TOP_K || 4);
const THRESHOLD = Number(process.env.SIMILARITY_THRESHOLD || 0.72);

router.post("/", async (req, res) => {
  try {
    const { question } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ error: "question is required" });
    }

    const queryEmbedding = await embedText(question);


    const rawTop = await vectorstore.search(queryEmbedding, { topK: TOP_K, threshold: 0 });
    console.log(
      "Top raw similarity scores:",
      rawTop.map((r) => ({ source: r.metadata.source, chunk: r.metadata.chunkIndex, score: r.score.toFixed(3) }))
    );

    const retrieved = await vectorstore.search(queryEmbedding, {
      topK: TOP_K,
      threshold: THRESHOLD,
    });

    const result = await generateAnswer(question, retrieved);

    res.json(result);
  } catch (err) {
    console.error("Query error:", err);
    res.status(500).json({ error: "Failed to answer question", detail: err.message });
  }
});

module.exports = router;
