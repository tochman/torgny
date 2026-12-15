# Requirements Analysis Questions

The request is a first editor tool: an editor signs in, writes, previews, publishes, updates and unpublishes articles. The evidence for what exists today is in `../reverse-engineering/developer-scan.md`.

The live Supabase project was also checked on 2026-12-15, through its public settings: anyone can create an account with an e-mail address, and has to confirm the address. The site does not use accounts yet.

## Q1. [Product owner] How do editors get in?

An editor can change what the public reads, so being signed in must not be enough: the person also has to be marked as an editor. In both A and B, public sign-up is closed, and you create each account and mark it as an editor in Supabase.

A. E-mail and password. A forgotten password is reset by you in Supabase in this first version.
B. A sign-in link by e-mail, with no password. This needs an e-mail service connected to Supabase, because its built-in one is only meant for testing.
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] What happens when an editor changes a published article?

Today there is one version of each article, so a saved change is public at once.

A. Changes are saved as a working version. Readers see the old text until the editor presses "Publicera ändringar".
B. Saving changes the public article directly, after a question to confirm
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] Should editors be able to schedule an article?

An article with a future date is visible at once today. That has to change either way, because a mistyped date would publish too early.

A. Yes: an article with a future date and time is hidden from readers until then, and then appears by itself. Times are Swedish time.
B. No: the tool refuses future dates. Publishing always happens now.
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] How do editors add images?

Today an image is a web address or a file in the code. The automatic Torgny image style (US-0109) is a separate, later story in every case.

A. Upload from the computer. The tool scales the image down so that pages stay fast, and asks for alt text and photo credit.
B. By web address only
X. Other (please specify)

[Answer]: A

## Q5. [Product owner] Can editors add and change contributors?

Every article needs a contributor, shown as its author. Today they can only be added in the database, and the ones on the site are sample people.

A. Yes: add and change name, role, presentation and portrait in the tool
B. No: the editor chooses among existing contributors, and new ones are added in the database
X. Other (please specify)

[Answer]: A

## Q6. [Product owner] What formatting should article text have?

Today the text can have subheadings, quotes and images. Links, bold, italics and lists are shown to readers as typed characters.

A. Add links, bold, italics and lists, with buttons above the text field
B. Keep to subheadings, quotes and images, with buttons above the text field
X. Other (please specify)

[Answer]: A
