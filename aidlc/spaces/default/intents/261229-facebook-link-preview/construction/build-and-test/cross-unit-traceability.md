# Requirement coverage: the preview of links shared on Facebook (US-0002)

**Verdict: pass.** All 8 requirements are built, none is uncovered. The work has no Units; everything was built in Code Generation.

| Requirement | Built in | Checked by |
|---|---|---|
| FR1.1, FR1.2 | `src/preview/edge.ts` | `edge.test.ts` in Vitest, with a stand-in for Netlify's file server |
| FR1.3 | `src/preview/edge.ts` | `edge.test.ts` in Vitest (the list of excluded addresses) |
| FR2.1 | `src/preview/linkPreview.ts` | `linkPreview.test.ts` in Vitest |
| FR3.1 | `src/preview/edge.test.ts` | seen to fail with the old behaviour |
| FR3.2 | `.github/workflows/ci.yml` | tried against a local server; runs for real at the deployment |
| FR3.3 | `.github/workflows/monitor.yml` | tried against a local server; runs for real on schedule |
| NFR1 | `src/preview/edge.ts` | `edge.test.ts` in Vitest |

## Uncovered

None. That Netlify honours the removed header, and what Facebook and X show, can only be checked after the deployment.
