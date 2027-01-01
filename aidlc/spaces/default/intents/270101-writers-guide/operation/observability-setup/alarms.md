# Alarms: the guidebook and the films (US-0214)

The monitor in `.github/workflows/monitor.yml` runs twice a day, 05:17 and 17:17 UTC. One check is new:

| Check | Alarm when | Tries |
|---|---|---|
| A part of the PDF and of each film is asked for | The answer is not 206 with the right file type | 3, ten seconds apart |

- **Who is told:** the alarm opens a GitHub issue with the label `monitor-alert`, assigned to the owner of the repository. It is closed by itself when everything works again.
- **What to do:** see whether the latest release left out `public/guide/`. If so, publish the previous deploy in Netlify. `docs/guide/README.md` says how the files are made again.
- **Tested on 2027-01-01:** the five files pass on the live site, and a film that does not exist is noticed.

The page `/skribenter` itself was already checked.
