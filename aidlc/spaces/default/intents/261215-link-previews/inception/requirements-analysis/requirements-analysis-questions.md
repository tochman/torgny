# Requirements Analysis Questions

Storyn är US-0111 i `docs/epics/EPIC-01-editorial-publishing.md`. Tre beslut är redan fattade där och frågas inte igen: artikelbilden används som den är, den gemensamma Torgny-bilden följer `docs/design/visual-identity.md`, och märkningen ligger i titeln. Fakta om koden finns i `../reverse-engineering/developer-scan.md`.

## Q1. [Produktägare] Artikelbildens format och mått

Nästan alla artikelbilder är WebP och deras mått sparas inte. Det är osäkert om alla plattformar (främst LinkedIn) visar WebP, och storyn kräver angivna mått. Du har bestämt att bilden ska användas som den är, alltså utan text eller logotyp. Hur ska bildfilen skickas till plattformarna?

A. Som JPEG i 1200 x 630, formatet som plattformarna visar i stora kort. Netlifys inbyggda bildtjänst gör om bilden när den hämtas. Inget läggs till i bilden, men stående bilder beskärs.
B. Originalfilen helt orörd. Måtten utelämnas, kriteriet om mått ändras, och en plattform som inte klarar WebP visar ingen bild.
X. Other (please specify)

[Answer]: A

## Q2. [Driftansvarig] Prov före produktion

Förhandsvisningen kräver kod som körs hos Netlify, vilket är nytt för Torgny. Det finns ingen testmiljö, och ett fel skulle kunna påverka alla sidor. Var ska den provas först?

A. På en tillfällig provadress hos Netlify, som inte påverkar den riktiga sajten. Provet läser samma publicerade innehåll som produktionen.
B. Direkt i produktion, med kontroller efter publiceringen och möjlighet att gå tillbaka
X. Other (please specify)

[Answer]: B
