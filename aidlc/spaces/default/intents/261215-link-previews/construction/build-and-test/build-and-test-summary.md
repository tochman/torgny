# Build and test summary

Bygget fungerar och alla tester går igenom i CI, efter sammanslagningen med `main`. Två mål kan bara provas på den publicerade sajten och är därför inte bekräftade än.

## Test types

Enhetstester, webbläsartester med tillgänglighetskontroll, Lighthouse, databastester och ett prov i Netlifys lokala server. Teststrategin är Minimal, så det finns inga extra instruktionsfiler. Hela projektet ska ha minst 80 % radtäckning.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | requirements.md | Funktionen väntar högst 1,5 s på uppgifter | Avbryts efter 1,5 s, sidan skickas ändå | `linkPreview.test.ts` i Node | build-and-test | Met |
| NFR2 kod | requirements.md | Bara publik nyckel, bara Torgnys bilder, säkerhetshuvuden kvar | Så är det | `linkPreview.test.ts`, `edge.test.ts`, lokala servern (främmande bild gav 403) | build-and-test | Met |
| NFR2 i drift | requirements.md | Samma sak hos Netlify | Inte publicerat | Kontrollen efter publicering i `ci.yml` | deployment-execution | Unverified |
| NFR3 | requirements.md | `/redaktion` orörd, okänd artikel ger 200 och `id="root"` | Så är det | `edge.test.ts`, lokala servern | build-and-test | Met |
| NFR4 | requirements.md | Publiceringen kontrollerar titel, adress och bild | Kontrollen är byggd och provad lokalt, inte i drift | `ci.yml` | deployment-execution | Unverified |
| NFR5 | requirements.md | Orsak loggas, aldrig innehåll | Så är det | `linkPreview.test.ts` i Node | build-and-test | Met |
| Täckning | `vitest.config.ts` | Minst 80 % av raderna | 96,65 % | `vitest run --coverage`, hela projektet | build-and-test | Met |
| Sidhastighet | `lighthouserc.json` | Högst 2 500 ms och 0,1 | Inom gränserna på alla tre sidorna | Lighthouse i Chrome i CI, utan funktionen | build-and-test | Met |
| Befintliga tester | Testing Contract | Alla går igenom | 762 enhetstester, 109 Cypress-tester, 310 databastester och 7 integrationstester, alla godkända | CI-körning 49702631926 | build-and-test | Met |
| CI före merge | Testing Contract | Testerna körs i CI före merge | Planen har inget CI-steg. Projektets egen CI körs på varje pull request | - | - | N/A |

## Readiness

- **Bygge:** klart.
- **Tester:** klara. CI är grön på pull request 15.
- **Publicering:** klar att publicera. NFR2 i drift och NFR4 provas av publiceringen själv.

## Known points

- Sammanslagningen med pull request 14 ändrade en sak i koden: beskrivningen av en extern analys läses med samma tolk som på artikelsidan. Ett test är tillagt.
- Dokumentationen i `codekb` är den från `main`. Funktionen för förhandsvisningar är inte beskriven där än.
- En merge till `main` publicerar direkt till den riktiga sajten.
