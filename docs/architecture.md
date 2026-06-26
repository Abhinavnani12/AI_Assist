# Architecture Document

## Components

| Component | Responsibility |
|---|---|
| React/Vite client | Login, upload, library, search, Q&A, and evaluation views |
| Express API | Validation, JWT authentication, RBAC, orchestration, and REST responses |
| Parser service | Extract and clean PDF, DOCX, and TXT content |
| Chunk service | Create 1,000-character chunks with 200-character overlap and metadata |
| AI service | Generate Gemini, OpenAI, or deterministic local embeddings and answers |
| Retrieval service | Calculate cosine similarity, apply a small keyword boost, and rank evidence |
| MySQL 8 | Store users, complete document content, metadata, JSON embeddings, chunks, and history |
| Private upload directory | Retain original uploaded files without a public static route |

## Data flow

```text
Admin upload -> validate type/size -> private file -> pending MySQL row
  -> extract and clean -> store full text/hash -> chunk -> embed
  -> store chunks/metadata/vectors -> completed status

Authenticated question -> embed -> retrieve/rank MySQL chunks
  -> evidence-only prompt -> answer or uncertainty fallback
  -> return sources/confidence/latency -> store evaluation history
```

## Design decisions

- MySQL is the single operational database. `LONGTEXT` preserves full extracted content and JSON columns preserve flexible metadata and vectors.
- Vector scoring runs in the Node service because standard MySQL 8 does not require a separate vector extension. This is simple and adequate for the assignment baseline of 500 documents.
- Full-text and relational indexes support candidate discovery, document listing, and history access.
- Parameterized queries, bcrypt password hashes, JWT expiry, MIME/extension checks, upload limits, private file paths, and admin-only mutation routes provide defense in depth.
- The answer prompt prohibits external knowledge and uses a fixed fallback when evidence is insufficient, reducing hallucination risk.
- Seeded documents use stable `source_key` values, making repeated seeding safe.

## Scaling path

For substantially larger corpora, move embedding search to a vector-capable service or MySQL vector features available in the deployment, queue ingestion jobs, store originals in private object storage, add OCR, cache popular queries, and horizontally scale stateless API instances.
