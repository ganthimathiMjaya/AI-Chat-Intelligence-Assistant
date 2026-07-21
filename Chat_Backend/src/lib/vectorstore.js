const { Pool } = require("pg");


const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function addChunks(chunks) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const c of chunks) {
      const vectorLiteral = `[${c.embedding.join(",")}]`;
      await client.query(
        `insert into document_chunks (source, chunk_index, content, embedding)
         values ($1, $2, $3, $4::vector)`,
        [c.metadata.source, c.metadata.chunkIndex, c.text, vectorLiteral]
      );
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function search(queryEmbedding, { topK = 4, threshold = 0.5 } = {}) {
  const vectorLiteral = `[${queryEmbedding.join(",")}]`;

  const { rows } = await pool.query(
    `select
       source,
       chunk_index as "chunkIndex",
       content as text,
       1 - (embedding <=> $1::vector) as score
     from document_chunks
     order by embedding <=> $1::vector
     limit $2`,
    [vectorLiteral, topK]
  );

  return rows
    .filter((r) => r.score >= threshold)
    .map((r) => ({
      text: r.text,
      score: r.score,
      metadata: { source: r.source, chunkIndex: r.chunkIndex },
    }));
}

async function clear() {
  await pool.query("delete from document_chunks");
}

async function stats() {
  const { rows } = await pool.query(
    `select count(*)::int as total, array_agg(distinct source) as sources from document_chunks`
  );
  return {
    totalChunks: rows[0].total,
    sources: rows[0].sources || [],
  };
}

module.exports = { addChunks, search, clear, stats };
