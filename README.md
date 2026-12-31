# BriefReady

**Turn one messy project request into an honest, editable brief.**

BriefReady converts unstructured client messages (from chat or email) into a structured, editable brief where **every confirmed point traces word-for-word to the client's own words**, and anything unsettled stays visible as an open question.

- **Live Static Site (GitHub Pages):** https://prithvirajmahanta76-alt.github.io/Brief-Ready/
- **Public Repository:** https://github.com/prithvirajmahanta76-alt/Brief-Ready

---

## Screenshots

### Start Screen (Desktop 1440px)
![BriefReady Start Screen](docs/screenshots/v2-start-1440.png)

### Review Workspace (Desktop 1440px)
![BriefReady Review Workspace](docs/screenshots/v2-findings-1440.png)

### Questions & Message Draft (Desktop 1440px)
![BriefReady Questions Tab](docs/screenshots/v3-questions-1440.png)

### Mobile Layout (360px)
![BriefReady Mobile Layout](docs/screenshots/v3-findings-360.png)

---

## Core Promise & Evidence Lock

| Label | Meaning | Rule |
|---|---|---|
| **Confirmed** | Stated clearly | Must quote a phrase word-for-word at stored `startOffset`/`endOffset` in the client request or recorded client reply |
| **Unclear** | Open to interpretation | Quotes the phrase and explains what needs defining |
| **Missing** | Important decision not addressed | No quote; generates a clarification question and `"To be confirmed"` in the brief |
| **Not classified** | Unmatched sentence | Kept visible so nothing disappears silently; user can label it |

Every item displays its origin (**Client request**, **Client reply**, or **Added by you**). Typed notes cannot be marked **Confirmed** without selecting supporting words in the request or recording a client reply.

---

## Privacy Behaviour

- **Analysis always runs in the browser:** Deterministic TypeScript rule engine; no AI models, no external APIs, no third-party fonts or scripts.
- **Public static deployment:** Makes zero network/API calls and hides all save/history controls.
- **Optional local SQLite mode (`npm run dev:full`):** Express binds to `127.0.0.1` only. Nothing is sent or stored until you explicitly click **Save to Database**.

---

## Architecture

```
Request Text → Text Segmenter → Rule Engine → Conflict & Gap Check → Evidence Lock → Brief, Checklist & Questions
```

- `src/engine/` — Pure TypeScript analysis pipeline (`segmenter.ts`, `rules.ts`, `gapCheck.ts`, `evidenceLock.ts`, `questions.ts`, `briefGenerator.ts`, `analyze.ts`)
- `src/components/` — Plain-text `SourceViewer`, `FindingsPanel`, `QuestionsPanel`, `BriefAndChecklistPanel`, and local-only `SavedBriefsBar`
- `server/` — Optional local Express + SQLite (`node:sqlite`, `data/briefready.db`) persistence server

---

## Running Locally

**Requirement:** Node.js `>=22.5.0` (required for built-in `node:sqlite` in local persistence mode).

### 1. Browser-Only Mode (same as deployed static site)
```bash
npm install
npm run dev
```

### 2. Full-Stack Local Mode (Frontend + Express + SQLite on `127.0.0.1`)
```bash
npm install
npm run dev:full
```

### 3. Tests, Lint, Typecheck & Build
```bash
npm test
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

---

## Known Limits

- **English only:** Rule patterns and vague-term dictionaries are built for English requests.
- **Rule-based extraction:** Unusual phrasing may appear under **Not classified** for manual labelling rather than being guessed.
- **Confirmed ≠ Agreed:** Confirmed means the request or client reply stated it, not that it is technically feasible or contractually binding.
