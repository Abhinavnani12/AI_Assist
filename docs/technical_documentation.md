# Technical Documentation

## Technology stack

- Frontend: React 19, React Router, Axios, Vite
- Backend: Node.js, Express, Multer, bcrypt, JWT
- Parsing: pdf-parse, Mammoth, UTF-8 text reader
- AI: Gemini or OpenAI with deterministic offline fallback
- Database: MySQL 8 through `mysql2/promise`

## Database schema

- `users`: identity, bcrypt password hash, and role
- `documents`: metadata, private file path, complete extracted content, SHA-256 hash, Business Scenario category, status, and chunk count
- `document_chunks`: overlapping text, chunk metadata, and JSON embedding; cascades on document deletion
- `chat_history`: question, grounded answer, source JSON, confidence, fallback indicator, and latency

The executable DDL is in `database/schema.sql`; local account provisioning is in `database/setup_mysql.sql`.

## API documentation

Every endpoint except registration, login, and health requires `Authorization: Bearer <token>`.

| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register an employee or admin |
| POST | `/api/auth/login` | Public | Receive a 24-hour JWT |
| GET | `/api/auth/me` | Authenticated | Current profile |
| POST | `/api/documents/upload` | Admin | Upload one PDF, DOCX, or TXT as multipart field `file` |
| GET | `/api/documents` | Authenticated | List private document metadata |
| GET | `/api/documents/:id` | Authenticated | Get one document's metadata |
| POST | `/api/documents/:id/process` | Admin | Reprocess a document |
| DELETE | `/api/documents/:id` | Admin | Delete a document and its chunks |
| POST | `/api/search` | Authenticated | Body: `{ "query": "..." }` |
| POST | `/api/ask` | Authenticated | Body: `{ "question": "..." }` |
| GET | `/api/history` | Authenticated | Latest 50 questions for current user |
| GET | `/api/evaluation` | Authenticated | Aggregate metrics and examples |
| GET | `/api/health` | Public | Service, database, and AI mode status |

## Operational notes

- The application targets answers below ten seconds; each answer records measured milliseconds.
- Uploads are capped at 10 MB and originals are not statically served.
- The schema and seed command are repeatable. Seeded scenario rows are protected from duplication by `source_key`.
