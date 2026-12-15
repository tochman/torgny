# Tracing

No tracing. The editor tool goes straight from the browser to the database, sign-in and file storage, and Supabase logs each of them. Readers are still not tracked.

Earlier work said to add tracing when response times come close to 1,000 ms and the logs do not explain why. They are above it now (`slo-config.md`). Measure from Europe first: distance and slow starts may be the whole explanation.
