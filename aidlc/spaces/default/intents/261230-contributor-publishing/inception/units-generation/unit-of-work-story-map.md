# Stories and Units (US-0201)

Which unit builds each story in `stories.md`. The units are described in `unit-of-work.md`, and build on `components.md`, `decisions.md` and `requirements.md`.

| Story | Unit | Directory | What | Shared between units |
|---|---|---|---|---|
| US1.1 | U1; U2 | u1-first-slice; u2-getting-in | Invite a contributor | U2 adds sending again to a person who has a password but has not accepted the terms (AC1.1.4) |
| US1.2 | U1 | u1-first-slice | Accept the invitation and choose a password |  |
| US1.3 | U2 | u2-getting-in | Get in with an account I already have |  |
| US1.4 | U1 | u1-first-slice | Sign in and out |  |
| US1.5 | U2 | u2-getting-in | Choose a new password when I have forgotten it |  |
| US1.6 | U2 | u2-getting-in | Read and accept the terms |  |
| US2.1 | U1 | u1-first-slice | Write and save a draft |  |
| US2.2 | U4 | u4-writing-and-pictures | See my texts and where they stand | U1 has a simple list, which U4 makes complete |
| US2.3 | U4 | u4-writing-and-pictures | Add my own pictures |  |
| US2.4 | U4 | u4-writing-and-pictures | See the text as readers will see it |  |
| US2.5 | U4 | u4-writing-and-pictures | Delete a draft |  |
| US3.1 | U1; U4 | u1-first-slice; u4-writing-and-pictures | Submit a text | U4 adds the descriptions of pictures (AC3.1.1) |
| US3.2 | U3 | u3-decisions | Take back a text that waits |  |
| US4.1 | U1; U3; U4 | u1-first-slice; u3-decisions; u4-writing-and-pictures | See what waits for a decision | U3 adds earlier decisions and what has left the list (AC4.1.2, AC4.1.4), and U4 adds the pictures (AC4.1.2) |
| US4.2 | U3 | u3-decisions | Edit and publish a contributor's text |  |
| US4.3 | U3 | u3-decisions | Return a text with a comment |  |
| US4.4 | U3 | u3-decisions | Decline a text with a comment |  |
| US4.5 | U5 | u5-after-the-decision | Get an e-mail when a text comes in |  |
| US5.1 | U3 | u3-decisions | Know who wrote the text |  |
| US5.2 | U3 | u3-decisions | Prepare a profile before it is public |  |
| US5.3 | U5 | u5-after-the-decision | Get an e-mail when an editor has decided |  |
| US5.4 | U4; U5 | u4-writing-and-pictures; u5-after-the-decision | Go on with a text that was taken down | U4 closes the pictures when a text is not public (AC5.4.1), and U5 does the rest |
| US6.1 | U6 | u6-leaving-and-personal-data | Remove access and give it back |  |
| US6.2 | U6 | u6-leaving-and-personal-data | Have old texts and personal data deleted by themselves |  |
| US6.3 | U6 | u6-leaving-and-personal-data | Read how Torgny handles my data as a contributor |  |
| US6.4 | U6 | u6-leaving-and-personal-data | Answer a request about personal data |  |

## Stories That Several Units Build

US1.1, US3.1, US4.1 and US5.4 are finished only when the last unit in the row is done. Their first unit builds everything except what the last column says. The other 22 stories belong to one unit each.

The first slice (US1.1, US1.2, US1.4, US2.1, US3.1 and US4.1) is all in U1.

## Order Within Each Unit

| Unit | Order |
|---|---|
| U1 | US1.1, US1.2, US1.4, US2.1, US3.1, US4.1 |
| U2 | US1.6, US1.3, US1.5 |
| U3 | US5.2, US4.2, US5.1, US4.3, US4.4, US3.2 |
| U4 | US2.3, US2.4, US2.2, US2.5, then the pictures in US3.1, US4.1 and US5.4 |
| U5 | US5.3, US4.5, US5.4 |
| U6 | US6.1, US6.2, US6.3, US6.4 |

Within a story, each layer is built and tested before the next, from the database to the page.

## Requirements for the Whole

The nine quality requirements, NFR1 to NFR9, apply to every unit that they touch, as described under "What Applies to Every Unit" in `unit-of-work.md`. NFR9, about the limit for e-mails, is built in U1 and extended in U5.

## Coverage

All 26 stories have a unit, and every unit has stories. Every screen in `mockups.md` and every control in `interaction-spec.md` is named by a unit.

| Unit | Stories |
|---|---|
| U1 | US1.1, US1.2, US1.4, US2.1, US3.1, US4.1 |
| U2 | US1.1, US1.3, US1.5, US1.6 |
| U3 | US3.2, US4.1, US4.2, US4.3, US4.4, US5.1, US5.2 |
| U4 | US2.2, US2.3, US2.4, US2.5, US3.1, US4.1, US5.4 |
| U5 | US4.5, US5.3, US5.4 |
| U6 | US6.1, US6.2, US6.3, US6.4 |
