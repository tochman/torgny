# Practices Discovery Questions

Everything else about how the team works was settled by the git history, the project settings and your earlier answers. These six could not be.

## Q1. [Developer] A thin end-to-end slice first

Build a thin end-to-end slice first? A walking skeleton is a minimal version that runs the whole way through, built first to prove the pieces connect before the real features go in. This is the first time people who are not editors will sign in and write, so sign-in, access rules and the editor's view must fit together.

A. Yes: first an invited person signs in, saves a draft and submits it, and an editor sees it (suggested)
B. No: build it part by part, as with earlier work
X. Other (please specify)

[Answer]: A

## Q2. [Quality engineer] When tests are written

Should tests be written after each part is built, or before? This decides the order of every building step. Earlier work wrote them afterwards, but that was a default and never your own choice. Database tests only run on GitHub, so writing those first gives slow feedback.

A. After each part (suggested)
B. Before the code
C. Mixed: first for the rules on who may see and do what, afterwards for the rest
X. Other (please specify)

[Answer]: A

## Q3. [Quality engineer] What the 80% test coverage covers

Should the 80% test coverage also count the server code? Today it counts only the code that runs in the browser, while much of this work, above all who may do what, will be in the server functions and the database.

A. Keep the figure as it is, and require access tests for every new database function (suggested)
B. Count the server functions in the 80% as well
C. Keep it as it is, with no extra requirement
X. Other (please specify)

[Answer]: A

## Q4. [Release engineer] How this work reaches the live site

How should this larger piece of work reach the live site? Every merge to `main` goes live and costs credits, there is no test site, and a new privacy policy and contributor terms must be in place before contributors get in.

A. One branch and one pull request when everything is ready: one deploy, but a large change at once (suggested)
B. A few pull requests, each live but unreachable until somebody is invited: smaller steps, more deploys
C. One pull request for each part: the most deploys
X. Other (please specify)

[Answer]: A

## Q5. [Release engineer] Trying out invitations and sign-in

How should invitations and sign-in be tried before real contributors use them? The Supabase project is shared with Fulcrum, so a mistake in the sign-in settings could affect both products.

A. Automatic tests on GitHub, then one invited test person on the live site (suggested)
B. A separate Supabase project for trying things out: safer, but more to look after and may cost money
C. Only on the live site
X. Other (please specify)

[Answer]: A

## Q6. [Release engineer] A fixed rule about deploys

Should "never start a production deploy that the change does not need" be a fixed rule for this project? The records show you want to avoid needless deploys because they cost credits, but not in your own words. A fixed rule is followed in all later work.

A. Yes, make it a fixed rule (suggested)
B. No, keep it as a habit
X. Other (please specify)

[Answer]: A
