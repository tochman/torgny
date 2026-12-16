# Build and test summary

Bygget fungerar och alla enhetstester går igenom. Ett webbläsartest faller på Mac men går igenom i CI på `main`. Ändringarna behöver köras i CI innan testläget är helt klart.

## Test types

Enhetstester, webbläsartester med tillgänglighetskontroll, Lighthouse och ett prov i Netlifys lokala server. Teststrategin är Minimal, så det finns inga extra instruktionsfiler. Hela projektet ska ha minst 80 % radtäckning.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | requirements.md | Funktionen väntar högst 1,5 s på uppgifter | Avbryts efter 1,5 s, sidan skickas ändå | `linkPreview.test.ts` i Node | build-and-test | Met |
| NFR2 kod | requirements.md | Bara publik nyckel, bara Torgnys bilder, säkerhetshuvuden kvar | Så är det | `linkPreview.test.ts`, `edge.test.ts`, lokala servern (främmande bild gav 403) | build-and-test | Met |
| NFR2 i drift | requirements.md | Samma sak hos Netlify | Inte publicerat | Kontrollen efter publicering i `ci.yml` | deployment-execution | Unverified |
| NFR3 | requirements.md | `/redaktion` orörd, okänd artikel ger 200 och `id="root"` | Så är det | `edge.test.ts`, lokala servern | build-and-test | Met |
| NFR4 | requirements.md | Publiceringen kontrollerar titel, adress och bild | Kontrollen är byggd och provad lokalt, inte i drift | `ci.yml` | deployment-execution | Unverified |
| NFR5 | requirements.md | Orsak loggas, aldrig innehåll | Så är det | `linkPreview.test.ts` i Node | build-and-test | Met |
| Täckning | `vitest.config.ts` | Minst 80 % av raderna | 96,51 % | `npm run test:coverage` | build-and-test | Met |
| Sidhastighet | `lighthouserc.json` | Högst 2 500 ms och 0,1 | Högst 2 473 ms och 0,001 (median) | Lighthouse i Chrome, utan funktionen | build-and-test | Met |
| Befintliga tester | Testing Contract | Alla går igenom | 696 av 696 enhetstester, 101 av 102 Cypress-tester på Mac | `test-results.md` | build-and-test | Unverified |
| CI före merge | Testing Contract | Testerna körs i CI före merge | Planen har inget CI-steg. Projektets egen CI körs på varje pull request | - | - | N/A |

## Readiness

- **Bygge:** klart.
- **Tester:** klara när CI har kört ändringarna.
- **Publicering:** inte förrän CI är grön.

## Known points

- `main` på GitHub ligger 21 commits före den här datorn.
- Pull request 14, "Review and publish external analyses, with their sources", ändrar också `ArticlePage.tsx`, `article.ts` och `dictionaries.ts`. Den som mergas sist behöver anpassas. Den flyttar även de två filerna vars namn krockar på Mac.
- En merge till `main` publicerar direkt till den riktiga sajten.
