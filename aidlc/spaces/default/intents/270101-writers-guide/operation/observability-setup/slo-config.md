# Service Levels: the guidebook and the films (US-0214)

| Goal | Target | Measured by |
|---|---|---|
| Availability | 99.5% of the checks succeed over 30 days, as for the rest of the site | The monitor |
| Loading of `/skribenter` | Largest element within 2.5 s, layout shift at most 0.1 | Lighthouse, for every pull request and release |

With about 60 checks in 30 days, a single failed one misses 99.5%. The alarm therefore comes at the first failure.
