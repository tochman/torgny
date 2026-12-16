# Unit test instructions

## Framework

Vitest med Testing Library och jsdom, redan uppsatt i `vitest.config.ts` och `src/test/setup.ts`. Inget behöver installeras utöver `npm ci`.

## Run this work's tests

Från projektets rot. Före ändringarna:

```bash
npx vitest run src/hooks/useDocumentMeta.test.tsx src/pages/ArticlePage.test.tsx src/architecture.test.ts
```

Efter bygget, med de nya testfilerna:

```bash
npx vitest run src/preview/linkPreview.test.ts src/preview/edge.test.ts src/hooks/useDocumentMeta.test.tsx src/pages/ArticlePage.test.tsx src/architecture.test.ts
```

## What to test

Minimal strategi: ett test per krav och minst ett normalfall per ny del. Varje lager byggs först och testas sedan. Skyddet mot läckta utkast och trasig HTML (FR5) testas fullt ut.

| Krav | Testfil |
|---|---|
| FR1.1 alla uppgifter finns, FR1.3 varje uppgift en gång | `linkPreview.test.ts` |
| FR1.2 samma kanoniska adress med och utan parametrar | `linkPreview.test.ts` |
| FR2.1 rubrik, ingress, brödtext när ingress saknas | `linkPreview.test.ts` |
| FR2.2 etiketter på båda språken, ingen för redaktionellt | `linkPreview.test.ts`, `ArticlePage.test.tsx` |
| FR2.3 språk och å, ä, ö | `linkPreview.test.ts` |
| FR3.1 sidornas texter, FR3.2 skribentprofil | `linkPreview.test.ts` |
| FR4.1 bildadress, mått och alt-text, främmande bilder och `//` | `linkPreview.test.ts` |
| FR5.1 404 ger allmän förhandsvisning | `linkPreview.test.ts` |
| FR5.2 `"><script>` och `$&` i rubriken | `linkPreview.test.ts` |
| FR5.3, NFR1 fel, ogiltigt svar och för långsamt svar | `linkPreview.test.ts`, `edge.test.ts` |
| NFR2 säkerhetshuvuden | `edge.test.ts` |
| NFR3 annat än HTML lämnas orört, taggar tas bort vid sidbyte | `edge.test.ts`, `useDocumentMeta.test.tsx` |
| NFR5 loggrad utan innehåll | `linkPreview.test.ts` |

FR2.4 följer av att svaret inte cachas, vilket `edge.test.ts` kontrollerar. FR4.2 godkänns av produktägaren. NFR4 körs i `ci.yml` efter publicering.

## Coverage

Projektet kräver 80 % radtäckning i `src/`, satt i `vitest.config.ts`. Build and Test kontrollerar det på hela sviten. Gränsen får inte sänkas. Kommandona ovan mäter inte täckning.

## Stand-ins

- Funktionen får `fetch`, adress och nyckel som parametrar. Inget test anropar Supabase eller Netlify.
- `edge.test.ts` använder ett påhittat `context` vars `next()` ger en sida byggd av `index.html`.
- Sidtester ersätter `../resources/useArticle` med `vi.mock`, som i dag.

## Test data

Påhittade artiklar i API:ets format. Sponsrade artiklar och externa analyser finns inte bland exempelartiklarna och skapas i testerna.
