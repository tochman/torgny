# Health check report: an invitation to write for Torgny (US-0213)

**Works.** The page is live and answers as it should.

| Area | Check | Status |
|---|---|---|
| Site | `/skribenter`, a profile page and `/om-torgny` answer and show the right content | OK |
| Database and functions | not changed; their checks in the CI run passed | OK |
| Monitoring | run 52493524707, after the deployment, is green. It checks a profile page but not `/skribenter` itself | OK |

## Follow up

- Whether the scheduled check should also cover `/skribenter`: decided in the next step, Observability Setup.
