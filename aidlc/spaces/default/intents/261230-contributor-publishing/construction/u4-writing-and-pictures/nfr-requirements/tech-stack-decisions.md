# Technology: Writing and Pictures (U4)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. **No new package and no new service is needed.** There is one new server function.

## Decisions

| What | Choice | Why | Not chosen |
|---|---|---|---|
| Storing pictures | A second storage at Supabase that is not open | The same service as today, with rules in the database | The open storage with addresses that are hard to guess: FR5.3 says that this is not enough |
| Pictures for readers | A server function, `pictures`, behind /bilder/ on Torgny's own address | Decided in ADR-004 and C8. It opens and closes with the text | Copying files at publication: nothing runs when a set time comes |
| Pictures in the tool | Fetched with the sign-in and shown as local copies | No address that works without a sign-in is made | Links that work for a short time: they can be passed on |
| Preparing a picture | Today's code, in the browser | It already scales down and removes hidden information | A service that handles pictures: one more that gets them |
| Deleting files | The same server function, started every night by the database, as for the contact form | Files can only be deleted through the storage's own service | A job in the database alone: it cannot delete files |
| Preview | Today's preview and article view | Contributors and editors see the same as readers | A page of its own |

## Versions

As in `technology-stack.md`.

## Assumptions & Open Questions

None.
