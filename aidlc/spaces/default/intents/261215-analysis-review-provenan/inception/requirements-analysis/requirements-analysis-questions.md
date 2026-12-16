# Requirements Analysis: questions

What is already known on 2026-12-15:

- Editors can read every analysis received from Riksdagsmonitor, with its documents and evidence, and link it to articles. They cannot record a decision about it.
- Nothing turns an analysis into an article. The editor tool cannot publish something as an external analysis at all.
- Readers see only the label "Extern analys" on an external analysis. They see no source, link, date or references.
- All versions of an analysis are kept, and nothing deletes one.

## Q1. [Product owner] What readers shall be able to see

US-0703 says that a published analysis names its source and its references, and US-0704 is about assessing an analysis "before publishing it". But no analysis can be published today. How far should this work go?

A) An editor can publish a selected analysis as an external analysis, with its source and references. Torgny's own articles that are linked to an analysis also show readers which analysis they build on
B) Only Torgny's own articles show readers which analysis they build on. Publishing the analysis itself waits for US-0705
C) Nothing new for readers yet. Only the editors' decisions are built, and US-0703 stays partly done
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] Manual approval

US-0704 says that it must be decided before release whether every analysis needs manual approval. There is only one role today, editor, so a separate "reviewer" does not exist. Which rule should apply?

A) Every analysis needs a recorded decision by an editor before it can be published. Any editor can decide, and the same editor may publish
B) Every analysis needs a decision by one editor, and another editor has to publish it
C) No decision is required. An editor can record one, but can also publish without it
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] When the source changes an analysis after the decision

Riksdagsmonitor can correct an analysis after an editor has selected or rejected it. Comparing versions and flagging published articles after a correction belongs to US-0707. What should happen to the decision?

A) A decision applies to the version the editor read. A new version needs a new decision before it can be published. What is already published stays as it is
B) A decision applies to the analysis, including all later versions
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] A reference that is malformed

Today one malformed reference (for example a document with a broken address) makes Torgny refuse the whole analysis, and editors see only a failed fetch. US-0703 says that a malformed reference shall be identified as such. Which rule should apply?

A) Receive the analysis and mark that reference as unusable, for editors and for readers. Faults in the text, id or dates still refuse the analysis
B) Keep refusing the whole analysis, and tell editors which reference was wrong
X. Other (please specify)

[Answer]: A

## Q5. [Product owner] Telling readers about AI

Riksdagsmonitor's analyses are written by AI. From 2 August 2026 the EU's AI Act requires that AI-written text about matters of public interest is disclosed, with a narrow exception for text under human review and editorial responsibility. The question matters only if readers get to see an analysis (Q1). What should a published external analysis say?

A) That it is written with AI by Riksdagsmonitor, and that an editor at Torgny has chosen to publish it. Shown at the top, before the text
B) Only that it comes from Riksdagsmonitor, with a link. Nothing about AI
X. Other (please specify)

[Answer]: A

## Q6. [Product owner] The text of a published analysis

When an editor publishes an external analysis (Q1), may Torgny change its text? A changed text is no longer what Riksdagsmonitor wrote, so readers must be able to tell what comes from whom (US-0703).

A) The text is published exactly as received. The editor can add an introduction of Torgny's own, shown apart from the analysis and marked as Torgny's
B) The editor can also shorten and edit the text, and the page says that Torgny has edited it
C) The text is published exactly as received, with nothing added
X. Other (please specify)

[Answer]: X. "we want to run an ai agent on it to give the article a social-liberal perspective. we want to add a matris with sentiment toward swedish political parties and influence the article content for example SD: very negative, C: negative, S: neutral leaning negative, L: negative, V: neutral, MP: neutral"

## Q7. [Product owner] Where the AI-written perspective belongs

The answer to Q6 describes a text that Torgny writes from an analysis. That is US-0711 (with its review in US-0712), which needs the decisions and the source information from this work first. It also leaves open whether the analysis itself shall be published. What should this work include?

A) This work publishes the analysis unchanged, with its source, and records the decisions. The AI writer is the next piece of work (US-0711)
B) This work records the decisions and shows the source on Torgny's own articles. The analysis itself is never published; readers only get Torgny's perspective pieces, which come next (US-0711)
C) The AI writer is built now, as part of this work
X. Other (please specify)

[Answer]: A

## Q8. [Product owner] What the party matrix may influence

US-0711 says today that every factual claim must be supported by the source, that each opposing party's strongest argument is presented fairly, that opinion is never presented as Riksdagsmonitor's finding, and that the source's neutral text is not rewritten with a slant. A matrix with a set attitude to each party can conflict with that, depending on how it is used. How should it work?

A) It guides Torgny's opinion: tone, emphasis and judgement. The rules in US-0711 still apply. The text is marked as Torgny's opinion, and the attitudes are part of the editorial line that readers can read
B) As A, but the attitudes are internal. Readers see that the text is opinion, not that the attitude to each party is set beforehand
C) No matrix. The social-liberal outlook comes only from the written editorial line
X. Other (please specify)

[Answer]: A
