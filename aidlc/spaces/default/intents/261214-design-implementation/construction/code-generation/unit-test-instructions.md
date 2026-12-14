# Unit Test Instructions — Implement the Torgny design

This work has no Units; the commands below cover this work's tests. Run each from the workspace root.

## Frameworks and configuration

- **Vitest 5** with jsdom and Testing Library (`vitest.config.ts`, setup in `src/test/setup.ts`). Unit tests live beside their source as `*.test.ts(x)` in `src/` and `supabase/functions/_shared/`.
- **pgTAP** through the Supabase CLI against a local stack (`supabase start` applies migrations and `supabase/seed.sql`).
- **Cypress 15** with `cypress-axe`, against `vite preview` with the `articles` function stubbed.
- **Lighthouse CI** (`@lhci/cli`, `lighthouserc.json`), added in Step 10.

## Commands

1. Unit tests (runnable before the first test step; Step 1 records the baseline):

   ```bash
   npx vitest run src supabase/functions/_shared
   ```

2. Line coverage. Its own command, because its threshold can exit non-zero with every test passing:

   ```bash
   npx vitest run --coverage src supabase/functions/_shared
   ```

3. Database tests (needs Docker; starts the local stack once):

   ```bash
   npx supabase start && npx supabase test db
   ```

4. End-to-end tests (builds, serves on port 4173, runs Cypress headless):

   ```bash
   VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key npm run build && npm run test:e2e:ci
   ```

5. Loading speed (after Step 10):

   ```bash
   npx lhci autorun --config=lighthouserc.json
   ```

## Expected coverage targets

- The project-wide floor is 80% line coverage (`vitest.config.ts` thresholds). Build and Test checks it on the full suite. Never lower it.
- Minimal strategy: at least one test per requirement at the narrowest level that proves it, and a happy-path test per new component, hook, resource and page.

## Mocking and stubbing

- Pages and components: mock the hooks in `src/resources/useArticle.ts` with `vi.mock`, importing the module under test afterwards with top-level `await import` (the existing pattern).
- Resources: mock `src/resources/supabaseClient.ts`'s `functions.invoke`.
- Handler: pass an in-memory `ArticleRepository` and a spy `Logger`.
- `localStorage` and `matchMedia('(prefers-reduced-motion: reduce)')` are stubbed per test where language or motion matters.
- Cypress: `cy.intercept` on the function URL, answering by `action` from fixtures in `cypress/fixtures/`.

## Test data

- Unit tests build data with factories in `src/test/factories.ts`, extended for contributors, ads and home slots.
- pgTAP uses `supabase/seed.sql` (includes drafts and a draft ad on purpose).
- Cypress uses JSON fixtures mirroring the function's responses; none hit the network.
