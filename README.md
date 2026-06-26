# Enterprise Knowledge Assistant (RAG System)

An authenticated enterprise RAG application that ingests PDF, DOCX, and TXT files, preserves their metadata and full extracted text in MySQL, creates searchable chunks and embeddings, and returns grounded answers with source previews and explicit uncertainty.

## Assignment coverage

- Private login and 24-hour JWT session management
- Admin-only upload, reprocess, and delete operations
- PDF, DOCX, and TXT extraction and text cleaning
- MySQL 8 storage for users, document metadata, full content, chunks, JSON embeddings, and evaluation logs
- Semantic/keyword-assisted search and grounded question answering
- Source document citations, confidence, and an exact insufficient-evidence fallback
- Eight seeded Business Scenario documents covering policy, SOP, handbook, product, architecture, research, training, and compliance
- Evaluation dashboard with response time, fallback rate, and successful/failed examples

## Prerequisites

- Node.js 18 or newer
- MySQL 8.0 or newer

## MySQL setup

From a MySQL administrator account, run:

```powershell
mysql -u root -p < database/setup_mysql.sql
```

The script creates a local assignment user and database. Change the sample password before using this outside local development.

Copy `backend/.env.example` to `backend/.env`, then configure:

```env
PORT=5000
JWT_SECRET=replace_with_a_long_random_secret
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=rag_app
MYSQL_PASSWORD=RagApp_Local_2026!
MYSQL_DATABASE=enterprise_rag
MYSQL_CONNECTION_LIMIT=10
AI_PROVIDER=mock
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
```

Use `AI_PROVIDER=gemini` with `GEMINI_API_KEY`, or `AI_PROVIDER=openai` with `OPENAI_API_KEY`, for live model responses. Mock mode provides deterministic offline embeddings and safe evidence previews.

## Install, seed, and run

```powershell
cd backend
npm install
npm run seed
npm start
```

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` (or the URL printed by Vite).

Seeded local accounts:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@company.com` | `Admin@123` |
| Employee | `employee@company.com` | `Employee@123` |

Change these passwords outside assignment/demo use.

## Business Scenario data

`npm run seed` is idempotent. It stores every file in `docs/business_scenarios/` as a `documents` row with full `raw_content`, category, hash, metadata, status, and generated child chunks/embeddings. Verify with:

```sql
SELECT business_category, document_name, processing_status, total_chunks,
       CHAR_LENGTH(raw_content) AS stored_characters
FROM documents
WHERE source_key IS NOT NULL
ORDER BY business_category;
```

## Suggested acceptance checks

1. Log in as Admin and upload a PDF, DOCX, or TXT file.
2. Confirm it reaches `completed` and appears in Library.
3. Search for `data retention requirements`.
4. Ask `What security controls are required for customer data?` and confirm cited evidence.
5. Ask an unsupported question and confirm the uncertainty fallback.
6. Log in as Employee and confirm upload/delete operations return HTTP 403.

See [architecture.md](docs/architecture.md), [technical_documentation.md](docs/technical_documentation.md), and [evaluation_report.md](docs/evaluation_report.md) for the assignment deliverables.
