# How It Copes with Faults: After the Decision (U5)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

## E-mails

| ID | Solution |
|---|---|
| NFR7.67 | The trigger runs inside the decision. Giving up older e-mails comes before the new one is added, so the rule "at most one waits for each text" cannot stop anything |
| NFR7.68 | The database only notes the request to `mail`, and sends it when the step is saved. What `mail` answers is not waited for |
| NFR7.69 | Each e-mail is taken just before it is sent, never several at once. One attempt lasts at most 10 seconds, so an e-mail that is given up can only arrive if it was already on its way (NR R-01) |
| NFR7.70 | The result is written only if the e-mail still waits |
| NFR7.71 | The time of the attempt is written when the e-mail is taken. After 50 minutes it can be taken again |
| NFR7.72 | One lock around counting and picking |
| NFR7.73 | A submission that no longer waits has a newer record, which gave up its e-mail. When an e-mail about a time is taken after that time, it is changed to "published" first, with the article's address |
| NFR7.74 | The e-mail is made only from its row. The key is the row's id and its kind, so a changed kind also gets a new key |

**When a run stops.** The function goes on until the database has no more to give, or 20 e-mails have been sent. It stops at once when the fault is the mail service's and not the e-mail's: no key, no answer, "too many" or a fault on their side. The others are then not tried in vain, and are due the next hour. A fault that is about one e-mail, such as an address that is refused, does not stop the run.

**What the hourly job does.** First it gives up what is older than three days, by itself. Then it asks `mail` to send, if anything is due. If `mail` is down, the first part is still done.

**What the nightly job does.** It deletes rows that were sent or given up more than 30 days ago.

## Texts That Change Hands

One function takes a contributor's text down. "Avpublicera", "Gör till utkast igen" and "Arkivera" all call it, after today's checks. In one step it:

1. sees whether the time has passed, and fills in the first time of publication if it has and is empty,
2. puts the public version in the editors' version, if they differ,
3. takes the public row off the site,
4. gives the contributor's copy the same content, as a draft, with the mark for the message,
5. adds the record, which adds the e-mail.

| ID | Solution |
|---|---|
| NFR7.75 | Each step is one function in the database. Everything in it is undone if any part fails |
| NFR7.76 | The column for the editor in the archive's record can be empty, and a rule allows that only for "restored" |
| NFR7.77 | Nothing empties the first time of publication. "Once public" asks it, as in the part before. The message in the tool follows the kind of the newest record, and the button for deleting follows "once public" |
| NFR7.78 | The page asks for the article again. It then shows what is true now, whoever did it |
| NFR7.79 | The parts for conflict and "Någon hann före" are today's. The answer has `contributor_state`, so that the page can say that the contributor is working with the text |
| NFR7.80 | Functions keep their names and what they take. New words in answers are `state_changed`, which today's pages already handle for saving and publishing, and new fields that they ignore |

**A text that is published again** is accepted again: the record is `accepted`, also when it was a draft and not waiting.

**Submitting a text that the editors still hold** works as for one that comes back: the content goes into the same article, which leaves the archive if it is there.

## Pages

| ID | Solution |
|---|---|
| NFR5.8, NFR5.9 | Today's parts for dialogs, notes and messages. The note about who has the text can take focus |
| NFR6.7 | One file of words with a test that compares the languages. The e-mails have a table with both languages, where a missing one does not compile |

## Trying Again

| What | By itself | By a person |
|---|---|---|
| An e-mail | Every hour for three days | An administrator can start the job in Supabase, as the instructions say |
| Taking down, archiving, deleting | No | The same button, after the page has asked what happened |
| Removing editors' pictures | Every night | The same as the cleaning of pictures |

## Going Back

The site is taken back first, then the functions. The database stays. If the older site is shown, today's question before taking down does not say what happens to the contributor's text, but the right thing happens. E-mails are still sent, because the database and `mail` do that without the site. If `mail` is taken away too, e-mails wait for three days and are then given up, and the monitor says so.

## Assumptions & Open Questions

- [assumption] An e-mail about a time can reach the person a moment after the time has passed. It then says that the text will be published at a time that was just now.
