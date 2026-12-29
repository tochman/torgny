# Developer Code Scan: provider details and contact (US-1007)

## Developer Code Scan Results

Repository `torgny`, commit 3fadb34908bd026644296e7f6762ab9e1770a1cf, 2026-12-29. Focused scan, read only. Nothing was run.

### Scan Coverage

- **Analyzed deeply**: `src/main.tsx`, `src/app/`, `src/i18n/dictionaries.ts`, `src/preview/linkPreview.ts`, `src/preview/edge.ts`, `src/hooks/useScrollToNewPage.ts`, `src/hooks/useDocumentMeta.ts`, `src/components/TextPage.tsx`, `src/components/ReportError.tsx` with its test, `src/domain/privacyPolicy.ts`, `src/domain/editorialLine.ts`, the About, contributors, privacy and editorial line pages in `src/pages/` with their tests, `src/editorial/AttitudesPage.tsx`, `about`, `contributor`, `privacy` and `shell` in `cypress/e2e/`, `index.html`, `netlify.toml`, `ci.yml`, `monitor.yml`, `docs/legal/ansvarig-utgivare.md`, `docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md`
- **Skimmed only**: `src/architecture.test.ts` (read in full, but outside the agreed paths), `src/preview/linkPreview.test.ts`, the privacy policy's change to `articleHandler.ts`, `20261222090000_party_attitudes.sql`, US-0110 in EPIC-01, US-0607 in EPIC-06, `OPEN-QUESTIONS.md`. Searched for e-mail addresses, contact and operator terms: `src/`, `cypress/`, `scripts/`, `.github/`, `supabase/`, `docs/`.
- **Left out**: the rest of the editor tool, the functions and the migrations, whose descriptions are kept from earlier scans; the live site and the services' dashboards; AI-DLC's own files and `.thadeus/`

### Packages Found

One package, the site, with Supabase functions and migrations beside it. No package was added for the privacy policy, and nothing in the repository sends e-mail or handles forms.

### Build System

Unchanged: Vite for the site, `vite.edge.config.ts` for the link preview, GitHub Actions for checks and deploy. A push to `main` deploys, unless it changes only `docs/`, `aidlc/` or `.thadeus/`. The deploy stops when `src/app/contact.ts` contains `example.com` (`ci.yml:141-146`).

### APIs Discovered

No API has anything to do with contact. Every contact route is a `mailto:` link to `torgny-magasin@auctum.se`, from `src/app/contact.ts:5`:

| Route | Where | Filled in |
|---|---|---|
| Contact section, `/om-torgny#kontakt` | `AboutPage.tsx:63-77` | Nothing |
| Report an error, on every article | `ReportError.tsx:14-29` | Subject, headline, address |
| Invitation to write, `/skribenter` | `ContributorsPage.tsx:41-50` | Subject |
| Privacy policy, `/integritetspolicy` | `privacyPolicy.ts:33, 80, 95, 142` through `TextPage.tsx:5-9` | Nothing |

The footer links to the first and the last (`SiteFooter.tsx:33-38`). The menu links to the About page and the policy, not to contact (`SiteMenu.tsx:16-21`).

### Frameworks & Libraries

React with `react-router-dom`, texts in two typed dictionaries, Tailwind. Text pages are either a component with dictionary keys (About, invitation) or a structure drawn by `TextPage` (editorial line, privacy policy).

### Test Coverage

Tests that hold the present contact behaviour and change with it:

- `App.test.tsx:241-263`: the footer's link goes to the About page's section, with focus
- `AboutPage.test.tsx:85-94`: exact texts, id and link, and forbidden words, "anonym" and "källskydd" among them
- `about.cy.ts:25-43, 69`
- `ReportError.test.tsx:18-39`, `article.cy.ts:194`
- `ContributorsPage.test.tsx:58-88`, `contributor.cy.ts:24-27`
- `PrivacyPage.test.tsx` and `privacy.cy.ts`, only if the policy's text changes

Lists that a new public page is added to: `App.test.tsx:171-186` and `:266`, `linkPreview.test.ts:210-230`, `shell.cy.ts:82-93`, `ci.yml:258` and `:324-326`, `monitor.yml:85-89`. `architecture.test.ts` needs no change, but keeps Supabase out of pages.

### Code Quality Indicators

- One constant for the address, used everywhere outside the tests
- Approved texts are written out again in tests, so no wording changes unnoticed
- The company's name, number and address have no constant; they are inside two sentences

### Technical Debt Signals

- The documents still ask who operates Torgny (`EPIC-10:240`, `OPEN-QUESTIONS.md:58`, `ansvarig-utgivare.md:115`), and the published policy answers it
- `TextPage` makes links of two fixed strings only, and its sections have no ids
- No mechanism changes the text of a page without a release. The attitudes to the parties are the smallest pattern for a value with versions and a right of its own, but readers never get them.

## Handoff Summary

- **Intent-relevant finding**: the footer entry, both languages and the caution about source protection are in place. Missing are the provider's details outside the privacy policy, routes for complaints and illegal content, and any telling apart of the mail. The privacy policy (commit 950370b) shows every step for a new text page.
- **Risks / follow-up**:
  - The policy says that there is one address, one mailbox at one.com and one person who reads it. Changing any of these needs a new version of the policy, approved by the product owner.
  - No VAT number, telephone number or named person exists in the repository. The company has to supply what the law requires.
  - Moving contact details to the database would make a page that works without Supabase depend on it, and take the address out of reach of the deploy's check.
  - Who answers each route, whether the Digital Services Act applies, and who reviews the text legally are open decisions, not things the code can answer.
