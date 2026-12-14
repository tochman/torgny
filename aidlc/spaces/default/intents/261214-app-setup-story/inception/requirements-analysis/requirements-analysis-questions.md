# Requirements Analysis — Questions

Context: the repository holds product planning only (README, 11 epics with draft stories, design docs and assets). There is no application code yet. The goal is to pick one story whose delivery forces us to set up the application end to end. The open-questions file says frameworks and infrastructure must not be inferred from the stories, so those choices are asked here.

Reviewing every epic, the stories with no dependencies that a first slice could rest on are US-0101 (Read editorial articles), US-0102 (Publish in Swedish or English) and US-0801 (Read public content without subscribing). Most other stories depend on accounts (US-0401), editorial operations (US-0603, US-0605) or on these.

## Q1. [Product owner] Which story should set up the application?

US-0101 lets a reader open an editorial article at a stable public URL showing headline, standfirst, body, byline, date, topic and language, on mobile and desktop, with keyboard and screen-reader support. It has no dependencies, and almost every other reader-facing story builds on an article page, so it is the natural first slice.

A. US-0101 Read editorial articles (recommended: smallest slice that touches every layer: data, page, styling, deployment)
B. US-0101 plus the language part of US-0102 (every article carries an explicit Swedish or English language, but no editor UI yet)
C. US-0801 Read public content without subscribing
D. A different story (name it)
X. Other (please specify)

[Answer]: A

## Q2. [Developer] Which technology stack should the application use?

Nothing in the repository decides this, and the planning notes forbid inferring it, so it needs your call.

A. Next.js (React, TypeScript) with PostgreSQL (for example via Supabase)
B. SvelteKit (TypeScript) with PostgreSQL
C. Ruby on Rails with PostgreSQL
D. Astro (TypeScript) with content from a headless CMS
X. Other (please specify)

[Answer]: X. React Vite + Supabase with edge functions for backend functionality. Use the resource pattern. no component talks directly to Supabase  Vitetest for unit testing and Cypress for e3e tests. Minimum 80% test coverage Typescript

## Q3. [Developer] Where should the first article's content come from?

The story's article must come from somewhere before an editor tool (US-0603) exists.

A. Seeded rows in the database (a seed script with one or two sample articles)
B. Markdown files kept in the repository
C. A headless CMS (name it)
X. Other (please specify)

[Answer]: A

## Q4. [Operations] How far should this first slice go toward running somewhere?

A. Runs locally only, with a test suite and a README on how to start it
B. Locally plus a continuous integration workflow (lint, tests, build) on GitHub
C. B plus an automatic deployment to a hosting provider (name it)
X. Other (please specify)

[Answer]: C (hosting provider not named yet; see Q5)

## Q5. [Operations] Where should the app deploy to, and against which Supabase?

You chose CI plus automatic deployment (Q4) but did not name a host. A Vite build is a static site, and the Supabase database and edge functions need a project to deploy to.

A. Frontend on Vercel; database migrations and edge functions to a hosted Supabase project
B. Frontend on Netlify; database migrations and edge functions to a hosted Supabase project
C. Frontend on GitHub Pages; database migrations and edge functions to a hosted Supabase project
D. Frontend on Cloudflare Pages; database migrations and edge functions to a hosted Supabase project
X. Other (please specify)

[Answer]: B
