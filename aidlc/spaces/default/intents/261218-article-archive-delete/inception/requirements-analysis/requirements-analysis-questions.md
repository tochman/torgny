# Requirements Analysis Questions: archive, restore and permanent delete of articles (US-0612)

Already decided on 2026-12-18 and not asked again: every editor can edit, archive and restore every article; only a new administrator role can delete permanently, and only an archived article; an archived article's address shows the ordinary not-found page (404); archived articles are kept until an administrator deletes them; contributor rules wait for contributor accounts.

## Q1. [Product owner] Archiving an article that is published or scheduled

Today an editor must unpublish before anything else can happen to a live article. Should archiving a published or scheduled article take it off the site in the same step, or should the tool require unpublishing first?

A. Archive takes it off the site in the same step (one action, the confirmation says it is live)
B. Only an unpublished draft can be archived; the editor unpublishes first
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] Giving a reason

The story says the record keeps who archived, restored or deleted an article, when and why. When must the person give a reason?

A. A reason is required to permanently delete, and optional to archive or restore
B. A reason is required for archive, restore and permanent delete
C. A reason is never required, but can always be given
X. Other (please specify)

[Answer]: C

## Q3. [Product owner] AI writing record and cost when an article is deleted

An article drafted by AI has a record of that run: proof that AI wrote it, and its cost, which counts against the month's AI budget. That record must point at the article, so it blocks a permanent delete today.

A. Keep the run record, without the text, detached from the deleted article, so the month's spend is unchanged and the AI writing stays on record
B. Delete the run record with the article; the month's counted spend goes down by its cost
X. Other (please specify)

[Answer]: A

## Q4. [Developer] Image files of a deleted article

No table says which article uses which image. An image's address can sit in the lead image, in the body text, in old published versions and in contributor portraits, and the same image can be used in several articles. Image files are public by address but cannot be listed.

A. Delete the image files that no other article (any version) and no contributor uses; keep the rest
B. Keep all image files for now; delete only the article's text and records (files stay reachable only by someone who already has the exact address)
X. Other (please specify)

[Answer]: A

## Q5. [Developer] How someone becomes an administrator

Today an editor is added in Supabase, and the one extra right (changing party attitudes) is given with a SQL function in Supabase's SQL editor.

A. The same way: an administrator is made with a SQL function in Supabase; managing roles in the tool waits for the rest of US-0605
B. Administrators can make other editors administrators in the tool
X. Other (please specify)

[Answer]: A
