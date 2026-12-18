# Code Summary: review and redesign the editor tool (US-0613)

Branch `us-0613-editor-redesign`. No database change, no new dependency, no change to the public site.

## Files by plan step

### 1. Shared page parts
- `src/editorial/ui.tsx`
  - `ListPage`: title, count, primary action, intro, then a filter bar (`data-testid="filter-bar"`), then the list.
  - `StateBadge`: one label for an article's state (draft, scheduled, published, archived), with the same words and colours everywhere.
  - `AttentionLabel`: the label for something that needs attention.
  - `Collapsible`: the heading is an `<h2>` holding a `<button aria-expanded aria-controls>`, with the summary line under the title. The content stays on the page with `hidden` while closed, so nothing written in it is lost.
    - Open or closed is remembered in `localStorage` under `torgny.editor.section.<name>`, one key per section, with reads and writes guarded by try/catch.
    - `openNow` opens it without storing anything.
  - `Button` gets an `accent` look for a filter that is switched on.
  - `Button`, `Dialog`, `Message` and `ProblemList` are unchanged.

### 2. Menu
- `src/editorial/EditorialApp.tsx`
  - The menu follows the FR1.1 order: Articles, Analyses, Contributors, Parties.
  - "Articles" carries `aria-current="page"` on the list and on every article page.
  - An orange "+ Ny artikel" link in the top bar goes to `articlePath(NEW_ARTICLE)` (`data-testid="new-article"`).

### 3. Article list
- `src/editorial/ArticleListPage.tsx`
  - Uses `ListPage`.
  - Kept: headline search and state filter.
  - New: language, format and contributor filters, and a "Behöver åtgärd (n)" toggle (`aria-pressed`). All of them are in the address (`lang`, `format`, `by`, `attention`).
  - Rows form a grid on wide screens: headline with labels, format, language, contributor, changed, state. They stack on narrow screens. The column headings are for the eye only (`aria-hidden`).
  - Attention labels come from fields the list already has:
    - `hasChanges` gives "Opublicerade ändringar".
    - `scheduled` gives "Publiceras {time}".
    - `writtenWithAi` on a draft gives "AI-utkast, ej granskat".
    - `flagged` gives the existing flag label.
  - Rows are sorted by `changedAt`, newest first, and the sort is stable.
  - When nothing matches, a "Rensa filter" button (`list-clear`) appears.

### 4. Back to the list keeps the view
- `src/editorial/paths.ts`: `lastListSearch` stores the lists' last search string.
- `src/editorial/ArticleListPage.tsx` and `src/editorial/AnalysesPage.tsx` write to it.
- `src/editorial/ArticleEditPage.tsx`: the back link (`to-list`) is now on every article page and returns to the stored address.
- `src/editorial/AnalysisPage.tsx`: the back link (`to-analyses`) returns to the stored address.

### 5. Article editor
- `src/editorial/ArticleEditPage.tsx`
  - The headline and text stay in the wide column.
  - Side column, in order:
    1. Publishing, always open. Sticky from `lg` up, with its own scroll if it is taller than the screen. It holds the state badge, Publish or Schedule, the save state, Save and Preview.
    2. Details.
    3. AI draft, starts closed.
    4. Source analysis, starts closed.
    5. History.
    6. Archive or delete.
  - Each section has a summary line:
    - Details: "format · language · contributor".
    - AI draft: not reviewed, source changed, or written with AI.
    - Source analysis: "Analyser: n, flaggade: m".
    - History: last saved.
  - An archived article shows a Publishing box with the archived badge and Preview. Restore and delete (`ArchivedPanel`) sit at the bottom.
- `src/editorial/PublishPanel.tsx`
  - The state badge sits beside the heading.
  - A new `actions` slot holds Save and Preview.
  - Archive moved out.
- `src/editorial/ArchiveSection.tsx` (new): archiving, moved unchanged from `PublishPanel`. It sits in its own dashed section at the bottom with a hint about permanent delete. The button keeps `publish-archive`.
- `src/editorial/DraftPanel.tsx` and `src/editorial/AnalysisLinks.tsx`
  - Their own frame is gone and their heading moves from `h2` to `h3`, because they now sit inside a section.
  - `AnalysisLinks` gets `onLoaded`, which feeds the summary line.

### 6. Other lists
- `src/editorial/AnalysesPage.tsx`: uses `ListPage`. The intro, source states and failures are its intro, followed by the existing three filters.
- `src/editorial/ContributorsPage.tsx`: uses `ListPage` with a name search in the address (`q`, `people-search`) and a no-match line.
- `src/editorial/AttitudesPage.tsx`: uses `ListPage` with a title and intro.

### 7. Texts
- `src/editorial/texts.ts`: every new label in Swedish and English. The new keys are `list.*` filters and columns, `attention.*`, `section.*`, `people.search` and `people.noMatch`.

### 8. Tests
- Updated:
  - `src/editorial/ArticleListPage.test.tsx`: the new row order and labels, with every earlier check kept.
  - `src/editorial/ArticleEditPage.test.tsx`: opens closed sections before using them.
  - `src/editorial/PublishPanel.test.tsx`: the archive tests moved out; a badge and actions test was added.
- New tests:
  - `src/editorial/ArticleListPage.test.tsx`: sort order, combined filters, attention labels and toggle, "Clear filters", and the remembered search.
  - `src/editorial/ArticleEditPage.test.tsx`: side column order, sections starting closed with summaries, opening and remembering a section, remembered state on the next article, blocked storage, a problem opening a closed section, and the back link with filters.
  - `src/editorial/session.test.tsx`: menu order and `aria-current` on an article, and "New article" from the top bar.
  - `src/editorial/ContributorsPage.test.tsx`: name search and layout.
  - `src/editorial/AnalysesPage.test.tsx`: layout and the remembered filters.
  - `src/editorial/ArchiveSection.test.tsx` (new): the three moved archive tests, plus the section itself, save-before-archive, and failure.
  - `src/editorial/ui.test.tsx` (new): `StateBadge`, `ListPage`, `AttentionLabel` and `Collapsible` (aria, keeping input, remembering, `openNow`).
- Cypress: `cypress/e2e/analyses.cy.ts` opens the Source analysis and AI draft sections before using what is inside them, in four places. No other spec needed changes, because every selector it uses still exists.

## Check results

- `npx eslint src`: 0 problems.
- `npx tsc -b`: no errors.
- `npx prettier --check src/editorial cypress/e2e/analyses.cy.ts`: clean.
- `npx vitest run src`:
  - Baseline before the change: 49 files, 737 tests.
  - After the change: 51 files, 765 tests, all passed.
- `npm run test:coverage`: 60 files, 991 tests passed. Lines are at 96.86% overall (statements 95.61%, branches 92.03%, functions 96.13%), above the 80% floor.
- `npx vite build`: built. `EditorialApp` is still its own chunk.
- Cypress and database tests: not run here. Cypress runs in CI on the pull request, and there is no database change.

## Deviations and why

1. **New file `ArchiveSection.tsx`.** The plan does not name it. Archive had to leave the Publishing panel to sit apart at the bottom (FR3.6), and its logic lived inside `PublishPanel`. The archive tests moved with it. The "already archived" message now has `archive-message` where it used to share `publish-message`.
2. **The list's own "New article" button is gone.** The top-bar link replaces it, with the same `data-testid="new-article"`.
3. **The state badge shows only the state.** "Published, with changes" and "Scheduled for {time}" became the labels "Unpublished changes" and "Publishes {time}", as in the mockup. The state filter still offers "Published, with changes". The test expectations were updated to the new words, and each check is still there.
4. **AI label in the list.** An unpublished AI draft shows "AI-utkast, ej granskat". An AI article that has been published or scheduled keeps "Skriven med hjälp av AI". Both use `article-row-ai`.
5. **Source analysis starts closed on every article.** The plan says the section starts closed. FR3.3 only requires that for AI or analysis-based articles.
6. **A section with a problem opens automatically (`openNow`).** This is not in the plan. A problem in the problem list must still lead to its field (FR7.1), and that field may be inside a closed section.
7. **The Party attitudes page has the shared layout but no search or filter.** There are eight fixed parties, so there is nothing to search.
8. **Menu names kept as they are:** "Analyser" and "Partier". The mockup says "Källanalyser". Renaming was not in the plan, and FR5.2 asks for the same name everywhere, which the current name already is.
9. **Save uses the secondary look inside Publishing.** Publish is the one primary action there, as in the mockup.
10. **Sticky from `lg` (1024 px) up.** The panel has a maximum height and scrolls on its own, so its lower buttons stay reachable on short screens.
11. **The plan file has no checkboxes.** Its steps are numbered with no boxes, so there was nothing to tick and the file was not changed.

## Not done

- No visual check in a real browser. The Cypress journeys, including the axe checks and the no-horizontal-scroll checks at 320, 834, 1280 and 1920 px, run in CI.
- The story status in `docs/` was not touched by this step.
