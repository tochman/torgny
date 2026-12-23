# Krav: läsa på det språk man föredrar (US-0104)

## Intent analysis

En läsare ska möta Torgny på det språk hen helst läser, utan att något innehåll på det andra språket göms. I dag styr språkvalet bara menyer och texter. En artikel och dess översättning visas som två, och en översättning som publiceras efter originalet tar originalets plats på startsidan även för svenska läsare.

Källor: begäran, US-0104 i `docs/epics/EPIC-01-editorial-publishing.md`, svaren Q1 till Q3 i `requirements-analysis-questions.md` och kodgenomgången (`developer-scan.md`, `architecture.md`).

**Läsarens språk** är i kraven det språk som sajten visas på för läsaren, valt eller gissat enligt FR1. **Språkversioner** är två publicerade artiklar som är kopplade som original och översättning (US-0103), eller samma externa analys på två språk (US-0705).

## Functional requirements

### FR1: Läsarens språk

- **FR1.1** Språkväljaren som finns i dag styr både sajtens texter och vilken språkversion som visas i listor. Det finns ingen andra väljare. (Q1)
- **FR1.2** En läsare som aldrig har valt får engelska om webbläsaren anger engelska men inte svenska bland sina språk. Annars blir det svenska. (Q3)
- **FR1.3** Ett eget val går alltid före webbläsarens språk och finns kvar vid nästa besök. (US-0104)
- **FR1.4** Ett gissat språk sparas inte på enheten. (Q3, US-1003)
- **FR1.5** Sökmotorernas robotar får svenska, som i dag, även när de anger engelska. (kodgenomgången: annars skulle sidornas titlar kunna bli engelska i sökresultaten)

### FR2: En artikel visas en gång

- **FR2.1** På startsidan, i sektionslistor, på Sverigesidan och på en skribents sida visas två språkversioner som en artikel, på läsarens språk. (Q2)
- **FR2.2** Bara versioner som hör hemma i listan räknas. Passar bara den ena, till exempel för att ämnet skiljer sig, visas den oavsett språk. (Q2)
- **FR2.3** En artikel som bara finns på det andra språket visas på samma plats som i dag. Listorna är sorterade med nyast först, efter den visade versionens datum. (Q2)
- **FR2.4** Med ett språkfilter visas bara det valda språket, oavsett läsarens språk. (US-0102, US-0103)
- **FR2.5** Antalet och "Visa fler" räknar språkversionerna som en artikel, så att ingen artikel upprepas eller saknas. Antalet artiklar som står vid en skribent räknas på samma sätt. (Q2, kodgenomgången)
- **FR2.6** När läsaren byter språk på en öppen sida uppdateras innehållet utan att sidan laddas om. (US-0104)

### FR3: Startsidan

- **FR3.1** Varje plats visar den nyaste artikeln i sitt format efter sammanslagningen i FR2. En nyare artikel på det andra språket går före en äldre på läsarens språk. (Q2)
- **FR3.2** Paret med motstående åsikter visas även när bara den ena sidan är översatt. (kodgenomgången)
- **FR3.3** Ett kort vars artikel inte är på läsarens språk säger vilket språk den är på. (US-0104, kodgenomgången)

### FR4: Lästips under en artikel

- **FR4.1** Artiklar på läsarens språk kommer först, därefter de andra. Inom varje grupp gäller dagens ordning: samma ämne först, sedan samma skribent. (Q2)
- **FR4.2** Två språkversioner av samma artikel ger ett tips, på läsarens språk. (Q2)

### FR5: Sökning

- **FR5.1** Utan språkfilter visas, när båda språkversionerna matchar, den på läsarens språk. Matchar bara den ena visas den. Träffen har kvar sin länk till det andra språket. (Q2; ändrar US-0103, som visade den bästa träffen)

### FR6: Tillgång till det andra språket

- **FR6.1** En delad adress öppnar alltid just den artikeln, utan omdirigering och oavsett läsarens språk. (US-0104)
- **FR6.2** Från en artikel med två språkversioner går det att byta till den andra, som i dag. (US-0104)
- **FR6.3** Ingen artikel blir onåbar i listor och sökning på grund av läsarens språk: den visas själv, eller som sin andra språkversion som länkar till den. (US-0104)

### FR7: Dokumentation

- **FR7.1** Berättelsens status, uppfyllda kriterier och beslut uppdateras i `docs/`. De delar av US-0503 som är klara i och med det här bockas av där. (projektregel)

## Acceptance scenarios

**Första besöket.** Givet en läsare som inte har valt språk och vars webbläsare anger tyska och engelska, när läsaren öppnar startsidan, då är sajten på engelska. Anger webbläsaren engelska och svenska är den på svenska.

**Eget val.** Givet samma läsare, när hen väljer svenska och kommer tillbaka senare, då är sajten på svenska.

**En artikel, två språk.** Givet en svensk artikel från måndag och dess engelska översättning från onsdag, när en svensk läsare öppnar sektionen, då visas bara den svenska, på måndagens plats. En engelsk läsare ser bara den engelska, på onsdagens plats.

**Bara på ett språk.** Givet en ny svensk ledare utan översättning, när en engelsk läsare öppnar startsidan, då visas ledaren och kortet säger att den är på svenska.

**Delad länk.** Givet en läsare med svenska som språk, när hen öppnar adressen till en engelsk översättning, då visas den engelska artikeln med en länk till den svenska.

**Språkfilter.** Givet en läsare med svenska som språk, när hen filtrerar listan på engelska, då visas alla engelska artiklar i listan, även de som har en svensk version.

## Non-functional requirements

- **NFR1 Integritet:** läsarens språk skickas bara med i anropet om innehåll. Det loggas inte och sparas inte på servern, och inget nytt lagras på enheten.
- **NFR2 Säkerhet:** ett okänt språk i anropet nekas som andra felaktiga värden. En version som inte är publicerad påverkar aldrig det en läsare får se, och svaret avslöjar inte att den finns.
- **NFR3 Tillgänglighet:** språkuppgiften på startsidans kort är text och har rätt `lang`. Den automatiska kontrollen (axe) i webbläsartesterna ger inga fel.
- **NFR4 Driftsättning:** anrop utan läsarens språk ger samma svar som i dag, så att den gamla sajten fungerar mot de nya funktionerna.

## Constraints

- Det finns ingen Docker på den här datorn. Databastesterna körs i CI på en pull request.
- En ny migration måste sorteras efter `20261226090000_article_translations.sql`. Databasen delas med Fulcrum.
- Databasen ändras före funktionerna, och de före sajten.
- Ordning och antal bestäms på servern. Därför måste anropet få veta läsarens språk.
- Webbläsarna i CI, Lighthouse och övervakningen anger troligen bara engelska. Kontroller som väntar sig svenska måste ange språk eller välja svenska.

## Assumptions

- Externa analyser räknas som språkversioner i listor, på startsidan och i lästips. De är samma innehåll på två språk, och läsaren skiljer inte på hur de är kopplade. I sökningen förblir de två träffar, som US-0103 bestämde.
- Vissa svenskar har en webbläsare som bara anger engelska. De får engelska vid första besöket och behöver byta en gång.
- Redaktionsverktyget delar språkval med sajten och får därför samma första språk.
- Delade länkar till fasta sidor, som startsidan, har fortfarande svensk förhandsvisning.

## Out of scope

- Språkval i ett konto (US-0402).
- Att ordna listor eller startsidan med läsarens språk före det andra (Q2).
- Ett nytt läge för bara ett språk, utöver språkfiltret som finns (US-0503).
- Att visa i listor vad som är original och översättning (US-0503).
- Egna adresser för sajten på engelska.

## Open questions

- Inga för det här arbetet.
