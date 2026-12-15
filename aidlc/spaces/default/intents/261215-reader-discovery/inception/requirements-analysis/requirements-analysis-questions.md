# Requirements Analysis Questions

The three stories are related content (US-0506), search (US-0502) and About Torgny (US-0110). The evidence for what exists today is in `../reverse-engineering/developer-scan.md`.

## Q1. [Product owner] How should the About page state Torgny's outlook?

The About story says the page must state the editorial outlook openly, in wording you approve. The product documents say "social-liberal". The English text will say the same thing as the Swedish.

A. Direct: "Torgny är ett socialliberalt nätmagasin om politik, idéer och Europa. Vi tror på individens frihet, en stark demokrati och ett öppet Europa. Våra ledare har en hållning, och vi ger plats åt dem som tycker annorlunda."
B. Short: "Torgny är ett nätmagasin om politik, idéer och Europa, med en socialliberal grundsyn. Vi publicerar även röster som inte delar den."
C. Without the word: "Torgny är ett nätmagasin om politik, idéer och Europa. Vi utgår från frihet, demokrati och ett öppet samhälle, och låter olika perspektiv mötas."
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] Who should the About page present?

The story asks which people the page presents, such as editors and founders. The contributor profiles on the site today are sample people, so the page should not present them as the real people behind Torgny.

A. Nobody by name for now: describe the magazine, and link to the contributors page
B. You as founder, with a name, a role and a short text that you give me
C. Several people, whose names, roles and texts you give me
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] What should happen to "Kontakt" in the footer?

The footer says "Kontakt: Kommer snart". The About story also says the page links to contact information (US-1007), and to publisher information once it exists (US-1012). Neither page exists, and the contact page needs the legal operator's name and details.

A. Hide "Kontakt" until the contact page is built, and move the link from About to Contact into the contact story
B. Put a contact section with an e-mail address you give me on the About page, and point "Kontakt" to it. The contact story stays planned for the rest.
C. Leave "Kontakt: Kommer snart" as it is
X. Other (please specify)

[Answer]: B

## Q4. [Product owner] What should search look through?

The story asks for articles, analyses, contributors and debates. The site has articles (analyses and opposing views are article formats) and contributors. Which fields to search, and how to rank hits, is an open question in the epic.

A. Articles and contributors. Articles match on headline, standfirst, topic, author and body text, ranked in that order of importance, with newer first when equal. Matching contributors are shown above the articles.
B. Articles only, matched and ranked as in A
C. Articles and contributors, but without searching the body text, so there are fewer and more precise hits
X. Other (please specify)

[Answer]: A

## Q5. [Product owner] Which e-mail address should readers use to contact Torgny?

You chose a contact section on the About page (Q3). The address will be public on the site and in the project's code, so it should be one you want strangers to write to, and one that already receives mail.

A. An address that you type in
B. No address yet: build the contact section, but keep it and "Kontakt" hidden until you give one
X. Other (please specify)

[Answer]: X. I'll give it before release: build and test with a placeholder, and the release waits until the real address is given.
