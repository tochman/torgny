# Requirements: the guidebook and the video for writers (US-0214)

Sources: the story US-0214, the product owner's answers Q1 to Q6 in `requirements-analysis-questions.md`, and the writer's path as it is built, in `../reverse-engineering/developer-scan.md` ("the scan"). "Own proposal" marks what nobody has asked for; it is approved together with this document.

## Intent analysis

A person who wants to write for Torgny should be able to join, write and get a text published without asking for help. A PDF guidebook has all the details, and four short films show how it is done. Both are found where the writer already is. Small things on the site and in the tool that would confuse a reader of the guide are corrected at the same time.

## Functional requirements

### FR1. The guidebook

- **FR1.1** The guidebook is a PDF in Swedish. It shows the full process in order: getting in touch, the invitation, the password and the terms, writing, pictures, preview, submitting, the editors' decision, changing a returned text, and what happens after publication. (US-0214)
- **FR1.2** It also says who decides what is published, that Torgny cannot pay for texts today, every limit that a writer can meet, how long texts are kept, and where the terms and the privacy policy are. (US-0214)
- **FR1.3** It has a table of contents whose lines lead to the chapters, and a picture of the real screen for each step in the tool. (US-0214)
- **FR1.4** It shows the e-mails that a writer gets, with the same words as the real ones. (US-0214, the scan)
- **FR1.5** It shows the date that it describes. (US-0214)

### FR2. The films

- **FR2.1** There are four films in Swedish: join, write, submit, and after the decision. Together they show the same process as the guidebook. Each is between 40 and 75 seconds long. (Q4)
- **FR2.2** Each film shows the real tool, with a Swedish voice-over made with ElevenLabs. (US-0214)
- **FR2.3** Each film has Swedish and English subtitles that can be turned on and off. Swedish subtitles are on from the start on the Swedish page, and English ones on the English page. (US-0214, Q2)
- **FR2.4** The voice is one that Torgny may use publicly, and it does not imitate a real person. (US-0214)
- **FR2.5** The page says that the voice is made with AI. (Own proposal: openness towards the viewer)
- **FR2.6** Each film shows the date that it describes. (US-0214)

### FR3. Where they are found

- **FR3.1** `/skribenter` has the four films and a link to the guidebook, open to everyone, in both languages. The English page says that the guidebook and the voice are in Swedish. (Q1, Q2)
- **FR3.2** The invitation e-mail has one link to the guide on `/skribenter`, in all its versions. (Q1)
- **FR3.3** The writer's part of the tool has a link to the guide on every page, and in the empty list of texts. It opens in a new tab, so that unsaved text is kept. (Q1)
- **FR3.4** The films and the guidebook are served from Torgny's own site. (Q3)
- **FR3.5** No part of a film is loaded before the visitor presses play. (Q3)
- **FR3.6** If a film cannot be played, the visitor can still open the guidebook. (Own proposal)

### FR4. Corrections on the site and in the tool

- **FR4.1** `/skribenter` tells what happens after the e-mail: an editor invites, the writer chooses a password, accepts the terms, and writes and submits in Torgny's tool. (Q6)
- **FR4.2** The tool, the e-mails, `/skribenter`, the guidebook and the films use the same words for the same thing: "returnerad", "avböjd" and "schemalagd". The terms and the privacy policy keep their words. (Q6, see A1)
- **FR4.3** The tool shows these limits before they are reached, in Swedish and English: 50 pictures in a text, 100 pictures in 24 hours, and the largest length of headline, standfirst and text. The message for a text that is too long gives the number. (Q6, and the project's rule about limits)
- **FR4.4** `/skribenter` and the tool agree about which kinds of text a writer can suggest. (Q6, the scan)

### FR5. Keeping them up to date

- **FR5.1** The guidebook's text, the script, the subtitles and the way the pictures and recordings are made are kept in the repository, so that one step can be made again without redoing the rest. (US-0214)
- **FR5.2** An automatic test fails when a label, limit or time that the guidebook states no longer matches the code. (Own proposal: the scan found that nothing would notice otherwise)

### FR6. Approval

- **FR6.1** The product owner approves the full script and the voice before any credits are spent on the voice-over. (Promised with the plan)
- **FR6.2** The product owner approves the finished guidebook and films before they are published. (US-0214)

## Non-functional requirements

- **NFR1 Privacy:** Only made-up people, addresses and texts appear in pictures, films and subtitles. Pictures that are shown are ones Torgny may use. No visitor data goes to any new company, so the privacy policy does not need a new version.
- **NFR2 Accessibility:** The pages keep passing the automatic accessibility checks in both languages, and the player works with the keyboard alone. The PDF has tagged headings, a stated language, a title and a text alternative for every picture. The voice says what is done on the screen, so that a film can be followed by listening.
- **NFR3 On phones and paper:** The PDF's body text is at least 11 points on A4 or smaller pages, and the pictures are legible in black and white. In the films, the text being talked about can be read on a screen 375 pixels wide.
- **NFR4 Size:** The guidebook is at most 10 MB, and each film at most 15 MB.
- **NFR5 Speed:** `/skribenter` shows its largest element within 2.5 seconds and has a layout shift of at most 0.1, measured in the same way as the other pages.
- **NFR6 Playback:** The films start and can be searched in, in current versions of Safari, Chrome and Firefox. The site answers a request for part of a film with that part (status 206).
- **NFR7 Tests:** At least 80% of the lines in `src/` stay covered. No automatic test calls ElevenLabs.

## Constraints

- **C1** About 3,600 ElevenLabs credits are left until 29 January 2027. The product owner has chosen to use them (Q5). The script for all four films together is therefore at most 3,300 characters, counted with spaces. If the credits run out, the remaining films wait until 29 January. Nothing is bought.
- **C2** The product owner approves changed wording on `/skribenter`, since the present wording is approved word for word.
- **C3** Every text on the site and in the tool exists in Swedish and English.
- **C4** The films must not pass through the function that today stops a browser from asking for part of a file (`src/preview/edge.ts`).
- **C5** Publishing starts a full release. Everything is released once, through one pull request.

## Assumptions

- **A1** The terms and the privacy policy are left as they are, because a change to either needs a new version and a new approval. The product owner's answer named only the terms.
- **A2** The account's plan allows public use of the voice. This is checked against ElevenLabs' own terms before the voice is proposed.
- **A3** One credit is used for each character. This is checked with a free estimate before anything is generated.

## Out of scope

- An English guidebook or voice-over (Q2), and a guide for editors.
- An e-mail that confirms a submitted text (Q6).
- New versions of the terms and the privacy policy. Two places in them differ from how the tool works: the terms leave out two exceptions to the 12 months for declined texts, and the policy does not say that editors can open a text that has been taken down before the writer changes it.

## Open questions

- Which voice is used, and how the films and the guidebook look. Both are settled with the mockups.
- Whether the films can be published before 29 January depends on the credits (C1).
