# How it behaves (US-0214)

## The films on `/skribenter`

- **Player:** the browser's own video player with its own controls. No new package.
- **Before play:** a still picture, the title and the length. No part of the film is loaded (FR3.5).
- **Play:** the film plays in its place on the page. Starting one film pauses the others.
- **Subtitles:** Swedish and English can be chosen in the player. The one in the page's language is on from the start (FR2.3).
- **If a film cannot be played:** the text "Filmen kan inte spelas här. Allt finns också i guiden." / "The film cannot be played here. Everything is also in the guide." is shown in its place, with a link to the guidebook (FR3.6).
- **No film starts by itself.**

## The guidebook

- An ordinary link that says it is a PDF and how large it is. It opens in the same tab on the site.
- The lines in the table of contents lead to the chapters, and web addresses in the text can be clicked.

## In the tool

- **Link at the bottom of each page for writers:** "Guide för skribenter" / "Guide for contributors". It opens `/skribenter` in a new tab, so that unsaved text is kept (FR3.3), and says so to screen readers.
- **Empty list of texts:** "Ny här? Se filmerna och läs guiden (öppnas i en ny flik)" / "New here? Watch the films and read the guide (opens in a new tab)".
- **Limits:** shown under the field from the start and connected to it for screen readers: "Högst 300 tecken.", "Högst 2 000 tecken.", "Högst 200 000 tecken.", and under the pictures "Högst 50 bilder i en text, och 100 uppladdade bilder per dygn." English: "At most 300 characters.", and so on, and "At most 50 images in a text, and 100 uploaded images in 24 hours."
- **Text that is too long:** the message gives the number, for example "Rubriken får ha högst 300 tecken." / "The headline can have at most 300 characters."

## In the e-mails

- **Invitation, all versions:** one line before the terms: "Så går det till, i fyra korta filmer och en guide: https://torgnymagasin.se/skribenter" / "How it works, in four short films and a guide (in Swedish): https://torgnymagasin.se/skribenter".
- **Declined:** "Redaktionen har avböjt din text." **Given a time:** "Din text är schemalagd." The rest of each e-mail is unchanged.

## Narrow and wide screens

| Width | Films |
|---|---|
| Under 640 px | One below the other, full width |
| 640 to 1023 px | Two beside each other |
| 1024 px and wider | Four beside each other. A film that plays can be shown in full screen with the player's own button |
