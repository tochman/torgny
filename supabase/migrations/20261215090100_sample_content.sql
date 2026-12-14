-- Implement the Torgny design: production sample content (FR11.1–FR11.3).
-- Fictional writers and a fictional sponsor that fill every homepage slot, every
-- section page and every sample profile. Images are self-hosted under
-- /images/sample/ with their credits in public/images/sample/CREDITS.md (FR11.2).
--
-- Repeatable and safe (FR11.3): this file only INSERTs. Contributors and articles use
-- `on conflict (slug) do nothing`; the ad is inserted only when it does not exist yet.
-- It never updates or deletes anything, so real articles are never touched.
--
-- Body conventions read by the article page: paragraphs are separated by a blank
-- line; "## " starts a subheading; "> " starts a pull quote;
-- "![alt](url) caption | credit" is a figure.

-- Contributors ---------------------------------------------------------------

insert into public.contributors (slug, name, role, bio, portrait_url, portrait_alt, topics)
values
  (
    'bart-ketling',
    'Bart Ketling',
    'Politisk analytiker',
    'Skriver om energi, klimat och EU:s inre marknad, med särskilt intresse för hur Europas gemensamma beslut påverkar svenska hushåll och företag.',
    '/images/sample/portrait-bart-ketling.webp',
    'Porträtt av Bart Ketling',
    array['Energi', 'EU', 'Klimat']
  ),
  (
    'erik-lund',
    'Erik Lund',
    'Säkerhetspolitisk skribent',
    'Skriver om försvar, säkerhet och Europas roll i världen.',
    '/images/sample/portrait-erik-lund.webp',
    'Porträtt av Erik Lund',
    array['Försvar', 'EU']
  ),
  (
    'sofia-nilsson',
    'Sofia Nilsson',
    'Statsvetare och debattör',
    'Skriver om demokrati, suveränitet och var besluten bör fattas.',
    '/images/sample/portrait-sofia-nilsson.webp',
    'Porträtt av Sofia Nilsson',
    array['Demokrati', 'Försvar']
  ),
  (
    'torgny-eu-monitor',
    'Torgny EU-monitor',
    'Bevakning av EU',
    'Torgnys löpande bevakning av beslut i Europaparlamentet, rådet och kommissionen.',
    '/images/sample/portrait-eu-monitor.webp',
    'Illustrerat porträtt för Torgny EU-monitor',
    array['EU', 'Lagstiftning']
  )
on conflict (slug) do nothing;

-- Articles -------------------------------------------------------------------

insert into public.articles
  (slug, language, origin, status, format, sections, coverage_area, topic, contributor_id,
   headline, standfirst, body, lead_image_url, lead_image_alt, lead_image_credit, published_at)
values
  (
    'europas-energipolitik-kraver-nya-prioriteringar',
    'sv', 'contributor', 'published', 'analysis', array['analys', 'eu'], 'europa', 'Energi',
    (select id from public.contributors where slug = 'bart-ketling'),
    'Europas energipolitik kräver nya prioriteringar',
    'Klimatmål, konkurrenskraft och försörjningstrygghet måste gå hand i hand.',
    E'Vintern har återigen visat hur sårbar den europeiska energimarknaden är. När priserna steg valde flera medlemsländer att agera på egen hand, med nationella prisstöd och exportbegränsningar som drev isär den gemensamma marknaden i stället för att stärka den.\n\nProblemet är inte bristen på mål. EU har ambitiösa klimatmål, en tydlig vilja att minska beroendet av importerad fossil energi och en växande industri för förnybar el. Det som saknas är en gemensam prioritering när målen krockar med varandra.\n\n## Tre mål som drar åt olika håll\n\nKlimatpolitiken kräver snabb utbyggnad, konkurrenskraften kräver låga och förutsägbara priser, och försörjningstryggheten kräver reservkapacitet som sällan lönar sig på marknadens villkor. Utan en gemensam ordning mellan de tre blir varje kris en förhandling från början.\n\n> Varje kris blir en förhandling från början, när ingen har bestämt vad som går först.\n\n![Europaparlamentets byggnad i Strasbourg](/images/sample/european-parliament.webp) Europaparlamentet i Strasbourg, där energipaketet ska förhandlas under våren. | Foto: Daniela M. / CC BY-SA 4.0\n\nEn början vore att låta kommissionen föreslå en gemensam rangordning för kriser: vad som skyddas först, vem som bär kostnaden och hur länge undantagen får gälla.\n\nFör Sverige, med en elmarknad som redan är tätt sammanvävd med grannländernas, är det en fråga om förutsägbarhet. Hushåll och företag behöver veta vilka regler som gäller när nästa vinter blir kall.',
    '/images/sample/turbines.webp',
    'Vindkraftverk på en kulle under klar himmel',
    'Foto: Erik Wilde / CC BY-SA 2.0',
    '2026-12-01 08:00:00+01'
  ),
  (
    'why-europes-grid-needs-a-common-crisis-plan',
    'en', 'contributor', 'published', 'analysis', array['analys', 'eu'], 'europa', 'Energi',
    (select id from public.contributors where slug = 'bart-ketling'),
    'Why Europe''s grid needs a common crisis plan',
    'Interconnected markets need shared rules for the hard winters, not just the easy summers.',
    E'Europe''s electricity grid is one of the most interconnected in the world. That is a strength on ordinary days and a weakness when every country reaches for the emergency brake at once.\n\n## Shared wires, separate rules\n\nWhen prices spike, national governments still decide alone who is protected and who pays. The result is a patchwork of measures that pushes the problem across the border.\n\n> A shared grid without a shared crisis plan is only half a market.\n\nA common plan would set the order of priorities in advance: which users are protected first, how costs are shared and when emergency measures end.',
    '/images/sample/solar-panels.webp',
    'Rows of solar panels on a flat roof',
    'Photo: AleSpa / CC BY-SA 3.0',
    '2026-11-24 08:00:00+01'
  ),
  (
    'elpriset-ar-ocksa-en-fraga-om-demokrati',
    'sv', 'contributor', 'published', 'analysis', array['ideer', 'politik'], 'sverige', 'Energi',
    (select id from public.contributors where slug = 'bart-ketling'),
    'Elpriset är också en fråga om demokrati',
    'När besluten känns avlägsna växer misstron, även mot rätt beslut.',
    E'Elpriset brukar beskrivas som en fråga om teknik och marknad. Men för väljaren är det också en fråga om vem som bestämmer och vem som går att ställa till svars.\n\n## Avstånd skapar misstro\n\nNär prisområden, nätavgifter och europeiska regler blandas ihop blir det svårt att se vem som har fattat vilket beslut.\n\n> Ett beslut som ingen kan förklara blir ett beslut som ingen vill försvara.\n\nPolitiken behöver därför inte bara rätt beslut, utan också beslut som går att förklara.',
    '/images/sample/riksdag.webp',
    'Riksdagshusets fasad i Stockholm',
    'Foto: ArildV / CC BY-SA 3.0',
    '2026-11-12 08:00:00+01'
  ),
  (
    'bor-eu-fa-ett-storre-ansvar-for-europas-forsvar',
    'sv', 'editorial', 'published', 'big_question', array['debatt', 'eu'], 'europa', 'Försvar',
    (select id from public.contributors where slug = 'torgnys-redaktion'),
    'Bör EU få ett större ansvar för Europas försvar?',
    'Argumenten går isär. Vi samlar perspektiven, fakta och analysen.',
    E'Kriget i Europas närhet har gjort försvaret till en fråga för hela unionen. Frågan är inte längre om EU ska ha en roll, utan hur stor den ska vara.\n\n## Vad står på spel\n\nFörespråkarna pekar på gemensamma inköp, starkare försvarsindustri och tydligare avskräckning. Kritikerna varnar för otydligt ansvar och för att Nato redan fyller rollen.\n\nLäs de två sidorna i Motstridiga perspektiv och bilda dig en egen uppfattning.',
    '/images/sample/thinker-statue.webp',
    'Rodins skulptur Tänkaren',
    'Foto: AndrewHorne / Public domain',
    '2026-12-03 08:00:00+01'
  ),
  (
    'ja-eu-maste-ta-storre-ansvar',
    'sv', 'contributor', 'published', 'opposing_view', array['debatt', 'eu'], 'europa', 'Försvar',
    (select id from public.contributors where slug = 'erik-lund'),
    'Ja, EU måste ta större ansvar',
    'Europas säkerhet kan inte längre lämnas åt 27 separata budgetar.',
    E'Europas länder lägger tillsammans stora summor på försvar, men får mindre förmåga än de borde. Dubbla system, små serier och splittrade inköp kostar.\n\n> Gemensamma inköp är inte en överstatlig dröm, utan sunt förnuft.\n\nEU har verktygen för att samordna inköp och stärka industrin. Det är dags att använda dem.',
    '/images/sample/espace-leopold.webp',
    'Europaparlamentets byggnad Espace Léopold i Bryssel',
    'Foto: Edison McCullen / CC BY-SA 4.0',
    '2026-12-02 08:00:00+01'
  ),
  (
    'riksdagen-sager-ja-till-starkt-forsvarsformaga',
    'sv', 'editorial', 'published', 'notice', array['politik'], 'sverige', 'Försvar',
    (select id from public.contributors where slug = 'torgnys-redaktion'),
    'Riksdagen säger ja till stärkt försvarsförmåga',
    'En bred majoritet stöder regeringens förslag i dag.',
    E'Riksdagen röstade i dag igenom regeringens förslag om stärkt försvarsförmåga. Förslaget fick stöd av en bred majoritet.\n\nBeslutet innebär ökade anslag under de kommande åren.',
    '/images/sample/riksdag.webp',
    'Riksdagshusets fasad i Stockholm',
    'Foto: ArildV / CC BY-SA 3.0',
    '2026-12-04 12:34:00+01'
  ),
  (
    'nya-regler-for-ai-i-eu-tar-form',
    'sv', 'editorial', 'published', 'eu_monitor', array['eu'], 'europa', 'AI',
    (select id from public.contributors where slug = 'torgny-eu-monitor'),
    'Nya regler för AI i EU tar form',
    'Parlamentet vill skärpa kraven på transparens och säkerhet.',
    E'Europaparlamentets utskott har enats om en position i förhandlingarna om nya regler för AI. Kraven på transparens och säkerhet skärps för de mest kraftfulla systemen.\n\nFörhandlingarna med rådet väntas börja i början av nästa år.',
    '/images/sample/european-parliament.webp',
    'Europaparlamentets byggnad i Strasbourg',
    'Foto: Daniela M. / CC BY-SA 4.0',
    '2026-12-04 14:20:00+01'
  )
on conflict (slug) do nothing;

-- The second side of the opposing-view pair links to the first (FR2.5).
insert into public.articles
  (slug, language, origin, status, format, sections, coverage_area, topic, contributor_id, paired_article_id,
   headline, standfirst, body, lead_image_url, lead_image_alt, lead_image_credit, published_at)
values
  (
    'nej-forsvaret-bor-vara-nationellt',
    'sv', 'contributor', 'published', 'opposing_view', array['debatt', 'politik'], 'europa', 'Försvar',
    (select id from public.contributors where slug = 'sofia-nilsson'),
    (select id from public.articles where slug = 'ja-eu-maste-ta-storre-ansvar'),
    'Nej, försvaret bör vara nationellt',
    'Ansvaret för liv och död måste ligga där väljarna kan utkräva det.',
    E'Försvaret är kärnan i statens ansvar. Den som skickar soldater i fält måste kunna ställas till svars av sina egna väljare.\n\n> Samarbete ja, men beslutet om försvaret måste fattas nära medborgarna.\n\nSamarbete inom Nato och mellan grannländer fungerar redan. Att flytta ansvaret till EU riskerar att göra det otydligare, inte starkare.',
    '/images/sample/berlaymont.webp',
    'Berlaymontbyggnaden i Bryssel',
    'Foto: tpholland / CC BY 2.0',
    '2026-12-02 09:00:00+01'
  )
on conflict (slug) do nothing;

-- Advertisement (content only; no serving, targeting or tracking: FR2.6) --------

insert into public.ads (sponsor_name, headline, body, image_url, image_alt, link_url, status, published_at)
select
  'Nordic Energy Group',
  'Hållbar innovation för ett starkare Europa',
  'Vi bygger morgondagens energisystem, i dag.',
  '/images/sample/solar-panels.webp',
  'Solpaneler på ett tak',
  'https://example.org/nordic-energy-group',
  'published',
  '2026-12-01 06:00:00+01'
where not exists (
  select 1 from public.ads
  where sponsor_name = 'Nordic Energy Group' and headline = 'Hållbar innovation för ett starkare Europa'
);
