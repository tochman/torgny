# Requirements Analysis: questions

What is already decided (US-0711 and the answers of 2026-12-15):

- An AI agent writes a draft opinion piece in Torgny's voice from a stored Riksdagsmonitor analysis. Torgny writes it, never Riksdagsmonitor.
- A matrix with an attitude to each party guides tone, emphasis and judgement. It never changes facts, and every party's strongest argument is presented fairly.
- The attitudes are part of the written editorial line, which readers can read.
- A draft is never published without an editor.

## Q1. [Product owner] What starts a draft

The story does not say when a draft is written, or from which analyses. This decides how many pieces are written, and what they cost.

A) An editor asks for it with a button on the analysis, and only when the analysis has the decision "selected"
B) A draft is written automatically as soon as an editor selects an analysis
C) A draft is written automatically for every new analysis, before any editor has read it
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] Publishing before the independent review exists

The independent review of each draft is a story of its own (US-0712) and is not built. Until it is, an editor is the only one who checks a draft. What applies in the meantime?

A) An editor may publish a draft after reading it. The review is added when US-0712 is built
B) Drafts can be written and edited, but not published until US-0712 is built
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] Who writes the editorial line

The AI writer reads Torgny's written editorial line itself, and readers can read it too. It does not exist: today there are only three sentences on the About page. Nothing can be drafted until there is a text.

A) I write a proposal from the About text and the party matrix. You change and approve it before it is used or published
B) You write it. The rest is built now, and drafts cannot be asked for until your text is in place
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] Attitudes to M and KD

Your example was SD very negative, C negative, L negative, S neutral leaning negative, V neutral and MP neutral. M and KD were not set. The example becomes the matrix unless you change it. Which attitude applies to M and KD? If they differ, or if another party should change, choose Other and say how.

A) Both neutral
B) Both neutral leaning negative
C) Both negative
D) Both very negative
X. Other (please specify)

[Answer]: B

## Q5. [Product owner] Telling readers that AI wrote the piece

Article 50(4) of the EU's AI Act requires AI-written text on matters of public interest to be disclosed. There is an exception for text that a person has reviewed and that someone has editorial responsibility for, and the Commission reads it narrowly. External analyses already say that they are written with AI. What should a published perspective piece say?

A) That it is Torgny's opinion, written with AI from a Riksdagsmonitor analysis and reviewed by an editor, with a link to the editorial line
B) That it is Torgny's opinion and which analysis it builds on, with a link to the editorial line. Nothing about AI in the writing
X. Other (please specify)

[Answer]: X. "Say written with help of AI"

## Q6. [Product owner] What a factual claim must point to

The story asks for a dok_id or a vote behind every factual claim. What Torgny receives has no votes, and its document ids are not guaranteed to be dok_ids. As written, the rule cannot be met today.

A) Every factual claim points to a document or a finding in the received analysis, by the id and address the source gave. A claim without one is marked for the editor. Votes are added when Riksdagsmonitor sends them
B) Keep the rule as written. Drafts wait until Riksdagsmonitor sends dok_ids and votes
X. Other (please specify)

[Answer]: A

## Q7. [Product owner] AI service and budget

The writer needs an AI service with an account and a key that you create. I plan for Anthropic's Claude Opus 5.5. My estimate, not yet measured, is well under 1 US dollar per draft. A draft that would exceed the budget is not started. What is the most it may cost in a calendar month?

A) 10 US dollars
B) 25 US dollars
C) 50 US dollars
X. Other (please specify), also if you want another AI service

[Answer]: A
