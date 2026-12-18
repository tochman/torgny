# Unit Test Instructions: editor tool redesign (US-0613)

## Commands

- Lint and types: `npx eslint src` and `npx tsc -b`.
- Unit and component tests (Vitest, jsdom). On this machine Vitest needs the zstd shim:
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run src`
- Coverage, with the 80% line floor from `vitest.config.ts`: `npm run test:coverage`, with the same `NODE_OPTIONS`.
- Build: `npx vite build`.
- Cypress end-to-end tests run in CI on a pull request.
- No database tests: nothing in the database changes. Docker-based commands never run on this machine.

## Coverage of the requirements (Minimal strategy: one test per requirement)

| Requirement | Test file |
|---|---|
| FR1.1–FR1.3 menu, current page, New article | `src/editorial/EditorialApp.test.tsx` (new) or `src/editorial/session.test.tsx` |
| FR1.4 back keeps the list view | `src/editorial/ArticleEditPage.test.tsx` |
| FR2.1–FR2.6 search, filters, attention labels, order, empty result | `src/editorial/ArticleListPage.test.tsx` |
| FR3.1–FR3.7 sections, start closed, remembered, publishing first, archive apart | `src/editorial/ArticleEditPage.test.tsx`, `src/editorial/PublishPanel.test.tsx` |
| FR4.1–FR4.2 list layout, contributor search | `src/editorial/ContributorsPage.test.tsx`, `src/editorial/AnalysesPage.test.tsx` |
| FR5 consistency (shared badge, collapsible) | `src/editorial/ui.test.tsx` (new) |
| NFR1 accessibility (aria-expanded, aria-current) | covered in the tests above |
| NFR2 nothing lost | the whole existing editor suite stays green |
