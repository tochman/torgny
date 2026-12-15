# Unusual behaviour

No automatic detection, because there is too little use to know what is normal. Look at these once a week, with the list in `261215-finish-partial-stories/operation/observability-setup/anomaly-config.md`:

| Signal | Normal | Look closer when |
|---|---|---|
| Accounts in Supabase, Authentication, Users | Only the editors you created | There is one you do not know. Look at once: sign-up may be open |
| Failed sign-ins | A few typing mistakes | Many in a row, or against addresses that are not editors |
| Events in the tool | Publications you recognise | Something was published or taken down that nobody remembers |
| Scheduled articles | They show at their time | One is still hidden after its time |
| Function calls | About 770 a day from the monitor (8 per run), plus readers | A sudden spike, or a drop to the monitor's own level |
