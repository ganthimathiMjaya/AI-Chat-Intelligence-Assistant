-- Run this in the Supabase SQL Editor before starting the backend.

-- 1. Enable the pgvector extension
create extension if not exists vector;

-- 2. Table to hold document chunks + their embeddings
-- Dimension is 768 to match the outputDimensionality we request from
-- Gemini's embedding model (gemini-embedding-001 defaults to 3072 dims,
-- but supports Matryoshka truncation down to smaller sizes — 768 keeps
-- the pgvector index small and fast without a meaningful quality loss
-- for a document-QA use case at this scale).
create table if not exists document_chunks (
  id bigserial primary key,
  source text not null,
  chunk_index int not null,
  content text not null,
  embedding vector(768) not null,
  created_at timestamptz default now()
);

-- 3. Approximate nearest-neighbour index for fast cosine similarity search.
-- ivfflat is the simplest pgvector index type — fine at this scale
-- (hundreds/thousands of chunks). At much larger scale, hnsw is the
-- better choice for query speed at the cost of slower inserts.
create index if not exists document_chunks_embedding_idx
  on document_chunks
  using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);
