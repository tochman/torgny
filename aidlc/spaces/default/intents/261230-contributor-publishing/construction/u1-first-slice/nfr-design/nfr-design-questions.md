# NFR Design Questions: First Slice (U1)

Torgny will make sign-in accounts for contributors in the Supabase project that it shares with Fulcrum. Nobody has checked what such an account can do in Fulcrum.

## Q1. [Security engineer] May I read Fulcrum's access rules in the live database?

You allowed me to read the names of tables and columns and how they are linked. The access rules are a new thing: which tables a signed-in person may read or change, and the code of the functions in Fulcrum's schema that decide it. If Fulcrum lets in everybody who is signed in, a contributor would get in too.

A. Yes, read the access rules and those functions. No contents of the tables, and no changes (suggested)
B. I ask somebody who knows Fulcrum, and tell you
C. Go on without knowing, and note it as a risk that must be settled before the release
X. Other (please specify)

[Answer]: C

## Q2. [Delivery lead] How many e-mails may Resend send for you in a day?

Torgny, the contact form and Fulcrum share the number. I plan 20 invitations a day for Torgny.

A. 100 a day, which is what Resend's free plan allowed when I last knew
B. More: we have a paid plan
C. I don't know. Keep 20, and check before the release
X. Other (please specify)

[Answer]: C

## Assumptions & Open Questions

None.
