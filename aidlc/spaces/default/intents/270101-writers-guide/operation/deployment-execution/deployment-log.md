# Deployment Log: the guidebook and the films (US-0214)

| What | Value |
|---|---|
| Approved by | The product owner, 2027-01-01 |
| Pull request | #46, merged to `main` with a merge commit, `4d92f9a` |
| Pipeline | `.github/workflows/ci.yml`, run 53134343678 |
| Started and finished | 2027-01-01 11:50 and 12:00 UTC |
| Tests before the deploy | All jobs passed once more |
| Database | No new migration |
| Functions | Deployed. The wording of the e-mails and the link in the invitations are new |
| Site | Deployed to Netlify, https://torgnymagasin.se |
| Result | Success |

## Rollback

Not needed. If a fault is found:

1. Publish the previous deploy again in Netlify. That takes back the page, the films and the guidebook at once.
2. Revert `4d92f9a` through a pull request. Its release puts back the functions as well.
3. Nothing in the database has to be undone.
