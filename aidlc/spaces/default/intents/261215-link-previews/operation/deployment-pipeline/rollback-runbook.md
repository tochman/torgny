# Återgång

## Vad som ligger ute när ett steg har fallit

| Steg som föll | Vad som ligger ute | Gör så här |
|---|---|---|
| Något före publiceringen till Netlify | Den gamla sajten | Rätta felet i en ny commit, eller kör jobbet igen |
| Publiceringen till Netlify | Den gamla sajten | Kör jobbet igen. Klagar Netlify på funktionen, rätta den i en ny commit |
| Kontrollen efteråt: förhandsvisningen | Den nya sajten. Läsarna får sidorna som vanligt | Ta reda på vad som föll. Gå tillbaka om det inte går att rätta snart |
| Kontrollen efteråt: sidorna eller säkerhetshuvudet | Den nya sajten, med fel för läsarna | Gå tillbaka direkt |

## Gå tillbaka, ungefär en minut

1. Netlify → sajten → **Deploys** → den senaste som fungerade → **Publish deploy**. Funktionen hör till publiceringen och går tillbaka med den.
2. Kontrollera att startsidan, en artikel och `/redaktion` öppnas.
3. Återställ sedan merge-commiten för pull request 15 med en ny pull request. Annars publicerar nästa merge till `main` funktionen igen.

Databasen påverkas inte, och inga artiklar går förlorade. Delade länkar visar då titeln "Torgny" utan bild, som förut. Plattformar som redan har hämtat en förhandsvisning behåller den ett tag.

## Om en förhandsvisning visar fel

- **En artikel har rättats men den gamla texten syns:** servern svarar alltid med den senaste. Be plattformen hämta sidan igen, till exempel i Facebooks delningsfelsökare.
- **Alla artiklar visar den allmänna förhandsvisningen:** funktionen når inte artiklarna i tid. Orsaken står i Netlify under **Logs → Edge Functions**, på rader som börjar med `[linkPreview]`.

## Vem

Ägaren av repot är enda kontakten i dag. Skriv efteråt ned vad som gick sönder, varför, och vilket test som hade hittat det.
