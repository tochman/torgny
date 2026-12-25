# Testresultat: se uppdateringar och rättelser på en artikel (US-0108)

Kört 2026-12-25 på den här datorn (macOS) och i CI på pull request #38 (körning 51764055250, commit b334c4c). Alla kontroller i CI är gröna.

## Bygge

| Kommando | Utgångskod | Resultat |
|---|---|---|
| `npm run lint` | 0 | inga anmärkningar |
| `npm run typecheck` | 0 | inga fel |
| `npm run build` med platshållarna | 0 | byggt |

## CI-körning 51764055250

| Kontroll | Resultat |
|---|---|
| Lint, typer, enhetstester och bygge | grönt |
| Cypress på Linux | 163 av 163 gröna |
| pgTAP | 586 tester i 17 filer gröna, även `article_dates.test.sql`; migrationen är körd |
| `npm run test:integration` mot en riktig databas | grönt |
| Lighthouse | grönt |
| Driftsättning | hoppades över: bara en push till `main` driftsätter |

## Tester på den här datorn

| Kontroll | Kördes i | Resultat |
|---|---|---|
| `npm run test:coverage`, hela sviten | jsdom och Node | 1 211 av 1 211 gröna, utgångskod 0 |
| Cypress, alla tio filer i tre samtidiga delar | Electron, en riktig webbläsarmotor | 161 av 163 gröna |
| Databastesterna | inte körda här | gröna i CI |

Täckning: rader 96,21 %, satser 94,89 %, grenar 91,31 %, funktioner 95,21 %.

Testfilerna i `unit-test-instructions.md` kördes också för sig: 193 och 134 tester, alla gröna.

## Fel

- **Åtgärdat i testet:** den första CI-körningen (51763122793) föll på ett av de 15 nya databastesterna. Testet ändrade tiden och publicerade texten på samma artikel i en enda SQL-fråga, så det andra steget utgick från en gammal revision och nekades som en konflikt. Testet är uppdelat i två, nu 16 tester. Migrationen och funktionen ändrades inte.
- **Kvarstår, bara på den här datorn:** två äldre tangentbordstester, i `editor.cy.ts` (rad 122) och `attitudes.cy.ts` (rad 64). De har fallit här för tidigare arbeten också. Båda är gröna i CI.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | befintliga tester förblir gröna | Vitest, Cypress och pgTAP är gröna | CI-körning 51764055250 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | ett grönt test per krav | alla tester för det här arbetet är gröna | CI-körning 51764055250 | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | minst 80 % av raderna | 96,21 % | `npm run test:coverage`, utgångskod 0 | build-and-test | Met |
| NFR1 | requirements.md | bara tidpunkter, bara för publika artiklar | uppfyllt | pgTAP i CI-körning 51764055250 | build-and-test | Met |
| NFR2 | requirements.md | axe utan allvarliga fel, fyra bredder, båda språken | uppfyllt; ingen provning med en verklig skärmläsare | Cypress i Electron, CI-körning 51764055250 | build-and-test | Met |
| NFR3 | requirements.md | nya och gamla delar fungerar ihop | svar utan de nya fälten fungerar; den gamla sajten är inte körd mot den nya funktionen | `article.test.ts` i Node | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | ställs inte för express | planen kör ingen CI Pipeline | aidlc-state.md | N/A | N/A |
