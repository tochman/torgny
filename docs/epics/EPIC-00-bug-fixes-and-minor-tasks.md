# EPIC-00: Bug fixes and minor tasks

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> EPIC-00 is permanently reserved for bug fixes and small, self-contained tasks. It is not a general-purpose feature backlog. A task belongs here only when it corrects agreed functionality or makes a small usability, accessibility, presentation, documentation or configuration improvement without introducing a substantial new capability.

**Stories:** US-0001, US-0002

**Status:** Working draft — product review required. Stories in this epic are draft requirements, not approved implementation scope.

## User Stories

No feature stories are preallocated to EPIC-00. Record eligible defects and minor tasks here using the intake rule below.

**US-0001: Serve the site on a custom domain** 🚀 Deployed

- As a **reader**, in order to **recognise and trust Torgny as a publication**, I would like to **reach the site at its own domain instead of torgny.netlify.app**.

- **Epic:** EPIC-00
- **Status:** Deployed 2026-12-18. The site is served at https://torgnymagasin.se (pull request #27); torgny.netlify.app and www redirect to it with 301.
- **Context:** The site is only served at `torgny.netlify.app`. The publishing certificate (see [ansvarig-utgivare](../legal/ansvarig-utgivare.md)) registers the domain, and changing it afterwards costs 2,000 kr, so the permanent domain has to be chosen first.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** The permanent domain is decided and registered to Torgny.
  - [x] **Technical/product behaviour:** The domain is added as the primary domain of the Netlify site, with DNS pointing to Netlify, for both the apex and `www`.
  - [x] **Technical/product behaviour:** The site is served over HTTPS with a valid certificate on the custom domain.
  - [x] **Technical/product behaviour:** `torgny.netlify.app` and the non-primary spelling (`www` or apex) redirect permanently (301) to the same path on the primary domain.
  - [x] **Technical/product behaviour:** Shared-link previews (`og:url`, canonical links) use the custom domain.
  - [x] **Technical/product behaviour:** Sign-in and other auth redirects work on the custom domain (Supabase Auth site URL and allowed redirect URLs updated).
  - [x] **Technical/product behaviour:** Uptime monitoring (`.github/workflows/monitor.yml`) checks the custom domain.
- **Dependencies:** The open question in US-1012 and in the publishing-certificate notes: what is the permanent domain.

**US-0002: See the image and headline when a link is shared on Facebook** 🚀 Deployed

- As a **reader**, in order to **let the people I share with see what an article is about**, I would like to **have the article's own headline, summary and image shown when I paste a link on Facebook or X**.

- **Epic:** EPIC-00
- **Status:** Deployed 2026-12-29 (pull request #40). Checked in Facebook's Sharing Debugger. Not checked yet: what a draft post on X shows
- **Context:** Corrects US-0111, which is deployed and promises this.
- **Observed:** Reported by the product owner 2026-12-29. Facebook's preview of `/articles/sverige-maste-vaga-saga-folkrattsbrott` shows only "Torgny", with no summary and no image.
- **Expected:** The article's headline, summary and lead image.
- **Reproduce:** `curl -H 'Range: bytes=0-524287' https://torgnymagasin.se/articles/sverige-maste-vaga-saga-folkrattsbrott`. The answer is HTTP 206 with the title "Torgny" and no `og:` or `twitter:` tags. Without the `Range` header the answer is HTTP 200 with every tag. The front page behaves the same way.
- **Cause:** Confirmed in Facebook's Sharing Debugger 2026-12-29: response code 206, the title "Torgny" and no `og:image`. Facebook's crawler asks for the first part of a page with a `Range` header. Netlify then answers 206, and `src/preview/edge.ts` only writes the preview into answers with status 200, so the bare `index.html` is sent. The image address itself works, with and without `Range`.
- **Impact:** Links to Torgny shared on Facebook have no image or headline, for every page. Other services that ask for part of a page are affected in the same way.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** Given a published article with a lead image, when its link is pasted on Facebook, then the preview shows the article's headline, summary and image.
  - [ ] **User experience:** Given the same link, when it is posted on X, then the preview shows the headline and image.
  - [x] **Technical/product behaviour:** Given a request for a public page with a `Range` header, when the server answers, then the HTML holds the same title, description, `og:` tags and `twitter:` tags as without the header.
  - [x] **Technical/product behaviour:** Given any public page, then the first HTML has a `twitter:image` as well as an `og:image`, with the same address.
  - [x] **Technical/product behaviour:** An automated test fails if a request with a `Range` header gets a page without the preview.
  - [x] **Technical/product behaviour:** Images and other files can still be fetched in parts, and a draft or unknown address still reveals nothing.
  - [ ] **Business:** After the deployment, the reported article and the front page are fetched again with Facebook's Sharing Debugger, the article's link is looked at in a draft post on X, and both are checked by hand. Other links that Facebook has already stored are updated when Facebook next fetches them.
- **Dependencies:** US-0111

## Intake rule

A task may be placed here when it fixes a defect in agreed functionality or makes a small, self-contained usability, accessibility, presentation, documentation or configuration correction. A task that introduces a substantial capability, changes a business rule or requires significant design belongs in a feature epic.

Each entry should record context and observed behaviour, expected behaviour, reproduction steps where relevant, acceptance criteria, impact and priority.
