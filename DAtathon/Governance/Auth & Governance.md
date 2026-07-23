---
tags:
  - auth
  - rbac
  - governance
  - audit
  - compliance
status: polished
created: 2026-07-09
updated: 2026-07-20
---

# 🔐 Auth & Governance

> [!important] Core Principle
> Governance runs through **every layer** — it is NOT a fifth box bolted on afterward. Authentication, citation, and audit are architectural requirements, not compliance afterthoughts.

---

## Authentication

| Aspect | Detail |
|---|---|
| **Method** | JWT-based authentication |
| **Provider** | Keycloak (or OAuth2 + custom middleware) |
| **Access token TTL** | 15 minutes |
| **Refresh token TTL** | 7 days |
| **Session store** | Redis |
| **Identity integration** | Department's existing identity system (LDAP/AD) |

---

## Role-Based Access Control (RBAC)

### Jurisdiction Scoping

Access is controlled via hierarchical jurisdiction scoping aligned with the real Karnataka Police CCTNS schema:
- **Investigators** are scoped to a specific `Unit.UnitID` (not a string police_station).
- **Circle Office Supervisors** see stations under their `ParentUnit` chain.
- **District-Level Officers** see all Units sharing their `DistrictID`.
- **State-Level Officers** see all Units sharing their `StateID`.

### Role Matrix

| Capability | Investigator | Analyst | Supervisor | Policymaker |
|---|:---:|:---:|:---:|:---:|
| Read cases at own UnitID | ✅ | ✅ | ✅ | ❌ |
| Read cases across UnitIDs | ❌ | ✅ | ✅ | ❌ |
| Write/edit case records | ✅ (own) | ❌ | ✅ | ❌ |
| Chatbot (own jurisdiction) | ✅ | ✅ | ✅ | ❌ |
| Chatbot (cross-jurisdiction) | ❌ | ✅ | ✅ | ❌ |
| Run pattern/network analytics | ❌ | ✅ | ✅ | ❌ |
| View person-level data | ✅ (own) | ✅ | ✅ | ❌ |
| View demographic data (caste/religion) | ✅ (own) | ✅ | ✅ | ❌ |
| View arrest/surrender details | ✅ (own) | ✅ | ✅ | ❌ |
| View chargesheet details | ✅ (own) | ✅ | ✅ | ❌ |
| View aggregate statistics | ✅ | ✅ | ✅ | ✅ |
| Approve/override risk flags | ❌ | ❌ | ✅ | ❌ |
| View audit logs | ❌ | ❌ | ✅ (unit) | ❌ |
| Manage users/roles | ❌ | ❌ | ✅ | ❌ |
| Export data | ❌ | Limited | ✅ | Anonymized |

> [!note] Policymaker Role
> Policymakers see **ONLY** aggregate, anonymized statistics. No identifiable FIR or person-level data is ever exposed to this role.

---

## Audit Trail

### Design

- **Storage**: Append-only PostgreSQL table.
- **Tamper resistance**: Hash-chaining. Each entry includes the SHA-256 hash of the previous entry (`prev_hash`).
- **Retention**: Indefinite — must survive legal challenge and RTI request.
- **Fields**: `timestamp`, `user_id`, `unit_id`, `role`, `action`, `endpoint`, `query_text`, `records_accessed[]`, `response_audit_id`, `ip_address`, `prev_hash`, `entry_hash`.
  - *Note on `records_accessed[]`*: Includes typed references such as `CaseMasterID`, `AccusedMasterID`, `VictimMasterID`, `ComplainantID`, and `EmployeeID`.

### Audit Entry Flow

```mermaid
sequenceDiagram
    participant User
    participant Gateway as API Gateway
    participant Auth as Auth Middleware
    participant BL as Business Logic
    participant AL as Audit Logger
    participant DB as Audit Table
    User->>Gateway: Request
    Gateway->>Auth: Validate token + check role
    Auth->>BL: Authorized request
    BL->>BL: Process request
    BL->>AL: Log action + records accessed
    AL->>DB: Append entry (with prev_hash)
    BL->>User: Response (includes audit_id)
```

> [!tip] Why Hash-Chaining?
> Each audit entry includes the SHA-256 hash of the previous entry, creating a tamper-evident chain. If any entry is modified or deleted, the chain breaks — making tampering detectable. This is what turns "the AI said so" into something that survives a court challenge or an RTI request.

---

## Explainability Requirements

- **Chatbot citations**: Every answer must cite source record IDs — enforced in prompt template.
- **Citation rejection**: Uncited answers are rejected at the application layer.
- **Risk flag transparency**: Every flag shows SHAP-derived contributing factors.
- **Human-in-the-loop**: No automated decision about an individual without human review.

> [!warning] Non-Negotiable
> The "cite your source record" rule is enforced in the **prompt template itself**. A generated answer without a citation is rejected or flagged — it is never shipped to the user.

---

## Data Privacy & Deployment

- **PII classification**: FIR data, biometrics, financial records = **Sensitive**.
- **ComplainantDetails**: Demographic data (`CasteID`, `ReligionID`, `OccupationID`) is highly sensitive. The Policymaker sees only anonymized aggregates. This demographic data must **never** appear in chatbot responses to the Policymaker.
- **Deployment**: State data center or NIC MeghRaj (government-controlled).
- **LLM inference**: On-prem or under formal Data Processing Agreement.
- **Cloud restriction**: No general-purpose public cloud for sensitive data.
- **Data residency**: All data stays within India, within government-controlled infrastructure.

---

## Compliance Considerations

> [!warning] EU AI Act Parallel
> The EU AI Act (enforceable Feb 2025) **prohibits** AI systems predicting individual criminal risk through profiling without human assessment of verifiable facts, backed by fines up to €35M or 7% of global turnover. While India doesn't have an equivalent law yet, building to this standard future-proofs the system and is ethically sound.

---

## Related Notes

- [[Architecture Overview]] — How governance integrates at every layer
- [[API Routes & Endpoints]] — Which endpoints require which roles
- [[Research & Precedents]] — Why governance matters (case studies)
- [[Data Model]] — Audit table schema
- [[AI & ML Pipeline]] — Explainability requirements for ML models
