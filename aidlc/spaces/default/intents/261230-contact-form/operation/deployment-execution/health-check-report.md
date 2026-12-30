# Health check report: write to Torgny with a contact form (US-1013)

**Works**, as far as Resend accepting the message. Arrival in the mailbox is for the product owner to confirm.

| Area | Check | Status |
|---|---|---|
| Site | the front page, the About page, the privacy policy and the invitation answer | OK |
| Function | `contact` answers and sends | OK |
| Database | visitors cannot call the four functions; only the test message is saved | OK |
| Jobs | `contact-retry` and `contact-delete` are scheduled and active; neither has been seen to run yet | Scheduled |
| Monitoring | alerts when a message has waited for more than two hours; first scheduled run with this check is this evening | Not yet run |
