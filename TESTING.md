# Testing & Quality Assurance

## Automated Test Suites

1. **22-Fixture Evaluation (`src/engine/__tests__/fixtures.test.ts`)**
   - Covers vague, detailed, contradictory, negated, hedged, very short, informal non-native English, emoji/multiline, and HTML/script inputs.
   - Expected findings were written by hand from each request before running the engine.
   - **Measured Results:**
     - **Evidence Lock (confirmed items with valid word-for-word source span):** `62 / 62` (**100.0%**) — Target: 100%
     - **Explicit item recall:** `63 / 65` (**96.9%**) — Target: >= 80%
2. **Engine & Evidence Lock Unit Tests (`src/engine/__tests__/analyze.test.ts`)** — 5 tests covering empty input, Acceptance Examples A & B, `Not classified` retention, and Evidence Lock enforcement across edits, relabelling, and selections.
3. **UI Integration Tests (`src/App.test.tsx`)** — 2 tests covering click-to-source tracing and the client-reply loop.
4. **Local SQLite API Tests (`server/__tests__/api.test.ts`)** — 2 tests verifying that `POST /api/briefs/analyze` is absent (404) and that CRUD persistence works against SQLite.
5. **Playwright E2E (`e2e/briefready.spec.ts`)** — Verifies the full workflow in Chromium against the static `dist/` build, confirms zero outbound network requests containing request text or `/api/` calls, and checks 360px mobile layout for zero horizontal overflow.

---

## Blank Template for Real User Testing Sessions

Use this template when conducting moderated sessions with freelancers, studio leads, or clients. Do not fill in without actual observed sessions.

| Field | Session Notes |
|---|---|
| **Session ID / Date** | _e.g., UAT-01 / YYYY-MM-DD_ |
| **Participant Role** | _Solo freelancer / Studio PM / Client_ |
| **Request Tested** | _Paste anonymised or synthetic sample_ |
| **Time: Paste to Reviewed Questions** | _mm:ss (Target: < 5 min)_ |
| **Would Send Questions With Light Edits?** | _Yes / No / With changes_ |
| **Unclear or Missed Items Observed** | _Notes_ |
| **UI / Accessibility Friction** | _Notes_ |
