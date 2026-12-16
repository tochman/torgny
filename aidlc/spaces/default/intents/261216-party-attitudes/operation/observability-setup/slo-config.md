# Service levels

The targets are unchanged.

| Service level | Target | Window | Measured | Status |
|---|---|---|---|---|
| Availability | 99.5% of monitor runs succeed | 30-day rolling | 98 of the latest 100 runs, from 2026-12-15 09:40 to 2026-12-16 13:14 UTC | **Missed.** Both failures were link previews, before this release. The site was up |
| Response time, `home` | p95 under 1,000 ms | 30-day rolling | 940 ms in the monitor run after the release, 1,805 ms in the release's own check | Two measurements do not give a p95. It was missed before this work, and nothing here changes it |

With two runs a day, about 60 in 30 days, one failed run is enough to miss 99.5%.

The slow answers come from the `articles` function, which this work does not change. It needs its own piece of work.

## The attitudes to the parties

| Signal | Kind | Look closer when |
|---|---|---|
| The tool shows its sign-in form, and `write-draft` refuses a stranger | Health | The alert comes |
| Drafts after the release without a version | Errors | There is one. The third query in `log-queries.md` must give 0 |

No percentage target: the page is used seldom, by one person, who sees at once if it fails.
