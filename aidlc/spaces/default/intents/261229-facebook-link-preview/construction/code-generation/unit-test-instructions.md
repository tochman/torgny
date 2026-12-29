# Test instructions: the preview of links shared on Facebook (US-0002)

## Setup

Vitest is already in place. On this computer Vitest needs the zstd replacement that the command loads. The database does not change, so it needs no tests.

## Commands

Run from the project root. They do not depend on each other and can run at the same time.

- **The preview and its use in the browser:**
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run src/preview/edge.test.ts src/preview/linkPreview.test.ts src/hooks/useDocumentMeta.test.tsx`
- **Types:** `npm run typecheck`
- **Lint:** `npx eslint src/preview`
- **The function's bundle:** `npx vite build --config vite.edge.config.ts`

## A test for each requirement (Minimal)

| Requirement | Test |
|---|---|
| FR1.1, FR1.2, FR3.1 a page asked for in part has status 200 and the full preview | `src/preview/edge.test.ts` (regression test: an article and the front page) |
| FR1.3 files can still be fetched in parts | `src/preview/edge.test.ts` (excluded addresses) |
| FR2.1 `twitter:image` equals `og:image` | `src/preview/linkPreview.test.ts` |
| FR3.2 the check after a deployment | `.github/workflows/ci.yml`, run at the deployment |
| FR3.3 the scheduled check | `.github/workflows/monitor.yml`, run on schedule |
| NFR1 the page is sent when the preview fails | `src/preview/edge.test.ts` |

## Expected coverage targets

No extra target for this work. Build and Test checks the project's floor of 80 % of lines on the full suite.

## Mocks and test data

- `next` is a stand-in for Netlify's file server. In the regression test it must look at the request it is given: 206 with a part of the page when `Range` is there, otherwise 200 with the whole page. When it is given no request, it answers as for the visitor's own request.
- The content service is the existing `fetch` mock in `edge.test.ts`, and articles come from `src/test/factories.ts`.
