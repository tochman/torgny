# What the Work Depends On Outside the Project (US-0201)

What must come from other people or services, and which Bolt waits for it. A Bolt is one round of design, building and testing of one unit. It builds on `requirements.md`, `stories.md`, `mockups.md`, `components.md`, `unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `contract-summary.md` and `team-practices.md`.

| What | Who | When it is needed | How long | Holds up | If it is late |
|---|---|---|---|---|---|
| A lawyer checks the terms for contributors | You find and ask the lawyer | Sent after Bolt 2 | Not known, perhaps weeks | The release | The rest is built meanwhile. Nothing goes live |
| A lawyer checks the new privacy policy, if you want it, and you approve it | You | After Bolt 6 | Not known | The release | The same |
| One test person who can be invited | You | At the release | A day | Inviting real contributors | The tool is live, but nobody is invited |
| The daily limit at Resend, and how much Fulcrum uses | You, or somebody with access to Resend | In Bolt 1 | Minutes | The numbers for Torgny's limits | A low limit is chosen, and raised later |
| The rules for passwords on the live Supabase project | You, or I can look if you say yes | In Bolt 1 | Minutes | The words about passwords | Torgny's own rule of at least 12 characters |

## Services

| Service | Used for | Set up already | Used first in |
|---|---|---|---|
| Supabase | Accounts, database, server functions and storage | Yes, shared with Fulcrum | Bolt 1 |
| Resend | E-mails | Yes, from `inbox.auctum.se` | Bolt 1 |
| Netlify | The site, and addresses of pictures | Yes | Bolt 4 |
| GitHub Actions | All tests and the deploy | Yes | Bolt 1 |

## Assumptions & Open Questions

- AC6.3.4 says that a lawyer has checked the terms, and that you have approved both the terms and the policy. A lawyer's check of the policy is therefore up to you.

## Changed 2026-12-31

The product owner decided that the release does not wait for a lawyer, and accepts the risk. The texts are reviewed in late January 2027. The two rows about a lawyer above, and the part of AC6.3.4 about a lawyer's check, no longer hold up the release.
