# Observability Setup: questions

The service level (99.5% of checks over 30 days), the response time limit (p95 under 1,000 ms), alerts as GitHub issues and the choice not to track readers were decided in the earlier work. They stay as they are. The monitor already checks every 15 minutes that the editor tool shows its sign-in form.

## Q1. [Operations engineer] Sign-in and sign-up in the production monitor

The sign-in form is shown even when Supabase's sign-in service is down, so the monitor would not notice that editors cannot get in. Whether public sign-up is closed is only checked at each release. One extra request per run to the sign-in service's public settings covers both: that the service answers, and that sign-up is still closed. Should the monitor make it?

A) Add the check, and alert when the service does not answer or sign-up is open
B) Keep the monitor as it is
X. Other (please specify)

[Answer]: B
