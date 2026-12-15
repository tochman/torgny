# Tracing

No tracing, as before. A request still goes from the browser to one function to the database, and the function's own logs cover that. Readers are still not tracked.

Add tracing when there is a second service, or when response times come close to 1,000 ms and the logs do not explain why.
