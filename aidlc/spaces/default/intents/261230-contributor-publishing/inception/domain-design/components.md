# Components: contributors write for Torgny (US-0201)

The parts of the system that this work adds or changes, from `requirements.md`, `stories.md`, `architecture.md`, `component-inventory.md` and `team-practices.md`. The larger choices, with what was chosen away, are in `decisions.md`.

**In short.** A contributor's text and the editors' article are two copies with one id. A contributor writes in their own copy, which no editor can open. Submitting hands a copy to the editors, who then work with it as with any article. Returning it copies it back. Five parts are new, one is separated from what exists, and seven are extended. Existing parts that are not named here do not change.

**How to read this.** A part is code with a task of its own, not something that is installed. "Depends on" means that a part asks another for something. Everything that runs in the browser reaches the database through `src/resources/`, as the team's rules say. That layer gets new calls but no task of its own, so it is not drawn.

## Component Catalogue

```yaml
components:
  - name: ContributorAccess
    summary: "Who is a contributor, and may they act right now"
    behaviour: >
      Every editor can invite, send again, remove access and give it back. Nobody else can. A person is invited
      until the terms are accepted for the first time, then active, and removed when an editor says so. The state is
      read from the database at every call, never from the sign-in, so a removal counts at once. An address that
      belongs to an editor, or to somebody who is already invited or active, is refused. An invitation link carries
      a code of its own that is valid for 7 days, works once, and stops working when a new one is sent or the access
      is removed. A link for a forgotten password works the same way for one hour, for contributors and editors.
      Only a fingerprint of a code is stored. Asking for a password link always gets the same answer. If the address
      already has an account, the invitation asks the person to sign in, and nothing in the account is changed. A
      person whose account was made for Torgny gets it when they use the code, not when they are invited. Writing is
      refused until the newest terms that must be accepted have been accepted. Twelve months after the access ended,
      or after an unused invitation was last sent, the name, address and account are deleted. The account is kept if
      it is used in Fulcrum or belongs to an editor.
    responsibilities:
      - "Inviting, sending again, removing and giving back access"
      - "Codes for invitations and forgotten passwords"
      - "Which version of the terms must be accepted, and who has accepted what and when"
      - "The answer to \"who is this, and what may they do now\" for every other part"
      - "Deleting its own data and the sign-in account when the time is up"
    depends_on:
      - component: ContributorProfiles
        interaction: "Connects a profile that nobody has, frees it, and deletes one that was never public"
        style: sync
      - component: MailDelivery
        interaction: "Sends the invitation or the password link while the editor or the person waits"
        style: sync
    dependents:
      - component: ContributorTexts
        interaction: "Asks who is calling and whether they may write"
      - component: EditorialWorkspace
        interaction: "Invites, removes and lists contributors"
      - component: ToolEntrance
        interaction: "Asks who the person is, uses codes, asks for password links and accepts terms"
      - component: OperationsMonitor
        interaction: "Asks whether a deletion is late"
    external_dependencies:
      - name: Supabase Auth
        kind: other
        purpose: "Accounts and passwords, shared with Fulcrum"
      - name: Scheduled jobs in the database
        kind: other
        purpose: "The nightly deletion"
    entities:
      - name: Contributor
        identifier: contributorId
        attributes: [accountId, name, emailAddress, messageLanguage, profileId, invitedBy, lastSentAt, acceptedAt, removedAt, accountMadeForTorgny]
        references:
          - entity: Profile
            owned_by: ContributorProfiles
            relationship: "each contributor has at most one profile, and a profile at most one contributor"
      - name: AccessLink
        identifier: codeFingerprint
        attributes: [purpose, accountId, contributorId, sentAt, validUntil, usedAt]
      - name: TermsVersion
        identifier: version
        attributes: [date, mustBeAccepted]
      - name: TermsAcceptance
        identifier: acceptanceId
        attributes: [contributorId, version, acceptedAt]
  - name: ContributorTexts
    summary: "A contributor's text from first draft to decision"
    behaviour: >
      A contributor can read and change only their own texts, and editors can never read a text that has not been
      submitted. A text is a draft, waiting, returned, declined, scheduled or published. Submitting checks that
      language, headline, introduction, text and picture descriptions are there, hands a copy to EditorialArticles
      and records the submission. The contributor then reads what they submitted and cannot change it. Taking back,
      returning and declining copy the editors' version back to the contributor and close the article for editors.
      Returning and declining need a comment. When the article is published, scheduled, taken down, archived or
      deleted, this part is told in the same step and changes the state of the text. When a text is accepted, the
      contributor's copy becomes the accepted version, so the submitted version is not kept. After a text is taken
      down, editors can change and publish the article until the contributor saves a change, and what they save is
      copied to the contributor. The first save by the contributor closes the article until the text is submitted
      again. If two things happen at once, the first counts and the other person is told what happened. A save names
      the version it began from and never overwrites a newer one. A text that has once been public is not deleted by
      the contributor or by age. When access is removed, waiting texts are taken back at once. After 30 days
      unpublished texts are deleted, unless they have once been public: then only the changes that were not
      submitted are deleted, and the article is opened for editors as it was last public or accepted. Declined texts
      are deleted after 12 months. The record of submissions and decisions is deleted 12 months after the access
      ended.
    responsibilities:
      - "The contributor's own copy of the text"
      - "The state of a text, and which steps are allowed from it"
      - "The record of submissions and decisions, with comments"
      - "What waits for a decision, oldest first, and how many"
      - "What a contributor is told by e-mail, and when"
      - "Deleting its own data when the time is up"
    depends_on:
      - component: ContributorAccess
        interaction: "Asks who is calling and whether they may write"
        style: sync
      - component: EditorialArticles
        interaction: "Hands over the text at submission, copies it back, and closes or opens the article for editors. Is told when the article is published, scheduled, taken down or deleted"
        style: sync
      - component: MailDelivery
        interaction: "Puts an e-mail in the queue in the same step as the decision"
        style: async
    dependents:
      - component: ContributorPictures
        interaction: "Asks whose text it is, and whether it can be changed now"
      - component: ContributorWorkspace
        interaction: "Reads, saves, submits, takes back and deletes texts"
      - component: EditorialWorkspace
        interaction: "Lists what waits, returns and declines, and shows earlier decisions"
      - component: OperationsMonitor
        interaction: "Asks whether a deletion is late"
    external_dependencies:
      - name: Scheduled jobs in the database
        kind: other
        purpose: "The nightly deletion"
    entities:
      - name: ContributorText
        identifier: textId
        attributes: [contributorId, language, headline, standfirst, body, leadPicture, leadPictureDescription, leadPictureCredit, suggestedFormat, suggestedSection, state, revision, savedAt, changedByEditor, changedSinceTakenDown, oncePublic]
        references:
          - entity: Contributor
            owned_by: ContributorAccess
            relationship: "each text belongs to one contributor"
          - entity: Article
            owned_by: EditorialArticles
            relationship: "a text that has been submitted has one article with the same id"
      - name: ReviewRecord
        identifier: recordId
        attributes: [textId, kind, actor, at, headline, comment, publishAt]
  - name: EditorialArticles
    summary: "The articles that editors work with and publish"
    behaviour: >
      As today: versions with a revision, the checks before publication, publishing, scheduling, taking down,
      archiving, kept versions and dates. New: an article that comes from a contributor is marked. For a marked
      article nobody can change the contributor or the label. It cannot be published without a finished profile.
      While it is closed, no editor can open the text, save or publish it, and the tool shows only the headline and
      the earlier decisions. A marked article that has never been accepted is not in the list of articles. An
      administrator can delete a marked article permanently in every state except published and scheduled, without
      archiving it first. Deleting it deletes the contributor's text too. Other articles work exactly as today.
    responsibilities:
      - "The editors' working version and the public version of every article"
      - "The checks before publication"
      - "The address of an article, which never changes once it has been public"
      - "The record of publications"
      - "Refusing work on an article that is closed"
    depends_on:
      - component: ContributorProfiles
        interaction: "Checks that the profile is finished, and tells it when a contributor's text becomes public"
        style: sync
    dependents:
      - component: ContributorTexts
        interaction: "Hands over the text at submission, copies it back, and closes or opens the article for editors. Is told when the article is published, scheduled, taken down or deleted"
      - component: ContributorPictures
        interaction: "Asks which pictures the editors' version and the public version use"
      - component: EditorialWorkspace
        interaction: "Saves, checks, publishes, takes down and deletes"
      - component: PublicSite
        interaction: "Reads public articles"
    entities:
      - name: Article
        identifier: articleId
        attributes: [slug, language, headline, standfirst, body, format, sections, contributorId, origin, leadImage, revision, fromContributor, closedForEditors, firstPublishedAt]
        references:
          - entity: Profile
            owned_by: ContributorProfiles
            relationship: "the byline of an article is one profile"
      - name: ArticleEvent
        identifier: eventId
        attributes: [articleId, action, actor, at, publishAt, content]
  - name: ContributorProfiles
    summary: "The public profile behind a byline"
    behaviour: >
      A profile has a time from which it is visible. A new profile for an invited person has none. When their first
      text is published or gets a time, the profile gets the same time, and a changed or cancelled time follows
      along until the time has passed. After that the profile stays visible. Profiles that exist today, and those
      made with "Lägg till skribent", are visible at once. A profile that is not visible is in no public answer. The
      e-mail address and the account are never stored here. Torgny's own profile, and one that another contributor
      has, cannot be connected.
    responsibilities:
      - "Name, role, presentation, topics and picture"
      - "From when the profile is visible to readers"
      - "Which profiles are finished, and which are free to connect"
    depends_on: []
    dependents:
      - component: ContributorAccess
        interaction: "Connects a profile that nobody has, frees it, and deletes one that was never public"
      - component: EditorialArticles
        interaction: "Checks that the profile is finished, and tells it when a contributor's text becomes public"
      - component: EditorialWorkspace
        interaction: "Writes and chooses profiles"
      - component: PublicSite
        interaction: "Reads visible profiles"
    entities:
      - name: Profile
        identifier: profileId
        attributes: [slug, name, role, biography, topics, language, imageUrl, visibleFrom]
  - name: ContributorPictures
    summary: "Pictures that contributors upload, and who may open them"
    behaviour: >
      A picture belongs to one text. It is stored once, in a place that is not open to the public. Who may open it
      is decided each time somebody asks: the contributor who uploaded it, as long as they have access; editors, if
      it is used in the version of the article that they can open; and everybody, if it is used in the version that
      is public right now. A picture in a text that is scheduled is therefore opened to readers at the same moment
      as the text, and closed when the text is taken down. A picture that an editor has removed never becomes
      public. JPEG, PNG and WebP of at most 10 MB are accepted, and only for a draft or returned text of one's own.
      Hidden information is removed before the picture is sent, as today. A picture that no text, article or kept
      version uses is deleted by the nightly job.
    responsibilities:
      - "Receiving and storing pictures from contributors"
      - "Deciding who may open a picture"
      - "Deleting pictures that nothing uses any more"
    depends_on:
      - component: ContributorTexts
        interaction: "Asks whose text it is, and whether it can be changed now"
        style: sync
      - component: EditorialArticles
        interaction: "Asks which pictures the editors' version and the public version use"
        style: sync
    dependents:
      - component: ContributorWorkspace
        interaction: "Uploads and shows pictures"
      - component: EditorialWorkspace
        interaction: "Shows pictures in texts that are not public"
      - component: PublicSite
        interaction: "Shows pictures in public texts"
    external_dependencies:
      - name: Supabase Storage
        kind: object-store
        purpose: "The files, separate from today's open image storage"
      - name: Scheduled jobs in the database
        kind: other
        purpose: "The nightly deletion"
    entities:
      - name: Picture
        identifier: pictureId
        attributes: [textId, fileType, uploadedAt]
        references:
          - entity: ContributorText
            owned_by: ContributorTexts
            relationship: "each picture belongs to one text"
  - name: MailDelivery
    summary: "E-mails to contributors and to the mailbox"
    behaviour: >
      Writes each e-mail from a fixed text in Swedish or English. An e-mail about a text has the headline, what has
      happened and a link to the tool, never the text or a comment. E-mails about texts are put in a queue and sent
      at once if possible, otherwise every hour for three days. E-mails with a code are sent directly and never
      stored, so the person who waits sees whether it worked. Has a limit per day of its own, so that the contact
      form and Fulcrum keep theirs. Logs only ids and codes. The address is removed when the e-mail has been sent or
      given up. Says how many have waited for more than two hours.
    responsibilities:
      - "The words of every e-mail to contributors and to the mailbox about texts"
      - "The queue and the new attempts"
      - "The limit per day"
    depends_on: []
    dependents:
      - component: ContributorAccess
        interaction: "Sends the invitation or the password link while the editor or the person waits"
      - component: ContributorTexts
        interaction: "Puts an e-mail in the queue in the same step as the decision"
      - component: OperationsMonitor
        interaction: "Asks how many e-mails wait too long"
    external_dependencies:
      - name: Resend
        kind: third-party-api
        purpose: "Sends the e-mails, as for the contact form"
      - name: Scheduled jobs in the database
        kind: other
        purpose: "New attempts every hour"
    entities:
      - name: OutgoingMail
        identifier: mailId
        attributes: [kind, recipient, language, headline, publishAt, createdAt, sentAt, attempts, lastFailure]
  - name: TermsAndPolicy
    summary: "The words of the terms and the privacy policy"
    behaviour: >
      The terms for contributors and the new privacy policy in Swedish and English, each with a version and a date.
      The version of the terms is the same as in ContributorAccess, and a test checks it. Can be read without an
      account.
    responsibilities:
      - "The text of the terms for contributors"
      - "The text of the privacy policy"
    depends_on: []
    dependents:
      - component: ToolEntrance
        interaction: "Shows the terms before the first text"
      - component: PublicSite
        interaction: "Shows both texts"
    entities: []
  - name: WritingParts
    summary: "Fields, preview and dialogs for writing"
    behaviour: >
      The body field, picture field, preview, list of what is missing, conflict message, warning for unsaved text
      and dialogs that the editor tool has today, made free of the editors' rights. Searching Wikimedia Commons and
      AI help are switched on only for editors. The preview shows the text as the article page does, from what is on
      the page.
    responsibilities:
      - "Parts of pages that both contributors and editors use"
      - "Removing hidden information from a picture before it is sent"
    depends_on: []
    dependents:
      - component: ContributorWorkspace
        interaction: "Fields, preview and dialogs"
      - component: EditorialWorkspace
        interaction: "Fields, preview and dialogs"
    entities: []
  - name: ContributorWorkspace
    summary: "The contributor's pages in the tool"
    behaviour: >
      Mina texter, writing, reading and previewing. Has only a contributor's own texts. Says what is missing at the
      right field. Keeps what is written when a save fails, when the sign-in ends, when terms must be accepted and
      when there is a conflict. Exists in Swedish and English.
    responsibilities:
      - "The list of a contributor's own texts"
      - "Writing, preview, submitting, taking back and deleting"
    depends_on:
      - component: ContributorTexts
        interaction: "Reads, saves, submits, takes back and deletes texts"
        style: sync
      - component: ContributorPictures
        interaction: "Uploads and shows pictures"
        style: sync
      - component: WritingParts
        interaction: "Fields, preview and dialogs"
        style: sync
    dependents:
      - component: ToolEntrance
        interaction: "Opens it for contributors"
    entities: []
  - name: EditorialWorkspace
    summary: "The editors' pages in the tool"
    behaviour: >
      As today, with Inkommet and its number on every page, a decision panel beside the text, a list of contributors
      with access, and labels for articles that a contributor has. The page for a submitted text uses the same
      fields and publishing panel as an article, with the decision panel as a part of its own.
    responsibilities:
      - "Inkommet, reading and deciding"
      - "Inviting, removing and giving back access"
      - "Profiles before they are visible"
    depends_on:
      - component: EditorialArticles
        interaction: "Saves, checks, publishes, takes down and deletes"
        style: sync
      - component: ContributorTexts
        interaction: "Lists what waits, returns and declines, and shows earlier decisions"
        style: sync
      - component: ContributorAccess
        interaction: "Invites, removes and lists contributors"
        style: sync
      - component: ContributorProfiles
        interaction: "Writes and chooses profiles"
        style: sync
      - component: ContributorPictures
        interaction: "Shows pictures in texts that are not public"
        style: sync
      - component: WritingParts
        interaction: "Fields, preview and dialogs"
        style: sync
    dependents:
      - component: ToolEntrance
        interaction: "Opens it for editors"
    entities: []
  - name: ToolEntrance
    summary: "Signing in, and coming to the right pages"
    behaviour: >
      Signs in with e-mail and password and asks ContributorAccess who the person is. An editor gets the editors'
      pages, an active contributor their own, an invited one the terms, and everybody else a page without access.
      The code in a link is read from the address, removed from it at once, and used only when the person has chosen
      a password. Asking for a password link gives the same answer for every address. Signing out clears what is on
      the page. The pages are not shown in search engines.
    responsibilities:
      - "Signing in and out"
      - "The pages for choosing and forgetting a password"
      - "The page where the terms are accepted"
      - "Choosing which pages a person gets"
    depends_on:
      - component: ContributorAccess
        interaction: "Asks who the person is, uses codes, asks for password links and accepts terms"
        style: sync
      - component: ContributorWorkspace
        interaction: "Opens it for contributors"
        style: sync
      - component: EditorialWorkspace
        interaction: "Opens it for editors"
        style: sync
      - component: TermsAndPolicy
        interaction: "Shows the terms before the first text"
        style: sync
    dependents: []
    external_dependencies:
      - name: Supabase Auth
        kind: other
        purpose: "Signing in and out"
    entities: []
  - name: PublicSite
    summary: "What readers see"
    behaviour: >
      As today, with profiles only from the time they are visible, and pictures from contributors in articles, on
      cards and in link previews. A new page with the terms, and the new privacy policy. Shows the name, the profile
      and the existing label "Skribent". Loads none of the code for contributors or editors.
    responsibilities:
      - "Articles, lists, search, profiles and link previews"
      - "The pages with the terms and the privacy policy"
    depends_on:
      - component: EditorialArticles
        interaction: "Reads public articles"
        style: sync
      - component: ContributorProfiles
        interaction: "Reads visible profiles"
        style: sync
      - component: ContributorPictures
        interaction: "Shows pictures in public texts"
        style: sync
      - component: TermsAndPolicy
        interaction: "Shows both texts"
        style: sync
    dependents: []
    entities: []
  - name: OperationsMonitor
    summary: "The check that runs twice a day"
    behaviour: >
      As today, and also raises an alert when an e-mail has waited for more than two hours or a deletion is more
      than a day late. Gets only numbers, never names, addresses or headlines.
    responsibilities:
      - "Finding what has stopped working without anybody noticing"
    depends_on:
      - component: MailDelivery
        interaction: "Asks how many e-mails wait too long"
        style: sync
      - component: ContributorAccess
        interaction: "Asks whether a deletion is late"
        style: sync
      - component: ContributorTexts
        interaction: "Asks whether a deletion is late"
        style: sync
    dependents: []
    entities: []
```

## Component Diagram

```mermaid
flowchart TD
  ContributorAccess[ContributorAccess]
  ContributorTexts[ContributorTexts]
  EditorialArticles[EditorialArticles]
  ContributorProfiles[ContributorProfiles]
  ContributorPictures[ContributorPictures]
  MailDelivery[MailDelivery]
  TermsAndPolicy[TermsAndPolicy]
  WritingParts[WritingParts]
  ContributorWorkspace[ContributorWorkspace]
  EditorialWorkspace[EditorialWorkspace]
  ToolEntrance[ToolEntrance]
  PublicSite[PublicSite]
  OperationsMonitor[OperationsMonitor]
  ContributorAccess -->|profiles| ContributorProfiles
  ContributorAccess -->|e-mail| MailDelivery
  ContributorTexts -->|who is this| ContributorAccess
  ContributorTexts -->|articles| EditorialArticles
  ContributorTexts -->|e-mail| MailDelivery
  EditorialArticles -->|profiles| ContributorProfiles
  ContributorPictures -->|texts| ContributorTexts
  ContributorPictures -->|articles| EditorialArticles
  ContributorWorkspace -->|texts| ContributorTexts
  ContributorWorkspace -->|pictures| ContributorPictures
  ContributorWorkspace -->|fields| WritingParts
  EditorialWorkspace -->|articles| EditorialArticles
  EditorialWorkspace -->|texts| ContributorTexts
  EditorialWorkspace -->|who is this| ContributorAccess
  EditorialWorkspace -->|profiles| ContributorProfiles
  EditorialWorkspace -->|pictures| ContributorPictures
  EditorialWorkspace -->|fields| WritingParts
  ToolEntrance -->|who is this| ContributorAccess
  ToolEntrance -->|opens| ContributorWorkspace
  ToolEntrance -->|opens| EditorialWorkspace
  ToolEntrance -->|terms| TermsAndPolicy
  PublicSite -->|articles| EditorialArticles
  PublicSite -->|profiles| ContributorProfiles
  PublicSite -->|pictures| ContributorPictures
  PublicSite -->|terms| TermsAndPolicy
  OperationsMonitor -->|e-mail| MailDelivery
  OperationsMonitor -->|who is this| ContributorAccess
  OperationsMonitor -->|texts| ContributorTexts
```

Text fallback: the tool's entrance asks ContributorAccess who somebody is, and opens the contributor's or the editors' pages. The contributor's pages use ContributorTexts and ContributorPictures. The editors' pages use EditorialArticles, ContributorTexts, ContributorAccess, ContributorProfiles and ContributorPictures. ContributorTexts hands texts to EditorialArticles and puts e-mails in the queue of MailDelivery. The public site reads EditorialArticles, ContributorProfiles, ContributorPictures and the terms. No part depends on another in a circle.

## Component Summary

| Component | New or existing | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|---|
| ContributorAccess | New | Who is a contributor, and may they act right now | ContributorProfiles, MailDelivery | ContributorTexts, EditorialWorkspace, ToolEntrance, OperationsMonitor | Contributor, AccessLink, TermsVersion, TermsAcceptance |
| ContributorTexts | New | A contributor's text from first draft to decision | ContributorAccess, EditorialArticles, MailDelivery | ContributorPictures, ContributorWorkspace, EditorialWorkspace, OperationsMonitor | ContributorText, ReviewRecord |
| EditorialArticles | Exists, extended | The articles that editors work with and publish | ContributorProfiles | ContributorTexts, ContributorPictures, EditorialWorkspace, PublicSite | Article, ArticleEvent |
| ContributorProfiles | Exists, extended | The public profile behind a byline | None | ContributorAccess, EditorialArticles, EditorialWorkspace, PublicSite | Profile |
| ContributorPictures | New | Pictures that contributors upload, and who may open them | ContributorTexts, EditorialArticles | ContributorWorkspace, EditorialWorkspace, PublicSite | Picture |
| MailDelivery | New | E-mails to contributors and to the mailbox | None | ContributorAccess, ContributorTexts, OperationsMonitor | OutgoingMail |
| TermsAndPolicy | Exists, extended | The words of the terms and the privacy policy | None | ToolEntrance, PublicSite | None |
| WritingParts | Exists, separated | Fields, preview and dialogs for writing | None | ContributorWorkspace, EditorialWorkspace | None |
| ContributorWorkspace | New | The contributor's pages in the tool | ContributorTexts, ContributorPictures, WritingParts | ToolEntrance | None |
| EditorialWorkspace | Exists, extended | The editors' pages in the tool | EditorialArticles, ContributorTexts, ContributorAccess, ContributorProfiles, ContributorPictures, WritingParts | ToolEntrance | None |
| ToolEntrance | Exists, extended | Signing in, and coming to the right pages | ContributorAccess, ContributorWorkspace, EditorialWorkspace, TermsAndPolicy | None | None |
| PublicSite | Exists, extended | What readers see | EditorialArticles, ContributorProfiles, ContributorPictures, TermsAndPolicy | None | None |
| OperationsMonitor | Exists, extended | The check that runs twice a day | MailDelivery, ContributorAccess, ContributorTexts | None | None |

## Entity Ownership

What each part stores. Types and rules for each field come in Functional Design.

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Contributor | ContributorAccess | contributorId | accountId, name, emailAddress, messageLanguage, profileId, invitedBy, lastSentAt, acceptedAt, removedAt, accountMadeForTorgny | Profile: each contributor has at most one profile, and a profile at most one contributor |
| AccessLink | ContributorAccess | codeFingerprint | purpose, accountId, contributorId, sentAt, validUntil, usedAt | None |
| TermsVersion | ContributorAccess | version | date, mustBeAccepted | None |
| TermsAcceptance | ContributorAccess | acceptanceId | contributorId, version, acceptedAt | None |
| ContributorText | ContributorTexts | textId | contributorId, language, headline, standfirst, body, leadPicture, leadPictureDescription, leadPictureCredit, suggestedFormat, suggestedSection, state, revision, savedAt, changedByEditor, changedSinceTakenDown, oncePublic | Contributor: each text belongs to one contributor, Article: a text that has been submitted has one article with the same id |
| ReviewRecord | ContributorTexts | recordId | textId, kind, actor, at, headline, comment, publishAt | None |
| Article | EditorialArticles | articleId | slug, language, headline, standfirst, body, format, sections, contributorId, origin, leadImage, revision, fromContributor, closedForEditors, firstPublishedAt | Profile: the byline of an article is one profile |
| ArticleEvent | EditorialArticles | eventId | articleId, action, actor, at, publishAt, content | None |
| Profile | ContributorProfiles | profileId | slug, name, role, biography, topics, language, imageUrl, visibleFrom | None |
| Picture | ContributorPictures | pictureId | textId, fileType, uploadedAt | ContributorText: each picture belongs to one text |
| OutgoingMail | MailDelivery | mailId | kind, recipient, language, headline, publishAt, createdAt, sentAt, attempts, lastFailure | None |

`Article`, `ArticleEvent` and `Profile` exist today. Only the attributes that matter here are listed. New in them are `fromContributor`, `closedForEditors` and `visibleFrom`.

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| ContributorAccess | Supabase Auth | other | Accounts and passwords, shared with Fulcrum |
| ContributorAccess | Scheduled jobs in the database | other | The nightly deletion |
| ContributorTexts | Scheduled jobs in the database | other | The nightly deletion |
| ContributorPictures | Supabase Storage | object-store | The files, separate from today's open image storage |
| ContributorPictures | Scheduled jobs in the database | other | The nightly deletion |
| MailDelivery | Resend | third-party-api | Sends the e-mails, as for the contact form |
| MailDelivery | Scheduled jobs in the database | other | New attempts every hour |
| ToolEntrance | Supabase Auth | other | Signing in and out |

## Who Holds the Text

This table is the core of the design. The person who holds the text is the only one who can change it.

| State | Contributor's copy | Editors' article | Who can change it |
|---|---|---|---|
| Draft, never submitted | What they write | Does not exist | The contributor |
| Waiting | As submitted, to read | Open, listed under Inkommet | Editors |
| Taken back or returned | Gets the editors' version, then what they write | Closed | The contributor |
| Declined | The editors' last version, to read | Closed, never published | Nobody |
| Scheduled or published | The accepted version, to read | Open, as other articles | Editors |
| Taken down, not changed by the contributor | Same as the article | Open, can be published again | Both. The contributor's first save closes the article |
| Taken down, changed by the contributor | What they write | Closed, as last public or accepted | The contributor |
| Access removed, 30 days have passed | Deleted | Open if once public or accepted, otherwise deleted | Editors |

If an editor has published changes after the text became public, the contributor gets that newest public version when the text is taken down.

## Rationale

| Component | Why it is a part of its own |
|---|---|
| ContributorAccess | Changes when the rules for people change, not when texts do. Holds the most sensitive data, and is the only part that touches the accounts shared with Fulcrum |
| ContributorTexts | Holds writing that editors must not see. Has its own life cycle, which no other article has |
| EditorialArticles | Exists today and serves all articles. Knows nothing about contributors' drafts, which keeps today's 33 database functions for editors from becoming ways to read them |
| ContributorProfiles | Exists today. Everything in it can be read by everybody, so private data must be kept somewhere else |
| ContributorPictures | Today's image storage is open to everybody. Files have another life cycle than text, and another place to be stored |
| MailDelivery | Fails in its own way and at its own pace. A decision must count even when no e-mail can be sent |
| TermsAndPolicy | Approved by a lawyer and the product owner, and changed only by them |
| WritingParts | Two workspaces need the same fields. Without this part, contributors would have to load the editors' pages |
| ContributorWorkspace | Other people, other pages and far fewer fields than the editors' tool |
| EditorialWorkspace | Exists today, and changes with the editors' work |
| ToolEntrance | The only part that everybody who signs in meets, and the only place that knows both kinds of people |
| PublicSite | Exists today. Must not become slower or load anything new |
| OperationsMonitor | Exists today, and runs outside the rest |

### The choice that shapes the rest

**Option A: two copies (recommended).** The contributor's text and the editors' article are separate, and handed over at submission.

- For: editors cannot reach a draft through any of today's functions, since it is not where they look. What editors see after a text was taken down is by itself the last public version. Today's saving, publishing, versions and dates work unchanged.
- Against: text is copied at every hand-over, and it must always be clear who holds it.
- Can it be undone? Yes, with a migration that joins the copies.

**Option B: one article with more states.** The contributor writes directly in the editors' table of articles.

- For: one copy, nothing to hand over.
- Against: every one of today's functions for editors must learn to leave drafts out, and one that is forgotten shows a private text. An open tool from before the deploy does not know the new states. A taken-down text would need a second copy anyway.
- Can it be undone? With difficulty, since all functions would have changed.

**Recommendation: A,** because the rule that editors never see a draft then rests on where the text is, not on remembering a check in more than 30 places.

**Alternatives Rejected**

- Option B, for the reasons above.
- A separate part for decisions. A decision and a change of state are one step, and two parts could disagree about the state.
- A separate part for deletion by age. Each part knows best what it stores, so each deletes its own (ADR-008).
- Joining the new e-mails with the contact form's queue. The contact form is live and works, and its messages are kept under other rules (ADR-007).

## Assumptions & Open Questions

The sender, how Fulcrum's use of an account is seen, and the address of a picture are settled in `contract-summary.md` (C6, C12 and C8). What is still open is listed there.
