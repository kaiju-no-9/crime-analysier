---
tags:
  - research
  - precedents
  - ethics
  - case-studies
status: polished
created: 2026-07-09
---

# 📚 Research & Precedents

International and domestic case studies that inform our design decisions — especially around what NOT to build.

> [!important] The Core Lesson
> Systems that got shut down (PredPol, HART, CAS) were person/place-level **predictions** with weak accuracy, unclear success metrics, and demographic proxies baked in. The one still running (Patternizr) is narrower: pattern-**matching** against history, always human-reviewed, methodology published. Treat forecasting/risk-scoring as a Phase 3 capability with extra scrutiny — not a Phase 1 headline feature.

---

## International Case Studies

### 🇺🇸 United States

#### PredPol / Geolitica (Shut Down 2023) ❌

- **What it did**: Earthquake-aftershock model adapted for crime prediction.
- **Why it failed**: LAPD's own audit found no evidence of crime reduction.
- **Bias issue**: Feeding historical drug-arrest data concentrated patrols in Black neighborhoods regardless of actual crime distribution (learned from where police already looked).
- **Outcome**: Plainfield, NJ success rate was under 0.5%. Santa Cruz banned it in 2020. The company shut down in 2023.

#### NYPD Patternizr (Still Active) ✅

- **What it does**: Similarity-matching tool — NOT a predictor.
- **Scope**: Burglary, robbery, and grand larceny pattern matching.
- **Human oversight**: Scores historical records against a "seed" complaint, but a human analyst always reviews and confirms before a pattern is registered.
- **Transparency**: Methodology published openly.
- **Why it survived**: Narrow scope, pattern-matching (not prediction), human-in-the-loop, and transparent algorithm design.

---

### 🇬🇧 United Kingdom

#### Durham HART (Shut Down 2020) ❌

- **What it did**: Classified arrestees into risk tiers for diversion-program eligibility.
- **Bias issue**: Used postcode as a predictor — which acted as a proxy for socioeconomic deprivation, risking a systemic feedback loop.
- **Outcome**: Stopped in 2020 due to high resources required to maintain ethical and legal oversight.

---

### 🇳🇱 Netherlands

#### Crime Anticipation System / CAS (Shut Down 2025) ❌

- **What it did**: Predicted crime probability in 125m grid squares nationwide.
- **Outcome**: Discontinued in Dec 2025. Dutch police stated operational value was unclear because there were never clear goals or measurable success criteria.

---

### 🇨🇳 China

#### IJOP & Zhejiang Police Cloud (Active) ⚠️

- **What it does**: Big-data predictive policing driven by national-scale facial recognition.
- **Issues**: HRW's investigation found IJOP compiles "suspicious persons" lists largely without consent, disproportionately targeting ethnic minorities (Uyghurs) for lawful, non-violent behaviors.
- **Lesson**: Highlighting the boundary between a useful investigative tool and a surveillance apparatus.

---

## 🇮🇳 India — Building Blocks to Integrate With

### CCTNS (Crime and Criminal Tracking Network & Systems)
- Connects 17,792 police stations nationwide.
- Serves as the primary system of record for FIRs, accused, victim, and case history.

### NAFIS (National Automated Fingerprint Identification System)
- Fingerprint record base. Delhi Police's *Crime Kundli* showcases the integration of biometric profiling.
- *Caution*: Facing legal challenges regarding collection without clear statutory safeguards.

### Bhashini
- Government multilingual mission. Already supports Kannada translation, speech-to-text, and text-to-speech.
- Used by UP Police 112 emergency helpline for multilingual assistance.

---

## Design Takeaways for Our Platform

| Problem Identifed | Our Architectural Solution | Note |
|---|---|---|
| Black-box prediction bias | Explanations using **SHAP** values for any risk flag; human review mandatory. | [[Auth & Governance]] |
| Unclear metrics & goals | Define baseline performance, accuracy metrics before release. | [[Testing Strategy]] |
| Socio-demographic feedback loops | Do not use postcodes/wards directly as ML model inputs. | [[AI & ML Pipeline]] |
| Hallucinations / false queries | Rigid prompt template enforcing citation of record IDs. | [[AI & ML Pipeline]] |
| Duplicative databases | Integrate directly with CCTNS through secure APIs. | [[Data Model]] |

---

## Related Notes

- [[Auth & Governance]] — Implementing transparency and human-in-the-loop requirements.
- [[AI & ML Pipeline]] — Details of SHAP explanations and RAG pipelines.
- [[Roadmap & Phases]] — Why predictive analytics is gated behind Phase 3.
