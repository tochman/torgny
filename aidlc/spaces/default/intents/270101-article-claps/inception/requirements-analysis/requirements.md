# Requirements: clapping for an article (US-0311)

Sources: the story US-0311, the product owner's answers Q1 to Q4 in `requirements-analysis-questions.md`, and the code as it is built, in `../reverse-engineering/developer-scan.md` ("the scan"). "Own proposal" marks what nobody has asked for; it is approved together with this document.

## Intent analysis

A reader who liked an article should be able to show it with one press, and press more times if they liked it a lot. Writers get encouragement, and readers see that others appreciated the text. It needs no account and no moderation. Torgny goes on knowing as little as possible about its readers.

**Words used here:** the *total* is all claps for an article. A reader's *own number* is their claps for it. The *reader's code* is a random code that identifies one reader's claps for one article.

## Functional requirements

### FR1. Clapping

- **FR1.1** A reader can clap for a published article without an account. Each press adds one clap, and the button shows it at once. (US-0311, Q2)
- **FR1.2** A reader can give an article at most 50 claps. The server holds the limit for each reader's code, not only the browser. (Q2)
- **FR1.3** At the limit, another press adds nothing, and a text says that the limit of 50 is reached. (US-0311)
- **FR1.4** The reader can take back all their claps for the article in one step. Only their own claps are removed from the total. (US-0311; all at once is an own proposal)
- **FR1.5** The reader sees their own number, also when they come back in the same browser. (US-0311)
- **FR1.6** If the browser does not allow anything to be saved, the reader can still clap while the page is open. (Own proposal; the text about it was removed with the mockups, 2027-01-01)

### FR2. The total

- **FR2.1** The button and the total are at the end of the article, and nowhere else on the site. (US-0311, proposal in the story)
- **FR2.2** Readers see only an icon and the total, without a heading or an explanation. An article without claps shows the icon and no zero. (US-0311, the product owner's change to the mockups, 2027-01-01)
- **FR2.3** An article and its translation show one shared total while they are linked and both are published. If the link is removed, each shows its own claps. (Q3)
- **FR2.4** The limit and the reader's own number are counted for each language version. (Own proposal: few read both, and it avoids a code that follows a reader between two articles)
- **FR2.5** Claps do not affect which articles are shown, or in what order. The texts call them appreciation, never votes or agreement. (US-0311)

### FR3. Saving

- **FR3.1** Several quick claps are sent together: at most one call for each second of pressing. Claps that are not sent when the reader leaves the page are sent then, if the browser allows it. (US-0311; the number is an own proposal)
- **FR3.2** A call that is repeated is not counted twice. (US-0311)
- **FR3.3** If the claps cannot be saved, the reader is told, and the numbers go back to what is saved. (US-0311)
- **FR3.4** If the total cannot be fetched, the article is shown as usual without the claps. (US-0311)

### FR4. Which articles

- **FR4.1** All published articles can get claps, whatever their kind. The server refuses claps for everything else. (US-0311, Q4)
- **FR4.2** An editor can turn claps off, and on again, for a single article in the tool. It applies at once, also to a linked translation. (Q4; the translation is an own proposal)
- **FR4.3** While claps are off, readers see neither the button nor the total, and the server refuses new claps. Earlier claps are kept and come back if claps are turned on. (Own proposal)
- **FR4.4** Claps are kept when an article is edited, taken down or archived, and deleted when it is deleted for good. Claps never stop an article from being deleted. (Own proposal, the scan)

### FR5. What is saved about the reader

- **FR5.1** The reader's code is random, made in the browser at the first clap, and new for each article. Before that, nothing is saved. Two codes cannot be linked to each other or to a person by what Torgny saves. (Q1)
- **FR5.2** For each code, the server saves only the article, the number of claps and when they were last changed. (Q1)
- **FR5.3** The reader's IP address is hashed with a secret key and used only to stop mass clapping. The address itself is never saved by Torgny. (Q1, the product owner's suggestion)
- **FR5.4** The hash is saved apart from the claps, without the article or the reader's code, so that it cannot show what somebody has clapped for. It is deleted within 24 hours. (Q1; keeping it apart is an own proposal)
- **FR5.5** At most 1,000 claps in 24 hours are accepted from one address. That is twenty readers who each give 50. Above it, the reader is told that no more claps can be received from their network right now. (Own proposal)
- **FR5.6** Taking claps back removes the saved claps from the server and the code from the browser. (Own proposal)

### FR6. The privacy policy

- **FR6.1** A new version in Swedish and English says what is saved in the browser and on the server, why, for how long and on what legal basis, including the hashed IP address. (US-0311, the scan)
- **FR6.2** The product owner approves the text before release. (The scan: the release stops without it)

## Non-functional requirements

- **NFR1 Access:** Every new database function has tests that show who may call it and who is refused: a visitor, a signed-in person without the right, and somebody whose right has been removed. Visitors cannot call the database directly to get past the limits.
- **NFR2 Speed:** Lighthouse still passes on an article page with claps: loading within 2.5 seconds and layout shift at most 0.1.
- **NFR3 The article comes first:** An automatic test shows the whole article when the call for claps fails or never answers.
- **NFR4 Accessibility:** The button works with the keyboard alone, is at least 44 pixels high and passes the automatic accessibility checks. A screen reader hears the reader's own number once after a series of claps, not at every press. Movement is left out for readers who have asked for less of it.
- **NFR5 Languages and width:** Every new text exists in Swedish and English. No sideways scrolling from 320 to 1920 pixels.
- **NFR6 Claps at the same time:** When several readers clap for the same article at once, every clap is counted.
- **NFR7 Tests:** At least 80% of the lines in `src/` stay covered, and the existing tests stay green except where these requirements change the behaviour. No check of the live site leaves claps behind.

## Constraints

- **C1** A release updates the database first, then the functions and last the site. The older site must go on working with the newer functions, and migrations only add.
- **C2** The secret key for the hash is set by hand in Supabase before the merge, never in a file.
- **C3** Everything is released once, through one pull request.

## Assumptions

- **A1** The server can see the reader's real IP address, and a reader cannot fake it. Nothing in Torgny reads it today, so this is checked before release. If it is wrong, FR5.3 to FR5.5 come back to the product owner.
- **A2** Somebody who clears their browser or changes device can clap again. The total is a friendly signal and not exact statistics, as the story says.
- **A3** Legitimate interest is the legal basis for the hashed address, as for the protection against misuse in today's policy. No lawyer has reviewed it.

## Out of scope

- Claps for writers to see in the tool, which can become a story of its own.
- Lists of who has clapped, a button for disliking, e-mails about claps, and lists of the most applauded articles.
- Totals on the front page, in lists or in search.
- Reader accounts.

## Open questions

- How the button, the total, the limit and the editor's setting look, and their exact words. They are settled with the mockups.
