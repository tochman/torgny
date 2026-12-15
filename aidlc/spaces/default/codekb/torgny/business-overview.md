# Business Overview

## Purpose

Torgny is an online magazine about politics, ideas and Europe, for readers in Swedish and English. The long-term product adds contributor publishing, debate, political analysis feeds, membership and advertising. What exists today is the public reading site.

## Who uses it today

| Person | What they can do |
|---|---|
| Reader | Read and search everything that is published, without an account |
| Editorial team | Enter articles, contributors and ads directly in the database; there is no editor interface, sign-in or editor role |

Contributors, moderators, members and advertisers appear in the epics but have nothing to use yet.

## What works today

- A homepage filled automatically with the newest item of each kind: lead analysis, big question, two opposing views, notice, EU monitor, a contributor and an ad.
- Six listing pages: five sections (Politik, EU, Analys, Debatt, Idéer) and Sverige, which lists by coverage area. They can be filtered by format, coverage area, topic and language, nine articles at a time.
- Search across articles and contributors, with the same filters for the articles.
- Article pages with byline, date, reading time, language, images with credit, an author presentation, and a link to the other side of an opposing pair. Below the article: up to three related articles and up to three contributors who write about the same topic.
- Labels that show the format of an article and whether it is by a contributor, an external analysis or sponsored.
- A list of contributors and a profile page for each.
- An About page with Torgny's outlook, an explanation of the labels, and one contact e-mail address.
- An interface in Swedish or English, remembered on the device. Articles always stay in the language they were written in.
- Torgny's own image look, applied automatically to ordinary photos.

Nothing on the site is marked as coming soon any more. Features that do not exist are not shown.

## Business terms

| Term | Meaning |
|---|---|
| Format | The kind of piece. Eleven values: analysis, notice, EU monitor, big question, opposing view, editorial, daily briefing, explainer, interview, column and series |
| Series | Only a format today. Nothing names a series or groups its parts. |
| Section | A tag that places an article in the navigation. An article can have several. |
| Coverage area | Europe, Sweden or the world |
| Topic | One optional free-text subject per article, compared exactly as written |
| Origin | Where the content comes from: editorial, contributor, external analysis or sponsored. Shown to readers as a label; on cards, editorial pieces have none. |
| Contributor | A writer or a desk, with one language for the profile text. Editorial pieces belong to the desk "Torgnys redaktion". A contributor is not a user account. |
| Opposing pair | Two opinion pieces that answer the same question differently |
| Draft, published | The only two states of an article. Unpublishing means going back to draft. |

## Business rules in force

- Only published articles can be read by the public, and only published ads within their start and end time.
- A published article needs a date and at least one section. The date is only shown and sorted by: a future date does not hold the article back.
- Only an opposing view can be paired, and never with itself.
- Every article has one language and one contributor. Two language versions of the same article are not connected.
- An ad always shows the advertising label and its sponsor, and links over https.
- The site does not track readers.

## Where the plans live

`docs/FEATURES.md` gives the status of every story, `docs/epics/` the stories and acceptance criteria, and `docs/epics/OPEN-QUESTIONS.md` the undecided product questions. Ten stories were deployed by 2026-12-15: US-0101, US-0102, US-0105, US-0110, US-0205, US-0403, US-0501, US-0502, US-0506 and US-0901.

Everything else is a planned draft that has not been reviewed. The editorial foundation is spread over US-0603 (create, publish, update and unpublish), US-0401 (accounts and sign-in), US-0605 (roles) and US-0609 (versions). Corrections (US-0108, US-0607), sources (US-0107), processed images (US-0109) and the editorial calendar (US-0610) build on it. Terms, privacy information and records of personal data (US-1001, US-1002, US-1006) are also only planned, and Torgny stores no user accounts yet.
