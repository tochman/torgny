# Requirements: the preview of links shared on Facebook (US-0002)

## Intent analysis

When someone shares a link to Torgny on Facebook, the people who see it shall be told what it is about: the page's own headline, summary and image. Today they see only the word "Torgny".

The cause is confirmed. Facebook asks for the first part of a page, with a `Range` header. The server then answers 206, and the function that writes the preview only handles answers with status 200. Facebook's Sharing Debugger showed response code 206 and no `og:image` on 2026-12-29.

Sources: the request, US-0002 in `docs/epics/EPIC-00-bug-fixes-and-minor-tasks.md`, the Sharing Debugger, and the code scan (`developer-scan.md`, `business-overview.md`, `architecture.md`, `code-structure.md`).

## Functional requirements

### FR1: The preview is always there

- **FR1.1** A GET request for a public page with a `Range` header gets the whole page, with status 200 and the same title, description, `og:` tags and `twitter:` tags as a request without the header. (US-0002)
- **FR1.2** This applies to every public page that has a preview, not only articles. (US-0002, code scan)
- **FR1.3** Files, `/torgny-wordmark.svg` included, can still be fetched in parts. (US-0002, code scan)

### FR2: The image on X

- **FR2.1** Every preview has a `twitter:image` with the same address as its `og:image`. (request, US-0002)

### FR3: The fault is noticed if it comes back

- **FR3.1** An automated test fails if a page requested with a `Range` header is sent without its preview. (US-0002)
- **FR3.2** The check that runs after each deployment asks for the front page and the newest article with a `Range` header, and fails if the preview or its `twitter:image` is missing. (code scan: the present check passes while Facebook gets nothing)
- **FR3.3** The scheduled check of the live site asks for its previews with a `Range` header. (code scan, same reason)

## Acceptance scenarios

**Shared on Facebook.** Given a published article with a lead image, when Facebook fetches its link, then the preview shows the article's headline, summary and image.

**Part of a page.** Given any public page, when it is requested with `Range: bytes=0-524287`, then the answer is 200 with the full preview and no `Content-Range` header.

**Part of a file.** Given `/torgny-wordmark.svg`, when it is requested with a `Range` header, then the header still reaches the file server and its answer is passed on unchanged.

**Draft or unknown address.** Given an address that is not a published article, when it is requested with a `Range` header, then only the general preview is shown, as without the header.

**The content service is down.** Given that the article cannot be fetched, when its page is requested with a `Range` header, then the page is still sent, with the general preview.

## Non-functional requirements

- **NFR1** If writing the preview fails, the visitor still gets the page. (existing requirement, US-0111)

## Constraints

- No new dependency, and no change to the database or the content service.
- Only the live site can show that Netlify honours the removed header, because its documentation does not say so. If the check in FR3.2 fails after the deployment, the fix has not worked, and the previous version can be restored in Netlify.
- The stories in `docs/` are kept current as the work moves on. (project rule)

## Assumptions

- Facebook accepts a complete answer with status 200 to a request for a part. The HTTP standard allows a server to ignore `Range`. Checked in the Sharing Debugger after the deployment.
- The images themselves need no change: the article's image address answers correctly with and without `Range`.

## Out of scope

- New preview texts, image sizes or image formats.
- Refreshing every link that Facebook has already stored. The reported article and the front page are fetched again by hand after the deployment; other links are updated when Facebook next fetches them.

## Open questions

None.
