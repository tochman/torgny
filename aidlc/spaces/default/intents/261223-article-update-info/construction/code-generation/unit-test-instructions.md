# Testinstruktioner: se uppdateringar och rättelser på en artikel (US-0108)

## Förberedelser

Vitest med Testing Library finns redan. På den här datorn behöver Vitest den zstd-ersättning som kommandona laddar. Databastesterna använder pgTAP och körs **bara i CI på en pull request**: det finns ingen Docker här. Cypress-scenarierna körs också i CI.

## Kommandon

Körs från projektets rot. De är oberoende av varandra och kan köras samtidigt.

- **Läsarens del och funktionen:**
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run supabase/functions/_shared/articleHandler.test.ts src/domain/article.test.ts src/components/ArticleView.test.tsx`
- **Redaktörsverktyget:**
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run src/editorial/ArticlePreview.test.tsx src/editorial/ArticleEditPage.test.tsx src/editorial/session.test.tsx src/resources/editorialResource.test.ts`
- **Typer:** `npm run typecheck`
- **Lint:** `npx eslint src cypress supabase/functions`

## Tester för varje krav (Minimal)

| Krav | Test |
|---|---|
| FR1.1 "Uppdaterad" med datum | `src/components/ArticleView.test.tsx`, pgTAP |
| FR1.2, FR1.3 varje publicerad ändring, även gamla | pgTAP |
| FR1.4 ändringar före det visade datumet räknas inte, och en oförändrad artikel har ingen uppgift | pgTAP, `src/components/ArticleView.test.tsx` |
| FR1.5 rättelse, sparning, språkkoppling och ny tid räknas inte | pgTAP |
| FR2.1, FR2.2 "Först publicerad", men inte samma dag | pgTAP, `src/components/ArticleView.test.tsx` |
| FR2.3 publiceringsdatumet är oförändrat | pgTAP |
| FR3.1, FR3.2 samma dag och olika dagar, räknat i svensk tid | `src/components/ArticleView.test.tsx` |
| FR3.3 "Rättad" är en länk, "Uppdaterad" är text | `src/components/ArticleView.test.tsx` |
| FR3.4 utan rättelse visas "Uppdaterad" | `src/components/ArticleView.test.tsx` |
| FR4.1 den andra språkversionen är oförändrad | pgTAP |
| FR4.2 båda språken | `src/components/ArticleView.test.tsx` |
| FR4.3 förhandsvisningen | `src/editorial/ArticlePreview.test.tsx`, `src/editorial/ArticleEditPage.test.tsx`, `src/resources/editorialResource.test.ts` |
| NFR1 bara tidpunkter, bara för publika artiklar | pgTAP som `anon` |
| NFR2 axe och fyra bredder | `cypress/e2e/article.cy.ts` (CI) |
| NFR3 svar utan de nya fälten fungerar | `src/domain/article.test.ts` |

## Expected coverage targets

Inget extra krav för det här arbetet. Projektets golv på 80 % av raderna kontrolleras av Build and Test på hela testsviten.

## Mocks and test data

- Bygg data med fabrikerna i `src/test/factories.ts` och `src/test/editorialFactories.ts`.
- Mocka `../resources/editorialResource` med `vi.hoisted`, som testerna intill gör.
- pgTAP: en transaktion som rullas tillbaka, med id:n som inte används i de andra filerna. `now()` står stilla, så tider flyttas bakåt med `update` som ägare.
