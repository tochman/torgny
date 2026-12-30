# Requirements Analysis: Questions

Story: US-1007, who runs Torgny and how to get in touch.

Already decided, and not asked again: Auctum Solutions AB runs Torgny, you alone read the e-mails, they are kept for at most 12 months, and you approve texts yourself while a lawyer's review waits for US-1010 (US-1002, Q1 to Q3 and Q5).

## Q1. [Product owner] Where should the contact information be?

Today "Kontakt" in the footer opens a short section at the bottom of the About page. The new content is the company's details and about seven reasons to write.

A. A page of its own at `/kontakt`. "Kontakt" in the footer opens it, and the section on the About page becomes a short link to it
B. A larger contact section on the About page
X. Other (please specify)

[Answer]: B

## Q2. [Product owner] Which e-mail addresses should be used?

The story asks for separate routes for general questions, privacy, complaints, illegal content, news tips, article ideas and corrections. The privacy policy says that there is one address and one mailbox, so new mailboxes also need a new version of the policy.

A. One address for everything, `torgny-magasin@auctum.se`. Each route opens an e-mail with its own subject line, so that you can sort them
B. Separate addresses for some routes. You create them first and say which
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] What is the company's VAT number?

A commercial online service must show its VAT number if it has one. None is in the project. Swedish VAT numbers are normally SE, the organisation number and 01, which would give SE556486320601.

A. SE556486320601 is right: show it
B. The company is not registered for VAT: show none
X. Other (please specify)

[Answer]: B

## Q4. [Product owner] Must the contact details be editable without a release?

The story asks for this "where appropriate". No text page can be changed that way today. Building it means a new table, a permission and a page in the editor tool, and the contact page would depend on the database.

A. No. The details stay in the code, like the privacy policy, and a change is a small release
B. Yes. Build editing in the editor tool as part of this work
X. Other (please specify)

[Answer]: A
