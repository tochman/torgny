# EPIC-00: Bug fixes and minor tasks

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> EPIC-00 is permanently reserved for bug fixes and small, self-contained tasks. It is not a general-purpose feature backlog. A task belongs here only when it corrects agreed functionality or makes a small usability, accessibility, presentation, documentation or configuration improvement without introducing a substantial new capability.

**Stories:** US-0001

**Status:** Working draft — product review required. Stories in this epic are draft requirements, not approved implementation scope.

## User Stories

No feature stories are preallocated to EPIC-00. Record eligible defects and minor tasks here using the intake rule below.

**US-0001: Serve the site on a custom domain** 🚧 In progress

- As a **reader**, in order to **recognise and trust Torgny as a publication**, I would like to **reach the site at its own domain instead of torgny.netlify.app**.

- **Epic:** EPIC-00
- **Status:** In progress since 2026-12-18. The domain is torgnymagasin.se. Missing: adding it in Netlify, DNS, and moving the uptime check once the domain answers.
- **Context:** The site is only served at `torgny.netlify.app`. The publishing certificate (see [ansvarig-utgivare](../legal/ansvarig-utgivare.md)) registers the domain, and changing it afterwards costs 2,000 kr, so the permanent domain has to be chosen first.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** The permanent domain is decided and registered to Torgny.
  - [ ] **Technical/product behaviour:** The domain is added as the primary domain of the Netlify site, with DNS pointing to Netlify, for both the apex and `www`.
  - [ ] **Technical/product behaviour:** The site is served over HTTPS with a valid certificate on the custom domain.
  - [ ] **Technical/product behaviour:** `torgny.netlify.app` and the non-primary spelling (`www` or apex) redirect permanently (301) to the same path on the primary domain.
  - [ ] **Technical/product behaviour:** Shared-link previews (`og:url`, canonical links) use the custom domain.
  - [ ] **Technical/product behaviour:** Sign-in and other auth redirects work on the custom domain (Supabase Auth site URL and allowed redirect URLs updated).
  - [ ] **Technical/product behaviour:** Uptime monitoring (`.github/workflows/monitor.yml`) checks the custom domain.
- **Dependencies:** The open question in US-1012 and in the publishing-certificate notes: what is the permanent domain.

## Intake rule

A task may be placed here when it fixes a defect in agreed functionality or makes a small, self-contained usability, accessibility, presentation, documentation or configuration correction. A task that introduces a substantial capability, changes a business rule or requires significant design belongs in a feature epic.

Each entry should record context and observed behaviour, expected behaviour, reproduction steps where relevant, acceptance criteria, impact and priority.
