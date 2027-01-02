# Mockups: the question about statistics (US-1014)

There were no earlier sketches and no separate user stories, so these mockups are made straight from the requirements (`../requirements-analysis/requirements.md`). The pictures are in `visual/screens.pdf`, drawn with the site's own styles. The articles are made up.

| Page | What it shows | Requirements |
|---|---|---|
| 1 | The first visit, on a computer | FR1.1 to FR1.3 |
| 2 | On a phone, in Swedish and English | FR1.2, NFR4 |
| 3 | The link in the footer, and the question opened again | FR2.2, FR2.3 |

## Choices to approve

1. **The question is a white strip at the bottom of the window.** It covers no text in the middle of the page and can be left unanswered. At the very end of a page it lies below the footer, so nothing is hidden behind it.
2. **"Nej" and "Ja" look exactly the same.** Neither is filled, and no comes first.
3. **The text says everything that is measured,** so that a yes is an informed yes. The privacy policy has the details.
4. **There is no cross for closing it the first time.** A visitor who does not want to answer can leave it. When it is opened from the footer there is "Stäng", since a choice is already made.
5. **The link in the footer is called "Kakor och statistik".** It opens the same strip, which says what was chosen and when.
6. **Nothing thanks the visitor.** The strip goes away when the choice is made.

The section about cookies in the privacy policy is ordinary text and lists in the policy's own style, so it is not drawn. Its words are written with the code and approved on their own before release (FR6.3).

## Words

| Place | Swedish | English |
|---|---|---|
| Heading | Får vi räkna ditt besök? | May we count your visit? |
| Text | Med Google Analytics ser vi vad som läses på Torgny. Säger du ja får Google veta vilka sidor du öppnar, om du läser klart och vilka webbplatser du går vidare till, och kakor sparas i din webbläsare i högst 12 månader. Allt fungerar lika bra om du säger nej. | Google Analytics shows us what is read on Torgny. If you say yes, Google learns which pages you open, whether you read to the end and which websites you go on to, and cookies are kept in your browser for up to 12 months. Everything works just as well if you say no. |
| Link | Läs mer i integritetspolicyn | Read more in the privacy policy |
| Buttons | Nej / Ja | No / Yes |
| Footer | Kakor och statistik | Cookies and statistics |
| Opened again, after a yes | Du sa ja den {datum}. Ändrar du till nej slutar vi räkna och tar bort kakorna. Det som redan har skickats finns kvar hos Google. | You said yes on {date}. If you change to no, we stop counting and remove the cookies. What has already been sent stays with Google. |
| Opened again, after a no | Du sa nej den {datum}. Then the ordinary text. | You said no on {date}. Then the ordinary text. |
| Close | Stäng | Close |
| Screen reader only: after a yes | Ditt besök räknas. | Your visit is counted. |
| Screen reader only: after a no | Ditt besök räknas inte. | Your visit is not counted. |
