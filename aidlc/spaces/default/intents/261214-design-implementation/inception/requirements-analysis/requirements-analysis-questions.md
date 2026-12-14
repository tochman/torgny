# Requirements Analysis — Questions

Most of what this work needs is settled by the approved intent, scope, wireframes and typeface choice. These questions cover the remaining gaps that change how the pages behave.

## Q1. How is it decided which article fills each homepage slot (lead story, The Big Question, Motstridiga perspektiv, Notis, EU-monitor, contributor card, ad)?

A. Automatically: each slot shows the newest published item of its format; the contributor card shows the author of the lead story
B. By editorial placement stored with the content (a "featured in slot X" field), falling back to newest of that format when nothing is placed
C. Editorial placement only; a slot with nothing placed is hidden
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. What decides which articles appear on each section page (Politik, EU, Analys, Debatt, Idéer)?

A. Each article is tagged with one or more sections; a section page lists articles tagged with it
B. Analys and Debatt are formats (format = analysis / opinion), while Politik, EU and Idéer are topics; section pages filter on whichever applies
C. Sections are topics only; Analys and Debatt become format filters on every section page rather than sections
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. What loading-speed target should the redesigned pages meet?

A. Core Web Vitals "good" on a mid-range phone over 4G: Largest Contentful Paint ≤ 2.5 s, layout shift (CLS) ≤ 0.1, measured with Lighthouse in CI
B. Same as A, but measured only by hand before release
C. No new target; keep the existing function response target (p95 under 1,000 ms)
D. Not yet defined
X. Other (please specify)

[Answer]: A
