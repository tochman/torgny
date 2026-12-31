# Contract Design Questions

How the parts talk to each other follows what the project already does: database functions with a fixed set of answers, server functions for what the database cannot do, and changes that only add. Who owns each agreement follows from the division into units. None of that needs a decision from you. Two things do.

The code answers one of the two open points from Domain Design. The contact form already sends from `inbox.auctum.se`, a domain that is verified at Resend, and a verified domain can send to any address.

## Q1. [Architect] How can Torgny know that an account is used in Fulcrum?

Twelve months after a contributor's access ended, their sign-in account is deleted, but not if Fulcrum uses it. Fulcrum has tables of its own in the same live database, and they are not in this repository.

A. I look at how Fulcrum's tables are built in the live database, with your connection to Supabase. I read only the names of tables and columns and how they are linked, no contents, and change nothing (suggested)
B. You or somebody else describes Fulcrum's tables to me
C. Torgny never deletes sign-in accounts by itself. An administrator does it by hand. This changes what you decided in Domain Design
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] The address that contributors get e-mails from

An invitation asks a person to follow a link and choose a password, so it matters that the sender looks right. Today's e-mails from the contact form go only to Torgny's own mailbox.

A. The address that works today: Torgny, `torgny-magasin@inbox.auctum.se`. Replies go to `torgny-magasin@auctum.se`. Nothing has to be set up (suggested)
B. An address at `torgnymagasin.se`, the same as the site. It looks more trustworthy, but somebody must first add the domain at Resend and change its DNS settings
X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

None.
