# Krav: se uppdateringar och rättelser på en artikel (US-0108)

## Intent analysis

Läsaren ska kunna se om en artikel har ändrats sedan den publicerades, när det skedde, och om det var ett sakfel som rättades eller en annan ändring. Läsaren ska också kunna se när artikeln först publicerades.

Rättelserna finns redan (US-0607). I dag byts texten i övrigt ut utan att det syns, och en artikel som publiceras igen tappar sitt ursprungliga datum.

Källor: begäran, US-0108 i `docs/epics/EPIC-01-editorial-publishing.md`, svaren Q1 till Q4 i `requirements-analysis-questions.md` och kodgenomgången (`developer-scan.md`, `business-overview.md`, `architecture.md`, `code-structure.md`).

**Uppdatering** är i kraven en ändring som har publicerats på en artikel som läsarna redan kunde se. **Rättelse** är Torgnys egen text till läsaren om ett sakfel (US-0607).

## Functional requirements

### FR1: Läsaren ser när artikeln senast uppdaterades

- **FR1.1** En artikel som har uppdaterats visar "Uppdaterad" med datumet för den senaste uppdateringen, vid publiceringsdatumet på artikelsidan. (US-0108, Q1)
- **FR1.2** Varje publicerad ändring räknas, också när bara bild, ämne eller källor har ändrats, när en äldre version har lagts tillbaka och när en extern analys har bytts till en ny version från källan. Redaktören får ingen ny fråga. (Q1)
- **FR1.3** Uppdateringar från före releasen visas också, så långt tillbaka som verktyget har sparat dem. (Q2)
- **FR1.4** Bara uppdateringar efter det publiceringsdatum som visas räknas. En artikel utan sådana visar ingen uppgift. (US-0108: "where applicable", kodgenomgången)
- **FR1.5** Det här räknas inte som en uppdatering: en rättelse i sig, en sparad men inte publicerad ändring, en ändrad koppling mellan språkversioner, en ny tid för en schemalagd artikel och en teknisk ändring i databasen. (kodgenomgången)

### FR2: Läsaren ser det ursprungliga datumet

- **FR2.1** En artikel som har avpublicerats och publicerats igen visar det nya datumet som i dag, och dessutom "Först publicerad" med det ursprungliga datumet. (Q3)
- **FR2.2** "Först publicerad" visas inte när det är samma dag som publiceringsdatumet. (följer av Q3: samma datum två gånger säger inget)
- **FR2.3** Publiceringsdatumet och ordningen i listorna ändras inte, varken av en uppdatering eller av det här arbetet. (Q3, US-0603)

### FR3: Läsaren skiljer en rättelse från en uppdatering

- **FR3.1** När den senaste rättelsen och den senaste uppdateringen är från samma dag visas bara "Rättad". (Q4)
- **FR3.2** När de är från olika dagar visas båda, med var sitt datum. (Q4)
- **FR3.3** "Rättad" leder som i dag till rättelsen under texten, med vad som ändrades och varför. "Uppdaterad" är bara text. (US-0607, US-0108)
- **FR3.4** Tas rättelsen bort från läsaren visas "Uppdaterad" igen, om artikeln har uppdaterats. (följer av Q1 och Q4)

### FR4: Språk och förhandsvisning

- **FR4.1** Uppgifterna gäller bara den språkversion de hör till. En uppdatering av den svenska versionen syns inte på den engelska, och tvärtom. (US-0108)
- **FR4.2** Etiketter och datum visas på sajtens språk, svenska eller engelska, som publiceringsdatumet i dag. (kodgenomgången)
- **FR4.3** Förhandsvisningen i verktyget visar samma uppgifter som läsaren ser på den publicerade artikeln. (kodgenomgången)

### FR5: Dokumentation

- **FR5.1** Berättelsens status, uppfyllda kriterier och beslut uppdateras i `docs/`. (projektregel)

## Acceptance scenarios

**Uppdaterad.** Givet en artikel publicerad den 1 december, när redaktören publicerar ändringar den 5 december, då visar artikeln den 1 december som publiceringsdatum och "Uppdaterad" med den 5 december, och den ligger kvar på sin plats i listorna.

**Aldrig ändrad.** Givet en artikel som inte har ändrats sedan den publicerades, när läsaren öppnar den, då syns bara publiceringsdatumet.

**Rättad samma dag.** Givet en artikel där texten och en rättelse publicerades den 5 december, när läsaren öppnar den, då står "Rättad" men inte "Uppdaterad", oavsett vilket av stegen som togs först.

**Ändrad efter rättelsen.** Givet samma artikel, när redaktören publicerar en ny ändring den 8 december, då står både "Rättad" med den 5 december och "Uppdaterad" med den 8 december.

**Publicerad igen.** Givet en artikel som publicerades den 1 december, uppdaterades den 3 och avpublicerades, när den publiceras igen den 10 december, då visar den den 10 december och "Först publicerad" med den 1 december, men inte "Uppdaterad".

**Ett språk.** Givet två kopplade språkversioner, när bara den svenska uppdateras, då visar den engelska ingen uppdatering.

## Non-functional requirements

- **NFR1 Säkerhet:** läsaren får bara tidpunkterna, och bara för artiklar som är publika just nu. Vem som ändrade, tidigare texter och uppgifter om opublicerade artiklar lämnas aldrig ut. Ett databastest visar det.
- **NFR2 Tillgänglighet:** uppgifterna är text med etikett och maskinläsbart datum och skiljs inte åt med bara färg. Den automatiska kontrollen (axe) i webbläsartesterna ger inga allvarliga fel.
- **NFR3 Driftsättning:** en ny sajt mot de gamla funktionerna, och tvärtom, visar artiklar som i dag, utan de nya uppgifterna.

## Constraints

- Radens `updated_at` får inte visas för läsaren. Den ändras också av tekniska skäl. Händelsen `changes_published` är den pålitliga källan.
- `updated_at` måste fortsätta skickas, eftersom sajten kräver fältet.
- Det finns ingen Docker på den här datorn. Databastesterna körs i CI på en pull request.
- En ny migration måste sorteras efter `20261228090000_article_corrections.sql`. Databasen delas med Fulcrum.
- Databasen ändras före funktionerna, och de före sajten.
- De nya texterna till läsaren behöver produktägarens godkännande. Det sker i granskningen av koden.

## Assumptions

- "Samma dag" räknas i svensk tid, som alla datum på sajten.
- Bara datum visas, inget klockslag. En uppdatering samma dag som publiceringen visar därför samma datum som den.
- Ändringar från före redaktionsverktyget är okända och visas inte. För de artiklarna är det datum de hade när verktyget infördes det ursprungliga.
- Källans egna datum på en extern analys står kvar i källrutan och ändras inte.

## Out of scope

- Uppgifterna på kort, i listor, i sökningen och i metadata för sökmotorer och delade länkar.
- En beskrivning av vad som ändrades i en uppdatering, eller äldre versioner för läsare.
- Ett val för redaktören om en ändring ska synas (Q1).
- Ändringar i hur rättelser skrivs och visas (US-0607).

## Open questions

Inga.
