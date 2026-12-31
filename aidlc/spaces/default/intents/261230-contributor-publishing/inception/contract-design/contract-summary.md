# Contracts Between the Parts: contributors write for Torgny (US-0201)

How the six units talk to each other, to the public and to services outside Torgny. It builds on `unit-of-work.md`, `unit-of-work-dependency.md`, `components.md` and `requirements.md`, and on your two answers in `contract-design-questions.md`. "Unit" is one of the six parts of the work, U1 to U6.

**In short.** There are twelve contracts. Most are database functions that answer with a fixed list of outcomes, as the editor tool's functions do today. Three server functions do what the database cannot: `access` handles accounts, `mail` sends e-mails and `pictures` shows pictures. Everything only adds to what exists.

## Contracts

| # | Contract | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|---|
| C1 | Who is this, and what may they do now | U1, extended in U2 | U2, U3, U4, U5, U6 | Database function, synchronous | U1 |
| C2 | Getting in | U1, extended in U2 and U6 | The tool's pages, U2, U6 | HTTPS, server function `access` | U1 |
| C3 | The contributor's text | U1, extended in U3, U4 and U5 | The contributor's pages, U3, U4, U5, U6 | Database functions, synchronous | U1 |
| C4 | Handing over a text | U1, extended in U3 and U5 | U3, U4, U5, U6 | Inside the database, same transaction | U1 |
| C5 | The editor's decision | U3, extended in U5 and U6 | The editors' pages, U4, U5, U6 | Database functions, synchronous | U3 |
| C6 | E-mails | U1 directly, U5 with a queue | U2, U3, U6 | Shared code and queue, server function `mail` | U5 |
| C7 | When a profile is visible | U3 | U5, U6, External: public web | Rule for reading a public table | U3 |
| C8 | Pictures | U4 | U5, U6, External: public web | HTTPS, server function `pictures` | U4 |
| C9 | Leaving and deleting | U6 | The editors' pages, U4 | Database functions and nightly jobs | U6 |
| C10 | Terms and policy | U2 for the terms, U6 for the policy | U6, External: public web | Shared text with a version | U2 |
| C11 | Is anything late | U5, extended in U6 | External: the monitor | HTTPS, server functions | U5 |
| C12 | Accounts shared with Fulcrum | External: Fulcrum | U1, U2, U6 | Reading two of Fulcrum's tables | U6 |

## Rules for All Contracts

**Answers**

- A database function answers `{ "outcome": "<word>", … }`. What a person can do something about is an outcome and not an error.
- No right at all is an error, as today: HTTP 401 without a sign-in and 403 without the right. A text that belongs to somebody else answers `not_found`, so that nobody learns that it exists.
- Names are in snake_case in the database and on the wire, and in camelCase in the browser. Times are UTC in ISO 8601. Languages are `sv` and `en`.

**Saving**

- Every change names the `revision` it began from. If the text has changed since, the answer is `conflict` and nothing is overwritten.
- The same call sent again after a lost answer gives the same outcome and does nothing twice.

**Locks**

- Always in this order: the lock for article addresses, the article, the text, the contributor. Every function follows it, so two people never wait for each other for ever.

**Time**

- The browser waits 15 seconds and then says that no answer came (NFR7). It then asks what happened before the person can try again.
- A call to Resend or Supabase Auth is given 10 seconds.
- Nothing in the browser tries again by itself. Only the queue for e-mails and the nightly jobs do.

**Privacy**

- Logs hold ids and codes, never texts, names, addresses, comments, passwords or codes from links.
- Every function in the database is closed to everybody and then opened for exactly those who need it: signed-in people for `contributor_*` and `editorial_*`, and the server's own key for the rest.

## C1: Who is this, and what may they do now

```yaml
schema: shared database functions
owner: U1
functions:
  public.tool_me:
    called_by: signed-in person
    input: {}
    answer:
      one_of:
        - { role: editor, name: string }
        - role: contributor
          contributor_id: uuid
          name: string
          language: sv | en
          terms: { must_accept: boolean, version: string }   # from U2. Missing means nothing to accept
        - { role: none }          # also for a removed contributor and a Fulcrum user
  public.contributor_accept_terms:            # U2
    called_by: signed-in contributor
    input: { p_version: string }
    outcomes: [accepted, newer_version]
internal:
  editorial.require_contributor:
    input: { p_to_write: boolean }
    answer: contributor_id
    error_403: not a contributor, or the access is removed
    outcome_when_terms_are_missing: terms_required      # every function that writes passes it on, from U2
state:
  invited: accepted_at is empty and removed_at is empty
  active: accepted_at is set and removed_at is empty
  removed: removed_at is set
```

- The database is asked at every call. Nothing in the sign-in itself says what a person may do.
- `removed_at` is in the table and is checked from U1, so every unit can test a person whose access was removed. U6 adds the button.
- In U1, choosing a password sets `accepted_at`. From U2, accepting the terms does. Every unit's tests make their contributors with one shared helper, which U2 changes in one place.
- `editorial_me` stays as it is, for tools that were open before the deploy.

## C2: Getting in

```yaml
openapi: 3.1.0
info: { title: access, version: 1.0.0 }
paths:
  /functions/v1/access:
    post:
      description: One address. The field "action" says what is asked for.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              oneOf:
                - { $ref: '#/components/schemas/Invite' }
                - { $ref: '#/components/schemas/Resend' }
                - { $ref: '#/components/schemas/Open' }
                - { $ref: '#/components/schemas/Use' }
                - { $ref: '#/components/schemas/Forgot' }
      responses:
        '200': { description: An outcome, listed for each action below }
        '400': { description: The request is not in the right form }
        '401': { description: The action needs an editor's sign-in }
        '403': { description: Signed in, but not as an editor }
        '500': { description: Something failed. Nothing is said about what }
components:
  schemas:
    Invite:            # U1. Editors
      type: object
      required: [action, id, name, email, language]
      properties:
        action: { const: invite }
        id: { type: string, format: uuid, description: Chosen by the page, so that a repeated call invites once }
        name: { type: string, maxLength: 200 }
        email: { type: string, maxLength: 254 }
        language: { enum: [sv, en] }
      x-outcomes: [sent, not_sent, limit, already_invited, already_active, is_editor, was_removed]
    Resend:            # U1. Editors. Also after access is given back (U6)
      type: object
      required: [action, contributor_id]
      properties:
        action: { const: resend }
        contributor_id: { type: string, format: uuid }
      x-outcomes: [sent, not_sent, limit, state_changed]
    Open:              # U1. Anybody with a link. Does not use it up
      type: object
      required: [action, code]
      properties:
        action: { const: open }
        code: { type: string, minLength: 43, maxLength: 43 }
      x-outcomes: [invitation, password, invalid]
    Use:               # U1. Anybody with a link
      type: object
      required: [action, code, password]
      properties:
        action: { const: use }
        code: { type: string, minLength: 43, maxLength: 43 }
        password: { type: string, maxLength: 72 }
      x-outcomes: [done, password_refused, account_exists, invalid]
      x-done: { email: The address to sign in with }
      x-password-refused: { reasons: [too_short, too_common] }
    Forgot:            # U2. Anybody
      type: object
      required: [action, email, language]
      properties:
        action: { const: forgot }
        email: { type: string, maxLength: 254 }
        language: { enum: [sv, en] }
      x-outcomes: [received]
```

- **A code** is 32 random bytes. Only its SHA-256 fingerprint is stored. It is valid for 7 days for an invitation and one hour for a password, and is used once. A new one, or a removal, stops the earlier one.
- **`use` in four steps:** reserve the code, check whether the address has an account, make the account or set the password, and mark the code as used. If the password is refused the code is released, so the person can try again (AC1.2.2). If the access was removed in the meantime, a new account is deleted again and the answer is `invalid`.
- **An invitation never changes an account that exists.** The check is made when the code is used. The answer is then `account_exists`, and the page asks the person to sign in.
- **`forgot`** answers `received` for every address, before it looks anything up. An e-mail is sent only to an editor or a contributor who has access right then.
- **After `done`** the page signs in with the address and the new password. The server function never gives out a sign-in.
- **The code in the link** comes after `#` in the address: `/redaktion/losenord#kod=…`. That part is never sent to a server, so it is in no log.
- **The function checks the sign-in itself**, as `write-draft` does. The platform's own check is off, since `open`, `use` and `forgot` are for people who are not signed in.

## C3: The contributor's text

```yaml
schema: shared database functions
owner: U1
called_by: signed-in contributor, for their own texts only
types:
  content:            # the same names as in today's articles. All are in the table from U1
    language: sv | en | null
    headline: string, max 300
    standfirst: string, max 2000
    body: string, max 200000
    lead_image_url: string | null       # empty until U4
    lead_image_alt: string | null       # empty until U4
    lead_image_credit: string | null    # empty until U4
    suggested_format: analysis | column | explainer | interview | null
    suggested_section: one of today's sections | null
  state: draft | waiting | returned | declined | scheduled | published
  text:
    id: uuid
    revision: integer
    state: state
    content: content
    saved_at: time
    changed_by_editor: boolean          # from U3
    publish_at: time | null             # from U3
    article_address: string | null      # from U4, when published
    once_public: boolean                # from U3
    taken_down_at: time | null          # from U5
    delete_on: date | null              # from U4, for a declined text
    decisions: [record]                 # from U3. See C5
functions:
  public.contributor_texts:   { input: {}, answer: "[text without body and decisions], last changed first" }
  public.contributor_text:    { input: { p_id: uuid }, answer: "text | null" }
  public.contributor_save:
    input: { p_id: uuid, p_revision: integer | null, p_content: content }
    outcomes: [saved, conflict, state_changed, problems, not_found, terms_required]
  public.contributor_submit:
    input: { p_id: uuid, p_revision: integer }
    outcomes: [submitted, conflict, state_changed, problems, not_found, terms_required]
  public.contributor_take_back:           # U3
    input: { p_id: uuid }
    outcomes: [taken_back, state_changed, not_found]
  public.contributor_delete:              # U4
    input: { p_id: uuid, p_revision: integer }
    outcomes: [deleted, conflict, state_changed, once_public, not_found]
problems: "[{ field, reason: missing | too_long | invalid, detail }]"      # as for articles today
```

- The page chooses the id of a new text, and `p_revision` is null the first time.
- `state_changed` comes with the text as it is now, so that the page can say what has happened.
- `conflict` comes with when the text was changed. Keeping what is on the page means saving again with the newer revision.
- `scheduled`, `published` and `once_public` are worked out from the article's time of publication. They are never stored, because nothing runs at the moment when a set time comes.
- **Editors have no function that reads a text from here.** They read the article, which is a copy.

## C4: Handing over a text

```yaml
schema: internal database functions, called in the same transaction
owner: U1
article_marks:                 # new columns in editorial.articles
  from_contributor: uuid | null      # the contributor. Never changed afterwards
  held_by: editors | contributor     # "contributor" means closed for editors
  accepted_at: time | null           # from U3. First time published or scheduled
functions:
  editorial.copy_to_article:   { from: text, to: article, copies: content, by: U1 }
  editorial.copy_to_text:      { from: article, to: text, copies: content, by: U3 }
  editorial.article_happened:
    input: { p_article: uuid, p_event: event, p_actor: uuid, p_at: time | null }
    called_by: [editorial_publish, editorial_unpublish, editorial_archive, editorial_restore, editorial_save, editorial_delete]
events:
  accepted:      { by: U3, when: published or given a time, then: the text becomes the accepted version }
  time_changed:  { by: U3, when: a scheduled article gets a new time }
  taken_down:    { by: U5, when: unpublished, unscheduled or archived, then: the text becomes a draft with the newest public or accepted version }
  saved:         { by: U5, when: an editor saves a text that was taken down and not changed by the contributor, then: the text gets the same content }
  deleted:       { by: U5, when: deleted permanently, then: the text and its record are deleted }
new_outcomes_in_todays_functions:
  closed:                 the contributor holds the text
  contributor_protected:  somebody tried to change whose the article is, or its label
```

- **The first submission** makes an article with the same id, with the label for contributors and an address made from the headline. A later submission replaces the content and keeps the address, and the section and format the editor has chosen.
- **What is copied** is `content` from C3, with the picture's address, description and photographer. The pictures themselves are not copied. U5 can therefore give a text back with its pictures without knowing how U4 stores them.
- **A closed article** is refused by the database for every function that reads or changes an article's text, today's and new. One test calls each `editorial_*` function with a closed article.
- **The list of articles** leaves out articles that have never been accepted. For the others that belong to a contributor it gets a field `contributor_state`: `waiting`, `returned`, `declined`, `unchanged` or `working`.
- **Archiving:** the contributor's first save takes the article out of the archive in the same step and records it, since an archived article refuses every change today.
- **A test that exists today** counts the `editorial_*` functions and expects 33. Each unit that adds one changes the number.

## C5: The editor's decision

```yaml
schema: shared database functions
owner: U3
called_by: signed-in editor
types:
  record:
    kind: submitted | taken_back | returned | declined | accepted | time_changed | taken_down
    at: time
    by: string | null             # the editor's name. Contributors get null for editors
    comment: string | null
    publish_at: time | null
  waiting_text: { id, contributor_name, headline, language, submitted_at, submitted_before: boolean, profile_missing: boolean }
functions:
  public.editorial_waiting:       { by: U1, answer: "{ count, texts: [waiting_text] }, oldest first" }
  public.editorial_submission:    { by: U1, input: { p_id: uuid }, answer: "article, suggested format and section, contributor, and records from U3" }
  public.editorial_past_submissions: { by: U3, input: { p_before: time | null }, answer: "20 at a time, without the text" }
  public.editorial_records:       { by: U3, input: { p_id: uuid }, answer: "[record], also for a closed article" }
  public.editorial_return:        { by: U3, input: { p_id: uuid, p_revision: integer, p_comment: string }, outcomes: [done, comment_missing, conflict, state_changed, not_found] }
  public.editorial_decline:       { by: U3, input: { p_id: uuid, p_revision: integer, p_comment: string }, outcomes: [done, comment_missing, conflict, state_changed, not_found] }
  public.editorial_connect_profile: { by: U3, input: { p_contributor: uuid, p_profile: uuid }, outcomes: [done, profile_taken, not_found] }
  public.editorial_access:        { by: U1, answer: "[{ contributor_id, name, language, state, since, email, was_sent, profile_id }]" }
todays_functions: [editorial_save, editorial_publish, editorial_unpublish, editorial_archive, editorial_restore, editorial_delete]
```

- Saving, publishing and setting a time use today's functions. There is one way to publish.
- `state_changed` says who did what and when, for "Någon hann före".
- A comment is 1 to 2 000 characters.
- Connecting a profile also gives the byline to every article of that contributor that lacks one.
- `email` is given to editors only, and only here.

## C6: E-mails

```yaml
asyncapi: 3.0.0
info: { title: mail, version: 1.0.0 }
channels:
  outgoing_mail:
    description: A table in the closed schema. A row is added in the same transaction as the decision, from U5.
    messages:
      about_a_text:
        payload:
          type: object
          required: [id, kind, text_id, recipient, language, headline, created_at]
          properties:
            id: { type: string, format: uuid }
            kind: { enum: [submitted, returned, declined, published, time_set, time_changed, not_published] }
            text_id: { type: string, format: uuid }
            recipient: { type: string, description: Removed when sent or given up }
            contributor_name: { type: string, description: Only for submitted. Removed with the address }
            language: { enum: [sv, en] }
            headline: { type: string }
            publish_at: { type: string, format: date-time }
operations:
  sendWaiting:
    action: receive
    channel: { $ref: '#/channels/outgoing_mail' }
    description: The database asks the server function "mail" to send right after the decision, and again every hour for three days.
x-direct:
  description: Shared code, from U1. Used by "access" for e-mails with a code. Never stored.
  kinds: [invited, invited_has_account, new_password]
  answer: null when Resend has taken it, otherwise a code such as http_422 or unreachable
x-sender:
  from: Torgny <torgny-magasin@inbox.auctum.se>
  reply_to: torgny-magasin@auctum.se
  to_for_submitted: torgny-magasin@auctum.se
```

- **The sender** is today's address, as you chose. It is already in use by the contact form, from a domain that is verified at Resend.
- **Sent once:** each e-mail has a key that never changes, which Resend uses to refuse a second copy within 24 hours.
- **`U5` turns events into e-mails.** U3 only writes the record of decisions, and U5 adds the row in the queue at the same place. U3 therefore works without U5.
- **Two limits:** one for e-mails with a code and one for e-mails about texts, counted for each 24 hours. The numbers are set in the NFR stage. An e-mail about a text that meets the limit waits, and an invitation answers `limit`.
- **The contact form** keeps its own queue and limit. The call to Resend is moved to shared code, and the form's tests must pass unchanged.

## C7: When a profile is visible

```yaml
schema: shared table
owner: U3
table: public.contributors
new_column:
  visible_from: { type: time, null_means: hidden, existing_rows: set to when they were made }
rule_for_reading: visible_from is set and has passed       # replaces "everybody can read every row"
set_by:
  adding a profile with "Lägg till skribent": now
  a profile for an invited person: null
  accepted | time_changed | taken_down:
    the earliest time among the contributor's public and scheduled articles, until that time has passed. Then never changed
not_here: [email, account, state of access]
```

- The function `articles`, link previews and search read with the public key, so the rule covers them. A database function that runs with the owner's rights goes past the rule and must repeat it. Each of today's is checked in U3.
- An article that does not come from the contributor cannot get a byline with a profile that is not visible.

## C8: Pictures

```yaml
openapi: 3.1.0
info: { title: pictures, version: 1.0.0 }
paths:
  /bilder/{text}/{picture}:
    get:
      description: >
        A picture from a contributor, for readers. The address is on Torgny's own site, which passes
        it on to the server function "pictures". This is the address that is stored in the text.
      parameters:
        - { name: text, in: path, required: true, schema: { type: string, format: uuid } }
        - { name: picture, in: path, required: true, schema: { type: string, pattern: '^[0-9a-f-]{36}\.(jpg|webp)$' } }
      responses:
        '200':
          description: The article with the same id is public right now, and uses the picture
          headers: { Cache-Control: { schema: { const: 'public, max-age=300' } } }
          content: { image/jpeg: {}, image/webp: {} }
        '404':
          description: Everything else. The same answer whether or not the picture exists
          headers: { Cache-Control: { schema: { const: no-store } } }
x-storage:
  place: contributor-pictures       # not open to the public
  name: '{text}/{picture}'
  add: a contributor, for a draft or returned text of their own, JPEG or WebP of at most 5 MB
  read:
    contributor: pictures in their own texts, while they have access
    editor: pictures that are used in an article they can open
  replace_or_delete: nobody. The nightly job does it
```

- **A chosen file** may be a JPEG, PNG or WebP of at most 10 MB. The page scales it down and draws it again, as today, so what is stored is smaller and has no hidden information.
- **People who are signed in** read a picture with their sign-in, straight from the storage. The public address never answers for a picture that is not public.
- **Five minutes** is how long a saved copy can remain after a text is taken down. The NFR stage may change the number.
- **A picture belongs to its text.** Used in another article, it is not shown to readers. The check before publication says so.
- **The nightly job** deletes a picture that is more than 24 hours old and that is used in no text, article or kept version, or whose text is gone.

## C9: Leaving and deleting

```yaml
schema: shared database functions and jobs
owner: U6
functions:
  public.editorial_removal_preview: { input: { p_contributor: uuid }, answer: "{ to_delete, delete_on, to_take_back, public, unsubmitted_changes }" }
  public.editorial_remove_access:   { input: { p_contributor: uuid }, outcomes: [removed, state_changed, not_found] }
  public.editorial_restore_access:  { input: { p_contributor: uuid }, outcomes: [active, must_be_invited, state_changed, not_found] }
changed:
  editorial_delete: an administrator, for a contributor's article that has once been public. It need not be archived, but must not be published or scheduled
in_the_same_transaction_as_a_removal:
  - every link stops working
  - waiting texts are taken back
nightly:
  - { step: texts, deletes: "declined 12 months ago, or 30 days after a removal", with: "the article and its link to the profile, unless accepted or once public" }
  - { step: unsubmitted changes, after: 30 days, then: the article is open for editors as last public or accepted }
  - { step: pictures, by: C8 }
  - { step: people, after: 12 months, deletes: "name, address, records, and a profile that was never visible" }
  - { step: accounts, after: people, by: "the server function access, action clean", rule: C12 }
```

- **Removal and submission** lock the same contributor, so one of them comes first. A submission after the removal is refused.
- **What remains after 12 months** is a row with an id and dates, without name and address. The published texts and the accepted terms point to it.
- **`must_be_invited`** is for somebody who never accepted the terms. The page then calls `resend` in C2.
- **Each step** can be run again without harm and remembers when it last succeeded.

## C10: Terms and policy

```yaml
schema: shared text
owner: { terms: U2, policy: U6 }
addresses: { terms: /skribentvillkor, policy: /integritetspolicy }
version: { form: "YYYY-MM-DD", same_in: [the page, "editorial.terms_versions"], checked_by: a test }
editorial.terms_versions: { version: string, must_be_accepted: boolean }
rule: a contributor must accept the newest version where must_be_accepted is true
```

- Both pages can be read without an account and are found by search engines.
- The times in the policy are compared with C9 by a test.

## C11: Is anything late

```yaml
openapi: 3.1.0
info: { title: status for the monitor, version: 1.0.0 }
paths:
  /functions/v1/mail:
    post:
      requestBody: { content: { application/json: { schema: { properties: { action: { enum: [status, send] } } } } } }
      responses:
        '200': { description: 'status: { "waiting": boolean }, an e-mail has waited for more than two hours. send: { "outcome": "started" }' }
  /functions/v1/access:
    post:
      requestBody: { content: { application/json: { schema: { properties: { action: { enum: [status, clean] } } } } } }
      responses:
        '200': { description: 'status: { "late": boolean, "uncertain_account": boolean }, from U6. clean: { "outcome": "started" }' }
```

- The answers are true or false, never numbers, names or addresses. Anybody can call these actions, as with the contact form today. `send` and `clean` do only what is due anyway.

## C12: Accounts shared with Fulcrum

You let me look at how Fulcrum's tables are built. I read the names of tables and columns and how they are linked, in the live database, and no contents.

```yaml
schema: what Torgny reads from Fulcrum
provider: Fulcrum
owner_of_this_description: U6
an_account_is_used_in_fulcrum_when:
  - fulcrum.readers has a row with its user_id
  - fulcrum.invitations has a row with its e-mail address
delete_only_when: [made_for_torgny, not used in Fulcrum, not in editorial.editors]
if_the_schema_exists_but_a_table_or_column_does_not: keep the account, and say uncertain_account in C11
if_the_schema_does_not_exist: not used. This is the case in CI
```

- **Why it matters:** `fulcrum.readers` is linked to the account so that it is deleted together with it. Deleting an account that Fulcrum uses would silently remove a reader there.
- `editorial.editors` counts also for a former editor, because 20 columns in Torgny point to it.
- Torgny only reads. It never writes in Fulcrum's tables.

**What Torgny uses from others**

| Service | What | If it fails |
|---|---|---|
| Supabase Auth | Making an account with a confirmed address and a password, setting a password, deleting an account | `use` answers 500 and the code still works. A deletion is tried again the next night |
| Resend | Sending an e-mail | A code is not sent: the editor sees `not_sent`. Others wait in the queue |
| Supabase Storage | Storing, reading and deleting pictures | The page says that the picture could not be uploaded, and keeps the text |

## Contract Ownership Rules

- The owner in the table decides what the contract says. A unit that extends a contract writes the addition here first.
- Changes only add: a new field, a new outcome or a new function. Pages ignore fields they do not know.
- An outcome that a page does not know is shown as "something went wrong", and the text stays on the page.
- A field or outcome is removed only when nothing that is live uses it, and in a later release.
- The database is deployed before the server functions, and they before the site. Each must work with the version of the next that is still live.
- A unit that makes a server function also adds it to the deploy steps in `.github/workflows/ci.yml`, with a check after the deploy.
- Each contract has tests on the provider's side. For the database they run in CI.
- The first slice includes one test that runs the whole chain in CI against a real database, sign-in and server functions. The address of the e-mail service is a setting that only CI changes. A small stand-in there receives the e-mail, so the test can read the link.

## Alternatives Rejected

- **One server function for everything:** more code between the page and the database, and a second place that decides who may do what.
- **Letting pages read and write tables directly:** today's rule is that every change goes through a function, and the states need it.
- **Pictures at an address in Supabase:** the address is stored in texts for many years. With one on Torgny's own site, the storage can be moved.
- **A one-time key from Supabase Auth** after the code: ADR-003 said so. Making the account and signing in with the password is simpler, uses only documented calls, and lets a person try again with the same link. ADR-003 is changed.
- **Finding Fulcrum's accounts through every table that points to an account:** it would work without knowing Fulcrum's names, but misses `fulcrum.invitations`, where a person has only an address.

## Open Questions

| Contract | Question | Blocks |
|---|---|---|
| C2 | How long must a password be, and does Supabase Auth refuse common ones on the live project? The mockups say at least 12 characters | U1, settled in its design |
| C2 | Does setting a new password end sign-ins on other devices? If not, Torgny must do it | U2 |
| C6 | How many e-mails a day may be used, given the limit that is shared with Fulcrum and the contact form? | U1 and U5, in the NFR stage |
| C8 | Can Netlify's image service, which link previews use, fetch a picture from `/bilder/`? If not, it gets the address of the server function instead. The address in the texts does not change | U4 |
