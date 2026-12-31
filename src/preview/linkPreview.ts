// What a shared link shows before anybody opens it (US-0111): title, description and image, written
// into the first HTML by edge.ts. No React and no Supabase imports: this also runs at Netlify.
import { SECTION_PAGES } from '../app/navigation';
import { plainAnalysisText } from '../domain/analysisText';
import {
  type Article,
  type Contributor,
  type Language,
  toArticle,
  toContributor,
} from '../domain/article';
import { plainText } from '../domain/articleBody';
import { DICTIONARIES } from '../i18n/dictionaries';

/** `og:locale` for a page whose content has its own language. */
export const OG_LOCALES: Record<Language, string> = { sv: 'sv_SE', en: 'en_GB' };

const SITE_NAME = 'Torgny';
const DESCRIPTION_MAX = 160;
const IMAGE_WIDTH = 1200;
const IMAGE_HEIGHT = 630;
/** How long a reader may have to wait for the preview's data (NFR1). */
const TIME_LIMIT_MS = 1500;
/**
 * Frankfurt, the nearest region to the database in Stockholm that runs functions. Supabase otherwise
 * runs the function near the caller, and one in the USA crosses the Atlantic for every query, which
 * often takes longer than the limit.
 * A chosen region has no failover: if it is down, links show the general preview.
 */
const FUNCTION_REGION = 'eu-central-1';
const STORED_IMAGES = '/storage/v1/object/public/images/';
/**
 * Contributors' pictures (US-0201). They are linked to as they are: the image service would keep its copy
 * after the text is taken down. The preview then says nothing about their size and kind.
 */
const PICTURES = '/bilder/';

export interface LinkPreview {
  /** The title in the preview, without the site's name. */
  title: string;
  /** The title of the browser tab. */
  pageTitle: string;
  description: string;
  type: 'website' | 'article' | 'profile';
  language: Language;
  imageUrl: string;
  imageAlt?: string;
  /** Left out when the address is unknown, so that it says nothing about a page. */
  canonicalUrl?: string;
  /** The page's address in each language, when there are two (translations FR3.6). */
  alternates?: Partial<Record<Language, string>>;
}

/** The public articles function, with the same key that every reader's browser has (NFR2). */
export interface ContentApi {
  fetch: typeof fetch;
  supabaseUrl: string;
  anonKey: string;
}

function shorten(source: string): string {
  const text = source.replace(/\s+/g, ' ').trim();
  if (text.length <= DESCRIPTION_MAX) return text;
  // Between two words, so that no character is cut in half, not even a flag or another emoji.
  const space = text.lastIndexOf(' ', DESCRIPTION_MAX - 1);
  const cut =
    space > 0
      ? text.slice(0, space)
      : // One endless word: at least never half a surrogate pair.
        text.slice(0, DESCRIPTION_MAX - 1).replace(/[\uD800-\uDBFF]$/, '');
  return `${cut}…`;
}

/**
 * The standfirst, or else the beginning of the text without its marks (FR2.1). First who wrote it, when it is a
 * contributor's: the title says only that it is one (US-0206).
 */
export function articleDescription(article: Article): string {
  const words = article.provenance?.analysis ? plainAnalysisText : plainText;
  const summary = article.standfirst ?? words(article.body);
  const { origin, language, contributor } = article;
  if (origin !== 'contributor' || !contributor || !summary.trim()) return shorten(summary);
  return shorten(
    `${DICTIONARIES[language]['article.by'].replace('{name}', () => contributor.name)}. ${summary}`,
  );
}

/** The headline, after the label of everything that is not Torgny's own editorial work (FR2.2). */
export function articleTitle({ origin, language, headline }: Article): string {
  return origin === 'editorial'
    ? headline
    : `${DICTIONARIES[language][`origin.${origin}`]}: ${headline}`;
}

/**
 * The address of each language version, when an article has a public translation or original
 * (translations FR3.6). An address of its own for each language is what search engines ask for.
 */
export function articleAlternates(
  { slug, language, translation }: Article,
  origin: string,
): Partial<Record<Language, string>> | undefined {
  const other = translation?.other;
  return (
    other && {
      [language]: `${origin}/articles/${slug}`,
      [other.language]: `${origin}/articles/${other.slug}`,
    }
  );
}

const sv = DICTIONARIES.sv;
const HOME = { title: sv['home.title'], description: sv['home.description'] };

/** Pages with fixed texts. Swedish: a server cannot see which language the reader has chosen (FR3.1). */
const PAGES: Record<string, { title: string; description: string }> = {
  '/': HOME,
  ...Object.fromEntries(
    SECTION_PAGES.map((section) => [
      `/${section}`,
      { title: sv[`section.${section}`], description: sv[`sectionDescription.${section}`] },
    ]),
  ),
  '/skribenter': { title: sv['invitation.title'], description: sv['invitation.description'] },
  '/sok': { title: sv['search.title'], description: sv['search.description'] },
  '/om-torgny': { title: sv['about.title'], description: sv['about.description'] },
  '/integritetspolicy': { title: sv['privacy.title'], description: sv['privacy.description'] },
  '/skribentvillkor': { title: sv['terms.title'], description: sv['terms.description'] },
};

const withSiteName = (title: string) => `${title} – ${SITE_NAME}`;

/** The common preview: for pages without data of their own, and whenever something is missing (FR5). */
function generalPreview(origin: string): LinkPreview {
  return {
    ...HOME,
    pageTitle: HOME.title,
    type: 'website',
    language: 'sv',
    imageUrl: `${origin}/images/link-preview.jpg`,
    imageAlt: SITE_NAME,
  };
}

/** The image, as a JPEG in the preview's size when it can be, or nothing when it is not stored at Torgny (NFR2). */
function ownImage(
  address: string | undefined,
  alt: string | undefined,
  origin: string,
  supabaseUrl: string,
): Pick<LinkPreview, 'imageUrl' | 'imageAlt'> | undefined {
  if (address === undefined || !URL.canParse(address, origin)) return undefined;
  // The URL parser also sees where "//other.example" and "/../" really lead.
  const url = new URL(address, origin);
  const onSite = url.origin === origin;
  if (!onSite && !url.href.startsWith(new URL(STORED_IMAGES, supabaseUrl).href)) return undefined;
  if (onSite && url.pathname.startsWith(PICTURES)) {
    return { imageUrl: origin + url.pathname, imageAlt: alt };
  }
  const query = new URLSearchParams({
    url: onSite ? url.pathname : url.href,
    w: String(IMAGE_WIDTH),
    h: String(IMAGE_HEIGHT),
    fit: 'cover',
    fm: 'jpg',
    q: '80',
  });
  return { imageUrl: `${origin}/.netlify/images?${query}`, imageAlt: alt };
}

/** One published article or contributor, or null when there is none to show. */
async function load<T>(
  { fetch, supabaseUrl, anonKey }: ContentApi,
  action: 'get' | 'contributor',
  slug: string,
  map: (payload: { article?: unknown; contributor?: unknown }) => T,
): Promise<T | null> {
  try {
    const response = await fetch(new URL('/functions/v1/articles', supabaseUrl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${anonKey}`,
        apikey: anonKey,
        'x-region': FUNCTION_REGION,
      },
      body: JSON.stringify({ action, slug }),
      // Also ends an answer that has started but is not complete in time.
      signal: AbortSignal.timeout(TIME_LIMIT_MS),
    });
    if (response.status === 404) return null;
    if (!response.ok) {
      console.error(`[linkPreview] "${action}" answered HTTP ${response.status}`);
      return null;
    }
    return map(await response.json());
  } catch (error) {
    // Only the kind of error: its message may quote the answer (NFR5).
    const kind = (error as { name?: string } | null)?.name ?? 'unknown error';
    console.error(`[linkPreview] "${action}" failed: ${kind}`);
    return null;
  }
}

function fromArticle(article: Article, origin: string, api: ContentApi): LinkPreview {
  const general = generalPreview(origin);
  const title = articleTitle(article);
  return {
    ...general,
    title,
    pageTitle: withSiteName(title),
    description: articleDescription(article) || general.description,
    type: 'article',
    language: article.language,
    ...ownImage(article.leadImageUrl, article.leadImageAlt, origin, api.supabaseUrl),
    canonicalUrl: `${origin}/articles/${article.slug}`,
    alternates: articleAlternates(article, origin),
  };
}

function fromContributor(contributor: Contributor, origin: string, api: ContentApi): LinkPreview {
  return {
    ...generalPreview(origin),
    title: contributor.name,
    pageTitle: withSiteName(contributor.name),
    description: shorten(contributor.bio),
    type: 'profile',
    language: contributor.language,
    ...ownImage(contributor.portraitUrl, contributor.portraitAlt, origin, api.supabaseUrl),
    canonicalUrl: `${origin}/skribenter/${contributor.slug}`,
  };
}

/** The preview of an address. Upper case and slashes at the end are read as the router reads them. */
export async function previewFor({ origin, pathname }: URL, api: ContentApi): Promise<LinkPreview> {
  const general = generalPreview(origin);
  const path = pathname.replace(/\/+$/, '') || '/';

  const page = PAGES[path.toLowerCase()];
  if (page) {
    return {
      ...general,
      ...page,
      pageTitle: page === HOME ? HOME.title : withSiteName(page.title),
      canonicalUrl: `${origin}${path.toLowerCase()}`,
    };
  }

  // Only what can be a slug is asked for; the function refuses everything else.
  const [, kind = '', slug = ''] = /^\/(articles|skribenter)\/([^/]+)$/i.exec(path) ?? [];
  if (!/^[a-z0-9-]+$/.test(slug)) return general;

  if (kind.toLowerCase() === 'articles') {
    const article = await load(api, 'get', slug, (payload) => toArticle(payload.article));
    return article ? fromArticle(article, origin, api) : general;
  }
  const contributor = await load(api, 'contributor', slug, (payload) =>
    toContributor(payload.contributor),
  );
  return contributor ? fromContributor(contributor, origin, api) : general;
}

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ENTITIES[character] ?? character);
}

/**
 * Writes the preview into the page, in place of the tags that index.html has (FR1.3). The tags are
 * marked `data-preview`, so that useDocumentMeta can remove them when the reader leaves the page.
 */
export function insertPreview(html: string, preview: LinkPreview): string {
  const meta = (attribute: 'name' | 'property', name: string, content: string | undefined) =>
    content === undefined
      ? []
      : [`<meta ${attribute}="${name}" content="${escapeHtml(content)}" data-preview />`];
  const { canonicalUrl } = preview;

  const tags = [
    `<title>${escapeHtml(preview.pageTitle)}</title>`,
    ...meta('name', 'description', preview.description),
    ...(canonicalUrl
      ? [`<link rel="canonical" href="${escapeHtml(canonicalUrl)}" data-preview />`]
      : []),
    ...Object.entries(preview.alternates ?? {}).map(
      ([language, url]) =>
        `<link rel="alternate" hreflang="${language}" href="${escapeHtml(url)}" data-preview />`,
    ),
    ...meta('property', 'og:site_name', SITE_NAME),
    ...meta('property', 'og:type', preview.type),
    ...meta('property', 'og:title', preview.title),
    ...meta('property', 'og:description', preview.description),
    ...meta('property', 'og:locale', OG_LOCALES[preview.language]),
    ...meta('property', 'og:url', canonicalUrl),
    ...meta('property', 'og:image', preview.imageUrl),
    ...(new URL(preview.imageUrl).pathname.startsWith(PICTURES)
      ? []
      : [
          ...meta('property', 'og:image:type', 'image/jpeg'),
          ...meta('property', 'og:image:width', String(IMAGE_WIDTH)),
          ...meta('property', 'og:image:height', String(IMAGE_HEIGHT)),
        ]),
    ...meta('property', 'og:image:alt', preview.imageAlt),
    // X reads the title and the description from the Open Graph tags.
    ...meta('name', 'twitter:card', 'summary_large_image'),
    ...meta('name', 'twitter:image', preview.imageUrl),
  ];

  // ponytail: finds the tags as our own index.html writes them; other HTML would need a parser.
  return (
    html
      .replace(/\s*<title>[^<]*<\/title>/i, '')
      .replace(
        /\s*<meta\s[^>]*(?:name="(?:description|twitter:[^"]*)"|property="og:[^"]*")[^>]*>/gi,
        '',
      )
      .replace(/\s*<link\s[^>]*rel="canonical"[^>]*>/gi, '')
      // A function: a headline may hold "$&", which a replacement text would expand.
      .replace(/\s*<\/head>/i, (end) => `\n    ${tags.join('\n    ')}${end}`)
  );
}
