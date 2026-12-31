# Architecture Decisions: contributors write for Torgny (US-0201)

The larger choices behind `components.md`. All are proposed on 2026-12-30 and count as accepted when you approve this step. They build on `requirements.md`, `stories.md`, `architecture.md`, `component-inventory.md` and `team-practices.md`.

| Decision | In one line |
|---|---|
| ADR-001 | The contributor's text and the editors' article are two copies |
| ADR-002 | One part owns the state of a text, and hears what happens to the article |
| ADR-003 | Torgny makes its own links and sends its own e-mails for getting in |
| ADR-004 | A picture is stored once, and who may open it is decided each time |
| ADR-005 | A profile has a time from which it is visible |
| ADR-006 | The database decides what a person may do, at every call |
| ADR-007 | New e-mails get a queue of their own |
| ADR-008 | Each part deletes its own old data |

## ADR-001: The contributor's text and the editors' article are two copies

- **Context:** Editors must never see a draft (FR4.10), but must be able to change everything once it is submitted (FR7.2). A returned text carries the editors' changes (FR7.6). A text that was taken down must exist both as the contributor changes it and as it was last public (FR8.4, FR11.3). Today every function for editors gives every article to every editor.
- **Decision:** ContributorTexts keeps the contributor's copy. EditorialArticles gets a copy at the first submission, with the same id. The text is copied when it changes hands: at submission, return, take-back, decline, acceptance and take-down. Only the one who holds the text can change it. The article remains when a text goes back, closed for editors, so that its address and the editors' choice of section and details are still there when the text is submitted again.
- **Consequences:**
  - Better: a draft cannot leak through a function for editors, because it is not in their table. Saving, publishing, kept versions, corrections and dates work as today. A tool that was open before the deploy keeps working.
  - Worse: more copying, and a rule about who holds the text that must be tested for every step. An editor's list must say why an article is closed.
  - Security: a mistake in one function shows at most what editors have already seen.
  - The submitted version is replaced by the accepted one and is not kept. This is the proposed answer to the open question in `requirements.md`, and Functional Design confirms it.
- **Alternatives Rejected:**
  - One article with more states: more than 30 functions would have to leave drafts out, and one that is forgotten shows a private text.
  - Making the article only at publication: editors could then not use today's fields, checks and preview while they work with the text.

## ADR-002: One part owns the state of a text, and hears what happens to the article

- **Context:** Contributors submit and take back. Editors return and decline, but also publish, schedule, take down, archive and delete with the buttons that exist for all articles. If two of these happen at once, only the first may count (FR6.3, FR7.8).
- **Decision:** ContributorTexts owns the state and the record of decisions. EditorialArticles does not know the states. It only knows that an article comes from a contributor and whether it is closed. When such an article is published, scheduled, taken down, archived or deleted, ContributorTexts changes the state in the same database transaction. Every step locks the article first and then the text, always in that order.
- **Consequences:**
  - Better: no step can be done halfway. Today's buttons for publishing work for contributors' texts too. The parts do not depend on each other in a circle.
  - Worse: what follows from a publication is not visible in the code for publishing itself. It must be written down there and covered by tests.
  - Security: a decision on a text that has been taken back is refused by the database, not only by the page.
- **Alternatives Rejected:**
  - Separate functions for publishing contributors' texts: two ways to publish that must be kept alike.
  - Letting the state follow a little later: a contributor could take back a text that is already public.

## ADR-003: Torgny makes its own links and sends its own e-mails for getting in

- **Context:** Supabase's own invitation has one sender, one template and one setting for how long a link is valid, and Fulcrum shares them all. The link is valid for one hour unless the setting is changed. You have decided on 7 days for an invitation and one hour for a forgotten password. An invitation must stop working at once when access is removed (AC6.1.7), and the e-mail must be in the person's language.
- **Decision:** ContributorAccess makes a random code of its own for each link and stores only its fingerprint. MailDelivery sends the e-mail with Resend. When the person has opened the link and chosen a password, a server function checks the code and asks Supabase Auth to make the account, or to set the password if it is forgotten. The page then signs in with the address and the password. Supabase Auth keeps all accounts and passwords, as today. (Changed in Contract Design. It first said that a one-time key from Supabase Auth would sign the person in.) An account for a new person is made when the code is used, not when they are invited.
- **Consequences:**
  - Better: no shared setting has to change, so Fulcrum is not affected (NFR3). An invitation that is never used leaves no account behind. Programs that open links in e-mails to check them do not use up the code.
  - Worse: Torgny must itself take care of codes that are long, random, used once, limited in time and in number of attempts.
  - Security: whoever has the link can choose the password until it is used or expires. The code is therefore never logged, is not sent on to other sites, and is removed from the address when the page opens. A password link gives access to an existing account, also in Fulcrum, so it is valid for only one hour, and the page always gives the same answer. This part needs the closest review of all.
  - The password passes through Torgny's server function on its way to Supabase Auth. It is never stored or logged there.
- **Alternatives Rejected:**
  - Supabase's own invitations: the template and the time are shared with Fulcrum, and an editor cannot stop a link that has been sent.
  - A Supabase project of Torgny's own: solves the sharing, but moves the whole site and all editors' accounts.
  - Handling passwords in Torgny's own tables: a risk that nothing here calls for.

## ADR-004: A picture is stored once, and who may open it is decided each time

- **Context:** Today's image storage is open to everybody who has an address. A contributor's picture must be closed until the text is public, also when a time has been set, and closed again when the text is taken down (FR5.3, AC5.4.1). Nothing runs at the moment when a scheduled article becomes public: it is simply shown from that time.
- **Decision:** Pictures from contributors are kept in a storage of their own that is not open. ContributorPictures decides each time somebody asks: the contributor for their own, editors for what is in the version they can open, and everybody for what is in the version that is public right now.
- **Consequences:**
  - Better: pictures and text open and close at the same moment. Nothing can be copied halfway or forgotten in an open place.
  - Worse: every picture that a reader opens has to be checked. The answer must be saved for a short time close to the reader, and a picture can therefore remain for a few minutes after a text is taken down. The time is set in the NFR stages.
  - Contract Design must choose how the address looks. Lists, link previews and Netlify's image service must be able to use it.
  - Security: the rule is in one place and is tested for a visitor, another contributor, an editor and somebody whose access has been removed.
- **Alternatives Rejected:**
  - Copying the pictures to the open storage at publication: a scheduled text would have open pictures before its time, or a job would have to copy them at the right minute.
  - Addresses that nobody can guess in the open storage: the requirement says that knowing the address is not enough.

## ADR-005: A profile has a time from which it is visible

- **Context:** Today everybody can read every profile as soon as it is saved. A new profile must be hidden until the contributor's first text is public, also when a time has been set (AC5.2.2). Profiles that exist today must stay visible.
- **Decision:** Each profile gets a time from which it is visible. Existing profiles, and those made with "Lägg till skribent", are visible at once. For an invited person the time follows the first text that is published or scheduled. It is cleared if that time is cancelled before it has passed. The rule for reading, in the database, shows only profiles whose time has come.
- **Consequences:**
  - Better: the same way of thinking as for articles, which are also shown from a time. Nothing has to run at the right minute.
  - Worse: publishing must also change the profile. The rule for reading a table that is open today is changed, so all public pages with profiles must be tested again.
  - Security: account and e-mail address are not stored with the profile, because everything there can be read by everybody once it is visible.
- **Alternatives Rejected:**
  - Working out from the articles whether a profile should be visible: it would disappear when the only text is taken down, and existing profiles without articles would be hidden.
  - Keeping hidden profiles in a separate table until they are public: one more thing to move at the right moment.

## ADR-006: The database decides what a person may do, at every call

- **Context:** Being signed in and being an editor are the same thing in the tool today. Now there are editors, contributors who are invited, active or removed, and Fulcrum users without access. You have decided that contributors write inside the editor tool.
- **Decision:** Every new database function asks ContributorAccess or today's check for editors who is calling, right then. The sign-in itself carries no role. ToolEntrance uses the same answer to choose pages. Contributors and editors have separate functions, and no function serves both. The code for each side is loaded only by those who need it.
- **Consequences:**
  - Better: a removal counts from the next call (AC6.1.2). A mistake in a page cannot show another person's text.
  - Worse: some functions look alike. Each needs its own access tests, which the project's rules require anyway.
  - Security: a person has one role. An editor cannot be invited, and a contributor who becomes an editor must first have their access as a contributor removed.
- **Alternatives Rejected:**
  - The role in the sign-in: it lasts until the sign-in is renewed, so a removed person could go on for up to an hour.
  - Making contributors a kind of editor with fewer rights: everything that asks "is this an editor" today would let them in.

## ADR-007: New e-mails get a queue of their own

- **Context:** A decision must count even if the e-mail cannot be sent, with new attempts every hour for three days (FR9.4). The contact form already does this for its own messages. An invitation is different: the editor waits for the answer, and the e-mail contains a code (AC1.1.5).
- **Decision:** MailDelivery gets a queue for e-mails about texts, filled in the same step as the decision. E-mails with a code are sent directly, are never stored, and tell the person if they failed. The contact form is left as it is. The code that calls Resend is shared.
- **Consequences:**
  - Better: no change to a contact form that works. No codes in the database.
  - Worse: two queues that look alike, and two things for the monitor to ask about.
  - Security: the queue holds an address and a headline until the e-mail has been sent. The address is then removed.
- **Alternatives Rejected:**
  - One queue for everything: messages from visitors are kept for 12 months under rules of their own, and the change could break the form.
  - Sending directly from the decision: a failure at Resend would stop an editor from deciding.

## ADR-008: Each part deletes its own old data

- **Context:** Declined texts, former contributors' texts, their data, unused invitations and pictures are deleted at different times (FR11). A text that has once been public is never deleted by age (FR11.7). An account can be shared with Fulcrum.
- **Decision:** ContributorTexts, ContributorAccess and ContributorPictures each have a nightly deletion of what they own, in that order. Each can be run again without harm, and says whether anything is late. The sign-in account is deleted last, and only if Torgny made it, nobody uses it in Fulcrum and it does not belong to an editor. If any of this is uncertain, the account is kept and the monitor says so.
- **Consequences:**
  - Better: a new kind of data gets its deletion where it is stored. If one fails, the others still run.
  - Worse: the times are in three places. The privacy policy must say the same, and a test compares them.
  - Security: files and accounts cannot be deleted in the same step as rows in the database. A deletion that stops halfway must go on the next night.
  - Fulcrum's use of an account is seen in two of its tables. See C12 in `contract-summary.md`.
- **Alternatives Rejected:**
  - One part that deletes everywhere: it would have to know how all the others store things.
  - Deleting by hand: the requirements say that it happens by itself.
