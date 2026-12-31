# Check Before Construction (US-0201)

**Verdict: PASS**

Every requirement leads to a story, every story to a component, and every story to a unit. Nothing is missing, and nothing points at something that does not exist. The files `traceability.json` from User Stories, Domain Design and Units Generation were read on 2026-12-30.

| Step | Items | Covered | Handled later | Missing |
|---|---|---|---|---|
| Requirements to stories | 76 | 72 | 4 | 0 |
| Stories to components | 26 | 26 | 0 | 0 |
| Stories to units | 26 | 26 | 0 | 0 |

## Handled Later

| Requirement | Where |
|---|---|
| NFR4 | nfr-requirements |
| NFR5 | nfr-requirements |
| NFR6 | nfr-requirements |
| NFR9 | nfr-requirements |

## Requirements to Stories

| Requirement | Stories |
|---|---|
| FR1.1 | US1.1 |
| FR1.2 | US1.1, US1.2 |
| FR1.3 | US1.1, US1.2 |
| FR1.4 | US6.1 |
| FR1.5 | US1.1 |
| FR1.6 | US1.3 |
| FR1.7 | US1.1 |
| FR1.8 | US6.1 |
| FR2.1 | US1.4 |
| FR2.2 | US1.5 |
| FR2.3 | US1.5 |
| FR2.4 | US1.4 |
| FR3.1 | US1.6 |
| FR3.2 | US1.6 |
| FR3.3 | US1.6 |
| FR3.4 | US1.6 |
| FR3.5 | US1.6 |
| FR4.1 | US2.1, US2.3 |
| FR4.2 | US2.1 |
| FR4.3 | US2.1, US4.2 |
| FR4.4 | US2.1 |
| FR4.5 | US2.1 |
| FR4.6 | US2.1 |
| FR4.7 | US2.4 |
| FR4.8 | US2.2 |
| FR4.9 | US2.5 |
| FR4.10 | US2.1, US2.2, US4.1 |
| FR5.1 | US2.3 |
| FR5.2 | US2.3, US3.1 |
| FR5.3 | US2.3 |
| FR5.4 | US2.3 |
| FR5.5 | US2.5, US6.2 |
| FR6.1 | US3.1 |
| FR6.2 | US3.1, US3.2 |
| FR6.3 | US3.2, US4.2 |
| FR6.4 | US3.1 |
| FR7.1 | US4.1 |
| FR7.2 | US4.2 |
| FR7.3 | US4.2 |
| FR7.4 | US4.2, US5.1 |
| FR7.5 | US4.3, US4.4 |
| FR7.6 | US3.2, US4.3 |
| FR7.7 | US4.4 |
| FR7.8 | US4.2 |
| FR7.9 | US4.2 |
| FR7.10 | US2.2 |
| FR8.1 | US4.2, US5.2 |
| FR8.2 | US2.2 |
| FR8.3 | US4.2 |
| FR8.4 | US5.4 |
| FR9.1 | US5.3 |
| FR9.2 | US4.5 |
| FR9.3 | US4.5, US5.3 |
| FR9.4 | US4.5, US5.3 |
| FR10.1 | US5.2 |
| FR10.2 | US5.2 |
| FR10.3 | US4.2 |
| FR10.4 | US5.2 |
| FR11.1 | US6.2 |
| FR11.2 | US6.2 |
| FR11.3 | US6.1, US6.2, US5.4 |
| FR11.4 | US6.2, US6.4 |
| FR11.5 | US6.1, US6.2 |
| FR11.6 | US6.4 |
| FR11.7 | US2.5, US6.2 |
| FR12.1 | US6.3 |
| FR12.2 | US6.3 |
| NFR1 | US1.1, US1.3, US2.1, US6.1 |
| NFR2 | US2.3, US3.1, US5.2 |
| NFR3 | US1.3, US6.1 |
| NFR7 | US2.1 |
| NFR8 | US5.1 |

## Stories to Components and Units

| Story | Components | Unit |
|---|---|---|
| US1.1 | ContributorAccess, MailDelivery, EditorialWorkspace | U1 |
| US1.2 | ContributorAccess, ToolEntrance | U1 |
| US1.3 | ContributorAccess, ToolEntrance | U2 |
| US1.4 | ToolEntrance, ContributorAccess, ContributorWorkspace | U1 |
| US1.5 | ContributorAccess, ToolEntrance, MailDelivery | U2 |
| US1.6 | ContributorAccess, TermsAndPolicy, ToolEntrance, PublicSite | U2 |
| US2.1 | ContributorTexts, ContributorWorkspace | U1 |
| US2.2 | ContributorTexts, ContributorWorkspace | U4 |
| US2.3 | ContributorPictures, WritingParts, ContributorWorkspace | U4 |
| US2.4 | WritingParts, ContributorWorkspace | U4 |
| US2.5 | ContributorTexts, ContributorPictures, ContributorWorkspace | U4 |
| US3.1 | ContributorTexts, EditorialArticles, ContributorWorkspace | U1 |
| US3.2 | ContributorTexts, EditorialArticles, ContributorWorkspace | U3 |
| US4.1 | ContributorTexts, EditorialWorkspace | U1 |
| US4.2 | EditorialArticles, ContributorTexts, EditorialWorkspace | U3 |
| US4.3 | ContributorTexts, EditorialArticles, EditorialWorkspace | U3 |
| US4.4 | ContributorTexts, EditorialWorkspace | U3 |
| US4.5 | MailDelivery, ContributorTexts, OperationsMonitor | U5 |
| US5.1 | PublicSite, EditorialArticles, ContributorProfiles | U3 |
| US5.2 | ContributorProfiles, EditorialWorkspace, PublicSite | U3 |
| US5.3 | MailDelivery, ContributorTexts | U5 |
| US5.4 | ContributorTexts, EditorialArticles, EditorialWorkspace | U4 |
| US6.1 | ContributorAccess, ContributorTexts, EditorialWorkspace | U6 |
| US6.2 | ContributorAccess, ContributorTexts, ContributorPictures, OperationsMonitor | U6 |
| US6.3 | TermsAndPolicy, PublicSite | U6 |
| US6.4 | ContributorAccess, ContributorTexts, MailDelivery | U6 |

The table shows the first unit of each story. US1.1, US3.1, US4.1 and US5.4 are shared, see `unit-of-work-story-map.md`.

## Open Findings

The reviews left findings that you accepted. They are not gaps in coverage. Each is listed with the unit that settles it in `risk-and-sequencing-rationale.md`.
