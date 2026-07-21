# Chat With Your Docs

## Overview

A full-stack RAG (Retrieval-Augmented Generation) application that lets users upload
documents and ask questions about them, with answers grounded only in the uploaded
content — not the model's general knowledge. Every answer includes source citations
(file name, chunk index, similarity score) so the response can be verified against the
original text.

The application uses Google Gemini for embeddings and answer generation, and Postgres
with the pgvector extension (hosted on Supabase) as the vector database.

---

# Tech Stack

## Frontend

- React.js (Vite)
- DevExtreme (FileUploader, TextArea, Button, ProgressBar)

## Backend

- Node.js
- Express.js

## AI Stack

- Google Gemini `gemini-3.5-flash` (answer generation)
- Google Gemini `gemini-embedding-001` (embeddings, 768-dim)

## Database

- PostgreSQL + pgvector (hosted on Supabase)

---

# Project Structure

```
Chat-With-Your-Docs
│
├── Chat_Frontend
│
├── Chat_Backend
│
└── README.md
```

---

# Quick Setup

## Clone Repository

```bash
git clone https://github.com/ganthimathiMjaya/AI-Chat-Intelligence-Assistant.git
```

---

## Backend

```bash
cd Chat_Backend
npm install
cp .env.example .env   # fill in GEMINI_API_KEY and DATABASE_URL, see below
npm start
```

Runs on:

```
http://localhost:4000
```

Before first run, execute `sql/init.sql` in the Supabase SQL Editor to enable pgvector
and create the `document_chunks` table.

---

## Frontend

```bash
cd Chat_Frontend
npm install
npm run dev
```

Runs on:

```
http://localhost:5173
```

---

## Environment Variables

Backend (`.env`)

```
GEMINI_API_KEY=
DATABASE_URL=
PORT=4000

CHUNK_SIZE_TOKENS=500
CHUNK_OVERLAP_TOKENS=75
TOP_K=4
SIMILARITY_THRESHOLD=0.5
```

- `GEMINI_API_KEY` — free key from https://aistudio.google.com/apikey (no card required)
- `DATABASE_URL` — Supabase Postgres connection string (session pooler, not direct
  connection — see setup notes for why)

---

# Architecture Overview

```
React Frontend (DevExtreme)
        │
        ▼
Node.js / Express API
        │
        ├── Upload: extract text → chunk → embed (Gemini) → store (Postgres/pgvector)
        │
        └── Query: embed question → cosine similarity search → grounded prompt
                  → Gemini → answer + source citations
```

---

# Productionization & Scalability

To productionize this application:

- Containerize frontend and backend with Docker.
- Configure CI/CD with GitHub Actions.
- Deploy frontend as a static build to Cloudflare Pages, S3+CloudFront, or Azure Static
  Web Apps.
- Deploy backend as stateless containers (AWS Fargate/ECS, GCP Cloud Run, or Azure
  Container Apps) behind a load balancer — possible because the vector store is already
  externalized to Postgres rather than in-process.
- Move uploaded files from local disk to object storage (S3 / GCS / Azure Blob), since
  stateless containers can't share a local filesystem.
- Queue embedding jobs on upload (SQS / Cloud Tasks) instead of blocking the request for
  large documents.
- Move to a paid Gemini tier (or AWS Bedrock, if deployed on AWS) once free-tier rate
  limits become a constraint.
- Store secrets (API keys, DB credentials) in a secrets manager (AWS Secrets Manager /
  GCP Secret Manager / Azure Key Vault) instead of `.env`.
- Add authentication and per-tenant document isolation.
- Replace `console.log` with structured logging (CloudWatch / Cloud Logging) and add
  metrics (latency, token cost, retrieval hit rate) plus tracing across the pipeline.
- Enable HTTPS, auto-scaling, backups, and basic disaster recovery.

---

# RAG / LLM Approach

## LLM

Google Gemini `gemini-3.5-flash`

Reason:
- Free tier with no billing card required, which mattered for this take-home
- Fast, good enough response quality for grounded document QA
- Was originally on OpenAI, but switched after hitting `insufficient_quota` — OpenAI no
  longer offers free trial credit

## Embedding Model

Google Gemini `gemini-embedding-001`, truncated to 768 dimensions

Reason:
- Same free-tier reasoning as above
- Supports separate `RETRIEVAL_QUERY` / `RETRIEVAL_DOCUMENT` task types, which improves
  retrieval quality over a generic embedding call
- 768 dimensions keeps the pgvector column/index size reasonable at this scale

## Vector Database

PostgreSQL + pgvector, hosted on Supabase (free tier)

Reason:
- Started with an in-memory store to iterate quickly on the RAG logic, then swapped to a
  persistent store once that interface was stable
- No billing required, and it's a real managed Postgres instance rather than a toy setup
- The swap only touched one file (`vectorstore.js`) since the rest of the app talks to it
  through two functions (`addChunks`, `search`)

## Orchestration

No framework (no LangChain/LlamaIndex) — chunking, retrieval, and prompt assembly are
written directly, so every parameter (chunk size, overlap, similarity threshold, prompt
wording) is a deliberate, explainable choice rather than a framework default.

## Prompt Strategy

- System prompt restricts the model to the provided context only
- Retrieved chunks are inserted as labeled context blocks
- User question appended last

Only retrieved context is sent to the LLM as grounding; if no chunk clears the similarity
threshold, the LLM is not called at all, and a fixed "no information found" response is
returned instead.

## Guardrails

- No relevant chunk above the similarity threshold → fixed fallback response, LLM call
  skipped entirely
- System prompt explicitly disallows answering from outside knowledge
- Source citations are returned separately from the answer text (the model was initially
  inlining citations into the answer, which duplicated the citation UI — fixed via a
  system prompt instruction)

## Observability

- Structured `console.log` of each answer generation (question, latency, token counts,
  sources used)
- Debug logging of raw similarity scores before threshold filtering, added specifically
  to diagnose a retrieval issue after switching embedding providers (see below)

---

# Key Technical Decisions

- React + DevExtreme for the frontend UI components.
- Node.js/Express for the backend API.
- Postgres + pgvector for persistent, queryable vector storage instead of an external
  vector-only database — avoids adding a second data store for this scale.
- Gemini over OpenAI, driven by free-tier availability rather than a pure quality
  comparison — noted explicitly as a take-home-scope decision, not a production
  recommendation.
- Word-count-based chunking (~500 tokens, 15% overlap) instead of a real tokenizer —
  close enough approximation for this scope, avoids an extra dependency.
- No LangChain — direct implementation for full control and explainability of every
  pipeline parameter.
- Modular folder structure, environment variables for all secrets, REST APIs between
  frontend and backend.

---

# Engineering Standards

Implemented:

- Modular architecture (chunking, embeddings, retrieval, and generation are separate,
  swappable modules)
- Reusable React components
- Environment-based configuration
- Error handling with meaningful error messages
- Retry logic with exponential backoff for rate-limited API calls
- Guardrails against hallucination
- Clean code structure with comments explaining *why*, not just *what*

Skipped / not implemented (acknowledged rather than hidden):

- Automated tests (unit/integration)
- Docker/Docker Compose
- Rate limiting on the API itself (only on outbound calls to Gemini)
- Authentication / authorization
- CI/CD pipeline

---

# AI Tools Used

AI coding assistants (Claude) were used to:

- Scaffold the initial project structure (backend routes, module boundaries, frontend
  component layout)
- Help debug integration issues encountered during development — SSL certificate
  interception, API billing/quota errors, a file-upload field-name mismatch, an
  embedding-batch size limit, rate limiting, a deprecated model name, and a similarity
  threshold mismatch after switching embedding providers
- Generate boilerplate and refactor components

Decisions made independently: which RAG option to build, the chunking and threshold
parameters, the choice to switch from OpenAI to Gemini and why, the guardrail design, the
choice to move from an in-memory store to Postgres/pgvector, and the overall module
boundaries. All generated code was reviewed, tested, and adjusted before inclusion.

---

# What I'd Do Differently With More Time

- Move the backend URL out of the frontend's hardcoded value into an environment variable
- Add automated tests, especially around chunking and retrieval, to guard against
  regressions when tuning parameters
- Stream answers to the frontend instead of waiting for the full response
- Add authentication and per-user document scoping
- Containerize with Docker Compose for one-command local setup
- Add a proper `ivfflat`/`hnsw` index once there's enough data volume to justify it
  (deliberately skipped initially after hitting a real pgvector pitfall — see below)
- Add semantic/paragraph-aware chunking instead of fixed word-count windows
- Add structured logging/metrics instead of `console.log`

---

# Screenshots

![alt text](image.png)

---

# Author

Ganthimathi M