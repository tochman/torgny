# Requirements: find an image on Wikimedia Commons (US-0614)

## Intent analysis

Editors, AI drafts included, need fitting images they are allowed to use, without hunting for them elsewhere. Wikimedia Commons holds only freely licensed files and says, for each one, who made it and under which licence. The editor tool gets a search on Commons that copies the picked image into Torgny's own storage and fills in its credit. AI helps with search words and a Swedish alt text. The editor always decides.

- **Type:** new feature in the editor tool, with a new server function, one small database change and a small change on the public article page. Standard complexity.
- **Decided:**
  - The search runs through a new Supabase function [Q1].
  - The credit stays plain text, with one new link to the image's Commons page [Q2].
  - Public domain, CC0, CC BY and CC BY-SA can be picked [Q3].
  - The search is offered for the lead image and for images in the body text [Q4].
  - The plain search and the AI help are both built now [Q5].

## Functional requirements

### FR1 Search Commons

- **FR1.1** Beside the lead image field, and in the body text's insert-image dialog, an editor can open "Hitta bild på Wikimedia Commons".
- **FR1.2** The editor types search words and gets up to 12 results. Each shows a thumbnail, the file's title, the author and the licence.
- **FR1.3** Only files from Wikimedia Commons are searched, never Wikipedia's own local files, and only image files (JPEG, PNG, WebP).
- **FR1.4** Results whose licence is not public domain, CC0, CC BY or CC BY-SA, or whose author or licence cannot be read, are left out or shown as unavailable and cannot be picked.
- **FR1.5** The editor can fetch more results for the same search.

### FR2 Use an image

- **FR2.1** When the editor picks a result, Torgny's server fetches the file from Wikimedia at a suitable size, copies it into Torgny's image storage, and answers with its address in that storage.
- **FR2.2** For the lead image, the tool fills in the image address, the credit and the Commons link. The editor can still change the alt text and the credit before saving.
- **FR2.3** For an image in the body text, the inserted image gets the same credit text and Commons link.
- **FR2.4** Nothing in the article changes until the editor picks an image and saves.

### FR3 Credit and Commons link

- **FR3.1** The credit text is filled from the file's data as "Foto: <author>, <licence>, via Wikimedia Commons". The author is the file's `Artist` as plain text, with no markup.
- **FR3.2** A new lead image field holds the link to the image's page on Commons (`lead_image_source_url`). It is filled for Commons images and can be empty for uploaded images.
- **FR3.3** On the public article page the credit shows as today. When there is a Commons link, the credit is a link to that page.
- **FR3.4** A body image's credit carries the same link. The body text's image format is extended in a way that existing body text still reads the same.

### FR4 AI help

- **FR4.1** When the search opens, AI suggests up to three search words from the article's headline and lead. The editor can use, change or ignore them.
- **FR4.2** When the editor picks an image, AI writes a Swedish alt text (in English for an English article) from the file's title and description, and from the image itself where that is affordable. The editor can change it.
- **FR4.3** AI help runs on Torgny's server with the existing Anthropic key and never sets an image by itself.
- **FR4.4** If AI help fails, or the month's AI budget is used up, the search still works without suggestions, the alt text is left for the editor, and the tool says why in one line.

### FR5 Errors

- **FR5.1** When Commons is busy or does not answer, the editor sees a clear message and can try again. The server retries once before giving up.
- **FR5.2** When copying the file fails, nothing in the article changes and the editor sees why.

## Non-functional requirements

- **NFR1 Access:** only a signed-in editor can call the new server function. It checks the caller like `write-draft` does.
- **NFR2 Good citizen:** every call to Wikimedia sends an identifying `User-Agent` (Torgny's name and site address, no personal data). It makes at most one search call per search, and asks for thumbnails at the size it needs.
- **NFR3 Safety:** the server only fetches files from `upload.wikimedia.org`, follows no other address, and accepts only JPEG, PNG or WebP files of at most 15 MB. The search words and file data from Commons are treated as data, also in the AI prompt.
- **NFR4 Cost:** AI help uses a small model and counts against the same monthly AI budget as drafts. The budget is checked before each AI call.
- **NFR5 Accessibility:** the search dialog meets WCAG 2.1 AA. It works with the keyboard and a screen reader, each result says its title, author and licence, and focus returns to where it was when the dialog closes.
- **NFR6 Languages:** every new text exists in Swedish and English.
- **NFR7 Nothing lost:** uploading an image by hand works as today, and existing articles and body text show the same.

## Constraints

- The stack is unchanged: React in `src/editorial/`, Supabase Edge Functions in Deno, Postgres migrations, Tailwind.
- No new npm dependency. The server function may use the Anthropic SDK that `write-draft` already uses.
- No Docker on this machine. Database and function tests run in CI on a pull request.

## Assumptions

- **Commons' `extmetadata` is enough to judge a file's licence** [assumption]: `LicenseShortName`, `Artist`, `AttributionRequired` and `ImageDescription`. A file without a readable licence or author is left out (FR1.4).
- **The month's AI budget for drafts also covers image help** [assumption]. There is no separate image budget.
- **A thumbnail of about 1600 px wide is large enough for a lead image** [assumption], and stays within the storage limits.

## Out of scope

- Other image sources, such as Flickr or news agencies.
- AI picking an image by itself.
- Images attached automatically when an AI draft is written.

## Open questions

None.
