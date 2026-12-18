# Build Instructions: editor tool redesign (US-0613)

- **Install:** `npm ci`
- **Build:** `npm run build`, or `npx vite build`. The editor tool stays its own bundle, loaded only under `/redaktion`.
- **Lint and types:** `npx eslint src` and `npx tsc -b`.
- **Unit tests:** see `../code-generation/unit-test-instructions.md`. On this machine Vitest needs the zstd shim through `NODE_OPTIONS`.
- **End-to-end tests:** Cypress, in CI on a pull request (`.github/workflows/ci.yml`).
- **Database:** nothing changes. No migration and no pgTAP change.
