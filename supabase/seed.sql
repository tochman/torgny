-- Sample articles for local development and database tests (FR2.2).
-- 1. Published Swedish editorial article with every field.
-- 2. Published English editorial article without standfirst, topic or lead image (FR1.5).
-- 3. Draft article that must never be visible to readers (FR2.3, FR1.6).

insert into public.articles
  (slug, language, origin, status, headline, standfirst, body, author_name, topic, lead_image_url, published_at)
values
  (
    'europa-behover-en-gemensam-energipolitik',
    'sv',
    'editorial',
    'published',
    'Europa behöver en gemensam energipolitik',
    'När priserna skenar visar sig splittringen mellan medlemsländerna. Det är dags att ta ett gemensamt ansvar.',
    E'Vintern har återigen visat hur sårbar den europeiska energimarknaden är. Länder som borde samarbeta har i stället valt egna lösningar.\n\nEn gemensam energipolitik handlar inte om att flytta makt till Bryssel för sakens skull. Den handlar om att ge hushåll och företag förutsägbara villkor.\n\nSverige har mycket att vinna på en sådan ordning, och mycket att bidra med.',
    'Torgnys redaktion',
    'Europa',
    'https://upload.wikimedia.org/wikipedia/commons/b/b7/Flag_of_Europe.svg',
    '2026-12-01 08:00:00+01'
  ),
  (
    'liberal-democracy-needs-better-arguments',
    'en',
    'editorial',
    'published',
    'Liberal democracy needs better arguments',
    null,
    E'Defending open societies by repeating slogans is no longer enough.\n\nThe case has to be made again, in plain language, for every new generation of voters.',
    'Torgny editorial board',
    null,
    null,
    '2026-12-05 09:30:00+01'
  ),
  (
    'utkast-som-inte-far-synas',
    'sv',
    'editorial',
    'draft',
    'Utkast som inte får synas',
    'Den här texten är ett utkast.',
    'Detta utkast ska aldrig visas för läsare.',
    'Torgnys redaktion',
    'Inrikes',
    null,
    null
  );
