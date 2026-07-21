const express = require("express");
const multer = require("multer");
const path = require("path");

const { extractText } = require("../lib/extractText");
const { chunkText } = require("../lib/chunk");
const { embedBatch } = require("../lib/embeddings");
const vectorstore = require("../lib/vectorstore");

const router = express.Router();
const upload = multer({ dest: path.join(__dirname, "../../uploads") });

const CHUNK_SIZE = Number(process.env.CHUNK_SIZE_TOKENS || 500);
const CHUNK_OVERLAP = Number(process.env.CHUNK_OVERLAP_TOKENS || 75);

router.post("/", upload.array("files"), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No files uploaded" });
    }

    const summary = [];

    for (const file of req.files) {
      const text = await extractText(file.path, file.mimetype);

      if (!text || text.trim().length === 0) {
        summary.push({ file: file.originalname, chunks: 0, warning: "No extractable text" });
        continue;
      }

      const chunks = chunkText(text, {
        chunkSizeTokens: CHUNK_SIZE,
        overlapTokens: CHUNK_OVERLAP,
      });

      const embeddings = await embedBatch(chunks);

      const records = chunks.map((chunkStr, i) => ({
        text: chunkStr,
        embedding: embeddings[i],
        metadata: { source: file.originalname, chunkIndex: i },
      }));

      await vectorstore.addChunks(records);
      summary.push({ file: file.originalname, chunks: records.length });
    }

    res.json({ status: "ok", uploaded: summary, store: await vectorstore.stats() });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: "Failed to process upload", detail: err.message });
  }
});

module.exports = router;
