# Domain Design Questions

How the parts are divided is a technical choice, and is presented for approval in `components.md` and `decisions.md`. The questions here are the ones where the answer changes what people meet or what is kept about them. Questions 3 and 4 settle points that were left open when the mockups were approved (R-12 and R-13).

## Q1. [Architect] How long an invitation is valid

A standard link from Supabase is valid for one hour unless the setting is changed, and the setting is shared with Fulcrum. Torgny can use codes of its own instead, and decide the time itself.

A. 7 days. A link for a forgotten password is valid for one hour (suggested)
B. 24 hours. A link for a forgotten password is valid for one hour
C. 30 days. A link for a forgotten password is valid for one hour
X. Other (please specify)

[Answer]: A

## Q2. [Legal adviser] The account when a contributor's data is deleted

You have decided that a former contributor's e-mail address is deleted 12 months after the access ended. The sign-in account also holds the address, and Supabase has the same accounts for Fulcrum. What happens to the account, and to a profile that never became public?

A. Both are deleted at the same time. The account is kept if it is used in Fulcrum or belongs to an editor (suggested)
B. Torgny deletes only its own data. An administrator deletes accounts by hand
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] Deleting a text that is public right now

An administrator can delete a contributor's formerly public text without archiving it first. What applies to a text that is published or has a time set?

A. It must be taken down first, so that nobody deletes a public article in one step (suggested)
B. It can be deleted at once, after a question that says that readers lose it
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] A profile written for an invitation that went to the wrong address

An editor has written the profile, and then removes the invitation because the address was wrong. What happens to the profile?

A. It becomes free, and can be chosen when the right address is invited (suggested)
B. The address of an invitation can be changed instead, and a new link is sent
X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

None.
