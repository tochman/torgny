# Frågor: spara en artikel (US-0106)

Det som redan framgår av berättelsen och koden frågas inte om: läsaren kan spara och ta bort, två språkversioner av samma innehåll är en post i listan, posten öppnar versionen på läsarens språk när den finns, och en artikel som inte längre är publik visas aldrig som om den vore det.

Q3, Q4 och Q5 gäller bara om svaret på Q1 är A.

## Q1. [Produktägare] Var ska läslistan finnas i den här leveransen?

Berättelsen utgår från en registrerad läsare med ett konto. Läsarkonton finns inte: bara redaktörer kan logga in, och det mesta av US-0401 återstår.

A. I läsarens konto, och det minsta möjliga läsarkontot byggs nu. Uppfyller hela berättelsen. Före driftsättning krävs en tjänst som skickar mejl, en text om personuppgifter och en kontroll av vad Fulcrum tillåter inloggade användare
B. I läsarens konto, men US-0401 görs klar först som ett eget arbete. US-0106 pausas så länge
C. På läsarens enhet, utan konto. Knappen, listan och hanteringen av otillgängliga artiklar byggs nu, och listan flyttas till kontot när US-0401 är klar (rekommenderas: kan driftsättas direkt, och inga uppgifter om vad någon läser lagras hos Torgny. Listan följer inte med mellan enheter, kan försvinna när webbläsaren rensas, i Safari efter ungefär en vecka utan besök, och kravet om kontot återstår)
X. Other (please specify)

[Answer]: C

## Q2. [Produktägare] Vad ska listan visa för en sparad artikel som inte längre är publik?

US-0106 säger att läget ska förklaras. Beslutet från 2026-12-18 säger att adressen till en arkiverad artikel inte ska röja att artikeln har funnits. Den som har sparat artikeln vet redan att den har funnits.

A. Rubriken som den var när artikeln sparades, utan länk, med texten att artikeln inte är tillgänglig just nu och en knapp för att ta bort den. Ingen skillnad görs mellan avpublicerad och raderad (rekommenderas: läsaren förstår vilken artikel det gäller, och listan berättar inget om varför)
B. Som A, men utan rubriken. Läsaren ser bara att en sparad artikel inte är tillgänglig
C. Som A, men listan säger också om artikeln är avpublicerad eller raderad för gott
X. Other (please specify)

[Answer]: A

## Q3. [Produktägare] Hur ska en läsare logga in? (bara om Q1 är A)

A. Med en engångskod som skickas till e-postadressen (rekommenderas: samma steg registrerar, bekräftar adressen och ersätter återställning av lösenord)
B. Med e-post och lösenord, med bekräftelse av adressen och återställning via mejl
X. Other (please specify)

[Answer]: Gäller inte (Q1 är C)

## Q4. [Produktägare] Vilken tjänst och adress ska skicka mejlen? (bara om Q1 är A)

Ingen avsändare är inställd i koden.

A. En tjänst som du redan använder. Skriv vilken
B. Jag föreslår en tjänst, och du skapar kontot
X. Other (please specify)

[Answer]: Gäller inte (Q1 är C)

## Q5. [Produktägare] Får Torgny och Fulcrum ha gemensamma användare? (bara om Q1 är A)

De delar databas, och därmed troligen inloggning. En läsare hos Torgny blir då en inloggad användare även hos Fulcrum.

A. Ja, efter att jag har kontrollerat vad Fulcrum tillåter inloggade användare att göra (rekommenderas)
B. Nej, Torgny måste få en egen databas först
X. Other (please specify)

[Answer]: Gäller inte (Q1 är C)
