-- Local development and database-test data (never applied to production).
-- `supabase start` / `supabase db reset` apply the migrations first, so the
-- production sample content (20261215090100_sample_content.sql) is present too;
-- every slug below is distinct from it.
--
-- 1. Published Swedish editorial article with every field.
-- 2. Published English editorial article without standfirst, topic or lead image.
-- 3. Draft article tagged EU that must never be visible to readers (FR2.7).
-- 4. One published article in every other format, covering every section,
--    including an opposing-view pair (FR2.1, FR2.2, FR2.5).
-- 5. One published and one draft ad (FR2.6, FR2.7).

insert into public.contributors (slug, name, role, bio, portrait_url, portrait_alt, topics)
values
  ('lokal-analytiker', 'Lokal Analytiker', 'Testskribent', 'Skribent för lokala tester.', null, null, array['Energi', 'EU']),
  ('lokal-debattor-ja', 'Lokal Debattör Ja', 'Debattör', 'Argumenterar för.', null, null, array['Försvar']),
  ('lokal-debattor-nej', 'Lokal Debattör Nej', 'Debattör', 'Argumenterar emot.', null, null, array['Försvar'])
on conflict (slug) do nothing;

insert into public.articles
  (slug, language, origin, status, format, sections, coverage_area, contributor_id, headline, standfirst, body,
   topic, lead_image_url, lead_image_alt, lead_image_credit, published_at)
values
  (
    'europa-behover-en-gemensam-energipolitik',
    'sv', 'editorial', 'published', 'editorial', array['politik', 'eu'], 'europa',
    (select id from public.contributors where slug = 'torgnys-redaktion'),
    'Europa behöver en gemensam energipolitik',
    'När priserna skenar visar sig splittringen mellan medlemsländerna. Det är dags att ta ett gemensamt ansvar.',
    E'Vintern har återigen visat hur sårbar den europeiska energimarknaden är. Länder som borde samarbeta har i stället valt egna lösningar.\n\nEn gemensam energipolitik handlar inte om att flytta makt till Bryssel för sakens skull. Den handlar om att ge hushåll och företag förutsägbara villkor.\n\nSverige har mycket att vinna på en sådan ordning, och mycket att bidra med.',
    'Europa',
    '/images/sample/berlaymont.webp', 'Berlaymontbyggnaden i Bryssel', 'Foto: tpholland / CC BY 2.0',
    '2026-12-01 08:00:00+01'
  ),
  (
    'liberal-democracy-needs-better-arguments',
    'en', 'editorial', 'published', 'editorial', array['politik', 'ideer'], null,
    (select id from public.contributors where slug = 'torgnys-redaktion'),
    'Liberal democracy needs better arguments',
    null,
    E'Defending open societies by repeating slogans is no longer enough.\n\nThe case has to be made again, in plain language, for every new generation of voters.',
    null, null, null, null,
    '2026-12-05 09:30:00+01'
  ),
  (
    'utkast-som-inte-far-synas',
    'sv', 'editorial', 'draft', 'notice', array['eu'], 'europa',
    (select id from public.contributors where slug = 'torgnys-redaktion'),
    'Utkast som inte får synas',
    'Den här texten är ett utkast.',
    'Detta utkast ska aldrig visas för läsare.',
    'Inrikes', null, null, null,
    null
  ),
  (
    'lokal-analys',
    'sv', 'editorial', 'published', 'analysis', array['analys', 'eu'], 'europa',
    (select id from public.contributors where slug = 'lokal-analytiker'),
    'Lokal analys', 'Ingress för lokal analys.', E'Första stycket.\n\n## Mellanrubrik\n\n> Ett citat.\n\nSista stycket.',
    'Energi', '/images/sample/turbines.webp', 'Vindkraftverk', 'Foto: Erik Wilde / CC BY-SA 2.0',
    '2026-11-20 08:00:00+01'
  ),
  (
    'lokal-notis',
    'sv', 'editorial', 'published', 'notice', array['politik'], 'sverige',
    (select id from public.contributors where slug = 'torgnys-redaktion'),
    'Lokal notis', null, 'Notistext.',
    'Försvar', null, null, null,
    '2026-11-21 12:34:00+01'
  ),
  (
    'lokal-eu-monitor',
    'sv', 'editorial', 'published', 'eu_monitor', array['eu'], 'europa',
    (select id from public.contributors where slug = 'torgnys-redaktion'),
    'Lokal EU-monitor', null, 'Bevakningstext.',
    'AI', null, null, null,
    '2026-11-21 14:20:00+01'
  ),
  (
    'lokal-big-question',
    'sv', 'editorial', 'published', 'big_question', array['debatt'], 'europa',
    (select id from public.contributors where slug = 'torgnys-redaktion'),
    'Lokal stor fråga?', 'Argumenten går isär.', 'Frågans bakgrund.',
    'Försvar', null, null, null,
    '2026-11-19 08:00:00+01'
  ),
  (
    'lokal-motstridig-ja',
    'sv', 'contributor', 'published', 'opposing_view', array['debatt'], 'europa',
    (select id from public.contributors where slug = 'lokal-debattor-ja'),
    'Ja, lokalt', null, 'Argument för.',
    'Försvar', null, null, null,
    '2026-11-18 08:00:00+01'
  )
on conflict (slug) do nothing;

insert into public.articles
  (slug, language, origin, status, format, sections, coverage_area, contributor_id, headline, body, topic,
   paired_article_id, published_at)
values
  (
    'lokal-motstridig-nej',
    'sv', 'contributor', 'published', 'opposing_view', array['debatt'], 'europa',
    (select id from public.contributors where slug = 'lokal-debattor-nej'),
    'Nej, lokalt', 'Argument emot.', 'Försvar',
    (select id from public.articles where slug = 'lokal-motstridig-ja'),
    '2026-11-18 09:00:00+01'
  )
on conflict (slug) do nothing;

insert into public.ads (sponsor_name, headline, body, image_url, image_alt, link_url, status, published_at)
values
  ('Lokal Sponsor', 'Publicerad testannons', null, null, null, 'https://example.org/annons', 'published', '2026-11-01 08:00:00+01'),
  ('Utkast Sponsor', 'Annonsutkast som inte får synas', null, null, null, 'https://example.org/utkast', 'draft', null);

-- The migrations ran before the articles above existed, so give them working versions too.
select editorial.import_articles();
