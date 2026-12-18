# Requirements Analysis Questions: find a lead image on Wikimedia Commons (US-0614)

Already decided in the story and not asked again: search Wikimedia Commons only, never Wikipedia's local files; the editor always picks, the tool never sets an image by itself; the picked file is copied into Torgny's storage; images whose licence is not free, or cannot be read, cannot be picked; the search dialog meets WCAG 2.1 AA.

Found while preparing: the Commons search API and its image server both allow calls straight from a browser (`access-control-allow-origin: *`), and Wikimedia accepts an `Api-User-Agent` header from browsers to identify the caller. The editor tool already prepares and uploads images in the browser, and the body text has its own "insert image" dialog that uses the same upload. On the public page the credit is plain text in a dark label on the image.

## Q1. [Developer] Where the Commons search runs

The story says calls to Commons go through Torgny's server. A browser can call Commons directly too, identified with the `Api-User-Agent` header, and could then reuse the tool's existing image preparation and upload. That needs no new server code.

A. Straight from the editor's browser, with the `Api-User-Agent` header and the existing upload (no new server function; the AI step later gets its own server function)
B. Through a new Supabase function that searches Commons and copies the file into storage, as the story says
X. Other (please specify)

[Answer]: B

## Q2. [Product owner] Links in the credit

CC BY and CC BY-SA ask for the author, the licence and, where practical, links to the source and the licence. Today the credit is one plain text field.

A. Store the licence and the two links as new fields (a database change); the public credit reads "Foto: European Parliament, CC BY 2.0, via Wikimedia Commons" with the licence and source as links
B. Keep one plain text credit field, filled with author, licence and "via Wikimedia Commons", with no links (no database change)
C. Keep the plain text credit and add one new field: a link to the image's page on Commons, which shows its full licence
X. Other (please specify)

[Answer]: C

## Q3. [Product owner] Which licences can be picked

A. Public domain, CC0, CC BY and CC BY-SA
B. Public domain, CC0 and CC BY only; no share-alike images
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] Where the search is offered

A. For the lead image only, as the story says
B. For the lead image and for images in the body text
X. Other (please specify)

[Answer]: B

## Q5. [Product owner] The AI step

The story puts AI search words and alt text in a second step.

A. Build only the plain search now; AI help becomes its own later story
B. Build both in this piece of work: the plain search first, then AI help
X. Other (please specify)

[Answer]: B
