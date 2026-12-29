# Developer Code Scan: shared-link preview

Focused scan for US-0002 on 2026-12-29, commit `991845ffe6230c0903ee6a20b4378eff9ffdc704`. Files were only read. No test, build or request to the live site was run; the live observations are those given with the task.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**:
  - `src/preview/edge.ts`
  - `src/preview/edge.test.ts`
  - `src/preview/linkPreview.ts`
  - `src/preview/linkPreview.test.ts`
  - `src/hooks/useDocumentMeta.ts`
  - `src/hooks/useDocumentMeta.test.tsx`
  - `index.html`
  - `netlify.toml`
  - `vite.edge.config.ts`
  - `.github/workflows/ci.yml`
  - `.github/workflows/monitor.yml`
- **Skimmed only**: `package.json` (scripts), `README.md` (lines about the preview), `docs/epics/EPIC-00-bug-fixes-and-minor-tasks.md` (US-0002, uncommitted), `public/` (file names)
- **Left out**: `node_modules/`, `dist/`, `netlify/edge-functions/` (the built function), `coverage/`, and AI-DLC's own install

### Packages Found

- `torgny` — application — TypeScript — the site. The preview is one bundle of its own, built from `src/preview/edge.ts`.

### Build System

- **Type**: npm and Vite
- **Config Files**: `package.json`, `vite.edge.config.ts`, `netlify.toml`
- **Build Dependencies**: `npm run build` runs `tsc -b`, the site build and then `vite build --config vite.edge.config.ts`, which writes `netlify/edge-functions/link-preview.js`. The deploy job builds with the real `VITE_*` values and uploads with `netlify-cli deploy --prod --no-build` (`ci.yml:229-249`).

### APIs Discovered

- Netlify edge function — `src/preview/edge.ts` — one handler, `GET /*`, except `/redaktion`, `/redaktion/*`, `/assets/*`, `/images/*` and `/.netlify/*`
- Content API as a client — `linkPreview.ts:154-185` — actions `get` and `contributor`

**How a request is handled**

1. `context.next()` is called without arguments (`edge.ts:21`), so the visitor's headers, `Range` included, go on as they came.
2. The answer counts as a page only for method GET, status exactly 200 and content type `text/html` (`edge.ts:22-25`). Anything else is returned untouched (`:26`).
3. For a page, `content-length` and `etag` are removed, two framing headers are set, and `insertPreview` replaces the tags in the HTML.
4. If the preview fails, the page is sent without it. If the function itself fails, `onError: 'bypass'` sends the page without the function.

**Which answers other than 200 can a page give?**

| Request | What happens | Basis |
|---|---|---|
| `Range` | 206 and the bare `index.html`. A range outside the file would give 416, also untouched. | 206: observed live, and explained by `edge.ts:24`. 416: HTTP standard, not observed. |
| `If-None-Match`, `If-Modified-Since` | Should not give 304. Netlify changes the request so that "conditional requests don't apply and you always get a full response back", unless `sendConditionalRequest` is set, and it is not. The function also removes `etag`. | [Netlify, Edge Functions API](https://docs.netlify.com/build/edge-functions/api/); not tried live |
| `HEAD` | The function is declared for GET only (`edge.ts:55`), and `ci.yml:309` says that it does not answer HEAD. No body is sent, so no tags are missing, but the headers are those of the bare page. | Code; Netlify's documentation does not say how HEAD relates to `method: 'GET'` |

**Can `context.next()` take a changed request?** Yes. Netlify documents `next(request, options?)`, with a new `Request` as the example. The example changes the body. That a changed or removed *header* reaches the file server is not said, and `Range` is not mentioned at all. This is therefore **unverified** until it has been tried on Netlify.

**Tags written** (`linkPreview.ts:268-291`): title, description, canonical, `hreflang` alternates, up to eleven `og:` tags (`og:image` with its type, size and alt text among them), and `twitter:card`. There is no `twitter:image`. The pattern that clears old tags already covers every `twitter:` name (`:298`).

**In the browser**: `useDocumentMeta` removes everything marked `data-preview` when the first page is left (`useDocumentMeta.ts:99-105`), so a new tag made with the same `meta()` helper needs no change there.

### Frameworks & Libraries

- Netlify Edge Functions, `netlify-cli` 26.2.0 — runs and deploys the preview
- Vitest — unit tests

### Test Coverage

- **Test Directories**: beside the code in `src/preview/` and `src/hooks/`
- **Test Frameworks**: Vitest, with jsdom and Testing Library
- **Coverage Config**: present; 80% of lines (`ci.yml:39-40`)

What the tests do not see:

- `edge.test.ts:23-24` replaces `next` with a function that ignores its arguments and returns a ready answer. No test sends `Range` or gives a 206.
- `edge.test.ts:71-78` covers a file, status 500 and POST as "untouched".
- `linkPreview.test.ts:54-78` checks that each tag stands exactly once. `twitter:card` is there, `twitter:image` is not.
- Nothing runs the built bundle before the deploy. `npm run preview` does not run the function (`README.md:113`).
- The smoke test (`ci.yml:290-323`) and the monitor (`monitor.yml:68-81, 140`) ask without `Range`, so both pass while Facebook gets nothing. The monitor looks only at `og:title`.

### Code Quality Indicators

- **Linting**: ESLint and strict TypeScript, both in CI
- **CI/CD**: `.github/workflows/ci.yml`, `.github/workflows/monitor.yml`
- **Documentation**: comments explain why; `README.md` has a section on the preview

### Technical Debt Signals

- The status check in `edge.ts:24` sends any page with another status on without its preview, and without a log line.
- `linkPreview.ts:293`: a `ponytail:` note that the tags are found with patterns that fit our own `index.html`.
- `linkPreview.ts:289`: the comment says that X reads the rest from the Open Graph tags. It must be changed when `twitter:image` is added.

## Handoff Summary

- **Intent-relevant finding**: The code explains the reported fault. `edge.ts:21` passes `Range` on, and `edge.ts:24` accepts only status 200, so a 206 is returned with the tags of `index.html`: the title "Torgny" (`index.html:10`) and no `og:` tags. Nothing contradicts the evidence. One detail: the bare page does have a general `description` (`index.html:7`).
- **Risks / follow-up**:
  - Accepting 206 as a page is not enough. The body can be a part of the file, and `Content-Range` would describe the old page. The whole page has to be fetched, without `Range`, and answered with 200. A server may ignore `Range` under the HTTP standard; that Facebook accepts the 200 must be checked by hand after the deploy.
  - Files: `/assets/*`, `/images/*` and `/.netlify/*` never pass the function, so article images, the common preview image and the image service are not affected. The only published file seen that does pass it is `/torgny-wordmark.svg`. If `Range` is removed for every request, that file is no longer sent in parts, which US-0002 asks to keep. Excluding it in `config.excludedPath`, or removing `Range` only for pages, avoids this.
  - Passing a request of our own to `next()` may affect how Netlify handles conditional requests. The documentation calls it the "same method", but this has not been tried.
  - A new `Request` is made outside the existing `try`. If making it throws, the function fails and `bypass` sends the bare page. The test at `edge.test.ts:97-105` uses an object that is not a real `Request`, and copying that one would throw.
  - A regression test must look at the request given to `next`, or let `next` answer 206 when it gets `Range`. The type `EdgeContext` (`edge.ts:7-9`) has to allow the argument.
  - Only the live site can prove the fix. A check with `Range` in the smoke test and the monitor would have found this fault.
  - An unknown or unpublished address must still give the general preview without a canonical address.
