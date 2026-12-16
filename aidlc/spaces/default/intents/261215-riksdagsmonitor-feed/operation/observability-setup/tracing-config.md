# Tracing

No tracing. An analysis goes from Riksdagsmonitor to one function and then to the database, and each step leaves its result: the log of `feed`, the last read and the failed fetches. Readers are still not tracked.
