# Questions: clapping for an article (US-0311)

Already settled in the story and not asked again: a reader can clap several times, sees the total and their own number, and can take their claps back. An article without claps shows no zero. Claps are appreciation and not votes, and do not decide which articles are shown first. The privacy policy is updated before release.

## Q1. [Product owner] How Torgny recognises a reader's claps

Torgny cannot tell readers apart today. Something must be saved for the limit to hold, for a repeated call to be counted once, and for readers to take back only their own claps. On 2027-01-01 the product owner suggested: "we can save the readers hashed ip to identify claps". A hashed IP address is still personal data, and people on the same network often share one address.

A. Both: a random code in the browser, a new one for each article, identifies the reader's claps. The hashed IP address is used only to stop mass clapping, and is deleted after 24 hours (suggested)
B. Only the hashed IP address. It is kept as long as the claps are counted. People on the same network share the limit, and a reader who changes network can clap again
C. Only the random code. No address is saved, and mass clapping is harder to stop
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] Who can clap, and how many times

Readers have no accounts today.

A. Everybody, without an account, up to 50 times for each article, as on Medium (suggested)
B. Everybody, without an account, up to 10 times for each article
C. Only readers with an account. Claps then wait until reader accounts are built
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] Swedish and English versions

An article and its translation are two separate articles in Torgny, joined by a link that editors can change. Should they show the same total?

A. Yes, one total for both while they are linked. If the link is removed, each shows its own claps (suggested)
B. No, each language version has its own total
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] Which articles can get claps

Applause can look wrong under news about, for example, an attack or a death. Nothing in Torgny marks such articles today.

A. All published articles, and an editor can turn claps off for a single article (suggested)
B. All published articles, with no exceptions
C. All except the short news formats, the notice and the daily briefing
X. Other (please specify)

[Answer]: A
