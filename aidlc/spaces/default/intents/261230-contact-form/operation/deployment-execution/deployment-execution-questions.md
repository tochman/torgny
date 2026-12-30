# Deployment Execution Questions: write to Torgny with a contact form (US-1013)

Checked before the question: CI is green on pull request #43 (run 52743083075, commit bb8f174). The secret `RESEND_API_KEY` exists in Torgny's Supabase project (checked by name only). The product owner has confirmed the Resend account and that `inbox.auctum.se` is verified. The policy's date is 2026-12-30. There is one new migration, tested in CI, that changes nothing that exists.

## Q1. [Release] When should pull request #43 be merged and deployed?

Merging into `main` starts the deployment to production: the database table, the function, the form and version 2 of the privacy policy. The policy says that it applies from 30 December 2026, so on another day its date must be changed first.

A. Now
B. Later
X. Other (please specify)

[Answer]: A

## Q2. [Release] May a test message be sent through the live form after the deployment?

It shows that a message is saved, sent with Resend and arrives. It has an invented name, no address, and says that it is a test. It is saved like any other message.

A. Yes, one test message
B. No, I will send one myself
X. Other (please specify)

[Answer]: A
