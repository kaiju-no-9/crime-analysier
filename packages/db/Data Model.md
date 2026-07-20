---
tags:
  - data-model
  - database
  - schema
  - core
status: polished
created: 2026-07-09
updated: 2026-07-20
---

# 🗄️ Data Model

Three data stores power the platform. PostgreSQL is the **single source of truth** (aligned with the real Karnataka Police / CCTNS schema); Neo4j and pgvector are derived stores rebuilt on schedule.

---

## Store Overview

| Store | Role | Primary/Derived | Rebuild Cadence |
|---|---|---|---|
| **PostgreSQL + PostGIS** | System of record — all case, accused, victim, arrest, legal classification, and organizational hierarchy data | Primary (write target) | — |
| **Neo4j** | Knowledge graph — accused↔case, victim↔case, co-accused, arrest chains, and officer relationships | Derived | Nightly ETL |
| **pgvector** | Vector store — embeddings of case `BriefFacts`, chargesheets | Derived | On document update |

> [!tip] Data Flow Rule
> PostgreSQL is the **single source of truth**. Neo4j and pgvector are derived stores rebuilt on schedule. **Never write directly to derived stores.**

---

## Core Schema (PostgreSQL) — Karnataka Police / CCTNS

This schema mirrors the real Karnataka Police Department's CCTNS database structure. All tables, columns, and relationships are sourced from the official ER documentation.

### Entity Relationship Overview

```mermaid
erDiagram
    CaseMaster ||--o{ Victim : has
    CaseMaster ||--o{ Accused : has
    CaseMaster ||--o{ ComplainantDetails : has
    CaseMaster ||--o{ ArrestSurrender : has
    CaseMaster ||--o{ ActSectionAssociation : invokes
    CaseMaster ||--o| ChargesheetDetails : has
    CaseMaster }o--|| CaseCategory : categorized_as
    CaseMaster }o--|| GravityOffence : gravity
    CaseMaster }o--|| CrimeHead : major_head
    CaseMaster }o--|| CrimeSubHead : minor_head
    CaseMaster }o--|| CaseStatusMaster : status
    CaseMaster }o--|| Court : tried_in
    CaseMaster }o--|| Employee : registered_by
    CaseMaster }o--|| Unit : registered_at
    ArrestSurrender }o--|| Accused : arrested
    ArrestSurrender }o--|| Employee : arrested_by
    ArrestSurrender }o--|| Court : produced_before
    ArrestSurrender }o--|| Unit : at_station
    ArrestSurrender }o--|| State : in_state
    ArrestSurrender }o--|| District : in_district
    ActSectionAssociation }o--|| Act : under_act
    ActSectionAssociation }o--|| Section : under_section
    Section }o--|| Act : belongs_to
    CrimeSubHead }o--|| CrimeHead : under
    CrimeHeadActSection }o--|| CrimeHead : maps
    CrimeHeadActSection }o--|| Act : maps
    ComplainantDetails }o--|| OccupationMaster : occupation
    ComplainantDetails }o--|| ReligionMaster : religion
    ComplainantDetails }o--|| CasteMaster : caste
    Employee }o--|| Rank : has_rank
    Employee }o--|| Designation : has_designation
    Employee }o--|| Unit : posted_at
    Employee }o--|| District : posted_in
    Unit }o--|| UnitType : type
    Unit }o--|| District : in_district
    Unit }o--|| State : in_state
    Court }o--|| District : in_district
    Court }o--|| State : in_state
    District }o--|| State : in_state
```

---

### Table Definitions

#### CaseMaster (Central case/FIR record)

| Column | Type | Key | Description |
|---|---|---|---|
| `CaseMasterID` | `INT` | PK | Unique identifier for each FIR/case |
| `CrimeNo` | `VARCHAR` | UNIQUE | 18-digit structured crime number: `1-digit CaseCategory + 4-digit DistrictID + 4-digit UnitID + 4-digit Year + 5-digit Serial`. Example FIR: `104430006202600001`, UDR: `304430006202600001`, Zero FIR: `804430006202600001` |
| `CaseNo` | `VARCHAR` | | Case number: `YYYY + 5-digit serial` (last 9 digits of CrimeNo), unique per station/category/year |
| `CrimeRegisteredDate` | `DATE` | INDEX | Date when the FIR was registered |
| `PolicePersonID` | `INT` | FK → Employee | Officer who registered the FIR |
| `PoliceStationID` | `INT` | FK → Unit | Police station where FIR is registered |
| `CaseCategoryID` | `INT` | FK → CaseCategory | Category: FIR, UDR, PAR, Zero FIR |
| `GravityOffenceID` | `INT` | FK → GravityOffence | Heinous / Non-Heinous |
| `CrimeMajorHeadID` | `INT` | FK → CrimeHead | Major crime head classification |
| `CrimeMinorHeadID` | `INT` | FK → CrimeSubHead | Minor crime sub-head classification |
| `CaseStatusID` | `INT` | FK → CaseStatusMaster | Current status of the case |
| `CourtID` | `INT` | FK → Court | Court where the case is being heard |
| `IncidentFromDate` | `DATETIME` | | Start date and time of the incident |
| `IncidentToDate` | `DATETIME` | | End date and time of the incident |
| `InfoReceivedPSDate` | `DATETIME` | | When police station received information |
| `latitude` | `DECIMAL` | INDEX | GPS latitude of incident location |
| `longitude` | `DECIMAL` | INDEX | GPS longitude of incident location |
| `BriefFacts` | `NVARCHAR(MAX)` | | Summary of the case — **primary text source for RAG** |

---

#### Accused

| Column | Type | Key | Description |
|---|---|---|---|
| `AccusedMasterID` | `INT` | PK | Unique identifier for each accused person |
| `CaseMasterID` | `INT` | FK → CaseMaster | FIR/case this accused is linked to |
| `AccusedName` | `VARCHAR` | INDEX | Full name of the accused |
| `AgeYear` | `INT` | | Age of the accused |
| `GenderID` | `INT` | | Gender: M/F/T |
| `PersonID` | `VARCHAR` | | Sorting identifier: A1, A2, A3… |

---

#### Victim

| Column | Type | Key | Description |
|---|---|---|---|
| `VictimMasterID` | `INT` | PK | Unique identifier for each victim |
| `CaseMasterID` | `INT` | FK → CaseMaster | FIR/case this victim belongs to |
| `VictimName` | `VARCHAR` | INDEX | Full name of the victim |
| `AgeYear` | `INT` | | Age of the victim |
| `GenderID` | `INT` | | Gender: M/F/T |
| `VictimPolice` | `VARCHAR` | | `1` if victim is police, `0` otherwise |

---

#### ComplainantDetails

| Column | Type | Key | Description |
|---|---|---|---|
| `ComplainantID` | `INT` | PK | Unique identifier for the complainant |
| `CaseMasterID` | `INT` | FK → CaseMaster | FIR/case filed by this complainant |
| `ComplainantName` | `VARCHAR` | | Full name of the complainant |
| `AgeYear` | `INT` | | Age of the complainant |
| `OccupationID` | `INT` | FK → OccupationMaster | Occupation of the complainant |
| `ReligionID` | `INT` | FK → ReligionMaster | Religion of the complainant |
| `CasteID` | `INT` | FK → CasteMaster | Caste of the complainant |
| `GenderID` | `INT` | | Gender of the complainant |

> [!warning] Demographic Data Sensitivity
> `CasteID`, `ReligionID`, and `OccupationID` on complainants are **sensitive demographic data**. Access must be restricted — Policymaker role sees only anonymized aggregates. See [[Auth & Governance]].

---

#### ArrestSurrender

| Column | Type | Key | Description |
|---|---|---|---|
| `ArrestSurrenderID` | `INT` | PK | Unique identifier for each arrest/surrender event |
| `CaseMasterID` | `INT` | FK → CaseMaster | FIR/case linked to this event |
| `ArrestSurrenderTypeID` | `INT` | | Type: arrest or voluntary surrender (lookup) |
| `ArrestSurrenderDate` | `DATE` | | Date of arrest or surrender |
| `ArrestSurrenderStateId` | `INT` | FK → State | State where arrest/surrender occurred |
| `ArrestSurrenderDistrictId` | `INT` | FK → District | District where arrest/surrender occurred |
| `PoliceStationID` | `INT` | FK → Unit | Police station handling the arrest |
| `IOID` | `INT` | FK → Employee | Investigating Officer who made the arrest |
| `CourtID` | `INT` | FK → Court | Court before which accused was produced |
| `AccusedMasterID` | `INT` | FK → Accused | Accused person linked to this event |
| `IsAccused` | `BIT` | | `1` = person is the primary accused |
| `IsComplainantAccused` | `BIT` | | `1` = complainant is also listed as accused |

> [!note] Junction Table
> The relationship matrix notes a junction table `inv_arrestsurrenderaccused` for many-to-many between ArrestSurrender and Accused. One arrest event can link to multiple accused persons.

---

#### ActSectionAssociation (Case ↔ Legal Provisions)

| Column | Type | Key | Description |
|---|---|---|---|
| `CaseMasterID` | `INT` | FK → CaseMaster | FIR/case this act-section applies to |
| `ActID` | `INT` | FK → Act | Legal act under which charges are framed |
| `SectionID` | `INT` | FK → Section | Specific section of the act invoked |
| `ActOrderID` | `INT` | | Display/print order of the act |
| `SectionOrderID` | `INT` | | Display/print order of the section |

---

#### ChargesheetDetails

| Column | Type | Key | Description |
|---|---|---|---|
| `CSID` | `INT` | PK | Unique identifier for the chargesheet |
| `CaseMasterID` | `INT` | FK → CaseMaster | Linked case |
| `csdate` | `DATETIME` | | Chargesheet date |
| `cstype` | `CHAR` | | Final report type: `A` = Chargesheet, `B` = False Case, `C` = Undetected |
| `PolicePersonID` | `INT` | FK → Employee | Officer who filed the chargesheet |

---

#### Act

| Column | Type | Key | Description |
|---|---|---|---|
| `ActCode` | `VARCHAR` | PK | Unique code for the legal act (e.g., IPC, BNS, NDPS) |
| `ActDescription` | `VARCHAR` | | Full official name of the act |
| `ShortName` | `VARCHAR` | | Abbreviated/common name |
| `Active` | `BIT` | | `1` = currently active |

#### Section

| Column | Type | Key | Description |
|---|---|---|---|
| `ActCode` | `VARCHAR` | FK → Act | Parent act this section belongs to |
| `SectionCode` | `VARCHAR` | | Section number/code (e.g., 302, 307) |
| `SectionDescription` | `VARCHAR` | | Full description of the section |
| `Active` | `BIT` | | `1` = currently active |

#### CrimeHeadActSection (Mapping)

| Column | Type | Key | Description |
|---|---|---|---|
| `CrimeHeadID` | `INT` | FK → CrimeHead | Crime head this act-section maps to |
| `ActCode` | `VARCHAR` | FK → Act | Legal act |
| `SectionCode` | `VARCHAR` | | Section code from the act |

---

#### CrimeHead (Major Classification)

| Column | Type | Key | Description |
|---|---|---|---|
| `CrimeHeadID` | `INT` | PK | Unique identifier |
| `CrimeGroupName` | `VARCHAR` | | Name of the crime group (e.g., "Crimes Against Body") |
| `Active` | `BIT` | | `1` = active |

#### CrimeSubHead (Minor Classification)

| Column | Type | Key | Description |
|---|---|---|---|
| `CrimeSubHeadID` | `INT` | PK | Unique identifier |
| `CrimeHeadID` | `INT` | FK → CrimeHead | Parent major crime head |
| `CrimeHeadName` | `VARCHAR` | | Name of this sub-head (e.g., "Murder", "Robbery") |
| `SeqID` | `INT` | | Display/sort sequence number |

---

#### Employee (Police Personnel)

| Column | Type | Key | Description |
|---|---|---|---|
| `EmployeeID` | `INT` | PK | Unique identifier. Referenced by `CaseMaster.PolicePersonID`, `ArrestSurrender.IOID` |
| `DistrictID` | `INT` | FK → District | District currently posted in |
| `UnitID` | `INT` | FK → Unit | Unit/police station assigned to |
| `RankID` | `INT` | FK → Rank | Current rank |
| `DesignationID` | `INT` | FK → Designation | Current designation |
| `KGID` | `VARCHAR` | UNIQUE | Karnataka Government ID |
| `FirstName` | `VARCHAR` | | First name |
| `EmployeeDOB` | `DATE` | | Date of birth |
| `GenderID` | `INT` | | Gender |
| `BloodGroupID` | `INT` | | Blood group (lookup) |
| `PhysicallyChallenged` | `BIT` | | `1` = yes |
| `AppointmentDate` | `DATE` | | Date of appointment |

#### Rank

| Column | Type | Key | Description |
|---|---|---|---|
| `RankID` | `INT` | PK | Unique identifier |
| `RankName` | `VARCHAR` | | e.g., Constable, Inspector, DSP |
| `Hierarchy` | `INT` | | Lower = higher rank |
| `Active` | `BIT` | | `1` = active |

#### Designation

| Column | Type | Key | Description |
|---|---|---|---|
| `DesignationID` | `INT` | PK | Unique identifier |
| `DesignationName` | `VARCHAR` | | e.g., Investigating Officer, SHO |
| `Active` | `BIT` | | `1` = active |
| `SortOrder` | `INT` | | Display sort order |

---

#### Unit (Police Stations / Organizational Hierarchy)

| Column | Type | Key | Description |
|---|---|---|---|
| `UnitID` | `INT` | PK | Unique identifier. Referenced by `CaseMaster.PoliceStationID`, `Employee.UnitID`, `ArrestSurrender.PoliceStationID` |
| `UnitName` | `VARCHAR` | | Name of the unit or police station |
| `TypeID` | `INT` | FK → UnitType | Type/category of the unit |
| `ParentUnit` | `INT` | | Parent unit ID (self-reference for hierarchy) |
| `NationalityID` | `INT` | | Nationality reference |
| `StateID` | `INT` | FK → State | State the unit belongs to |
| `DistrictID` | `INT` | FK → District | District the unit belongs to |
| `Active` | `BIT` | | `1` = active |

#### UnitType

| Column | Type | Key | Description |
|---|---|---|---|
| `UnitTypeID` | `INT` | PK | Unique identifier |
| `UnitTypeName` | `VARCHAR` | | e.g., Police Station, Circle Office |
| `CityDistState` | `VARCHAR` | | Operational level: City / District / State |
| `Hierarchy` | `INT` | | Hierarchy level (lower = higher authority) |
| `Active` | `BIT` | | `1` = active |

---

#### Geographic & Jurisdictional Lookups

##### District

| Column | Type | Key | Description |
|---|---|---|---|
| `DistrictID` | `INT` | PK | Unique identifier |
| `DistrictName` | `VARCHAR` | | Name of the district |
| `StateID` | `INT` | FK → State | State this district belongs to |
| `Active` | `BIT` | | `1` = active |

##### State

| Column | Type | Key | Description |
|---|---|---|---|
| `StateID` | `INT` | PK | Unique identifier |
| `StateName` | `VARCHAR` | | Name of the state |
| `NationalityID` | `INT` | | Nationality reference |
| `Active` | `BIT` | | `1` = active |

##### Court

| Column | Type | Key | Description |
|---|---|---|---|
| `CourtID` | `INT` | PK | Unique identifier |
| `CourtName` | `VARCHAR` | | Full name of the court |
| `DistrictID` | `INT` | FK → District | District where court is located |
| `StateID` | `INT` | FK → State | State where court is located |
| `Active` | `BIT` | | `1` = active |

---

#### Classification & Demographic Lookups

| Table | PK | Key Column | Description |
|---|---|---|---|
| `CaseCategory` | `CaseCategoryID` | `LookupValue` | FIR, UDR, PAR, Zero FIR |
| `GravityOffence` | `GravityOffenceID` | `LookupValue` | Heinous, Non-Heinous |
| `CaseStatusMaster` | `CaseStatusID` | `CaseStatusName` | Under Investigation, Charge Sheeted, Closed |
| `CasteMaster` | `caste_master_id` | `caste_master_name` | Caste lookup for complainants |
| `ReligionMaster` | `ReligionID` | `ReligionName` | Hindu, Muslim, Christian, etc. |
| `OccupationMaster` | `OccupationID` | `OccupationName` | Farmer, Government Employee, etc. |

---

## Knowledge Graph Schema (Neo4j)

Rebuilt nightly via ETL from PostgreSQL. Not a primary write target. For complete code and query templates, see [[Knowledge Graph Implementation]].

### Node Types

| Node | Properties | Source |
|---|---|---|
| `Case` | CaseMasterID, CrimeNo, CaseNo, CrimeRegisteredDate, CrimeMajorHead, CrimeMinorHead, Status, Gravity, latitude, longitude | CaseMaster joined with CrimeHead, CrimeSubHead, CaseStatusMaster, GravityOffence |
| `Accused` | AccusedMasterID, AccusedName, AgeYear, GenderID | Accused table |
| `Victim` | VictimMasterID, VictimName, AgeYear, GenderID, VictimPolice | Victim table |
| `Complainant` | ComplainantID, ComplainantName, AgeYear, GenderID | ComplainantDetails table |
| `Employee` | EmployeeID, FirstName, KGID, RankName, DesignationName | Employee joined with Rank, Designation |
| `Unit` | UnitID, UnitName, UnitTypeName, DistrictName, StateName | Unit joined with UnitType, District, State |
| `Court` | CourtID, CourtName, DistrictName | Court joined with District |

### Relationship Types

| Relationship | From → To | Properties |
|---|---|---|
| `ACCUSED_IN` | Accused → Case | PersonID (A1, A2…) |
| `VICTIM_IN` | Victim → Case | — |
| `COMPLAINED_IN` | Complainant → Case | — |
| `REGISTERED_BY` | Case → Employee | (officer who registered) |
| `REGISTERED_AT` | Case → Unit | — |
| `TRIED_IN` | Case → Court | — |
| `ARRESTED_FOR` | Accused → Case | ArrestSurrenderDate, ArrestSurrenderTypeID |
| `ARRESTED_BY` | ArrestSurrender → Employee | (IO who made arrest) |
| `PRODUCED_BEFORE` | ArrestSurrender → Court | — |
| `CO_ACCUSED` | Accused ↔ Accused | shared_case_count (derived) |
| `CHARGESHEETED_BY` | Case → Employee | csdate, cstype |
| `UNDER_ACT_SECTION` | Case → ActSection | ActCode, SectionCode |

```mermaid
graph LR
    A1[Accused] -- ACCUSED_IN --> C[Case]
    V[Victim] -- VICTIM_IN --> C
    CP[Complainant] -- COMPLAINED_IN --> C
    C -- REGISTERED_BY --> E[Employee]
    C -- REGISTERED_AT --> U[Unit]
    C -- TRIED_IN --> CT[Court]
    A1 -- ARRESTED_FOR --> C
    A1 -- CO_ACCUSED --> A2[Accused]
```

---

## Vector Store Schema (pgvector)

**Collection:** `case_documents`

| Field | Type | Description |
|---|---|---|
| `doc_id` | `VARCHAR(50)` | Unique document chunk ID |
| `case_master_id` | `INT` | FK — associated CaseMaster |
| `crime_no` | `VARCHAR(20)` | CrimeNo for reference |
| `text_chunk` | `TEXT` | The text content of this chunk |
| `embedding` | `VECTOR(768)` | Embedding vector |
| `chunk_index` | `INTEGER` | Position within the source document |
| `source_type` | `VARCHAR(50)` | `brief_facts` \| `chargesheet` |
| `created_at` | `TIMESTAMP` | When the embedding was generated |

**Primary text source:** `CaseMaster.BriefFacts` — the case summary field. Chargesheets (from `ChargesheetDetails`) are a secondary source when available.

**Embedding model:** `sentence-transformers/all-MiniLM-L6-v2` (or `IndicBERT` for Kannada-heavy text)

---

## Indexes & Performance

| Table | Index | Type | Purpose |
|---|---|---|---|
| CaseMaster | `(PoliceStationID, CrimeRegisteredDate)` | B-tree composite | Station + date range queries |
| CaseMaster | `(CrimeMajorHeadID)` | B-tree | Filter by major crime head |
| CaseMaster | `(CaseStatusID)` | B-tree | Filter by case status |
| CaseMaster | `(CaseCategoryID)` | B-tree | Filter by case category (FIR/UDR/PAR) |
| CaseMaster | `(latitude, longitude)` | GiST (PostGIS) | Geospatial hotspot/KDE queries |
| CaseMaster | `(CrimeNo)` | B-tree UNIQUE | Direct CrimeNo lookups |
| Accused | `(AccusedName)` | GIN (pg_trgm) | Fuzzy name search |
| Accused | `(CaseMasterID)` | B-tree | Case → accused lookup |
| Victim | `(VictimName)` | GIN (pg_trgm) | Fuzzy name search |
| Victim | `(CaseMasterID)` | B-tree | Case → victim lookup |
| ComplainantDetails | `(CaseMasterID)` | B-tree | Case → complainant lookup |
| ArrestSurrender | `(CaseMasterID)` | B-tree | Case → arrest events |
| ArrestSurrender | `(AccusedMasterID)` | B-tree | Accused → arrest history |
| ActSectionAssociation | `(CaseMasterID, ActID)` | B-tree composite | Case → legal provisions |
| Employee | `(UnitID)` | B-tree | Station → officers |
| Employee | `(KGID)` | B-tree UNIQUE | KGID lookups |
| case_documents | `(embedding)` | IVFFlat (pgvector) | Approximate nearest neighbor search |

---

## Related Notes

- [[Architecture Overview]] — How data stores fit in the system
- [[API Routes & Endpoints]] — Endpoints that read/write this data
- [[AI & ML Pipeline]] — How embeddings and analytics use this data
- [[Tech Stack]] — Database technology choices
- [[Knowledge Graph Implementation]] — Python ETL script & Cypher queries
