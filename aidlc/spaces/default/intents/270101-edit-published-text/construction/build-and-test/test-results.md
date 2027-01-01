# Test Results: changing a published text (US-0211)

Run on 2027-01-01.

## Results in CI

Not run yet. CI starts with a pull request, and nothing has been pushed.

## Results on This Computer

macOS, Node 22, before the work was committed.

| Command | Exit code | Result |
|---|---|---|
| `npm run lint` | 0 | No errors |
| `npm run typecheck` | 0 | No errors |
| `npm run test:coverage` | 0 | 2034 of 2034 in 116 files. 95.6% of the lines |
| `npm run build` | 0 | Built |
| `cypress run`, all 19 files in two groups at once, in Electron (Chromium) | 1 and 1 | 237 of 239. See "Failures" |
| `npm run lighthouse` | 0 | All four pages within the limits |

This work's own unit tests and `published-changes.cy.ts`, 12 of 12, are part of these runs.

The new database tests passed earlier, 59 of 59, in a local PostgreSQL 17 with stand-ins for Supabase's own parts. That is not the real thing, so it does not count as proof here.

## Failures

| Test | What happened |
|---|---|
| `editor.cy.ts`, publishes by keyboard alone | A list does not change with the keyboard on macOS. Known since earlier work, and passed in CI |
| `attitudes.cy.ts`, saved by keyboard alone | The same |

## Loading

| Page | Largest element, three runs | Layout shift |
|---|---|---|
| `/` | 1.89 to 1.90 s | 0 |
| The article | 2.33 s | 0 |
| `/eu` | 2.26 to 2.33 s | 0.001 |
| `/skribenter` | 0.76 s | at most 0.03 |

## Not run

- The database tests in real Supabase, and the tests of the whole chain. They need CI.
- Real e-mails, two people who save or decide at the same moment, a screen reader, Safari and Firefox.
