# Larm

Övervakningen (`.github/workflows/monitor.yml`) får två nya villkor för larmet "Production down":

| Villkor | Varför |
|---|---|
| Startsidans första svar har en titel för delning | Om funktionen inte körs öppnas sidorna ändå, så ingen annan kontroll märker det |
| Den nyaste artikelns första svar har artikelns egen rubrik | Funktionen kan köras men inte nå artiklarna. Då visar alla artiklar den allmänna förhandsvisningen |

Varje villkor provas tre gånger med tio sekunders mellanrum, så att en enstaka långsam artikel inte larmar. Faller det ändå öppnas ett ärende på GitHub till ägaren av repot, och nästa godkända körning stänger det. Läsarna kan läsa sajten även när de här två villkoren faller, trots ärendets rubrik. Orsaken står i ärendet.

Villkoren är provade mot den riktiga sajten från den här datorn: de godkänner startsidan och en artikel, och faller för en sida utan egen förhandsvisning. De börjar gälla när ändringen är mergad.

## Vad som inte ger något larm

- En enstaka delad länk som fick den allmänna förhandsvisningen. Den syns i loggen, se `log-queries.md`.
- Hur en plattform visar länken.

## Eskalering

Ägaren av repot, sedan `../deployment-pipeline/rollback-runbook.md`, sedan Netlifys och Supabases statussidor.
