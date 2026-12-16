# Deployment strategy

## Strategy

Everything is replaced at once, straight to production, on the merge of pull request 22 to `main`. There is no test copy. Readers see no pause. The product owner approves the merge.

**The feature is off after the release.** No draft can be started until both the editorial line is approved and the key is set. So the release can be made before either of them, and readers then see no difference.

## Order

| Step | Works with what is live before |
|---|---|
| Database | Yes. Answers keep their fields and get new ones |
| Functions | Yes. Nothing that is live calls the new one |
| Site | Yes. Only editors see something new: the button for a draft on a selected analysis |

## Turning it on

In this order:

1. The product owner confirms that Riksdagsmonitor allows its analyses to be used this way and sent to an AI service.
2. The product owner approves the editorial line, or says what to change. The day is written as `approvedOn` in `supabase/functions/_shared/editorialLine.ts`, and that change is released. Readers can then read the line.
3. The product owner sets `ANTHROPIC_API_KEY`.
4. An editor asks for one draft from a selected analysis and judges it before asking for more: are the claims supported, is every party treated fairly, and what did it cost?

## After the release

1. Read a list and an article on the live site.
2. Open a selected analysis in the tool and press the button for a draft. It must say that the writer is not set up.
3. Check that the monitoring is green at its next run.

A monitoring run between the database step and the function step could report `write-draft` as missing. That passes by itself.

## When the release stops

A failed check, migration, deployment or live check stops everything after it. Use `rollback-runbook.md`.
