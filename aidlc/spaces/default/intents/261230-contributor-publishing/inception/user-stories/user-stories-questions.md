# User Stories Plan and Questions

## Story plan

- **Personas:** the contributor, the editor, the administrator and the reader. They come from the requirements and from how the site is used today.
- **Breakdown:** by the contributor's way through the tool: get in, write, submit, be decided on, be published, leave. Each story goes from the page to the database.
- **Format:** "As a …, I want …, so that …", with acceptance criteria as Given/When/Then. Each story is checked against INVEST: independent, negotiable, valuable, estimable, small and testable.
- **Priority:** Must, Should, Could or Won't have. What goes in the first version is decided formally in Delivery Planning.
- **Numbers:** the stories here are numbered US1.1 and so on, and each says which story in `docs/epics/` it belongs to.

The first three questions settle gaps that the product lead found in the requirements (R-01, R-03 and R-04). The remaining gaps are settled in the stories without a question.

## Q1. [Product owner] A published text that is taken down

An editor takes down a contributor's published text, or cancels the time set for one. What can the contributor do with it then?

A. Read it, with the state "no longer published", but not change it. It is never deleted automatically (suggested)
B. It becomes the contributor's draft again, to change and submit
C. It disappears from the contributor's list
X. Other (please specify)

[Answer]: B

## Q2. [Legal adviser] Name and e-mail address after access is removed

How long should Torgny keep a former contributor's e-mail address and the record of their submissions and decisions? The public name and profile stay with the published texts, as you have decided.

A. Deleted 30 days after access is removed, together with the unpublished texts. After that a new invitation is needed. Invitations that are never used are also deleted after 30 days (suggested)
B. Kept for 12 months, so that access can be given back during that time
C. Kept until the person asks for it to be deleted
X. Other (please specify)

[Answer]: B

## Q3. [Product owner] An editor's changes when a text goes back

An editor has begun to change a text, and it is then returned, or the contributor takes it back. What happens to the editor's changes?

A. They are dropped, and the editor is told. The contributor goes on from their own text (suggested)
B. They are saved for editors only, and shown beside the text when it is submitted again
C. A returned text comes back with the editor's changes in it
X. Other (please specify)

[Answer]: C

## Q4. [Delivery lead] What may wait

If the work grows too large for one release, which parts may wait for a later one? You can choose several.

A. Own pictures: contributors begin with text only
B. E-mails about decisions: the state is shown in the tool
C. Connecting a contributor to a profile that already exists
D. Nothing: everything is needed from the start
X. Other (please specify)

[Answer]: D
