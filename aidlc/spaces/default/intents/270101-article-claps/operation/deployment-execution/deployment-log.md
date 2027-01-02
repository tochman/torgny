# Deployment Log: clapping for an article (US-0311)

| What | Value |
|---|---|
| Approved by | The product owner, 2027-01-02 |
| Pull request | #48, merged to `main` with a merge commit, `40755bf` |
| Pipeline | `.github/workflows/ci.yml`, run 53272862650 |
| Started and finished | 2027-01-02 08:33 and 08:48 UTC |
| Tests before the deploy | All jobs passed once more |
| Database | One new migration, `20270102090000_article_claps.sql` |
| Functions | Deployed, with the new function `claps` |
| Check that claps can be accepted | Passed before the site was changed: the key is there, and the server sees the caller's address |
| Site | Deployed to Netlify, https://torgnymagasin.se, with the clap icon and version 4 of the privacy policy |
| Result | Success |

## Rollback

Not needed. If a fault is found:

1. For a single article, an editor turns claps off in the tool, under **Applåder**.
2. For the whole site, publish the previous deploy again in Netlify. That takes back the icon at once, and also version 4 of the privacy policy. Saved claps stay in the database, so the policy's text about them must come back soon, or the claps be removed.
3. Revert `40755bf` through a pull request, but keep the migration file, or the release stops.
4. The database is not taken back. A fault there is corrected with a new migration.
