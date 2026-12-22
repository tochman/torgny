# Krav: koppla ihop översatta versioner (US-0103)

## Intent analysis

En redaktör ska kunna säga att en artikel är en översättning av en annan, så att läsare kan byta språk och Torgny behandlar de två som samma innehåll. I dag är två språkversioner av en egen artikel två orelaterade artiklar.

Källor: begäran, US-0103 i `docs/epics/EPIC-01-editorial-publishing.md`, svaren Q1 till Q4 i `requirements-analysis-questions.md` och kodgenomgången (`architecture.md`, "Connecting Language Versions").

## Functional requirements

### FR1: Koppla i redaktörsverktyget

- **FR1.1** På en sparad artikels sida kan redaktören välja vilken artikel den är en översättning av. (US-0103)
- **FR1.2** Bara möjliga original går att välja: artiklar på det andra språket som inte är arkiverade, inte är externa analyser och inte redan ingår i en koppling. Databasen nekar allt annat. (US-0103, kodgenomgången)
- **FR1.3** Kopplingen syns på båda artiklarnas sidor i verktyget. Var och en säger om den är original eller översättning, visar den andra artikelns rubrik och läge och länkar dit. (US-0103)
- **FR1.4** Redaktören kan ta bort en koppling, från vilken som helst av artiklarna så länge den artikeln inte är arkiverad. Artiklarna i sig ändras inte. (US-0103)
- **FR1.5** En ny, ändrad eller borttagen koppling eller märkning gäller direkt, utan att någon av artiklarna publiceras om. (Q4)
- **FR1.6** Språket på en kopplad artikel kan inte sparas så att båda får samma språk. Verktyget säger varför. (kodgenomgången)

### FR2: Märka översättningen

- **FR2.1** En översättning har alltid en av tre märkningar: maskinöversatt, granskad av redaktionen eller godkänd av författaren. Redaktören väljer den när kopplingen skapas och kan ändra den senare. (US-0103)
- **FR2.2** Det sparas vem som satte märkningen och när, och verktyget visar det. (Q1: redaktören intygar författarens godkännande)
- **FR2.3** När rubrik, ingress eller brödtext i översättningen eller originalet har ändrats sedan märkningen sattes varnar verktyget och säger vilken av texterna det gäller. Märkningen står kvar tills en redaktör sätter den på nytt. (Q2)

### FR3: Läsarens artikelsida

- **FR3.1** När båda versionerna är publicerade har var och en en länk till den andra, som säger vilket språk den leder till. (US-0103)
- **FR3.2** Översättningen säger att den är en översättning och visar sin märkning. Originalet kallas inte för översättning. (Q1)
- **FR3.3** Är den andra versionen ett utkast, schemalagd, avpublicerad, arkiverad eller raderad visas ingen länk till den, och svaret till läsaren avslöjar inte att den finns. En publicerad översättning säger fortfarande att den är en översättning. (US-0103)
- **FR3.4** Ingen läsare skickas automatiskt till ett annat språk. (US-0103)
- **FR3.5** Den andra språkversionen visas inte som ett eget lästips under artikeln. (US-0103, kodgenomgången)
- **FR3.6** Varje version behåller sin egen adress, kanoniska länk och förhandsvisning. När båda är publicerade anger sidans metadata dessutom den andra versionen med `hreflang`. (US-0103)

### FR4: Sökning

- **FR4.1** Utan språkfilter ger två kopplade, publicerade artiklar som båda matchar en träff: den som matchar bäst. Vid lika visas originalet. (Q3)
- **FR4.2** En träff vars andra språkversion är publicerad länkar till den. (Q3)
- **FR4.3** Med språkfilter visas bara versionen på det valda språket. (Q3)
- **FR4.4** Antalet träffar och "Visa fler" räknar paret som en träff, så att ingen träff upprepas eller saknas. (Q3, kodgenomgången)

### FR5: Kopplingen håller

- **FR5.1** Kopplingen och märkningen står kvar när någon av artiklarna sparas, publiceras, avpubliceras, schemaläggs, arkiveras eller återställs, och när en tidigare version läggs tillbaka. (US-0103, US-0609)
- **FR5.2** När en kopplad artikel raderas permanent försvinner kopplingen. Den andra artikeln fungerar som förut. (US-0612)

### FR6: Dokumentation

- **FR6.1** Berättelsernas status och uppfyllda kriterier uppdateras i `docs/`, även kriteriet om språkversioner i US-0612. (projektregel)

## Acceptance scenarios

**Byta språk.** Givet en publicerad svensk artikel och en publicerad engelsk, när redaktören kopplar den engelska som maskinöversatt översättning av den svenska, då länkar båda till varandra vid nästa sidladdning, och den engelska säger att den är en maskinöversättning.

**Avpublicerad version.** Givet det paret, när den engelska avpubliceras, då har den svenska ingen språklänk och den engelska adressen ger sidan för "hittades inte". När den engelska publiceras igen är länken tillbaka utan att någon kopplar på nytt.

**Ändrat original.** Givet en översättning märkt som granskad, när originalets brödtext ändras och sparas, då varnar verktyget på översättningens sida, och läsarna ser samma märkning som förut.

**En träff.** Givet ett kopplat par där båda matchar sökordet, när läsaren söker utan språkfilter, då visas en träff med länk till det andra språket och antalet är 1. Med filtret engelska visas den engelska.

**Nekad koppling.** Givet två artiklar på samma språk, när någon försöker koppla dem direkt mot databasen, då nekas det och inget sparas.

**Radering.** Givet ett kopplat par där originalet är arkiverat, när en administratör raderar det, då lyckas raderingen och översättningen är en vanlig artikel utan koppling.

## Non-functional requirements

- **NFR1 Säkerhet:** bara inloggade redaktörer kan skapa, ändra, ta bort eller läsa kopplingar i verktyget. Läsare får bara veta något om en version som är publicerad. Tester i CI visar båda.
- **NFR2 Tillgänglighet:** språklänken har `lang` och `hreflang` för språket den leder till, märkningen är text och inte bara färg, och den automatiska kontrollen (axe) i webbläsartesterna ger inga fel.
- **NFR3 Språk och skärmar:** alla nya texter finns på svenska och engelska och går att läsa utan sidledes rullning på de fyra bredder som webbläsartesterna täcker.
- **NFR4 Driftsättning:** den gamla sajten och det gamla verktyget fungerar mot den nya databasen, och den nya sajten klarar ett svar utan de nya fälten.

## Constraints

- Det finns ingen Docker på den här datorn. Databastesterna körs i CI på en pull request.
- Den nya migrationen måste sorteras efter `20261225090000_article_versions.sql`. Databasen delas med Fulcrum.
- Databasen ändras före funktionerna, och de före sajten.
- Allt i en publicerad rad i `public.articles` kan läsas av alla.

## Assumptions

- En av artiklarna är alltid originalet, eftersom berättelsen kopplar "a translated article with its original". Fel riktning rättas genom att ta bort kopplingen och skapa den på nytt.
- En artikel har högst en annan språkversion, eftersom Torgny har två språk.
- Perspektivtexter räknas som Torgnys egna artiklar och kan kopplas. Externa analyser har redan sin egen koppling, som inte ändras och inte får någon märkning (US-0705).
- Alla redaktörer får koppla och märka, som med övrigt redaktionellt arbete i dag.

## Out of scope

- Att skapa översättningar, med eller utan AI (US-0203, US-0204).
- Ett granskningsflöde där ett godkännande gäller en exakt text (US-0606).
- Att gruppera språkversioner på startsidan, i sektionslistor och i antal per skribent (US-0503). De visas var för sig som i dag.
- Att gruppera externa analysers språkversioner i sökningen.
- Att välja version efter läsarens språk (US-0104).

## Open questions

- Inga för det här arbetet.
