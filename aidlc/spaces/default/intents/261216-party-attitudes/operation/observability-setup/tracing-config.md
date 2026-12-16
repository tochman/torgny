# Tracing

No tracing. The database keeps what is needed to follow a piece back to the attitudes it was written from:

- every version of the attitudes, with its editor and time, in `editorial.party_attitudes`
- the version that each attempt used, in `editorial.draft_runs.attitudes_version`

When somebody is given the right to change the attitudes, or loses it, only the present state is kept, not when it happened. Readers are still not tracked.
