# Tracing Configuration

**No distributed tracing in this slice.** The request path is one hop: the browser calls the `articles` edge function, which runs one PostgREST query. Supabase's per-invocation function logs (execution time, status, errors) cover that path. Tracing would add a dependency and configuration without a second service to correlate.

## Frontend error collection

Not added yet [Q3]. Browser-side errors are logged to the console by the resource layer (NFR7) and are not collected centrally. Revisit before launch: Sentry or a similar tool in the frontend, with its DSN set through a `VITE_` variable and a GitHub secret.

## When to add tracing

- A second backend service or function calls another one, or
- latency p95 approaches the 1,000 ms SLO and logs can't show where time goes.

The option then is OpenTelemetry in the Deno edge function (the Supabase Edge Runtime supports OTLP export) to a collector such as Honeycomb or Grafana Tempo, propagating `traceparent` from the frontend.
