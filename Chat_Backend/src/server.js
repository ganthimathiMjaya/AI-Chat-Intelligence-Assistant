require("dotenv").config();
const express = require("express");
const cors = require("cors");

const uploadRoute = require("./routes/upload");
const queryRoute = require("./routes/query");
const vectorstore = require("./lib/vectorstore");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", async (_req, res) => {
  res.json({ status: "ok", store: await vectorstore.stats() });
});

app.use("/api/upload", uploadRoute);
app.use("/api/query", queryRoute);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`RAG backend listening on http://localhost:${PORT}`);
});
