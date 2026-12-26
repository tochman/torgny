# Testinstruktioner: spara en artikel (US-0106)

## Förberedelser

Vitest med Testing Library finns redan. På den här datorn behöver Vitest den zstd-ersättning som kommandona laddar. Webbläsarscenariot körs i nästa steg och i CI. Inga databastester behövs, eftersom databasen inte ändras.

## Kommandon

Körs från projektets rot. De är oberoende av varandra och kan köras samtidigt.

- **Funktionen och hämtningen:**
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run supabase/functions/_shared/articleHandler.test.ts src/domain/article.test.ts src/resources/articleResource.test.ts`
- **Webbläsarens del:**
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run src/lib/readingList.test.ts src/components/SaveArticle.test.tsx src/pages/ReadingListPage.test.tsx src/pages/ArticlePage.test.tsx src/app/App.test.tsx src/i18n/language.test.tsx src/architecture.test.ts`
- **Typer:** `npm run typecheck`
- **Lint:** `npx eslint src cypress supabase/functions`

## Tester för varje krav (Minimal)

| Krav | Test |
|---|---|
| FR1.1–FR1.3 spara, visa som sparad, ta bort, länk till listan | `src/components/SaveArticle.test.tsx` |
| FR1.4 webbläsaren nekar lagring | `src/lib/readingList.test.ts`, `src/components/SaveArticle.test.tsx` |
| FR2.1 menyn och sidfoten | `src/app/App.test.tsx` |
| FR2.2–FR2.5 ordning, ta bort, upplysning, tom lista | `src/pages/ReadingListPage.test.tsx` |
| FR2.6, NFR6 fel tar inte bort något och visar inget som otillgängligt | `src/pages/ReadingListPage.test.tsx`, `src/resources/articleResource.test.ts` |
| FR3.1, FR3.3 två versioner är en post | `src/lib/readingList.test.ts`, `src/components/SaveArticle.test.tsx` |
| FR3.2, FR3.4 rätt språkversion | `supabase/functions/_shared/articleHandler.test.ts` |
| FR4.1, FR4.3, FR4.4 otillgänglig post | `src/pages/ReadingListPage.test.tsx` |
| FR4.2, NFR2 samma svar för allt som inte är publikt, och kontroll av indata | `supabase/functions/_shared/articleHandler.test.ts` |
| NFR1 adresserna loggas inte | `src/resources/articleResource.test.ts` |
| NFR2 trasigt innehåll i lagringen | `src/lib/readingList.test.ts` |
| NFR3 fokus och meddelande, axe och bredder | `src/pages/ReadingListPage.test.tsx`, `cypress/e2e/reading-list.cy.ts` |
| NFR4, NFR5 båda språken, noindex | `src/pages/ReadingListPage.test.tsx` |

## Expected coverage targets

Inget extra krav för det här arbetet. Projektets golv på 80 % av raderna kontrolleras av Build and Test på hela testsviten.

## Mocks and test data

- Bygg data med fabrikerna i `src/test/factories.ts`.
- Mocka `../resources/useArticle` eller `../resources/articleResource` med `vi.hoisted`, som testerna intill gör.
- Töm `localStorage` mellan testerna. Neka lagring genom att låta `Storage.prototype.setItem` kasta ett fel.
