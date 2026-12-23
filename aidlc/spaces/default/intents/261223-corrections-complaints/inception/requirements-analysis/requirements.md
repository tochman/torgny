# Krav: hantera rättelser och klagomål (US-0607)

## Intent analysis

Läsare ska kunna lita på hur Torgny hanterar fel. De ska lätt kunna säga till när något är fel, och de ska se när Torgny har rättat sig, vad som ändrades och varför. Redaktionen ska kunna visa hur varje anmälan hanterades.

I dag kan en läsare bara mejla adressen på Om-sidan, och en ändrad artikel ser ut som om den aldrig har ändrats. Historiken i verktyget sparar kopior av texten men inget skäl.

Källor: begäran, US-0607 i `docs/epics/EPIC-06-editorial-operations-and-moderation.md`, svaren Q1 till Q4 i `requirements-analysis-questions.md` och kodgenomgången (`developer-scan.md`, `business-overview.md`, `architecture.md`, `code-structure.md`).

**Anmälan** är i kraven en uppgift om att något i en artikel är fel, eller ett klagomål på den. **Rättelse** är Torgnys egen text till läsaren om vad som var fel och har ändrats. En anmälan leder inte av sig själv till en rättelse.

## Functional requirements

### FR1: Läsaren anmäler ett fel

- **FR1.1** Varje publicerad artikel har en länk för att anmäla ett fel, på svenska eller engelska efter sajtens språk. Den syns utan inloggning. (Q1, US-0607)
- **FR1.2** Länken öppnar ett mejl till redaktionens adress med artikelns rubrik och adress ifyllda. (Q1)
- **FR1.3** Redaktionens adress står också som text vid länken, för läsare utan e-postprogram. (Q1, kodgenomgången)
- **FR1.4** Kontakttexten på Om-sidan ändras inte. (kodgenomgången: texten är godkänd av produktägaren)

### FR2: Redaktören för in en anmälan

- **FR2.1** En redaktör kan föra in en anmälan på en sparad artikel: vad anmälan gäller och vilken dag den kom in. (US-0607, Q1)
- **FR2.2** En ny anmälan är öppen. Redaktören avslutar den med ett utfall: rättad, inget fel eller annan åtgärd. En motivering krävs. (US-0607)
- **FR2.3** Verktyget sparar vem som förde in anmälan, vem som avslutade den och när. (US-0607)
- **FR2.4** En avslutad anmälan kan öppnas igen. Det tidigare utfallet finns kvar i historiken. (US-0607: utfallet ska sparas)
- **FR2.5** Vid fälten står att namn och kontaktuppgifter till den som anmälde inte ska skrivas in. (Q1)
- **FR2.6** Läsare ser aldrig anmälningar, deras antal eller utfall. (US-0607, US-0608)

### FR3: Redaktören publicerar en rättelse

- **FR3.1** En redaktör kan skriva en rättelse på en publicerad artikel: vad som ändrades och varför. Båda krävs. (US-0607)
- **FR3.2** Redaktören avgör om en ändring behöver en rättelse. Där rättelsen skrivs står riktlinjen: sakfel som påverkar förståelsen rättas synligt, stavfel och språkputs behöver det inte. (Q2)
- **FR3.3** Rättelsen når läsaren när redaktören publicerar den, efter en fråga som bekräftar. Har artikeln ändringar som inte är publicerade varnar verktyget för att läsaren ännu ser den gamla texten. (US-0607, kodgenomgången)
- **FR3.4** En rättelse hör till en artikel på ett språk. Har artikeln en kopplad språkversion påminner verktyget om att den kan ha samma fel, men ändrar den inte. (US-0607)
- **FR3.5** En publicerad rättelse kan inte skrivas om. Är den fel tar redaktören bort den från läsaren med en motivering och skriver en ny. Den borttagna finns kvar i verktyget. (US-0607: historiken ska sparas)
- **FR3.6** En rättelse kan kopplas till den anmälan som ledde till den. Den kan också skrivas utan anmälan. (US-0607)

### FR4: Läsaren ser rättelsen

- **FR4.1** En artikel med en rättelse har en rad vid publiceringsdatumet som säger att den är rättad och när. Raden leder till rättelsen under texten. (Q3)
- **FR4.2** Under texten står varje rättelse med datum, vad som ändrades och varför, med den nyaste först. Texten visas på artikelns språk. (Q3, US-0607)
- **FR4.3** Publiceringsdatumet och artikelns plats i listorna ändras inte av en rättelse. (US-0603, US-0108)
- **FR4.4** Rättelsen visas bara på den artikel den hör till, inte på den andra språkversionen. (US-0607, US-0108)
- **FR4.5** Rättelsen visas bara när artikeln är publicerad. Avpubliceras artikeln och publiceras igen finns rättelsen kvar. (US-0607)
- **FR4.6** Förhandsvisningen i verktyget visar publicerade rättelser som läsaren ser dem. (kodgenomgången)

### FR5: Historik

- **FR5.1** På artikelns sida i verktyget syns dess anmälningar och rättelser med vem, när, utfall och motivering. (US-0607)
- **FR5.2** Verktyget har en lista över alla anmälningar, där redaktören kan visa bara de öppna. (US-0607: anmälningar ska kunna hanteras)
- **FR5.3** När en artikel raderas permanent finns dess anmälningar och rättelser kvar i listan, med artikelns rubrik och adress men utan dess text. (Q4)
- **FR5.4** En arkiverad artikels anmälningar kan läsas och avslutas, men ingen ny rättelse kan publiceras på den. (kodgenomgången)

### FR6: Dokumentation

- **FR6.1** Berättelsens status, uppfyllda kriterier och beslut uppdateras i `docs/`. De delar av US-0108 och US-1007 som blir klara bockas av där. (projektregel)

## Acceptance scenarios

**Läsaren hittar vägen.** Givet en publicerad artikel, när läsaren väljer länken för att anmäla ett fel, då öppnas ett mejl till redaktionen med artikelns rubrik och adress.

**Anmälan utan fel.** Givet en öppen anmälan, när redaktören avslutar den som "inget fel" med en motivering, då sparas utfallet och läsaren ser ingen skillnad på artikeln.

**Utfall utan motivering.** Givet en öppen anmälan, när redaktören försöker avsluta den utan motivering, då sparas inget och verktyget säger vad som saknas.

**Rättelse.** Givet en publicerad artikel med ett sakfel, när redaktören har publicerat den rättade texten och en rättelse, då ser läsaren raden vid datumet och rättelsen under texten. Publiceringsdatumet är oförändrat.

**Ett språk.** Givet en artikel med en kopplad engelsk version, när den svenska får en rättelse, då visar den engelska ingen rättelse, och verktyget har påmint redaktören om den.

**Ångrad rättelse.** Givet en publicerad rättelse, när redaktören tar bort den från läsaren med en motivering, då försvinner den från artikeln men finns kvar i verktyget.

**Raderad artikel.** Givet en arkiverad artikel med en avslutad anmälan, när en administratör raderar artikeln permanent, då finns anmälan kvar i listan med rubrik och adress.

## Non-functional requirements

- **NFR1 Integritet:** sajten sparar inga uppgifter om den som anmäler. Verktyget har inget fält för namn eller kontaktuppgifter.
- **NFR2 Säkerhet:** bara inloggade redaktörer kan läsa och ändra anmälningar och skriva rättelser. En besökare kan bara läsa publicerade rättelser på publicerade artiklar. Databastester visar båda delarna.
- **NFR3 Tillgänglighet:** länken, raden vid datumet och rättelserna går att använda med tangentbord och skärmläsare. Den automatiska kontrollen (axe) i webbläsartesterna ger inga allvarliga fel.
- **NFR4 Driftsättning:** en ny sajt mot de gamla funktionerna, och tvärtom, visar artiklar som i dag, utan rättelser.
- **NFR5 Felhantering:** misslyckas en sparning behåller verktyget det redaktören har skrivit och säger vad som gick fel.

## Constraints

- Det finns ingen Docker på den här datorn. Databastesterna körs i CI på en pull request.
- En ny migration måste sorteras efter `20261227090000_reader_language.sql`. Databasen delas med Fulcrum.
- Databasen ändras före funktionerna, och de före sajten.
- Permanent radering tar i dag bort det som hör till artikeln. Anmälningar och rättelser måste undantas för FR5.3.
- Orden "Rättad" och "Rättelser" används redan i verktyget för ändringar som en källa har gjort i en analys. Texterna för det här måste gå att skilja från dem.
- De nya texterna till läsaren behöver produktägarens godkännande. Det sker i granskningen av koden.

## Assumptions

- Alla redaktörer får hantera anmälningar och rättelser, som med allt annat i verktyget utom radering och hållning till partierna.
- En extern analys kan få anmälningar och rättelser. Dess text kan inte ändras i verktyget, så rättelsen är då Torgnys kommentar till läsaren.
- En anmälan som gäller båda språkversionerna förs in på den ena.
- Redaktionen läser och svarar på mejlen som i dag. Svaret till den som anmälde sker i mejlen och sparas inte i verktyget.
- Uppgifterna i mejlen hanteras i e-postlådan. Gallring där hör till US-1006.

## Out of scope

- Formulär för läsare (Q1).
- "Senast uppdaterad" för ändringar utan rättelse (Q3, kvar i US-0108).
- Överklagande av beslut (US-0608) och juridiska anmälningar om olagligt innehåll (US-1007).
- Källans rättelser av externa analyser (US-0709).
- En sida med alla rättelser för läsare.
- Aviseringar till redaktionen om öppna anmälningar.

## Open questions

- Hur länge anmälningar och rättelser ska sparas är inte bestämt. De sparas tills vidare och följer beslutet om gallring i US-1006.
- Genmäle nämns inte i något dokument och ingår inte här.
