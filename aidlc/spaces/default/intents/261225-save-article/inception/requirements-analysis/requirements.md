# Krav: spara en artikel (US-0106)

## Intent analysis

Läsaren ska kunna spara en artikel och hitta tillbaka till den senare, i en egen läslista.

Berättelsen utgår från en läsare med konto. Läsarkonton finns inte, och produktägaren har valt att börja med en lista på läsarens enhet (Q1). Den flyttas till kontot när US-0401 är klar. Kriteriet att listan nås från läsarens konto uppfylls därför inte av det här arbetet.

Källor: begäran, US-0106 i `docs/epics/EPIC-01-editorial-publishing.md`, svaren Q1 och Q2 i `requirements-analysis-questions.md` och kodgenomgången (`developer-scan.md`, `business-overview.md`, `architecture.md`, `code-structure.md`).

**Läslistan** är i kraven de artiklar som är sparade i den webbläsare läsaren använder. **Publik** är en artikel som läsarna kan öppna just nu.

## Functional requirements

### FR1: Läsaren sparar och tar bort en artikel

- **FR1.1** Varje artikelsida har en knapp som sparar artikeln i läslistan. (US-0106)
- **FR1.2** Knappen visar om artikeln är sparad, också när läsaren kommer tillbaka. Ett tryck till tar bort den ur listan. (US-0106)
- **FR1.3** När artikeln är sparad finns en länk till läslistan vid knappen. (US-0106, "return to it later")
- **FR1.4** Kan webbläsaren inte spara får läsaren veta det, och knappen visar inte artikeln som sparad. (kodgenomgången)

### FR2: Läsaren hittar tillbaka till det sparade

- **FR2.1** Läslistan har en egen sida, som nås från menyn och sidfoten på alla sidor. (US-0106, Q1)
- **FR2.2** Sidan visar allt som är sparat, det senast sparade först, med samma slags kort som i övriga listor. (US-0106)
- **FR2.3** Varje artikel i listan kan tas bort därifrån. (US-0106)
- **FR2.4** Sidan säger att listan bara finns i den här webbläsaren och kan försvinna. (Q1)
- **FR2.5** En tom lista förklarar hur man sparar en artikel. (kodgenomgången, samma mönster som andra listor)
- **FR2.6** Kan artiklarna inte hämtas visas ett fel med en knapp för att försöka igen. Inget tas bort ur listan, och ingen artikel visas som otillgänglig. (kodgenomgången)

### FR3: Två språkversioner är en sparad artikel

- **FR3.1** Två kopplade språkversioner är en post i listan, oavsett vilken av dem läsaren sparade och även om båda sparades innan de kopplades ihop. (US-0106)
- **FR3.2** Posten visar och öppnar versionen på sajtens språk när den är publik, annars den andra. (US-0106, US-0104)
- **FR3.3** Knappen visar "sparad" på båda språkversionerna. Tas artikeln bort på den ena är den borta för båda. (följer av FR3.1)
- **FR3.4** Är den ena versionen inte längre publik öppnar posten den andra. (US-0106: "appropriate available language version")

### FR4: En artikel som inte längre är publik

- **FR4.1** När ingen version är publik visar posten rubriken från när artikeln senast var tillgänglig för läsaren, utan länk och bild, med en text om att artikeln inte är tillgänglig just nu. (Q2)
- **FR4.2** Texten är densamma vare sig artikeln är avpublicerad, arkiverad eller raderad för gott. (Q2)
- **FR4.3** Läsaren kan ta bort posten. Den tas inte bort av sig själv. (US-0106)
- **FR4.4** Publiceras artikeln igen blir posten ett vanligt kort igen. (kodgenomgången)

### FR5: Dokumentation

- **FR5.1** I `docs/` noteras besluten, och de kriterier som är uppfyllda bockas av. US-0106 står kvar som 🚧 In progress efter driftsättningen, med vad som är live och att kontot återstår, på samma sätt som US-0401. (projektregel, Q1)

## Acceptance scenarios

**Spara och hitta tillbaka.** Givet en publik artikel, när läsaren sparar den, stänger fliken och senare öppnar läslistan, då ligger artikeln överst och öppnas därifrån.

**Ta bort.** Givet en sparad artikel, när läsaren tar bort den på artikelsidan eller i listan, då är den borta på båda ställena.

**Två språk.** Givet att läsaren har sparat den svenska versionen av en artikel som också finns på engelska, när sajten byts till engelska, då visar listan en post och den öppnar den engelska versionen.

**Avpublicerad.** Givet en sparad artikel som finns på ett språk, när redaktören avpublicerar den, då visar listan rubriken och att den inte är tillgänglig, utan länk, och läsaren kan ta bort den.

**Fel vid hämtning.** Givet tre sparade artiklar, när de inte kan hämtas, då visas ett fel med en knapp för att försöka igen, och alla tre är kvar när det lyckas.

**Webbläsaren nekar lagring.** Givet en webbläsare som inte tillåter lagring, när läsaren trycker på knappen, då står det att artikeln inte kunde sparas, och resten av sidan fungerar.

## Non-functional requirements

- **NFR1 Integritet:** Torgny lagrar inte vad någon har sparat. När listan öppnas skickas artiklarnas adresser till Torgnys server för att hämta korten, men funktionen sparar och loggar dem inte, och inget som pekar ut läsaren skickas med. Supabase egen logg över databasanrop kan innehålla adresserna, på samma sätt som när en artikel öppnas. Det godkändes av produktägaren 2026-12-26, vid granskningen av koden.
- **NFR2 Säkerhet:** svaret innehåller bara publika artiklar. En okänd, avpublicerad, arkiverad och raderad artikel ger samma svar. Indata kontrolleras och antalet per anrop är begränsat. Trasigt innehåll i webbläsarens lagring stoppar inte sidan.
- **NFR3 Tillgänglighet:** knapparna fungerar med tangentbord, är minst 44 px höga, säger vilken artikel de gäller och meddelar när läget ändras. Fokus hamnar på en rimlig plats när en post tas bort. Den automatiska kontrollen (axe) ger inga allvarliga fel.
- **NFR4 Språk:** alla nya texter finns på svenska och engelska.
- **NFR5 Sökmotorer:** läslistans sida indexeras inte.
- **NFR6 Driftsättning:** med en ny sajt mot den gamla funktionen visar läslistan felet i FR2.6. Övriga sidor påverkas inte.

## Constraints

- Ingen ändring görs i databasen, i inloggningen eller i spärren mot öppen registrering.
- Publika sidor får bara använda den lilla Supabase-klienten och aldrig verktygets kod (`src/architecture.test.ts`).
- Ordet "konto" får inte stå på startsidan, i sidhuvudet, menyn eller sidfoten (`App.test.tsx`).
- Ett kort är i sin helhet en länk, så knappen för att ta bort står bredvid kortet.
- Språkvalet är i dag det enda sajten sparar hos läsaren. Testet och kommentaren som säger det ändras.
- De nya texterna till läsaren behöver produktägarens godkännande. Det sker i granskningen av koden.

## Assumptions

- Knappen finns bara på artikelsidan i den här leveransen, inte på kort i listor. Berättelsen kräver inget annat.
- Listan har ingen övre gräns för läsaren. Stora listor hämtas i flera anrop.
- Tar redaktören bort kopplingen mellan två språkversioner är posten kvar som en post och öppnar den version som sparades, så länge den är publik.
- Lagringen görs på läsarens egen begäran, och sidan säger att den sker. En samtyckesruta behövs därför inte. Det är en bedömning, inte ett juridiskt utlåtande.

## Out of scope

- Läsarkonton, inloggning och en lista som följer med mellan enheter (US-0401).
- Att flytta en sparad lista till ett konto.
- Mappar, sortering, anteckningar, läst eller oläst, påminnelser och läsning utan nät.
- En sparad artikel för redaktörer i verktyget.

## Open questions

Inga för den här leveransen. Frågorna om inloggning, mejl, personuppgifter och Fulcrum tas i US-0401 (`developer-scan.md`).
