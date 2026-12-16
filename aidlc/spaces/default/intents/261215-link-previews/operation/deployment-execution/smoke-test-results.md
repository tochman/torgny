# Kontroll efter publicering

Kört 2026-12-16 mot `https://torgny.netlify.app`, utan JavaScript om inget annat står.

**Utfall: allt som går att kontrollera automatiskt går igenom.** Hur plattformarna visar länkarna är inte kontrollerat.

| Krav | Kontroll | Resultat |
|---|---|---|
| FR1.1, NFR4 | Startsidans titel, adress och bild i det första svaret | Godkänd |
| FR1.2 | `/articles/kramen?utm_source=x` | Den kanoniska adressen saknar parametern |
| FR2.1, FR2.3 | Artikeln "Kramen" | Egen rubrik, ingress och bild, `sv_SE`, å, ä och ö rätt |
| FR3.1 | `/eu` och `/om-torgny` | Egna titlar och beskrivningar |
| FR3.2 | `/skribenter/bart-ketling` | Namn, presentation och porträtt, typen `profile` |
| FR4.1 | Artikelbilden | JPEG, 1200 x 630, 138 kB |
| FR4.2 | Den gemensamma bilden | JPEG, 1200 x 630, 54 kB |
| FR5.1 | En okänd artikel | Allmän förhandsvisning, ingen kanonisk adress, status 200 |
| NFR2 | Säkerhetshuvuden på startsidan, artikeln och `/redaktion` | Finns kvar |
| NFR2 | Bildtjänsten med en bild från en annan sajt | Nekas, status 400 |
| NFR3 | `/redaktion` | Orörd av funktionen, visar inloggningen i en riktig webbläsare |

## Inte kontrollerat i drift

- **Etiketterna** "Sponsrat", "Extern analys" och "Skribent" i titeln. De är provade i enhetstester, men ingen sådan artikel hämtades från den riktiga sajten.
- **Plattformarna:** Facebook, Messenger, WhatsApp, LinkedIn, X, Bluesky, Slack och iMessage. Det görs för hand enligt `../deployment-pipeline/deployment-strategy.md`. Tredje kriteriet i US-0111 bockas av först då.
