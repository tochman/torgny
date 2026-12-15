# Requirements Analysis: questions

What is already known on 2026-12-15:

- Riksdagsmonitor's feed (its US-0210) is being built. The code on its branch has an index and one file per article, and sends signed notifications in the form that US-0710 asks for.
- The feed will list about 520 articles. 519 are from February to June 2026 and have only titles, summaries, documents and page links. Text and evidence exist from 15 December 2026.
- Torgny's live database can run a schedule itself. Nothing extra has to be bought or hosted.

## Q1. [Product owner] Which analyses to fetch

The 519 older articles have no text and no evidence, only a title, a summary and links. If they are fetched, the editors' list starts with 519 items that cannot be built on. Which analyses should Torgny fetch?

A) Only those that have text, so from 15 December 2026 and on
B) All of them, also the 519 without text
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] What editors can see

US-0701 asks that editors can identify received analyses and their status. Reading the whole analysis in the tool belongs to the review story (US-0704), but without it an editor has to open Riksdagsmonitor's page to read. How much should this work show?

A) A list with status, and a page for each analysis with its text, documents and the specialists' findings
B) Only the list with status, with a link to Riksdagsmonitor's page
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] When Riksdagsmonitor withdraws an analysis

US-0710 says that a withdrawal shall flag every Torgny article built on the analysis. No article can be linked to an analysis today; that link comes with the stories where articles are made from analyses (US-0704, US-0711). What should this work do?

A) Mark the analysis as withdrawn in the editors' list, and leave the flag on articles to the story that creates the link
B) Also let editors link an article to an analysis now, so that the flag works from the start
X. Other (please specify)

[Answer]: B

## Q4. [Developer] The same notification twice

US-0710 says both that a repeated notification "changes nothing" and that a replayed one is "refused". Riksdagsmonitor sends a notification up to three times if it gets no answer, so an honest repeat will happen. Each try has a new time and signature. Which rule should apply?

A) Refuse a notification more than five minutes old. Accept a repeat within that time, but change nothing
B) Also refuse an exact copy within the five minutes, which means that every signature has to be remembered for that long
X. Other (please specify)

[Answer]: A
