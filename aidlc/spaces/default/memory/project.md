# Project-Level Rules

> Project-specific specialisation and corrections. Loaded after `org.md` and
> `team.md` as strict-additive guidance.
> Populated by practices-discovery and the self-learning loop.
>
> Use sparingly: most teams don't need a project layer. Reach for it
> only when this specific project needs stable, durable guidance beyond the
> team practice (for example, package-specific release checks or an additional
> regression suite for a legacy component).

## Way of Working

<!-- Project-specific specialisation. Example: -->
<!-- This monorepo requires package-scoped branch names and a package owner -->
<!-- review in addition to the team's normal merge policy. -->
<!-- A project that merges into another branch than team.md names says so on its own line, read before team.md's: -->
<!-- - **Integration branch**: develop -->

## Walking Skeleton

<!-- Project-specific specialisation. Example: -->
<!-- The walking skeleton must exercise the legacy service adapter as well -->
<!-- as the new service boundary. -->

## Testing Posture

<!-- Project-specific specialisation. -->

## Guard Policy

<!-- Project-specific. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

<!-- Project-specific specialisation. -->

## Code Style

<!-- Project-specific specialisation. -->

## Tech Stack

<!-- Technology choices locked for this project. -->

## Decided

<!-- Decisions made in earlier stages that should not be re-asked. -->
<!-- Format: DECIDED: [decision] (Stage [slug], [date]) -->

## Scope Overrides

<!-- Custom scope rules for this project. -->

## Forbidden

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - NEVER [behavior] (affirmed [date]) -->
<!-- Example: - NEVER throw exceptions across service layer boundaries (affirmed 2026-05-17) -->

## Mandated

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - ALWAYS [behavior] (affirmed [date]) -->
<!-- Example: - ALWAYS use Result<T,E> for fallible operations in service layer (affirmed 2026-05-17) -->

## Corrections

<!-- Project-specific corrections from human feedback. -->
<!-- Format: NEVER/ALWAYS [behavior] (learned [date]) -->
- ALWAYS keep user stories current as the work happens: add a new story the person describes to the right epic file in `docs/epics/` right away; when work on a story starts, set it to 🚧 In progress in three places: its status marker, the epic's **Status (…)** line and its row in `docs/FEATURES.md`; when it is built and approved, set it to ✅ Done in the same three places and tick its met acceptance criteria; when it is deployed, set it to 🚀 Deployed in the same three places. NEVER leave a delivered story in progress. (story-lifecycle: continuous v1) (learned 2026-12-15) <!-- cid:261215-finish-partial-stories:code-generation:ccd7afb8aae3bc80952451220ca43c24bac18f5105075897c0d418c76e3d51a5 -->
- NEVER run Docker-based commands (supabase start, supabase test db, supabase db reset) on this machine: there is no Docker. ALWAYS run Supabase and pgTAP database tests in CI on a pull request. (learned 2026-12-18) <!-- cid:261218-article-archive-delete:code-generation:c33d309bed6b9af20dfba86c1b90be815a583d085bd5441e88a26a903868ccf5 -->
