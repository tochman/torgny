# Testinstruktioner: koppla ihop översatta versioner (US-0103)

## Förberedelser

Vitest med Testing Library finns redan. På den här datorn behöver Vitest den zstd-ersättning som kommandona laddar. Databastesterna använder pgTAP och körs **bara i CI på en pull request**: det finns ingen Docker här. Cypress-scenarierna körs också i CI.

## Kommandon

Körs från projektets rot. De är oberoende av varandra och kan köras samtidigt.

- **Läsarens del och funktionen:**
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run supabase/functions/_shared/articleHandler.test.ts src/domain/article.test.ts src/components/ArticleView.test.tsx src/components/components.test.tsx src/pages/ArticlePage.test.tsx src/hooks/useDocumentMeta.test.tsx src/preview/linkPreview.test.ts`
- **Redaktörsverktyget** (`TranslationLink.test.tsx` skapas i steg 9):
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run src/editorial/TranslationLink.test.tsx src/editorial/ArticleEditPage.test.tsx src/resources/editorialResource.test.ts`
- **Typer:** `npm run typecheck`
- **Lint:** `npx eslint src cypress supabase/functions`

## Tester för varje krav (Minimal)

| Krav | Test |
|---|---|
| FR1.1, FR1.5 koppla, gäller direkt | `supabase/tests/article_translations.test.sql`, `src/editorial/TranslationLink.test.tsx` |
| FR1.2 samma språk, arkiverad, extern analys och redan kopplad nekas, även när bara den publika raden har fel språk | `supabase/tests/article_translations.test.sql` |
| FR1.3 båda sidorna visar roll och den andra artikeln | `src/editorial/TranslationLink.test.tsx`, pgTAP |
| FR1.4 ta bort från båda håll, nekas för en arkiverad artikel | pgTAP, `src/editorial/TranslationLink.test.tsx` |
| FR1.6 språket kan inte bytas | pgTAP, `src/editorial/ArticleEditPage.test.tsx` |
| FR2.1, FR2.2 märkning med vem och när | pgTAP, `src/editorial/TranslationLink.test.tsx` |
| FR2.3 varning när originalet eller översättningen ändras, och att den försvinner när märkningen sätts på nytt | pgTAP, `src/editorial/TranslationLink.test.tsx` |
| FR3.1, FR3.2 länk åt båda håll, översättningens märkning | `articleHandler.test.ts`, `ArticleView.test.tsx` |
| FR3.3 utkast, schemalagd och avpublicerad version avslöjas inte | pgTAP som `anon`, `articleHandler.test.ts` |
| FR3.4 ingen automatisk omdirigering | `src/pages/ArticlePage.test.tsx` |
| FR3.5 inte bland lästipsen | `articleHandler.test.ts` |
| FR3.6 `hreflang` i sidan och i förhandsvisningen, borta på nästa sida | `useDocumentMeta.test.tsx`, `linkPreview.test.ts` |
| FR4.1, FR4.3, FR4.4 en träff, språkfilter, antal och sidindelning | pgTAP |
| FR4.2 länk i träffen | `articleHandler.test.ts`, `components.test.tsx` |
| FR5.1 kopplingen står kvar efter sparande, publicering, avpublicering, arkivering och återställning | pgTAP |
| FR5.2 permanent radering av original och av översättning | pgTAP |
| NFR1 bara redaktörer, `anon` nekas | pgTAP |
| NFR2, NFR3 axe, fyra bredder, båda språken | `cypress/e2e/editor.cy.ts`, `article.cy.ts`, `search.cy.ts` (CI) |
| NFR4 svar utan de nya fälten fungerar | `src/domain/article.test.ts` |

## Expected coverage targets

Inget extra krav för det här arbetet. Projektets golv på 80 % av raderna kontrolleras av Build and Test på hela testsviten.

## Mocks and test data

- Mocka `../resources/editorialResource` med `vi.hoisted`, som testerna intill gör. Rendera med `renderAsEditor`.
- Bygg data med fabrikerna i `src/test/editorialFactories.ts` och `src/test/factories.ts`.
- pgTAP: en transaktion som rullas tillbaka, med samma `pg_temp`-hjälpare som `supabase/tests/article_archive.test.sql`.
- Cypress: lägg de nya funktionerna i `cypress/support/editorialStub.ts` och kopplingen i `cypress/support/inMemoryRepository.ts`.
