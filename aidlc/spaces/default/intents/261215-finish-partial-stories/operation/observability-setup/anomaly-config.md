# Unusual behaviour

No automatic detection, because there is not enough traffic to know what is normal. The weekly check in `261214-design-implementation/operation/observability-setup/anomaly-config.md` still applies, with these changes:

| Signal | Normal | Look closer when |
|---|---|---|
| Function calls | About 480 a day from the monitor alone (5 per run), plus readers. A section page now makes two calls instead of one | A sudden spike, or a drop to the monitor's own level |
| Page speed in CI | Homepage about 1.7 s, article about 2.3 s, section about 0.8 s | Failures repeat. One failure by chance was seen on 2026-12-15 (`/eu`, 3.2 s) |
| Ads | An ad disappears at its end time | The homepage slot is empty although an ad should be running |
