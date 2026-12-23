# Testresultat: hantera rättelser och klagomål (US-0607)

Kört 2026-12-23 på den här datorn (macOS) och i CI på pull request #37 (körning 51346086792, commit b7dbf3a). Alla kontroller i CI är gröna.

## Bygge

| Kommando | Utgångskod | Resultat |
|---|---|---|
| `npm run lint` | 0 | inga anmärkningar |
| `npm run typecheck` | 0 | inga fel |
| `npm run build` med platshållarna | 0 | byggt |

## CI-körning 51346086792

| Kontroll | Resultat |
|---|---|
| Lint, typer, enhetstester och bygge | grönt |
| Cypress på Linux | 159 av 159 gröna |
| pgTAP | 570 tester i 16 filer gröna, även `article_corrections.test.sql`; migrationen är körd |
| `npm run test:integration` mot en riktig databas | grönt |
| Lighthouse | grönt |
| Driftsättning | hoppades över: bara en push till `main` driftsätter |

## Tester på den här datorn

| Kontroll | Kördes i | Resultat |
|---|---|---|
| `npm run test:coverage`, hela sviten | jsdom och Node | 1 196 av 1 196 gröna, utgångskod 0 |
| Cypress, alla tio filer i tre samtidiga delar | Electron, en riktig webbläsarmotor | 156 av 159 gröna |
| Databastesterna | inte körda här | gröna i CI |

Täckning: rader 96,19 %, satser 94,84 %, grenar 91,24 %, funktioner 95,2 %.

Testfilerna i `unit-test-instructions.md` ingår i hela sviten.

## Fel

- **Kvarstår, bara på den här datorn:** två äldre tangentbordstester, i `editor.cy.ts` (rad 122) och `attitudes.cy.ts` (rad 64). Samma två filer har fallit här för tidigare arbeten. Båda är gröna i CI.
- **Bara när mycket kördes samtidigt:** ett tidstest i `versions.test.ts` och ett test i `analyses.cy.ts` (rad 41) föll en gång var. Båda gick igenom när de kördes ensamma, och i CI.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | befintliga tester förblir gröna | Vitest, Cypress och pgTAP är gröna | CI-körning 51346086792 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | ett grönt test per krav | alla tester för det här arbetet är gröna | CI-körning 51346086792 | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | minst 80 % av raderna | 96,19 % | `npm run test:coverage`, utgångskod 0 | build-and-test | Met |
| NFR1 | requirements.md | inga uppgifter om den som anmäler, inget fält för dem | uppfyllt | `CorrectionsSection.test.tsx` i jsdom, genomläsning av migrationen | build-and-test | Met |
| NFR2 | requirements.md | bara redaktörer läser anmälningar, besökare bara publicerade rättelser | uppfyllt | pgTAP i CI-körning 51346086792 | build-and-test | Met |
| NFR3 | requirements.md | tangentbord och skärmläsare, axe utan allvarliga fel | axe utan fel; ingen provning med en verklig skärmläsare | Cypress i Electron, CI-körning 51346086792 | build-and-test | Met |
| NFR4 | requirements.md | ny sajt mot gammal funktion, och tvärtom, visar artiklar som i dag | svar utan `corrections` fungerar; den gamla sajten är inte körd mot den nya funktionen | `article.test.ts` i Node | build-and-test | Met |
| NFR5 | requirements.md | det skrivna finns kvar efter ett fel | uppfyllt | `CorrectionsSection.test.tsx` i jsdom | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | ställs inte för express | planen kör ingen CI Pipeline | aidlc-state.md | N/A | N/A |
