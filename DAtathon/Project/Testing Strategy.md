---
tags:
  - testing
  - qa
  - quality
status: draft
created: 2026-07-09
updated: 2026-07-20
---

# 🧪 Testing Strategy

A multi-layered testing approach that covers unit, integration, E2E, and AI/ML-specific testing.

---

## Testing Pyramid

```mermaid
graph TD
    A["🔺 E2E Tests (fewest, slowest)"] --> B["🔶 Integration Tests"]
    B --> C["🟩 Unit Tests (most, fastest)"]
```

| Level | Volume | Speed | Tool |
|---|---|---|---|
| **Unit** | Most tests | Fast (ms) | pytest (backend), Jest (frontend) |
| **Integration** | Moderate | Medium (s) | pytest + test DB, React Testing Library |
| **E2E** | Fewest | Slow (min) | Playwright |

---

## Unit Tests

### Backend (pytest)

- **Route handlers**: Test request validations, response envelope format, standard errors.
- **Services**: Test core business logic, edge cases, null validations.
- **Text-to-SQL / Cypher**: Run tests ensuring generated SQL matches expected query for a curated dataset of inputs (using real table/column names like CaseMaster, Accused, Victim, etc.).
- **RBAC middleware**: Validate each role gets correct access/denial per endpoint. Add test for demographic data access control (Policymaker cannot see CasteID/ReligionID).
- **Audit service**: Verify correct fields are logged and hash chain remains valid.
- **CrimeNo Validation**: Add test cases for CrimeNo encoding validation (18-digit format, correct category prefix, valid district/unit/year/serial).
- **Jurisdiction Scoping**: Add test cases for jurisdiction scoping (Unit→District→State hierarchy, ParentUnit chain).
- **Legal Mapping**: Add test cases for Act→Section→CrimeHead mapping chain.

### Frontend (Jest)

- **Components**: Check that `ChatInterface` renders messages and handles send events.
- **NetworkGraph**: Check Cytoscape.js rendering of mock node/edge data.
- **RoleGuard**: Confirm it shows/hides content dynamically based on auth store states.

---

## Integration Tests

- **Chat pipeline**: Verify `Query → NLP Intent → Retrieval → LLM → Response` produces a cited answer.
- **Auth flow**: Confirm `Login → JWT → Protected Endpoint → Audit` runs smoothly.
- **RAG ingestion**: Verify document ingestion → embedding generation → vector storage → top-k retrieval works without loss.
- **Translation roundtrip**: Ensure `EN text → KN → EN` retains semantic meaning within 90% tolerance.

---

## End-to-End Tests (Playwright)

- **Case 1**: User logs in, types an FIR lookup query, views cited answer.
- **Case 2**: User switches language to Kannada, enters voice input, and receives Kannada text and audio output.
- **Case 3**: Supervisor reviews a repeat-offender flag, clicks "Approve", and checks if the system logs the override.
- **Case 4**: Policymaker attempts to view individual-level details and is blocked.

---

## AI/ML Testing

| Test Type | Metric / Criteria | Target |
|---|---|---|
| **RAG relevance** | Top-5 retrieval includes correct source | ≥ 90% on test query set |
| **Citation accuracy** | Every factual claim maps to a valid record | 100% (hard constraint) |
| **Text-to-SQL accuracy** | Generated SQL returns correct data | ≥ 95% on known query patterns |
| **Translation quality** | BLEU score for EN ↔ KN translation | ≥ 0.6 |
| **Bias audit** | Risk flags demographic parity | Flagging rate within 10% across groups |

---

## Related Notes

- [[Work Structure & Task Board]] — Tasks include writing and maintaining these tests
- [[API Routes & Endpoints]] — Complete reference of endpoints to test
- [[AI & ML Pipeline]] — Details of ML model verification
- [[Auth & Governance]] — Security audit guidelines
