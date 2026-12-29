# Health check report: the preview of links shared on Facebook (US-0002)

**Works.** Netlify honours the removed `Range` header, which could not be tested before the deployment.

| Area | Check | Status |
|---|---|---|
| Site | the pages answer, and the previews are complete with and without `Range` | OK |
| Files | the logo can be fetched in parts | OK |
| Facebook | the article and the front page show headline, summary and image | OK |
| Database and functions | not changed; their checks in the CI run passed | OK |
| Monitoring | the scheduled check now asks for previews with `Range`; run 52493524707, after the deployment, is green | OK |

## Follow up

- What a draft post on X shows.
