# Krav: länkförhandsvisningar

Källor: `[desc]` är beställningen, `[Qn]` är ett svar i `requirements-analysis-questions.md`, `[US-0111 ACn]` är ett acceptanskriterium i `docs/epics/EPIC-01-editorial-publishing.md` (numrerat i den ordning det står), `[US-0111 beslut]` är ett fattat beslut i samma fil och `[scan]` är `../reverse-engineering/developer-scan.md`.

## Intent analysis

Den som delar en Torgny-länk ska kunna visa vad den handlar om innan någon öppnar den. I dag ser varje länk likadan ut på Facebook och andra plattformar: titeln "Torgny", en allmän beskrivning och ingen bild. Orsaken är att sidans uppgifter läggs in med JavaScript i läsarens webbläsare, och det kör plattformarna inte. [desc; scan]

Efter det här arbetet finns uppgifterna i det första svaret från servern.

## Functional requirements

### FR1 Uppgifter i det första svaret [US-0111 AC7, AC9]

- **FR1.1** Det första HTML-svaret för varje publik sida innehåller titel, beskrivning, bild, kanonisk adress, språk, innehållstyp och avsändaren "Torgny", läsbart utan JavaScript. Innehållstypen är artikel för artiklar, profil för skribentprofiler och webbplats för övriga sidor.
- **FR1.2** Den kanoniska adressen är fullständig och innehåller inga parametrar eller ankare. Samma artikel delad med `?utm_source=x` och utan ger samma kanoniska adress.
- **FR1.3** Varje uppgift står en gång i HTML-svaret. Uppgifter med samma namn i `index.html` ersätts.

### FR2 Artiklar [US-0111 AC1, AC2, AC4, AC10]

- **FR2.1** En publicerad artikel visar sin rubrik som titel, sin ingress som beskrivning och sin artikelbild. Saknas ingress används början av brödtexten utan formatering, som på artikelsidan i dag. Beskrivningen är högst 160 tecken.
- **FR2.2** Titeln börjar med en etikett när artikeln är sponsrad, en extern analys eller skriven av en skribent, till exempel "Sponsrat: Rubriken". Orden är samma som på sajten och på artikelns språk: Sponsrat / Sponsored, Extern analys / External analysis, Skribent / Contributor. Redaktionella artiklar har ingen etikett. Etiketten står först, eftersom plattformar kortar långa titlar i slutet. [US-0111 beslut]
- **FR2.3** Förhandsvisningen är på artikelns språk, och å, ä och ö visas rätt.
- **FR2.4** När en ändrad artikel har publicerats visar ett nytt svar från servern den nya versionen inom 5 minuter, utan nytt bygge.

### FR3 Övriga sidor [US-0111 AC5]

- **FR3.1** Startsidan, sektionerna, skribentlistan, sökningen och Om-sidan har egen titel och beskrivning, samma texter som sidan själv använder. De är på svenska, eftersom servern inte kan veta vilket språk läsaren valt. [scan]
- **FR3.2** En skribentprofil visar skribentens namn som titel, början av presentationen som beskrivning (högst 160 tecken) och porträttet som bild, på profilens språk.

### FR4 Bilder [Q1; US-0111 AC6, AC8]

- **FR4.1** Artikelbilder och porträtt skickas som JPEG i 1200 x 630 med fullständig adress, angivna mått och alt-text när en sådan finns. Bilden görs om när den hämtas. Ingen text, logotyp eller effekt läggs till.
- **FR4.2** En sida utan egen bild använder en gemensam Torgny-bild i 1200 x 630: den vita ordbilden på mörk bakgrund med sparsam signalorange (`#FF8200`), enligt `docs/design/visual-identity.md`. Produktägaren godkänner bilden innan den publiceras. [US-0111 beslut]

### FR5 Skydd och fel [US-0111 AC11]

- **FR5.1** Utkast, schemalagda, avpublicerade och okända artiklar ger samma allmänna Torgny-förhandsvisning, utan någon uppgift från artikeln.
- **FR5.2** Text från artiklar och profiler kan inte bryta eller lägga till något i sidans HTML. En rubrik som `"><script>` visas som text.
- **FR5.3** Om uppgifterna inte kan hämtas, är felaktiga eller dröjer, får läsaren ändå sidan med status 200. Förhandsvisningen faller då tillbaka till den allmänna titeln, beskrivningen och bilden.

## Non-functional requirements

- **NFR1 Tid** Servern väntar högst 1,5 sekunder på artikelns uppgifter och skickar därefter sidan med de allmänna uppgifterna.
- **NFR2 Säkerhet** Servern läser innehåll med samma publika behörighet som en läsare. Inga hemligheter läggs i koden. Bildtjänsten tar bara emot bilder från Torgnys egen sajt och Torgnys bildlagring. Befintliga säkerhetshuvuden finns kvar på alla sidor.
- **NFR3 Befintlig funktion** Sidorna fungerar som förut för läsare. Redaktionsverktyget under `/redaktion` påverkas inte. Övervakningen och kontrollen efter publicering fortsätter att gå igenom, även för artiklar som inte finns. [scan]
- **NFR4 Kontroll efter publicering** Den automatiska kontrollen efter en publicering bekräftar att startsidan har en titel, bild och adress för förhandsvisning i det första svaret, och att den gemensamma bilden går att hämta som bild. Misslyckas den, blir publiceringen röd. [Q2]
- **NFR5 Spårbara fel** När servern faller tillbaka på grund av ett fel skrivs en loggrad med orsaken, utan innehåll från artikeln.

## Constraints

- Sajten ligger hos Netlify, och innehållet läses genom det befintliga artikel-API:et i Supabase.
- Att publicera en artikel startar inget bygge. [scan]
- Det första provet sker i produktion. Det ska därför gå att gå tillbaka till föregående version av sajten utan ändringar i databasen. [Q2]

## Assumptions

- Den kanoniska adressen följer den adress sajten svarar på. I dag är det `https://torgny.netlify.app`. Ett domänbyte kräver då ingen kodändring.
- Netlifys bildtjänst och kod hos Netlify ingår i kontots nuvarande plan. Det kontrolleras vid bygget och den första publiceringen.
- Stående bilder beskärs mot mitten. Ett motiv högt upp i bilden kan hamna delvis utanför.

## Out of scope

- Delningsknappar och delningsflödet för skribenter (US-0206).
- Översatta versioner av samma artikel (US-0103) och adresser per gränssnittsspråk.
- Bilder behandlade i Torgnys stil (US-0109).
- Att tvinga plattformar att hämta om förhandsvisningar som de redan har sparat.

## Open questions

- Hur varje plattform faktiskt visar länkarna går inte att kontrollera automatiskt. Facebook, Messenger, WhatsApp, LinkedIn, X, Bluesky, Slack och iMessage (AC3) provas för hand efter publiceringen, och kriteriet bockas av först då.
