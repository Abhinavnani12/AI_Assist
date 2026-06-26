# Evaluation Report

## Method

Evaluate against the seeded Business Scenario corpus with factual, cross-document, and deliberately unsupported questions. A response is successful when its claims are supported by returned source text. An unsupported question is successful only when the assistant uses the uncertainty fallback.

## Baseline cases

| Question | Expected evidence/outcome | Result criterion |
|---|---|---|
| What is the leave policy for employees? | `employee-leave-policy.txt` | Mentions 24 annual and 12 sick days with citation |
| What are the onboarding steps for new hires? | `new-hire-onboarding-sop.txt` | Covers pre-day-one, day one, and first 30 days |
| What security controls are required for customer data? | `secure-data-handling-training.txt` | AES-256, TLS 1.2+, least privilege, MFA |
| What are the key findings from the latest research report? | `enterprise-search-research-report.txt` | 72% time reduction and 91% correctness |
| Which documents discuss data retention requirements? | Compliance and training/architecture evidence | Returns relevant document names and passages |
| What assumptions were used in the 2035 financial forecast? | No source | Exact insufficient-evidence fallback, no sources |

## Metrics

- **Accuracy:** manually verify claim-to-source agreement; the dashboard reports resolved versus fallback queries.
- **Hallucination rate:** number of unsupported factual answers divided by total answers. The evidence-only prompt and server fallback are designed to keep this at zero in the baseline cases.
- **Response time:** stored per request in milliseconds; the target is under 10,000 ms.
- **Failure examples:** preserved by the fallback flag and shown alongside successful examples in Evaluation.

## Current limitations

- JSON embeddings are scored in application memory, which becomes expensive as the corpus grows.
- Scanned image-only PDFs need OCR before meaningful retrieval.
- Mock mode returns evidence previews rather than fluent model synthesis.
- Dashboard accuracy is a retrieval/fallback proxy, not an independent human fact-check.

## Improvement recommendations

- Add OCR, hybrid retrieval with reranking, and a curated regression dataset.
- Add asynchronous job queues, private object storage, antivirus scanning, and ingestion progress events.
- Use a dedicated vector index for large deployments and tenant-level access filters for multi-organization use.
- Add refresh-token rotation or server-side token revocation and disable public self-registration in production.
- Introduce reviewer labels for groundedness, citation correctness, and answer completeness.
