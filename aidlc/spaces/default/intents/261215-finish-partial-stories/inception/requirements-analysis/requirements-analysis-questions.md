# Requirements Analysis Questions

The seven partly live stories are US-0101, US-0102, US-0105, US-0205, US-0403, US-0501 and US-0901. The evidence for what is missing is in `../reverse-engineering/developer-scan.md`.

## Q1. [Product owner] Criteria that need accounts or editor tools

Four of the seven stories have criteria that cannot be met until Torgny has sign-in or editor tools: the editor choosing an article's language (US-0102), contributors editing their own profile (US-0205), the language setting in an account (US-0403) and ad-free reading for subscribers (US-0901). Planned stories already cover accounts, profiles and editor tools. What should happen to these criteria?

A. Move each one to the planned story that builds what it needs, so the stories here can be finished
B. Keep them where they are, build what is possible now, and leave those stories partly live
C. Leave the four stories out of this work and only finish US-0101, US-0105 and US-0501
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] Article formats

US-0105 names daily briefings, explainers, interviews, columns, thematic series and opposing views as examples of formats. Torgny has six today: analysis, notice, EU monitor, big question, opposing view and editorial. Of the examples, only opposing view exists. The story also says the set of formats can be configured, and that removing one must not break published articles. What should be built?

A. Add the five missing formats in code, and make the site cope with a format it does not know. A new format later still needs a release.
B. Keep today's six formats and only make the site cope with a format it does not know
C. Move formats to a database table with Swedish and English names, so a format can be added without a release
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] Browsing by topic, coverage area and language

US-0501 asks for browsing by topic and coverage area, with Swedish and European coverage equally easy to find. Today EU has its own page in the menu and Sweden has none. Every article already has a coverage area (Europe, Sweden or the world), a topic such as Energi, and a language. Where should readers find this?

A. Add a "Sverige" page to the main menu beside EU, and add coverage area, topic and language filters to all section pages
B. Keep the menu as it is, and add the filters to all section pages
C. Keep the section pages as they are, and add one "Alla artiklar" page with all the filters
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] Advertisements

US-0901 needs defined placements, an active period for each ad, commercial terms and advertising standards. The site can enforce placement and dates now. The terms and standards are your decisions, including whether political advertising is allowed, which is still an open question. How far should this go?

A. Build placement and start and end dates, and move the terms and standards to the planned stories about campaigns and ad review (US-0905, US-0908 and US-0910)
B. Build placement and dates, and also write a draft of the terms and standards for you to decide on. The story stays partly live until you have.
C. Leave advertisements out of this work
X. Other (please specify)

[Answer]: A
