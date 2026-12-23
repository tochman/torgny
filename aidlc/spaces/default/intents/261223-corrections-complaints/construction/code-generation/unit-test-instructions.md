# Testinstruktioner: hantera rättelser och klagomål (US-0607)

## Förberedelser

Vitest med Testing Library finns redan. På den här datorn behöver Vitest den zstd-ersättning som kommandona laddar. Databastesterna använder pgTAP och körs **bara i CI på en pull request**: det finns ingen Docker här. Cypress-scenarierna körs också i CI.

## Kommandon

Körs från projektets rot. De är oberoende av varandra och kan köras samtidigt.

- **Läsarens del och funktionen** (`ReportError.test.tsx` skapas i steg 7):
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run supabase/functions/_shared/articleHandler.test.ts src/domain/article.test.ts src/components/ArticleView.test.tsx src/components/ReportError.test.tsx src/pages/ArticlePage.test.tsx`
- **Redaktörsverktyget** (`CorrectionsSection.test.tsx` och `ReportsPage.test.tsx` skapas i steg 9):
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run src/editorial/CorrectionsSection.test.tsx src/editorial/ReportsPage.test.tsx src/editorial/ArticlePreview.test.tsx src/editorial/ArticleEditPage.test.tsx src/resources/editorialResource.test.ts`
- **Typer:** `npm run typecheck`
- **Lint:** `npx eslint src cypress supabase/functions`

## Tester för varje krav (Minimal)

| Krav | Test |
|---|---|
| FR1.1–FR1.3 länken med rubrik och adress rätt kodade, även med `&` och å, ä, ö, adressen som text, båda språken | `src/components/ReportError.test.tsx`, `src/pages/ArticlePage.test.tsx` |
| FR1.4 Om-sidans kontakttext är oförändrad | befintliga `src/pages/AboutPage.test.tsx` |
| FR2.1 för in en anmälan, tom text och framtida dag nekas | pgTAP, `src/editorial/CorrectionsSection.test.tsx` |
| FR2.2 avsluta med utfall, utan motivering nekas | pgTAP, `src/editorial/CorrectionsSection.test.tsx` |
| FR2.3 vem och när | pgTAP |
| FR2.4 öppna igen, tidigare utfall finns kvar, dubbelt avslut nekas | pgTAP, `src/editorial/CorrectionsSection.test.tsx` |
| FR2.5 uppmaningen vid fälten | `src/editorial/CorrectionsSection.test.tsx` |
| FR2.6 läsaren ser inga anmälningar | pgTAP som `anon` |
| FR3.1, FR3.2 båda fälten krävs, riktlinjen syns | pgTAP, `src/editorial/CorrectionsSection.test.tsx` |
| FR3.3 bekräftelse, varning om ändringar som inte är publicerade | `src/editorial/CorrectionsSection.test.tsx` |
| FR3.4 påminnelse om kopplad språkversion | `src/editorial/CorrectionsSection.test.tsx` |
| FR3.5 ta bort med motivering, kan inte göras två gånger, finns kvar i verktyget | pgTAP, `src/editorial/CorrectionsSection.test.tsx` |
| FR3.6 koppling till en anmälan, en annan artikels anmälan nekas | pgTAP |
| FR4.1, FR4.2 raden vid datumet och rättelserna, nyast först | `src/components/ArticleView.test.tsx`, `articleHandler.test.ts` |
| FR4.3 publiceringsdatumet är oförändrat | pgTAP |
| FR4.4 den andra språkversionen visar ingen rättelse | pgTAP |
| FR4.5 dold när artikeln är avpublicerad eller schemalagd, tillbaka när den publiceras igen | pgTAP som `anon` |
| FR4.6 förhandsvisningen | `src/editorial/ArticlePreview.test.tsx` |
| FR5.1, FR5.2 sektionen och listan, bara öppna | `src/editorial/CorrectionsSection.test.tsx`, `src/editorial/ReportsPage.test.tsx` |
| FR5.3 kvar efter permanent radering, med rubrik och adress | pgTAP, `src/editorial/ReportsPage.test.tsx` |
| FR5.4 arkiverad: avsluta går, publicera en rättelse nekas | pgTAP |
| NFR1 inget fält för namn eller kontaktuppgifter | `src/editorial/CorrectionsSection.test.tsx` |
| NFR2 bara redaktörer, `anon` nekas | pgTAP (`article_corrections.test.sql` och `editor_tool.test.sql`) |
| NFR3 axe, fyra bredder | `cypress/e2e/editor.cy.ts`, `cypress/e2e/article.cy.ts` (CI) |
| NFR4 svar utan `corrections` fungerar | `src/domain/article.test.ts` |
| NFR5 det skrivna finns kvar efter ett fel | `src/editorial/CorrectionsSection.test.tsx` |

## Expected coverage targets

Inget extra krav för det här arbetet. Projektets golv på 80 % av raderna kontrolleras av Build and Test på hela testsviten.

## Mocks and test data

- Mocka `../resources/editorialResource` med `vi.hoisted`, som testerna intill gör. Rendera med `renderAsEditor`.
- Bygg data med fabrikerna i `src/test/editorialFactories.ts` och `src/test/factories.ts`.
- pgTAP: en transaktion som rullas tillbaka, med samma `pg_temp`-hjälpare som `supabase/tests/article_archive.test.sql`, och id:n som inte används i de andra filerna.
- Cypress: lägg de nya funktionerna i `cypress/support/editorialStub.ts` och rättelserna i `cypress/support/inMemoryRepository.ts`.
