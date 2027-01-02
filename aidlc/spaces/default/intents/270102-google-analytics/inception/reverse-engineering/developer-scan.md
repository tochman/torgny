## Developer Code Scan Results

Scan for US-1014 on 2027-01-02, commit 69cd516d9b3c808aa3ed0c80569f64de09499dbd. Project files were read only; nothing was run. The details are in the knowledge base, in the sections named here, so this file points to them.

### Scan Coverage

- **Analyzed deeply**:
  - src/main.tsx
  - src/vite-env.d.ts
  - src/app/App.tsx
  - src/app/App.test.tsx
  - src/app/navigation.ts
  - src/app/Layout.tsx
  - src/app/SiteFooter.tsx
  - src/app/SiteHeader.tsx
  - src/app/SiteMenu.tsx
  - src/app/LanguageSwitch.tsx
  - src/app/contact.ts
  - src/hooks/useDocumentMeta.ts
  - src/hooks/useScrollToNewPage.ts
  - src/hooks/useArticleFilters.ts
  - src/hooks/useNearScreen.ts
  - src/pages/HomePage.tsx
  - src/pages/ArticlePage.tsx
  - src/pages/SearchPage.tsx
  - src/pages/ContributorPage.tsx
  - src/pages/ContributorsPage.tsx
  - src/pages/SectionPage.tsx
  - src/pages/PrivacyPage.tsx
  - src/pages/PrivacyPage.test.tsx
  - src/pages/AboutPage.tsx
  - src/pages/ReadingListPage.tsx
  - src/pages/EditorialLinePage.tsx
  - src/pages/ContributorTermsPage.tsx
  - src/pages/NotFoundPage.tsx
  - src/components/TextPage.tsx
  - src/components/GuideFilms.tsx
  - src/components/ArticleClaps.tsx
  - src/components/SaveArticle.tsx
  - src/components/SearchForm.tsx
  - src/components/StatusMessage.tsx
  - src/lib/readingList.ts
  - src/lib/clapMemory.ts
  - src/lib/motion.ts
  - src/lib/backGuard.ts
  - src/i18n/language.ts
  - src/i18n/LanguageProvider.tsx
  - src/i18n/dictionaries.ts
  - src/domain/privacyPolicy.ts
  - src/resources/clapsResource.ts
  - src/resources/supabaseClient.ts
  - src/resources/useArticle.ts
  - src/resources/articleResource.ts
  - src/preview/edge.ts
  - src/preview/linkPreview.ts
  - src/editorial/EditorialApp.tsx
  - src/editorial/paths.ts
  - src/editorial/PasswordPage.tsx
  - src/editorial/Frame.tsx
  - src/styles/app.css
  - src/styles/public.css
  - src/styles/editorial.css
  - src/architecture.test.ts
  - src/earlyRequest.test.tsx
  - src/test/setup.ts
  - src/test/render.tsx
  - cypress/support/commands.ts
  - cypress/support/e2e.ts
  - cypress/support/clapsStub.ts
  - cypress/e2e/shell.cy.ts
  - cypress/e2e/privacy.cy.ts
  - cypress/e2e/article-claps.cy.ts
  - scripts/articles-stub-server.ts
  - .github/workflows/ci.yml
  - .github/workflows/monitor.yml
  - index.html
  - netlify.toml
  - lighthouserc.json
  - package.json
  - vite.config.ts
  - vite.edge.config.ts
  - vitest.config.ts
  - eslint.config.js
  - tsconfig.app.json
  - cypress.config.ts
  - .env.example
- **Skimmed only**:
  - src/components/ContactForm.tsx, src/editorial/Dialog.tsx, src/domain/contributorTerms.ts (searched for words about cookies, measuring and Google: none)
  - src/i18n/language.test.tsx, src/hooks/useDocumentMeta.test.tsx, src/lib/clapMemory.test.ts, src/components/ArticleClaps.test.tsx, src/resources/clapsResource.test.ts
  - cypress/support/editorialStub.ts, cypress/fixtures/site.ts, cypress/e2e/ (the specs not named above)
  - supabase/README.md ("Claps"), supabase/migrations/20270102090000_article_claps.sql, supabase/functions/_shared/clapsHandler.ts
  - docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md (US-1002, US-1003, US-1004, US-1014)
- **Left out**:
  - node_modules/
  - dist/
  - coverage/
  - netlify/edge-functions/ (a built file)

### Packages Found

- torgny — web application — TypeScript — the public site, the tool, and the link preview function. One package.

### Build System

- **Type**: npm scripts with Vite 8
- **Config Files**: package.json, vite.config.ts, vite.edge.config.ts, vitest.config.ts, tsconfig.app.json, eslint.config.js, cypress.config.ts, lighthouserc.json, netlify.toml
- **Build Dependencies**: `vite.edge.config.ts` bundles `src/preview/edge.ts`, which takes in `navigation.ts` and the dictionaries

### APIs Discovered

- Supabase edge function — `supabase/functions/claps/` — one address, four actions. New in the knowledge base, `api-documentation.md`, "Clapping for an article".
- Nothing calls Google today.

### Frameworks & Libraries

- React 19.3, react-router-dom 7.18, Tailwind CSS 4.3 — user interface
- Vitest 5, Cypress 15, cypress-axe, Lighthouse CI 0.17 — tests
- No package for analytics or consent

### Test Coverage

- **Test Directories**: beside the code in `src/`, `cypress/e2e/`, `supabase/tests/`
- **Test Frameworks**: Vitest, Testing Library, Cypress, pgTAP
- **Coverage Config**: present, 80% of the lines in `src/` (`vitest.config.ts:16-19`)

### Code Quality Indicators

- **Linting**: ESLint, `eslint.config.js`; the only import rule is about Supabase (`:8-31`)
- **CI/CD**: `.github/workflows/ci.yml`, `.github/workflows/monitor.yml`
- **Documentation**: README.md, supabase/README.md; comments say why and cite requirements

### Technical Debt Signals

- The comment in `src/i18n/language.ts:6-11` counts what Torgny stores and must be kept up to date by hand
- No test finds a cookie, a stored item or an outside request that the privacy policy does not mention
- Unknown requests in Cypress are let through (`cypress.config.ts`, no `blockHosts`)
- The same security headers stand in `netlify.toml:47-51` and `src/preview/edge.ts:12-15`
- US-1003 (cookie information) and US-1004 (consent) are only planned, and US-1014 depends on both

## Handoff Summary

- **Intent-relevant finding**: every public page is drawn inside `Layout` and the tool is not (`src/app/App.tsx:73-80`), so a consent question and a page counter there can never run in the tool. The title of an article is not set when the address changes (`src/pages/ArticlePage.tsx:15-25, 44-50`), so a page view sent then has the wrong title.
- **More findings**, where they are written down:
  - Start, routes, titles, addresses, headers: `architecture.md`, "Page Views and Navigation" and "Opening a page and moving on"
  - Browser storage, and where the question and the button fit: `code-structure.md`, "Something kept in the browser" and "Where a question to every visitor would go"
  - Where a measurement ID can live: `technology-stack.md`, "Configuration names"
  - Every sentence in the policy that measuring changes, tests, loading limits, monitor: `code-quality-assessment.md`, "Before visits can be measured"
- **Risks / follow-up**:
  - A Google script that is loaded on a public page lives on when the visitor goes to the tool without a reload (`src/editorial/Frame.tsx:59-65`, back and forward).
  - Search words are in the address (`src/pages/SearchPage.tsx:117, 125-130`) and can be in the referrer. Both must be given by the code.
  - The article page has 0.09 s left to the loading limit.
  - Google's own automatic measuring is set in the property, outside the repository. It was not looked at.
  - The policy text needs the product owner's approval, and a release stops without `PRIVACY_APPROVED`.
  - How Google's script, cookies and settings behave is platform knowledge, not checked here.
  - Open for the product owner: which figures are needed, and how much of US-1003 and US-1004 is part of this work.
