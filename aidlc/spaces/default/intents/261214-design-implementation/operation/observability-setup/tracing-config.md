# Tracing Configuration

**Still no distributed tracing.** The request path is unchanged in shape: browser → `articles` edge function → database, one hop each. The new actions (`home`, section list, `contributor`, `contributors`) run in the same function. Supabase's per-invocation logs cover it.

**No browser error collection or real-user monitoring**: NFR8 says no tracking, ad or analytics scripts are added in this release. The headless render check (alarms.md) is the stand-in for "readers can see the site".

When to add tracing is unchanged from the app setup work: a second service, or latency p95 near 1,000 ms that logs cannot explain.
