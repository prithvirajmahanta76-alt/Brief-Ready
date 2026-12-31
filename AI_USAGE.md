# AI Usage & Third-Party Libraries

## AI Assistance Disclosure

AI coding tools, including **Google Antigravity**, were used during the development of BriefReady to:
- Scaffold the React + TypeScript + Vite project structure and Express + SQLite local persistence layer.
- Draft and refine the deterministic TypeScript rule-based analysis engine, Evidence Lock invariant checks, and UI components.
- Author unit, integration, and end-to-end test suites (Vitest and Playwright) and project documentation.

**Product runtime:** BriefReady itself uses **no** AI models, LLMs, or external APIs at runtime. All request analysis is deterministic, rule-based TypeScript executed locally in the user's browser.

## Third-Party Libraries & Licences

### Production Dependencies
| Package | Version | Licence | Purpose |
|---|---|---|---|
| `react` | ^19.0.0 | MIT | UI component rendering |
| `react-dom` | ^19.0.0 | MIT | DOM bindings for React |
| `lucide-react` | ^0.475.0 | ISC | Inline SVG UI icons |
| `@fontsource/ibm-plex-sans` | ^5.x | OFL-1.1 | Self-hosted interface font (weights 400, 600) |
| `@fontsource/source-serif-4` | ^5.x | OFL-1.1 | Self-hosted request and quote font (weights 400, 600) |
| `express` | ^5.x | MIT | Optional local HTTP server (`127.0.0.1` only) |
| `cors` | ^2.x | MIT | Localhost CORS header handling |

### Development & Testing Dependencies
| Package | Licence | Purpose |
|---|---|---|
| `vite` / `@vitejs/plugin-react` | MIT | Build tool and dev server |
| `typescript` | Apache-2.0 | Static type checking |
| `vitest` | MIT | Unit, engine, UI, and API test runner |
| `@testing-library/react` / `@testing-library/jest-dom` | MIT | React component testing utilities |
| `@playwright/test` | Apache-2.0 | End-to-end browser verification |
| `eslint` / `typescript-eslint` / `eslint-plugin-react-hooks` | MIT | Static linting |
| `tsx` / `concurrently` / `cross-env` | MIT | Local full-stack runner |
