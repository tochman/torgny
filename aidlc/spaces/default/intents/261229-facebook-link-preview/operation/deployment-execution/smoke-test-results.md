# Smoke test results: the preview of links shared on Facebook (US-0002)

## The flow's final check (CI run 52491923432)

**Passed.** The front page and the newest article, asked for in part, answered 200 with a title, an image and the same image for X.

## Checks after the deployment (2026-12-29)

Pages asked for with `Range: bytes=0-524287`, as Facebook does:

| Address | Result |
|---|---|
| `/articles/sverige-maste-vaga-saga-folkrattsbrott` | 200, no `Content-Range`, the article's headline, summary and image, and `twitter:image` |
| `/`, `/eu` and `/skribenter` | 200, each page's own title, and `twitter:image` |
| an address that does not exist | 200, only the general preview and no canonical address |
| `/torgny-wordmark.svg`, the first 100 bytes | 206, `bytes 0-99/3270`: files can still be fetched in parts |

Facebook's Sharing Debugger, in Chrome:

| Link | Before | After it was fetched again |
|---|---|---|
| the article | 206, "Torgny", no image | 200, headline, summary and image |
| the front page | never shared | 200, title, summary and Torgny's image |

The debugger still mentions that `fb:app_id` is missing. It is only needed for Facebook's statistics and does not affect the preview.

## Not checked

- What X shows. The product owner pastes the article's link into a draft post.
- Other links that Facebook has already stored. They are updated when Facebook next fetches them.
