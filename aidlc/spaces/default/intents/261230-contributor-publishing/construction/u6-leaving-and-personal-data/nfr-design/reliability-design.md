# How It Copes with Faults: Leaving and Personal Data (U6)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. NR R-01 to R-10 are findings from the review of the quality requirements, in the order they stand there.

## The Nightly Jobs

| When (UTC) | What | At most each night |
|---|---|---|
| 02:41 | Invitations that are too old, then texts | 200 |
| 02:51 | People, links and profiles that nobody has | 50 |
| 03:01 | Accounts, by `access` | 20 |
| 03:41 | Pictures, as today | As today |

Each job in the database is a procedure that makes a list of ids and then takes one at a time (NR R-02):

1. Call the function that deletes one text or one person. It locks, looks again, and deletes or does nothing.
2. If it fails, everything in that call is undone, the id and the code go to the log, and the job remembers that it failed.
3. Save. All locks are released before the next one.

| ID | Solution |
|---|---|
| NFR7.96 | As above. The function for one is tested in the database tests. The procedure saves along the way and cannot run there, so it is tested in the test of the whole chain, with one in the middle that fails |
| NFR7.97 | The function for one does not trust the list. It works out from the locked rows whether it is time |
| NFR7.98 | Times are compared with "30 days" and "12 months" added to the start, as the database counts them. The page shows the Swedish day of that time, and the night after it is never earlier |
| NFR7.99 | The list is everything that is due, the oldest first, however long ago |
| NFR7.100 | The account stays on the list until the database has noted that it is dealt with. If one fails, the others are still tried |
| NFR7.101 | One function answers what is to happen to a text: nothing, delete, or give to the editors. The table "A text when its writer loses access" in the functional design is its test, line by line |

## Profiles When a Person Is Erased

| ID | Solution |
|---|---|
| NFR7.93 | The erased row keeps the profile, and choosing it moves it in one step |
| NFR7.94 | The new question in the guard: the byline from before, or the editors' version's own |
| NFR7.95 | The time a profile became visible is never changed once it has passed |

The whole of it is in "Profiles and Bylines" in `security-design.md`.

## Removing and Giving Back

| ID | Solution |
|---|---|
| NFR7.102 | One function in the database. Each waiting text goes back with the function that exists for returning, with the new kind of record |
| NFR7.103 | The question asks the same function as the night what would happen to each text, and counts. The question and the night can therefore not disagree |
| NFR7.104 | The page reads the list and looks at the person's state, as for sending again |
| NFR7.105 | Today's part for "Någon hann före", with the new kind of record |
| NFR7.106 | The answer has two new fields: whether the terms have been accepted, and the day |
| NFR7.107 | One function gives the name for editors' pages: the person's, or the profile's, or nothing. The page writes "Tidigare skribent" for nothing |

## Pages

| ID | Solution |
|---|---|
| NFR5.10 | Today's parts for dialogs, lists and messages |
| NFR5.11 | Today's part that reads a message aloud and takes the focus |
| NFR6.8 | Today's file of words, and today's form for the policy with both languages |
| NFR7.108 | Functions keep their names and what they take. A test gives today's pages the new state and the new kind of record |

## Going Back

The site is taken back first, then the functions. The database stays, and the nights go on. If an older `access` does not know `clean`, accounts wait, and the monitor, which is then also older, does not ask. The instructions have the statement that stops the three new jobs, and the one that starts them.

An older site shows a removed person without the button to give access back. An editor can wait for the newer site, or an administrator can use the statement in the instructions.

## Assumptions & Open Questions

None.
