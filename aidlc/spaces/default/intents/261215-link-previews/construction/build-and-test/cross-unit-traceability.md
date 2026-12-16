# Cross-unit traceability

**Verdict: pass.** Alla 19 krav är byggda, och inget saknas. Arbetet är inte uppdelat i enheter. Allt byggdes i Code Generation.

| ID | Fil |
|---|---|
| FR1.1 | `src/preview/edge.ts` |
| FR1.2, FR1.3 | `src/preview/linkPreview.ts` |
| FR2.1, FR2.2, FR2.3 | `src/preview/linkPreview.ts` |
| FR2.4 | `src/preview/edge.ts` |
| FR3.1, FR3.2 | `src/preview/linkPreview.ts` |
| FR4.1 | `src/preview/linkPreview.ts` |
| FR4.2 | `public/images/link-preview.jpg`, godkänd av produktägaren |
| FR5.1, FR5.2 | `src/preview/linkPreview.ts` |
| FR5.3 | `src/preview/edge.ts` |
| NFR1, NFR5 | `src/preview/linkPreview.ts` |
| NFR2, NFR3 | `src/preview/edge.ts` |
| NFR4 | `.github/workflows/ci.yml` |

## Uncovered

Inget.

Att ett krav är byggt betyder inte att det är provat i drift. Det står i `build-and-test-summary.md`.
