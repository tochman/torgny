# Requirements Analysis: Questions

Story: US-1013, write to Torgny with a contact form.

Already decided, and not asked again: the form replaces the e-mail links and the address stays as text, messages are saved for 12 months, they are read only in the mailbox, and Resend sends them from `inbox.auctum.se` with the set-up that Fulcrum uses.

## Q1. [Product owner] How should spam be stopped?

The form is open to everyone, and nothing limits calls today. Resend's free plan sends at most 100 e-mails a day, and Fulcrum shares the account, so a flood could stop Fulcrum's e-mail too.

A. Simple protection without tracking: a hidden field that only robots fill in, a check that the form was not sent within a few seconds, and a limit of 20 messages an hour and 50 a day for everyone together. When the limit is reached, the visitor is shown the e-mail address instead. No IP address is used and no new provider is needed
B. As A, and also a limit for each visitor, based on a scrambled form of the IP address that is kept for a day. The privacy policy must say so
C. As A, and also Cloudflare Turnstile, which checks that the visitor is a person. Stronger, but a new provider that the privacy policy must name
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] What should happen when a message is saved but the e-mail cannot be sent?

You read messages only in the mailbox, so a message that is only saved would not be seen.

A. The site tries again by itself every hour for three days. The check that runs twice a day also raises an alert on GitHub if a message has waited for more than two hours. The visitor is told that the message has been received
B. No new attempts. The alert is raised, and someone looks in the database
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] What must the visitor fill in?

The less you ask for, the less personal data you store.

A. E-mail address, what it is about and the message. The name is optional
B. All four, the name included
C. Only what it is about and the message. Name and e-mail address are optional, and you cannot answer those who leave the address out
X. Other (please specify)

[Answer]: C
