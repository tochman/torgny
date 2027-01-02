# Requirements: measuring visits with Google Analytics (US-1014)

Sources: the story US-1014, the product owner's answers Q1 to Q4 in `requirements-analysis-questions.md`, and the code as it is built, in `../reverse-engineering/developer-scan.md` ("the scan"). "Own proposal" marks what nobody has asked for; it is approved together with this document.

## Intent analysis

Torgny wants to know how many people read it, how they find it and what they read. Visitors decide for themselves whether they are counted. Those who say no, or do not answer, get the same site, and Google hears nothing about them.

**Words used here:** the *question* is the text that asks the visitor for a yes or a no. The *choice* is the saved answer. The *tool* is the editor tool and the pages where contributors write, sign in and choose a password.

## Functional requirements

### FR1. The question

- **FR1.1** A visitor without a saved choice sees the question on the public pages, in the language of the page. It says what is measured, that Google receives it and that cookies are set, and links to the privacy policy. (US-1014, US-1004)
- **FR1.2** Yes and no are two buttons of the same size, style and prominence, side by side in the same view. Neither is chosen beforehand. (US-1014)
- **FR1.3** The question does not stop anybody from reading or using the site. Without an answer, nothing is measured. (US-1004; not blocking the page is an own proposal)
- **FR1.4** The question is never shown in the tool. (US-1014)

### FR2. The choice

- **FR2.1** The choice, its date and the version of the question are saved in the visitor's browser and nowhere else. (Q1)
- **FR2.2** A link in the footer of every public page opens the question again, shows the current choice and lets the visitor change it with one press. (Q1, US-1004)
- **FR2.3** When a yes is withdrawn, nothing more is sent from that moment, also in other open tabs, and Google Analytics' cookies for the site are deleted. The text says that figures already sent are not erased by this. (US-1014, US-1004; other tabs are an own proposal)
- **FR2.4** Both a yes and a no are valid for 12 months. After that, or when what is measured changes, the question is asked again. (Own proposal)
- **FR2.5** If the browser does not allow anything to be saved, the choice is valid while the page is open. (Own proposal)

### FR3. What is measured after a yes

- **FR3.1** Each public page that is opened is counted once, with the right title and address, also when the visitor moves between pages without a reload. The page that is open when the visitor says yes is counted too. Filters, search words and a change of language do not count as a new page. (US-1014, Q2, the scan)
- **FR3.2** When a reader reaches the end of an article's text, it is counted once for that visit to the page. (Q2)
- **FR3.3** A click on a link to another site is counted, with only the other site's domain name. Links that open an e-mail or a phone call are not counted. (Q2; only the domain name is an own proposal)
- **FR3.4** Google Analytics also works out roughly which country and type of device the visit comes from, and which site the visitor came from. (Q2)

### FR4. What is never sent

- **FR4.1** Before a yes, the browser makes no request to Google and has no analytics cookie. The same goes after a no. (US-1014)
- **FR4.2** Addresses are sent without what follows `?` and `#`, both for the page and for the page the visitor came from. Search words and filters therefore never reach Google. For other sites, only the domain name is sent. (US-1014, the scan)
- **FR4.3** Nothing is measured in the tool, also when somebody who has said yes goes there from a public page without a reload, and back. (US-1014, the scan)
- **FR4.4** No names, e-mail addresses, text from forms, claps or saved articles are sent. (US-1014; claps and saved articles are an own proposal)
- **FR4.5** Nothing is used for advertising: Google's advertising functions and personalization are off in what the site sends. (Own proposal, Q3)
- **FR4.6** Pages that do not exist are not counted, because their address can contain anything. (Own proposal)

### FR5. Settings in Google Analytics

- **FR5.1** In the property Torgnymagasin.se, automatic measuring and detailed location and device data are turned off. The site itself sends what FR3 names. (Q3, US-1014)
- **FR5.2** Events and user data are kept for 14 months, and a new visit does not start the time again. (Q3)
- **FR5.3** Google signals and user-provided data stay off, and personalization of ads is turned off for all regions. (Q3; ads are an own proposal)
- **FR5.4** The property stays in the account YearWheel. (Q4)
- **FR5.5** The analytics cookies last at most 12 months from the yes and are not renewed at each visit. (Own proposal; Google's own default is 2 years)

### FR6. Policy and terms

- **FR6.1** A new version of the privacy policy, in Swedish and English, says what is measured, why, on what legal basis, for how long, that Google receives it and that data can go to the USA. Every sentence that measuring makes untrue is changed. (US-1014, the scan)
- **FR6.2** The policy gets a section about cookies and similar storage. It lists everything the site saves in the browser: name, purpose, who sets it, how long it stays and whether it needs a yes. (Q1, US-1003)
- **FR6.3** The product owner approves the text before release. (US-1014; the release stops without it)
- **FR6.4** Before release it is checked and written down that Google's data processing terms are accepted for the account, what data leaves the EU/EEA and on what basis, and how long Google keeps it. If the terms are not accepted, the product owner accepts them. (US-1014)

## Non-functional requirements

- **NFR1 Speed:** Lighthouse passes on the pages it measures today, both with the question showing and after a yes: loading within 2.5 seconds and layout shift at most 0.1. Visitors who have not said yes download no analytics script.
- **NFR2 The site comes first:** If Google's script is blocked, fails or never answers, every page works as before and no error is shown.
- **NFR3 Accessibility:** The question and the link in the footer work with the keyboard alone, the buttons are at least 44 pixels high, and the pages pass the automatic accessibility checks with the question open. A screen reader is told about the question without losing its place. The question does not hide what has keyboard focus.
- **NFR4 Languages and width:** Every new text exists in Swedish and English. No sideways scrolling from 320 to 1920 pixels.
- **NFR5 Only the live site measures:** The measurement ID is a setting of the build, `VITE_GA_MEASUREMENT_ID`, and is given only when the live site is built. Without it, no question is shown and nothing is measured.
- **NFR6 Tests:** No automatic test contacts Google. At least 80% of the lines in `src/` stay covered, and the existing tests stay green except where these requirements change the behaviour.

## Constraints

- **C1** No new package: Google's own script is loaded directly, by code in one place. Components do not talk to Google themselves.
- **C2** React and Vite conventions: settings through typed `import.meta.env` variables, subscriptions to the saved choice with `useSyncExternalStore`, and effects that clean up after themselves and tolerate `StrictMode`.
- **C3** The Google Analytics settings are changed in the product owner's browser, and only those that FR5 names.
- **C4** A release needs no change in the database or the functions.

## Assumptions

- **A1** A yes is needed, because analytics cookies are not necessary for what the visitor asked for. Swedish supervision in recent years has required that no is as easy as yes, in the same view.
- **A2** The EU's decision that allows transfers to certified companies in the USA is in force. An appeal against it was pending at the Court of Justice (case C-703/25 P) according to what was found on 2027-01-02. If it falls, measuring has to be stopped or reviewed. This is checked again in the legal review in late January 2027.
- **A3** Many visitors will say no or not answer, and others block Google. The figures show a part of the readers, not all of them.

## Out of scope

- A record of each choice on the server (Q1). US-1004 stays open for that and for choices by purpose.
- A cookie page of its own (Q1). US-1003 stays open for it.
- Figures inside Torgny's own tool, and figures for contributors.
- Campaign codes in addresses. They are removed like everything else after `?`. Add them when Torgny runs campaigns.
- Advertising, and measuring with other tools.

## Open questions

- How the question looks and what it says is settled in the mockups.
- The legal review in late January 2027 may change the texts and the 12 months.
