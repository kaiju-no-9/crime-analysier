---
tags:
  - frontend
  - ui
  - react
  - dashboard
status: draft
created: 2026-07-09
updated: 2026-07-20
---

# 🎨 Frontend Architecture

The frontend serves four user personas (Investigator, Analyst, Supervisor, Policymaker) through a unified React/Next.js application with role-based views.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| **React / Next.js** | Core framework, SSR for dashboards |
| **TypeScript** | Type safety across the codebase |
| **Recharts / D3.js** | Dashboard charts and visualizations |
| **Cytoscape.js** or **vis.js** | Network graph viewer (click node → see connections) |
| **Leaflet / Mapbox GL** | Geospatial hotspot maps |
| **TanStack Query** | Data fetching, caching, background refetch |
| **Zustand** | Lightweight state management |
| **Shadcn/ui + Radix** | Accessible UI component primitives |
| **next-intl** | i18n — English + Kannada UI strings |

---

## Application Structure

```
/app
├── /login                  # Auth page
├── /chat                   # Conversational AI interface
│   ├── /[session_id]       # Individual chat session
│   └── /history            # Session history
├── /dashboard              # Analytics dashboards
│   ├── /hotspots           # Crime hotspot map
│   ├── /trends             # Time-series trends
│   └── /demographics       # Socio-demographic correlations
├── /network                # Network graph viewer
│   ├── /case/[case_id]     # Case-level network
│   └── /person/[id]        # Person-level network
├── /case                   # Case management
│   ├── /[case_id]          # Case detail page
│   └── /search             # Case search
├── /admin                  # Admin panel (Supervisor+)
│   ├── /users              # User management
│   └── /audit              # Audit log viewer
└── /settings               # User settings
```

---

## Key Components

| Component | Description | Used In |
|---|---|---|
| `ChatInterface` | Message list, text input, voice toggle, language selector, citation links | `/chat` |
| `VoiceInput` | Microphone button, real-time transcription indicator | `/chat` |
| `NetworkGraph` | Cytoscape.js wrapper, click-to-expand nodes, color by entity type (Accused, Victim, Complainant, Case, Unit, Employee, Court) | `/network` |
| `HotspotMap` | Leaflet/Mapbox with KDE heatmap layer, time slider, data source: CaseMaster.latitude/longitude | `/dashboard/hotspots` |
| `TrendChart` | Recharts time-series with CrimeMajorHeadID and PoliceStationID filters | `/dashboard/trends` |
| `CaseTimeline` | Vertical timeline showing ArrestSurrender events, chargesheet dates, and incident dates | `/case/[case_id]` |
| `CitationCard` | Clickable source reference referencing CaseMasterID/CrimeNo | `/chat`, `/case` |
| `RoleGuard` | HOC/wrapper that conditionally renders based on user role | All pages |
| `AccusedList` | List component for accused entities associated with a case | `/case/[case_id]` |
| `VictimList` | List component for victims associated with a case | `/case/[case_id]` |
| `ComplainantCard` | Detail card for the complainant | `/case/[case_id]` |
| `ArrestTimeline` | Specific timeline for tracking arrest related events | `/case/[case_id]` |
| `ActSectionBadge` | Visual badge for displaying applicable acts and sections | `/case`, `/dashboard` |
| `ChargesheetStatus` | Component showing the current status of chargesheets | `/case/[case_id]` |
| `PoliceHierarchyBrowser` | Component to browse units, districts, and police stations | `/dashboard`, `/search` |
| `CrimeNoDisplay` | Formatted display for a standardized Crime Number | `/case`, `/chat` |

---

## State Management

| State Domain | Storage | Persistence |
|---|---|---|
| Auth (user, role, token) | Zustand + localStorage | Persisted |
| Chat (current session, messages) | Zustand store | Session-scoped |
| Analytics filters (date, crime_major_head_id, police_station_id, district_id) | URL search params + Zustand | URL-synced |
| Network graph (selected nodes, expansion depth) | Component local state | Transient |

---

## i18n & Accessibility

- **Kannada Font Stack**: Support for Noto Sans Kannada alongside Inter.
- **next-intl**: Manages translation dictionaries (`en.json`, `kn.json`).
- **i18n Route structure**: `/en/chat` and `/kn/chat` or language header based routing.
- **Accessibility**: WAI-ARIA labels on all maps, graphs, and canvas nodes. Keyboard navigable filters.

---

## Related Notes

- [[Architecture Overview]] — Where the frontend sits in the system
- [[API Routes & Endpoints]] — Endpoints consumed by the frontend
- [[Tech Stack]] — Technology choices and rationale
- [[File & Folder Convention]] — Frontend codebase structure
- [[Auth & Governance]] — Role-based UI rendering rules
