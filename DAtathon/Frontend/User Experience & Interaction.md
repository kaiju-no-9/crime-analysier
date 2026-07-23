---
tags:
  - frontend
  - ux
  - interaction
  - design-system
status: draft
created: 2026-07-20
updated: 2026-07-20
---

# 🎨 User Experience & Interaction Guide

This document defines the **User Experience (UX) Architecture** and **Interaction Design Patterns** for the Crime Intelligence Platform. It outlines how different police department personas interact with the conversational interfaces, dashboards, geospatial tools, and network graphs, keeping accessibility, explainability, and governance at the forefront.

---

## 👥 Persona Workflows & Journeys

The platform serves four distinct personas. The interface adapts dynamically depending on the authenticated role and jurisdiction.

```mermaid
graph TD
    subgraph Roles & Entry Points
        R1[Investigator] --> |Kannada/English Voice/Text Chat| UI1[Case Summarization & Search]
        R2[Analyst] --> |Network & Spatial Filters| UI2[Pattern & Graph Analytics]
        R3[Supervisor] --> |Review & Audit Panels| UI3[Approval Overrides & Audit Log]
        R4[Policymaker] --> |Anonymized Dashboards| UI4[Socio-Demographic Correlations]
    end
```

### 1. Investigator (Station Level)
*   **Goal**: Rapidly retrieve case histories, summarize long case-diary narratives, and look up incident details while in the field or at the station.
*   **Permissions**: Scoped to own `UnitID` (police station jurisdiction). Can write/edit case records and view own station's PII.
*   **Typical Journey**:
    1.  **Login**: Accesses the app via a secure portal integrated with the department's active directory.
    2.  **Voice Query**: Taps the microphone button and asks in Kannada: *"ಕಳೆದ ವಾರ ದಾಖಲಾದ ಕಳ್ಳತನ ಪ್ರಕರಣಗಳ ಸಾರಾಂಶ ನೀಡಿ"* (Summarize theft cases registered last week).
    3.  **Conversational RAG**: Receives a bulleted bilingual summary of recent theft cases with active citations linking to `CrimeNo` or `CaseMasterID`.
    4.  **Case Timeline**: Clicks a cited case badge to open a vertical timeline highlighting incident date, arrest of the accused, and chargesheet status.
    5.  **Export**: Clicks **"PDF Export"** to download the query transcript and timeline for the case file.

### 2. Analyst (District / State Level)
*   **Goal**: Uncover repeat offender networks, track cross-jurisdictional crime rings, and identify geospatial crime hotspots.
*   **Permissions**: Cross-jurisdiction read-only access (all `UnitIDs` within their district or state scope). Cannot modify primary records.
*   **Typical Journey**:
    1.  **Spatial Discovery**: Navigates to `/dashboard/hotspots`. Filters by `CrimeMajorHeadID` (e.g., Organized Crime) and date range.
    2.  **KDE Analysis**: Identifies a high-intensity red cluster spanning two border police stations.
    3.  **Network Transition**: Clicks the hotspot area to query co-accused entities. Selects three key accused and clicks **"Visualize Network"**.
    4.  **Graph Interaction**: In the network viewer, expands co-accused links, applies Louvain community detection to isolate gang structures, and identifies high-centrality coordinates.
    5.  **Briefing Export**: Exports the network graph and associated timeline data to brief the superintendent.

### 3. Supervisor (Circle / District / State Level)
*   **Goal**: Manage investigator workloads, review and override high-risk flags, and audit system usage to prevent unauthorized queries.
*   **Permissions**: Access to supervisor actions, user/role management, override controls, and unit-level hash-chained audit logs.
*   **Typical Journey**:
    1.  **Alert Notification**: Receives an early-warning risk alert on a flagged recidivism profile.
    2.  **Explainability Audit**: Navigates to the case detail page. Inspects the **Explainability Panel** displaying SHAP factors (e.g., positive bars for "3 prior arrests under BNS 303", negative bars for "constant employment history").
    3.  **Human Override**: Disagrees with the machine flag. Clicks **"Override Flag"**, selects the manual correction, types a mandatory justification (*"Co-accused was acquitted in prior case ref: CrimeNo 1044..."*), and signs with a security PIN.
    4.  **Audit Review**: Periodically checks `/admin/audit` to view unit logs and verify that queries align with active investigation numbers.

### 4. Policymaker (State Headquarters)
*   **Goal**: Evaluate socio-economic and demographic trends to optimize resource deployment, without exposing sensitive citizen data.
*   **Permissions**: Read access to strictly **anonymized, aggregated statistics**. Blocked from case diaries, specific coordinates, or PII.
*   **Typical Journey**:
    1.  **Dashboard Access**: Opens `/dashboard/demographics`. All individual identifiers, names, and exact addresses are hidden.
    2.  **Correlation Mapping**: Examines charts correlating crime rates against open census socio-economic datasets (e.g., local literacy, employment rates).
    3.  **Policy Insights**: Evaluates whether additional patrolling units are needed in areas experiencing spikes in specific crime classifications.

---

## 🎨 Core Interface Modules & Interaction Design

The interface is structured to be highly responsive, accessible, and structured to prevent information overload.

```
┌──────────────────────────────────────────────────────────┐
│  Sidebar   │  Active Workspace (Chat, Map, or Graph)      │
│  [Role]    │                                            │
│  - Chat    │  ┌──────────────────────────────────────┐  │
│  - Map     │  │                                      │  │
│  - Graph   │  │                                      │  │
│  - Audit   │  └──────────────────────────────────────┘  │
│  - Set     │  ┌──────────────────────────────────────┐  │
│            │  │ [Text / Voice Input]            [KN] │  │
└────────────┴─────────────────────────────────────────────┘
```

### 💬 1. Multilingual Chat Interface (`/chat`)

A conversational panel serving as the entry point for most natural language queries.

*   **Multilingual Input Toggle**:
    *   Located at the right of the input bar. A prominent, accessible pill button to toggle between **English** and **ಕನ್ನಡ (Kannada)**.
    *   Keyboard shortcut: `Cmd + K` (Mac) or `Ctrl + K` (Windows) to instantly switch active keyboard languages.
*   **Voice Search Interaction (ASR)**:
    *   **Trigger**: A microphone icon with a ripple micro-animation indicating it's ready.
    *   **Feedback**: Clicking the mic displays a soundwave visualization (`canvas` or CSS-animation based) and dynamic placeholder: *"Listening... / ಆಲಿಸಲಾಗುತ್ತಿದೆ..."*.
    *   **Real-time Transcription**: Transcribed text streams directly into the input bar using a low-latency IndicConformer pipeline.
*   **Structured Citations (Non-negotiable RAG UI)**:
    *   All LLM responses must anchor factual statements to database records. These are rendered as interactive, highlighted tags:
        *   `[CrimeNo: 104430006202600001]` (FIR records)
        *   `[Accused: A-88421]` (Accused entities)
        *   `[Section: IPC 302 / BNS 101]` (Legal sections)
    *   **Hover State**: Reveals a citation tooltip containing the matching snippet (e.g., Brief Facts of the case or specific chargesheet section) and the database audit ID.
    *   **Click State**: Opens a **Sliding Drawer** from the right side of the screen displaying the complete details of that entity (e.g., Case Profile or Accused Details) without navigated-away disruption.

---

### 🗺️ 2. Interactive Geospatial Hotspot Map (`/dashboard/hotspots`)

A Leaflet/Mapbox-powered canvas showing geo-spatial concentrations of registered offenses.

*   **Map Controls**:
    *   **Floating Filter Deck**: Anchored to the top-right. Allows filtering by date range, district, station `UnitID`, and major crime head.
    *   **Time-Slider**: A bottom-anchored timeline slider. Dragging the handle plays a time-lapse of hotspot migration (e.g., month-by-month changes in robberies).
*   **Heatmap Visualization**:
    *   Uses a smooth **Kernel Density Estimation (KDE)** overlay. Color transitions from Cool Green (low density) $\rightarrow$ Yellow $\rightarrow$ Intense Red (high density).
    *   **Zoom Behavior**: Dynamic clustering. Zooming in breaks large district blobs into street-level heat spots.
*   **Map-to-Chat Interaction**:
    *   **Lasso Tool**: Allows investigators to draw a freeform shape around a specific neighborhood on the map.
    *   **Context Scoping**: Drawing a lasso auto-scopes the chat input to that area. A tag is added to the text area: `[Within Selected Area]`. The user can then ask: *"What crimes occurred here in the last 48 hours?"*

---

### 🕸️ 3. Interactive Network Graph Viewer (`/network`)

An interactive Cytoscape.js canvas mapping relationships extracted from Postgres and Neo4j.

```
       [Accused A] ──(Co-Accused)── [Accused B]
           │                            │
      (Involved In)                (Involved In)
           │                            │
     [Case 1044/26] ────────────── [Case 1045/26]
```

*   **Node Design & Visual Hierarchy**:
    *   **Accused Nodes**: Rounded red circles. High-risk repeat offenders have a thicker, glowing red border.
    *   **Case Nodes**: Rounded blue squares, showing the `CrimeNo` as the label.
    *   **Victim/Complainant Nodes**: Rounded green/yellow circles.
    *   **Officer/Unit Nodes**: Rounded grey hexagons.
*   **Gestures & Navigation**:
    *   **Drag & Pan**: Left-click and drag to move through the canvas; scroll wheel to zoom.
    *   **Double-Click to Expand**: Double-clicking an Accused node fires a query to Neo4j to pull the next tier of connections (e.g., co-accused, common phone numbers, or vehicle registries) and animates the new nodes expanding outwards.
*   **Graph Toolbar Options**:
    *   **Shortest Path Analyzer**: Allows the analyst to select Node A and Node B. The system highlights the path linking them (e.g., through a shared victim or co-accused) and dims all unrelated nodes.
    *   **Cluster Highlights**: Toggle button to trigger Louvain community detection. Groups of nodes are enclosed in subtle, colored background hulls to delineate criminal groups/gangs.
    *   **Export Assets**: Export graph as high-resolution PNG or JSON network schema.

---

### 📅 4. Case Profile & Vertical Timeline (`/case/[case_id]`)

A structured repository displaying all details of a specific FIR.

*   **Header Section**: Displays the 18-digit `CrimeNo` in a highly visible monospace font, accompanied by status badges (e.g., *Under Investigation*, *Chargesheeted*, *Disposed*).
*   **Chronological Timeline**:
    *   Rendered as a vertical timeline tracking key judicial milestones:
        1.  **Incident Date**: Exact time and location (with a mini-map thumbnail).
        2.  **FIR Registered**: Officer ID, complainant details, and initial Section classifications.
        3.  **Arrest/Surrender**: Date of arrest, arresting officer, and remand details.
        4.  **Case Diary Log**: Expandable text summaries of investigations.
        5.  **Chargesheet Filed**: Act sections, final report status, and court submission date.
*   **Bilingual Translation Toggle**: A simple line-by-line hover translation or a global toggle to translate specific Kannada Case Diary text into English, facilitating cross-state coordination.

---

### ⚖️ 5. Explainability & Risk Override Panel

To prevent black-box machine-learning decisions, the profile of any flagged accused features an Explainability Panel.

*   **SHAP Force Plot Visualization**:
    *   A clean horizontal bar chart displaying features driving the recidivism/risk flag.
    *   **Red Bars (Right-Facing)**: Factors increasing the risk metric (e.g., *"3 previous cases under major head: violent crime"*, *"arrested twice in the last 12 months"*).
    *   **Green Bars (Left-Facing)**: Factors decreasing the risk metric (e.g., *"zero offenses recorded between 2021-2025"*, *"residence address verified"*).
*   **Supervisor Override Actions**:
    *   If a supervisor identifies that a flag is outdated or incorrect (e.g. an acquittal was not updated in Postgres yet), they click the **"Override Flag"** button.
    *   **Modal Form**:
        1.  **Select Override Action**: *De-escalate Risk* or *Escalate Risk*.
        2.  **Justification Text Area**: A mandatory input (minimum 150 characters) where the supervisor explains the override.
        3.  **Sign-Off**: Requires entering credentials to append this override to the tamper-resistant, hash-chained audit log.

---

## 🎨 Design System & Aesthetics

A sleek, modern interface optimized for long shifts and visual precision.

### 🎨 Color Palette (Dark Mode Default)

To minimize eye strain in low-light police control rooms and investigative desks, the interface defaults to a premium dark theme.

| Token | HSL / Hex Value | Purpose |
|---|---|---|
| **Background (Base)** | HSL(224, 25%, 10%) | Deep background canvas |
| **Surface (Card/Nav)** | HSL(224, 22%, 15%) | Containers, cards, sidebars |
| **Primary (Accent)** | HSL(210, 100%, 50%) | Active links, primary CTA buttons |
| **Destructive (Accused/High Risk)** | HSL(0, 84%, 60%) | Risk flags, accused nodes, deletes |
| **Success (Victim/Cleared)** | HSL(142, 70%, 45%) | Case resolved, victim nodes |
| **Warning (Complainant/Pending)** | HSL(48, 96%, 53%) | Complainant links, pending actions |

### ✍️ Typography

*   **English/Fallback Interface**: **Inter** (sans-serif) — chosen for legible tabular data, monospace figures, and code display.
*   **Kannada Interface**: **Noto Sans Kannada** — ensures clean rendering of complex conjunct consonants at small sizes.
*   **Monospace Figures**: All numbers (e.g., `CrimeNo`, `SectionID`, dates) utilize `font-variant-numeric: tabular-nums` to maintain perfect grid alignment in data tables.

### ✨ Transitions & Micro-Animations

*   **Node Expansion**: Smooth bounce animations when graph nodes expand, preventing visual disorientation.
*   **Mic Recording State**: A gentle opacity pulse ($1.5s$ duration) around the record button.
*   **Slide-In Drawer**: Cubic-bezier transitions (`cubic-bezier(0.16, 1, 0.3, 1)`) for drawers sliding from the right edge, giving an organic feel.

---

## ♿ Accessibility (A11y) & Fallbacks

*   **Keyboard Navigation**:
    *   Users can press `Tab` to navigate through map pins, nodes, and filters.
    *   Screen readers read out Node labels and structural connections (*"Accused Suresh linked to Case CrimeNo 1044 as co-accused"*).
*   **Bilingual Screen Reading**: Full aria-label translations supporting Kannada screen readers (using IndicTTS hooks).
*   **Offline/Low-Bandwidth States**:
    *   If the network latency exceeds $2000ms$ (common in rural police units), map components automatically toggle to a lightweight tile layer.
    *   Speech-to-text falls back to a text input field with predictive text options to reduce bandwidth consumption.

---

## 🔗 Related Notes

*   [[Frontend Architecture]] — Directory structures and frontend component registry.
*   [[Auth & Governance]] — Authorization guards and scope matrices.
*   [[AI & ML Pipeline]] — Processing pipeline details for voice and explainability tools.
*   [[Data Model]] — System tables mapped to UI cards.
