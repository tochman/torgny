# Publiceringsstrategi

## Strategi

Allt byts på en gång, direkt i produktion, när pull request 15 mergas till `main`. Läsarna märker inget avbrott. Det finns ingen testmiljö.

Bara sajten ändras. Databasen och funktionerna i Supabase är desamma.

## Ordning

1. Publiceringen från pull request 16 blir klar och grön. Den är sedan versionen att gå tillbaka till.
2. Pull request 15 görs klar för granskning, och CI ska vara grön på den commit som mergas.
3. Merge. Testerna och publiceringen tog fem minuter förra gången.
4. Kontrollen efter publicering blir grön.
5. Handkontrollen nedan.

## Handkontroll efteråt

Det som inte går att kontrollera automatiskt är hur plattformarna visar länkarna (tredje kriteriet i US-0111). Klistra in en artikellänk och startsidan i ett utkast eller ett meddelande till dig själv:

| Plattform | Kontroll |
|---|---|
| Facebook och Messenger | [Delningsfelsökaren](https://developers.facebook.com/tools/debug/) visar vad Facebook läser, och kan hämta sidan på nytt |
| LinkedIn | [Post Inspector](https://www.linkedin.com/post-inspector/) |
| WhatsApp, X, Bluesky, Slack, iMessage | Klistra in länken och se efter |

Titel, beskrivning och bild ska synas, med å, ä och ö rätt. Länkar som någon redan har delat kan visa den gamla förhandsvisningen tills plattformen hämtar sidan igen.

## När publiceringen stannar

Ett fel i en kontroll, ett bygge eller en publicering stoppar allt efter det. Använd `rollback-runbook.md`.
