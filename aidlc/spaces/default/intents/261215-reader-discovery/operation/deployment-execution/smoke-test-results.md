# Smoke test results: reader discovery

**Verdict: passed.**

## Pipeline check (run 49527936795)

The site answers on every checked route, `/sok` and `/om-torgny` included. The function answers HTTP 200 for every checked request, including search in articles and contributors, and related content.

## Function, checked from outside after the release

| Request | HTTP | Answer |
|---|---|---|
| Search "energi" | 200 | 4 articles |
| Search "energi", English only | 200 | 1 article |
| Search with no hits | 200 | Empty list |
| Search with one letter | 400 | Refused, as intended |
| Search with SQL characters | 200 | Empty list, no error |
| Contributor search "ketling" | 200 | 1 contributor |
| Related content, two articles about defence | 200 | Related articles; never the article itself |
| Related content, the newest article | 200 | Nothing: no other article has its topic or its author |
| Related content, unknown article | 404 | Not found, as intended |

## Pages, checked in headless Chrome on the live site

- Search works from the header with the keyboard and puts the text in the address.
- The article page on a phone asks for related content only when the reader nears the end. It then shows "Läs vidare" and "Fler som skriver om Försvar".
- The About page shows the right address, and "Om Torgny" and "Kontakt" in the footer lead to it.
- No sideways scroll at 320 px on `/`, `/sok`, `/om-torgny`, `/eu` and an article page.
- No "Kommer snart", "Prenumerera" or disabled button on those pages.
- No errors in the browser console.

## Not checked live

The English interface on the new pages is tested only in CI. No mail was sent to the contact address.
