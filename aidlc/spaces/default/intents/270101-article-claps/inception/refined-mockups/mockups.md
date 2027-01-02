# Mockups: clapping for an article (US-0311)

There were no earlier sketches and no separate user stories, so these mockups are made straight from the requirements (`../requirements-analysis/requirements.md`). The pictures are in `visual/screens.pdf`, drawn with the site's own styles. The texts, names and numbers are made up.

The first version had a heading, an explanation and a button with a frame. The product owner asked on 2027-01-01 for only an icon and a number, as on Medium, because the rest is understood.

| Page | What it shows | Requirements |
|---|---|---|
| 1 | The end of an article on a computer | FR2.1 |
| 2 | Everything the reader can meet: no claps yet, own claps, the limit, and when something goes wrong | FR1.1 to FR1.5, FR2.2, FR3.3, FR3.4, FR5.5 |
| 3 | On a phone, in Swedish and English | FR2.3, FR2.4, NFR5 |
| 4 | The editor turns claps off and on | FR4.2, FR4.3 |

## Choices to approve

1. **Only the icon and the total are shown, directly after the text.** No heading, no explanation and no frame. An article without claps shows only the icon.
2. **The icon is filled with orange when the reader has clapped.**
3. **A small bubble appears when the reader claps.** It shows the reader's own claps and "Ångra", which takes them all back. It goes away after a few seconds, and comes back when the reader points at the icon, moves to it with the keyboard or presses it.
4. **The limit is told only when somebody reaches it,** in the same bubble. So are failures.
5. **Nothing is said when the browser cannot save.** The reader can still clap while the page is open.
6. **If the total cannot be fetched, neither the icon nor the total is shown.** The article looks as it does today.
7. **The editor's setting is a part of its own in the side column.** It applies at once, without publishing. The tool shows who turned claps off and when.

## Words

| Place | Swedish | English |
|---|---|---|
| Bubble: own claps | +{n} | +{n} |
| Bubble: take back | Ångra | Undo |
| Bubble: at the limit | +50 är max | +50 is the limit |
| Bubble: not saved | Kunde inte sparas | Could not be saved |
| Bubble: not taken back | Kunde inte ångras | Could not be undone |
| Bubble: too many from one network | För många applåder från ditt nätverk i dag | Too many claps from your network today |
| Screen reader only: the icon | Applådera: {rubrik} | Clap: {headline} |
| Screen reader only: total | 1 applåd / {n} applåder | 1 clap / {n} claps |
| Screen reader only: after clapping | Du har gett {n} av 50 applåder. | You have given {n} of 50 claps. |
| Screen reader only: take back | Ta tillbaka mina applåder | Take back my claps |
| Screen reader only: taken back | Dina applåder är borttagna. | Your claps have been removed. |
| Tool: title | Applåder | Claps |
| Tool: on | Läsarna kan applådera | Readers can clap |
| Tool: off | Avstängda | Turned off |
| Tool: buttons | Stäng av applåder / Slå på applåder | Turn claps off / Turn claps on |
| Tool: help when on | Stäng av applåder om de kan se fel ut, till exempel för en nyhet om ett attentat eller ett dödsfall. Det gäller direkt, också för den andra språkversionen. Applåderna som redan finns sparas. | Turn claps off if they could look wrong, for example for news about an attack or a death. It applies at once, also to the other language version. The claps that already exist are kept. |
| Tool: help when off | Läsarna ser varken ikonen eller antalet. Det gäller också den andra språkversionen. | Readers see neither the icon nor the total. This also applies to the other language version. |
| Tool: who | Avstängt av {namn} {tid}. | Turned off by {name} {time}. |

The words about the other language version are shown only when the article has one. The text of the privacy policy is written with the code, and is approved on its own before release (FR6.2).
